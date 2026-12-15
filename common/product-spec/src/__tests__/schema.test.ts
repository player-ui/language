import path from "path";
import ts from "typescript";
import { describe, expect, test } from "vitest";
import { TsConverter } from "@xlr-lib/xlr-converters";
import { productSpecXLRs } from "..";

/** Compiles `src/types.ts` to XLR, the same way `player xlr compile -m types` does */
function compileTypes() {
  const file = path.join(__dirname, "..", "types.ts");
  const program = ts.createProgram([file], { strict: true });
  const converter = new TsConverter(program.getTypeChecker());
  const sourceFile = program.getSourceFile(file);

  if (!sourceFile) {
    throw new Error(`Can't read ${file}`);
  }

  // A named type's `source` is the absolute path of the file on the machine that compiled it, so
  // it's dropped. The `Target.source` property is an object, so it stays
  return JSON.parse(
    JSON.stringify(converter.convertSourceFile(sourceFile).data.types),
    (key, value) =>
      key === "source" && typeof value === "string" ? undefined : value,
  );
}

describe("schema", () => {
  test("the committed XLR matches src/types.ts (run vitest -u after changing the types)", async () => {
    await expect(
      `${JSON.stringify(compileTypes(), undefined, 2)}\n`,
    ).toMatchFileSnapshot(path.join("..", "xlr", "product-spec.json"));
  });

  test("the schema exports every type of the format", () => {
    expect(productSpecXLRs.map((t) => t.name).sort()).toStrictEqual(
      [
        "Beacons",
        "Behavior",
        "Entry",
        "Evidence",
        "ExternalStateEntry",
        "Guard",
        "Locator",
        "Policy",
        "PluginReference",
        "ProductSpec",
        "ResourceEntry",
        "ResourceKind",
        "Runtime",
        "Severity",
        "Target",
        "TargetBehavior",
        "TargetSource",
        "TargetVersions",
      ].sort(),
    );
  });

  test("the schema is self-contained: the converter inlines every type it refers to", () => {
    expect(JSON.stringify(productSpecXLRs)).not.toContain('"type":"ref"');
  });
});
