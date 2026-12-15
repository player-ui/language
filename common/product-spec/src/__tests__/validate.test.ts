import { describe, expect, test } from "vitest";
import { PRODUCT_SPEC_FORMAT_VERSION, validateProductSpec } from "..";
import { fullSpec, minimalSpec } from "./__fixtures__/specs";

/** Deep copy of a fixture that a test can change */
function copy<T>(value: T): any {
  return JSON.parse(JSON.stringify(value));
}

/** The messages of the problems found in a spec */
function messages(spec: unknown): Array<string> {
  return validateProductSpec(spec).map((p) => p.message);
}

describe("validateProductSpec", () => {
  test("accepts the smallest valid spec", () => {
    expect(validateProductSpec(minimalSpec)).toStrictEqual([]);
  });

  test("accepts a spec that sets every field", () => {
    expect(validateProductSpec(fullSpec)).toStrictEqual([]);
  });

  test("the format version is 1", () => {
    expect(PRODUCT_SPEC_FORMAT_VERSION).toBe(1);
    expect(minimalSpec.specVersion).toBe(PRODUCT_SPEC_FORMAT_VERSION);
  });

  test("rejects another format version", () => {
    const spec = copy(minimalSpec);
    spec.specVersion = 2;

    expect(messages(spec).length).toBeGreaterThan(0);
  });

  test("rejects a spec without the format version", () => {
    const spec = copy(minimalSpec);
    delete spec.specVersion;

    expect(messages(spec).join("\n")).toContain("specVersion");
  });

  test("rejects a spec without targets", () => {
    const spec = copy(minimalSpec);
    delete spec.targets;

    expect(messages(spec).join("\n")).toContain("targets");
  });

  test("rejects a target without a platform", () => {
    const spec = copy(minimalSpec);
    delete spec.targets.web.platform;

    expect(messages(spec).join("\n")).toContain("platform");
  });

  test("rejects an unknown key on a target", () => {
    const spec = copy(minimalSpec);
    spec.targets.web.extends = "core";

    expect(messages(spec).join("\n")).toContain("extends");
  });

  test("rejects an unknown behavior value", () => {
    const spec = copy(fullSpec);
    spec.targets.web.behavior.unknownExternalRef = "stay";

    expect(messages(spec).length).toBeGreaterThan(0);
  });

  test("rejects an unknown evidence value", () => {
    const spec = copy(fullSpec);
    spec.targets.web.channels["example.channel"].evidence = "guessed";

    expect(messages(spec).length).toBeGreaterThan(0);
  });

  test("rejects EXTERNAL state handlers that are not a list", () => {
    const spec = copy(minimalSpec);
    spec.targets.web.externalStates = { openWidget: {} };

    expect(messages(spec).length).toBeGreaterThan(0);
  });

  test("rejects an unknown outcomesFrom value", () => {
    const spec = copy(fullSpec);
    spec.targets.web.externalStates.openWidget[0].outcomesFrom = "host";

    expect(messages(spec).length).toBeGreaterThan(0);
  });

  test("rejects a version scheme it doesn't know", () => {
    const spec = copy(fullSpec);
    spec.targets.ios.versions.scheme = "calendar";

    expect(messages(spec).length).toBeGreaterThan(0);
  });

  test("rejects a plugin entry without a manifest", () => {
    const spec = copy(minimalSpec);
    spec.targets.web.plugins = [{ only: ["text"] }];

    expect(messages(spec).join("\n")).toContain("manifest");
  });

  test("rejects a wrongly typed field", () => {
    const spec = copy(fullSpec);
    spec.resourceKinds.widgets.locators[0].path = 3;

    expect(messages(spec).length).toBeGreaterThan(0);
  });

  test("reports a problem when the spec is not an object", () => {
    expect(messages("not a spec").length).toBeGreaterThan(0);
    expect(messages(null).length).toBeGreaterThan(0);
  });

  test("reports a problem, not an exception, for values with no JSON form", () => {
    const circular: Record<string, unknown> = { specVersion: 1 };
    circular.self = circular;

    expect(validateProductSpec(() => 1)).toStrictEqual([
      { message: "The spec is not JSON", path: [], severity: "error" },
    ]);
    expect(validateProductSpec(circular)).toStrictEqual([
      { message: "The spec is not JSON", path: [], severity: "error" },
    ]);
    expect(validateProductSpec(BigInt(1))).toStrictEqual([
      { message: "The spec is not JSON", path: [], severity: "error" },
    ]);
  });

  describe("reports where each problem is", () => {
    /** Paths of the `error` problems found in a spec */
    function errorPaths(spec: unknown) {
      return validateProductSpec(spec)
        .filter((p) => p.severity === "error")
        .map((p) => p.path);
    }

    test("an unknown key, at the object that has it", () => {
      const spec = copy(minimalSpec);
      spec.targets.web.extends = "core";

      expect(errorPaths(spec)).toStrictEqual([["targets", "web"]]);
    });

    test("a wrong literal, at its field", () => {
      const spec = copy(minimalSpec);
      spec.specVersion = 2;

      expect(errorPaths(spec)).toStrictEqual([["specVersion"]]);
    });

    test("a wrongly typed value, at its field", () => {
      const spec = copy(minimalSpec);
      spec.targets.web.platform = 3;

      expect(errorPaths(spec)).toStrictEqual([["targets", "web", "platform"]]);
    });

    test("a value outside a union, at its field", () => {
      const spec = copy(fullSpec);
      spec.targets.web.behavior.unknownExpression = "stay";

      expect(errorPaths(spec)).toStrictEqual([
        ["targets", "web", "behavior", "unknownExpression"],
      ]);
    });

    test("a wrongly typed array item, at the array", () => {
      const spec = copy(fullSpec);
      spec.publishFunctions = ["publish", 3];

      expect(errorPaths(spec)).toStrictEqual([["publishFunctions"]]);
    });

    test("a problem inside an array item, with the item's index", () => {
      const spec = copy(fullSpec);
      spec.targets.web.externalStates.openWidget[0].outcomesFrom = "host";

      expect(errorPaths(spec)).toStrictEqual([
        ["targets", "web", "externalStates", "openWidget", 0, "outcomesFrom"],
      ]);
    });
  });

  test("adds the accepted values as info next to a union error", () => {
    const spec = copy(fullSpec);
    spec.targets.web.channels["example.channel"].evidence = "guessed";

    const problems = validateProductSpec(spec);

    expect(problems.map((p) => p.severity)).toStrictEqual(["error", "info"]);
    expect(problems[1].message).toContain("observed | declared");
    expect(problems[1].path).toStrictEqual(problems[0].path);
  });
});
