import { describe, expect, test } from "vitest";
import {
  PRODUCT_SPEC_FORMAT_VERSION,
  validateProductSpec,
  validateTarget,
} from "..";
import { fullSpec, minimalSpec } from "./__fixtures__/specs";

/** Deep copy of a fixture that a test can change */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function copy<T>(value: T): any {
  return JSON.parse(JSON.stringify(value));
}

/** The messages of the `error` problems found in a spec */
function errors(spec: unknown): Array<string> {
  return validateProductSpec(spec)
    .filter((p) => p.severity === "error")
    .map((p) => p.message);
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

    expect(errors(spec).length).toBeGreaterThan(0);
  });

  test("rejects a spec without the format version", () => {
    const spec = copy(minimalSpec);
    delete spec.specVersion;

    expect(errors(spec).join("\n")).toContain("specVersion");
  });

  test("rejects a spec without targets", () => {
    const spec = copy(minimalSpec);
    delete spec.targets;

    expect(errors(spec).join("\n")).toContain("targets");
  });

  test("rejects a target without a platform", () => {
    const spec = copy(minimalSpec);
    delete spec.targets.web.platform;

    expect(errors(spec).join("\n")).toContain("platform");
  });

  test("rejects an unknown key on a target", () => {
    const spec = copy(minimalSpec);
    spec.targets.web.extends = "core";

    expect(errors(spec).join("\n")).toContain("extends");
  });

  test("rejects an unknown evidence value", () => {
    const spec = copy(fullSpec);
    spec.targets.web.channels["example.channel"].evidence = "guessed";

    expect(errors(spec).length).toBeGreaterThan(0);
  });

  test("rejects a source without a version", () => {
    const spec = copy(fullSpec);
    delete spec.targets.web.source.version;

    expect(errors(spec).join("\n")).toContain("version");
  });

  describe("EXTERNAL states", () => {
    test("rejects a list of handlers: each ref has one entry", () => {
      const spec = copy(minimalSpec);
      spec.targets.web.externalStates = { loadWidget: [{}] };

      expect(errors(spec)).toStrictEqual([
        'Expected an object but got an "array"',
      ]);
    });

    test("rejects a param given as a type name, not as the type", () => {
      const spec = copy(fullSpec);
      spec.targets.web.externalStates.jumpTo.param = "JumpToParam";

      expect(errors(spec)).toStrictEqual([
        'Expected an object but got an "string"',
      ]);
    });

    test("rejects a param that is not an XLR node", () => {
      const spec = copy(fullSpec);
      spec.targets.web.externalStates.jumpTo.param = { properties: {} };

      expect(errors(spec).join("\n")).toContain('Property "type" missing');
    });
  });

  describe("resource kinds", () => {
    test("rejects a kind without locators", () => {
      const spec = copy(fullSpec);
      delete spec.resourceKinds.widgets.locators;

      expect(errors(spec).join("\n")).toContain("locators");
    });

    test("rejects an asset locator without a path, listing the locator kinds", () => {
      const spec = copy(fullSpec);
      spec.resourceKinds.widgets.locators[0] = { asset: "widget" };

      expect(
        validateProductSpec(spec).map((p) => [p.severity, p.message]),
      ).toStrictEqual([
        [
          "error",
          "Does not match any of the expected types for type: 'Locator'",
        ],
        [
          "info",
          "Expected: AssetLocator | ExternalLocator | ExpressionLocator",
        ],
      ]);
    });

    test("rejects a paramPath on an expression locator", () => {
      const spec = copy(fullSpec);
      spec.resourceKinds.widgets.locators[3].paramPath = "args";

      expect(errors(spec).length).toBeGreaterThan(0);
    });

    test("rejects a wrongly typed paramPath", () => {
      const spec = copy(fullSpec);
      spec.resourceKinds.widgets.locators[0].paramPath = ["metaData"];

      expect(errors(spec).length).toBeGreaterThan(0);
    });

    test("rejects a locator that mixes kinds", () => {
      const spec = copy(fullSpec);
      spec.resourceKinds.widgets.locators[0] = { asset: "widget", arg: 0 };

      expect(errors(spec).length).toBeGreaterThan(0);
    });

    test("rejects a wrongly typed locator path", () => {
      const spec = copy(fullSpec);
      spec.resourceKinds.widgets.locators[0].path = 3;

      expect(errors(spec).length).toBeGreaterThan(0);
    });

    test("rejects a resource param given as a type name", () => {
      const spec = copy(fullSpec);
      spec.targets.web.resources.widgets["team/widget"].param = "TeamWidget";

      expect(errors(spec).length).toBeGreaterThan(0);
    });

    test("rejects resources of a kind resourceKinds doesn't define", () => {
      const spec = copy(fullSpec);
      spec.targets.ios.resources = { widgts: { "team/widget": {} } };

      expect(validateProductSpec(spec)).toStrictEqual([
        {
          message: 'Resource kind "widgts" is not defined in resourceKinds',
          path: ["targets", "ios", "resources", "widgts"],
          severity: "error",
        },
      ]);
    });

    test("rejects a closed kind that is not a list the target can have", () => {
      const spec = copy(fullSpec);
      spec.targets.ios.closed = ["externalStates", "channels", "widgts"];

      expect(validateProductSpec(spec)).toStrictEqual([
        {
          message:
            'Closed kind "widgts" is not externalStates, channels or a kind defined in resourceKinds',
          path: ["targets", "ios", "closed", 2],
          severity: "error",
        },
      ]);
    });

    test("rejects resource kinds in a spec without resourceKinds", () => {
      const spec = copy(minimalSpec);
      spec.targets.web.resources = { widgets: {} };
      spec.targets.web.closed = ["widgets"];

      expect(errors(spec)).toHaveLength(2);
    });
  });

  test.each([
    ["behavior", { unknownExpression: "fail-flow" }],
    ["versions", { scheme: "semver" }],
    ["plugins", [{ manifest: "@example/core-plugin@1.0.0" }]],
  ])(
    "rejects the target field %s, which the format doesn't have",
    (key, value) => {
      const spec = copy(minimalSpec);
      spec.targets.web[key] = value;

      expect(errors(spec).join("\n")).toContain(key);
    },
  );

  test("reports a problem when the spec is not an object", () => {
    expect(errors("not a spec").length).toBeGreaterThan(0);
    expect(errors(null).length).toBeGreaterThan(0);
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
      spec.targets.web.channels["example.channel"].evidence = "guessed";

      expect(errorPaths(spec)).toStrictEqual([
        ["targets", "web", "channels", "example.channel", "evidence"],
      ]);
    });

    test("a wrongly typed array item, at the array", () => {
      const spec = copy(fullSpec);
      spec.publishFunctions = ["publish", 3];

      expect(errorPaths(spec)).toStrictEqual([["publishFunctions"]]);
    });

    test("a problem inside an entry, under its name", () => {
      const spec = copy(fullSpec);
      spec.targets.web.externalStates.jumpTo.param = "JumpToParam";

      expect(errorPaths(spec)).toStrictEqual([
        ["targets", "web", "externalStates", "jumpTo", "param"],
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

describe("validateTarget", () => {
  test("accepts each target of a valid spec", () => {
    Object.values(fullSpec.targets).forEach((target) => {
      expect(validateTarget(target)).toStrictEqual([]);
    });
  });

  test("rejects a target without a platform", () => {
    const target = copy(fullSpec.targets.ios);
    delete target.platform;

    expect(
      validateTarget(target)
        .map((p) => p.message)
        .join("\n"),
    ).toContain("platform");
  });

  test("reports paths from the target, not from a spec", () => {
    const target = copy(fullSpec.targets.web);
    target.channels["example.channel"].evidence = "guessed";

    expect(
      validateTarget(target)
        .filter((p) => p.severity === "error")
        .map((p) => p.path),
    ).toStrictEqual([["channels", "example.channel", "evidence"]]);
  });

  test("reports a problem, not an exception, for values with no JSON form", () => {
    expect(validateTarget(() => 1)).toStrictEqual([
      { message: "The target is not JSON", path: [], severity: "error" },
    ]);
  });
});
