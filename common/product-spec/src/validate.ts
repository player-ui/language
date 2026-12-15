import { parseTree } from "jsonc-parser";
import type { Node } from "jsonc-parser";
import type { NamedType } from "@xlr-lib/xlr";
import { BasicXLRRegistry, ValidationSeverity, XLRSDK } from "@xlr-lib/xlr-sdk";
import productSpecXLRJson from "./xlr/product-spec.json";

/** The schema of a Product Spec, as XLR types. `ProductSpec` is the root type */
export const productSpecXLRs =
  productSpecXLRJson as unknown as Array<NamedType>;

/** A reason a value is not a valid Product Spec */
export interface ProductSpecProblem {
  /** What is wrong */
  message: string;

  /**
   * Where it is: the keys and array indexes from the root of the spec to the closest node the
   * schema check reports. For a wrongly typed array item, that is the array
   */
  path: Array<string | number>;

  /**
   * `error` makes the spec invalid. `info` adds detail to an error at the same path,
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

/** Parses a value's JSON form, or returns `undefined` if it has none */
function toTree(value: unknown): Node | undefined {
  try {
    const json = JSON.stringify(value);

    return json === undefined ? undefined : parseTree(json);
  } catch {
    // Circular structures and BigInt values can't be turned into JSON
    return undefined;
  }
}

/**
 * Checks a value against the Product Spec schema.
 * The value is checked in its JSON form, as a published spec would be: `NaN` and `Infinity`
 * become `null`, and an object with `toJSON()` (such as a `Date`) is checked as what that returns.
 * Returns every problem found; no `error` problems means the value is a valid spec.
 */
export function validateProductSpec(spec: unknown): Array<ProductSpecProblem> {
  const tree = toTree(spec);

  if (!tree) {
    return [{ message: "The spec is not JSON", path: [], severity: "error" }];
  }

  return getSDK()
    .validateByName("ProductSpec", tree)
    .map((problem) => ({
      message: problem.message,
      path: pathOf(problem.node),
      severity:
        problem.severity === ValidationSeverity.Error ? "error" : "info",
    }));
}
