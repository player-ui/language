import { parseTree } from "jsonc-parser";
import type { Node } from "jsonc-parser";
import type { NamedType } from "@xlr-lib/xlr";
import { BasicXLRRegistry, ValidationSeverity, XLRSDK } from "@xlr-lib/xlr-sdk";
import schemaJson from "./xlr/schema.json";

/** The schema of a Product Spec, as XLR types. `ProductSpec` is the root type */
export const productSpecXLRs = schemaJson as unknown as Array<NamedType>;

/** A reason a value is not a valid Product Spec, or not a valid target */
export interface ProductSpecProblem {
  /** What is wrong */
  message: string;

  /**
   * Where it is: the keys and array indexes from the root of the checked value (the spec, or the
   * target) to the closest node the schema check reports. For a wrongly typed array item, that is
   * the array
   */
  path: Array<string | number>;

  /**
   * `error` makes the value invalid. `info` adds detail to an error at the same path,
   * such as the values a field accepts
   */
  severity: "error" | "info";
}

let sdk: XLRSDK | undefined;

/** An XLR SDK with the Product Spec types loaded, created once */
function getSDK(): XLRSDK {
  if (!sdk) {
    const registry = new BasicXLRRegistry();
    productSpecXLRs.forEach((type) =>
      registry.add(type, "product-spec", "Types"),
    );
    sdk = new XLRSDK(registry);
  }

  return sdk;
}

/** Keys and array indexes from the root of the tree to `node` */
function pathOf(node: Node): Array<string | number> {
  const path: Array<string | number> = [];
  let current: Node | undefined = node;

  while (current) {
    // A property node's first child is its key
    if (current.type === "property" && current.children?.[0]) {
      path.unshift(current.children[0].value);
    }

    const parent: Node | undefined = current.parent;

    if (parent?.type === "array") {
      path.unshift(parent.children?.indexOf(current) ?? -1);
    }

    current = parent;
  }

  return path;
}

/** A value's JSON form, as a parse tree and as plain data, or `undefined` if it has none */
function jsonForm(value: unknown): { tree: Node; data: unknown } | undefined {
  try {
    const json = JSON.stringify(value);
    const tree = json === undefined ? undefined : parseTree(json);

    return tree && json !== undefined
      ? { tree, data: JSON.parse(json) }
      : undefined;
  } catch {
    // Circular structures and BigInt values can't be turned into JSON
    return undefined;
  }
}

/** Checks a parse tree against one named type of the schema */
function schemaProblems(
  typeName: "ProductSpec" | "Target",
  tree: Node,
): Array<ProductSpecProblem> {
  return getSDK()
    .validateByName(typeName, tree)
    .map((problem) => ({
      message: problem.message,
      path: pathOf(problem.node),
      severity:
        problem.severity === ValidationSeverity.Error ? "error" : "info",
    }));
}

/** Whether a value is a plain object (not an array or `null`) */
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Finds the resource kinds a spec's targets use but its `resourceKinds` doesn't define:
 * keys of a target's `resources`, and values of its `closed` other than `externalStates` and
 * `channels`. A typo there would otherwise pass, and a checker would treat that list as open.
 * Parts the schema check already rejects are skipped
 */
function undefinedResourceKinds(spec: unknown): Array<ProductSpecProblem> {
  if (!isObject(spec) || !isObject(spec.targets)) {
    return [];
  }

  const kinds = new Set(
    isObject(spec.resourceKinds) ? Object.keys(spec.resourceKinds) : [],
  );
  const problems: Array<ProductSpecProblem> = [];

  Object.entries(spec.targets).forEach(([targetId, target]) => {
    if (!isObject(target)) {
      return;
    }

    if (isObject(target.resources)) {
      Object.keys(target.resources)
        .filter((kind) => !kinds.has(kind))
        .forEach((kind) =>
          problems.push({
            message: `Resource kind "${kind}" is not defined in resourceKinds`,
            path: ["targets", targetId, "resources", kind],
            severity: "error",
          }),
        );
    }

    if (Array.isArray(target.closed)) {
      target.closed.forEach((kind, index) => {
        if (
          typeof kind === "string" &&
          kind !== "externalStates" &&
          kind !== "channels" &&
          !kinds.has(kind)
        ) {
          problems.push({
            message: `Closed kind "${kind}" is not externalStates, channels or a kind defined in resourceKinds`,
            path: ["targets", targetId, "closed", index],
            severity: "error",
          });
        }
      });
    }
  });

  return problems;
}

/**
 * Checks a value against the Product Spec schema, and checks that every resource kind its
 * targets use is defined in `resourceKinds`.
 * The value is checked in its JSON form, as a published spec would be: `NaN` and `Infinity`
 * become `null`, and an object with `toJSON()` (such as a `Date`) is checked as what that returns.
 * Returns every problem found; no `error` problems means the value is a valid spec.
 */
export function validateProductSpec(spec: unknown): Array<ProductSpecProblem> {
  const json = jsonForm(spec);

  if (!json) {
    return [{ message: "The spec is not JSON", path: [], severity: "error" }];
  }

  return [
    ...schemaProblems("ProductSpec", json.tree),
    ...undefinedResourceKinds(json.data),
  ];
}

/**
 * Checks a value against the schema of one target, such as a probe's output before it goes
 * into a spec. Paths start at the target. Resource kinds are not checked against
 * `resourceKinds`, which only the spec has; `validateProductSpec` does that
 */
export function validateTarget(target: unknown): Array<ProductSpecProblem> {
  const json = jsonForm(target);

  if (!json) {
    return [{ message: "The target is not JSON", path: [], severity: "error" }];
  }

  return schemaProblems("Target", json.tree);
}
