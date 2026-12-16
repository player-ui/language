import fs from "fs";
import path from "path";
import ts from "typescript";
import { describe, expect, test } from "vitest";
import { TsConverter } from "@xlr-lib/xlr-converters";
import { productSpecXLRs } from "..";

const srcDir = path.join(__dirname, "..");

/** Every `<folder>/types.ts` in `src`, in a fixed order */
function typeFiles(): Array<string> {
  return fs
    .readdirSync(srcDir, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        fs.existsSync(path.join(srcDir, entry.name, "types.ts")),
    )
    .map((entry) => path.join(srcDir, entry.name, "types.ts"))
    .sort();
}

/**
 * Compiles every folder's `types.ts` to XLR, the same way `player xlr compile -m types` does,
 * and joins the results. Each file is converted on its own: a file that only re-exports
 * (`export * from`) gives no types
 */
function compileTypes() {
  const files = typeFiles();
  const program = ts.createProgram(files, { strict: true });
  const converter = new TsConverter(program.getTypeChecker());

  const types = files.flatMap((file) => {
    const sourceFile = program.getSourceFile(file);

    if (!sourceFile) {
      throw new Error(`Can't read ${file}`);
    }

    return converter.convertSourceFile(sourceFile).data.types;
  });

  // A named type's `source` is the absolute path of the file on the machine that compiled it, so
  // it's dropped. The `Target.source` property is an object, so it stays
  return JSON.parse(JSON.stringify(types), (key, value) =>
    key === "source" && typeof value === "string" ? undefined : value,
  );
}

describe("schema", () => {
  test("the committed XLR matches the types (run vitest -u after changing them)", async () => {
    await expect(
      `${JSON.stringify(compileTypes(), undefined, 2)}\n`,
    ).toMatchFileSnapshot(path.join("..", "xlr", "schema.json"));
  });

  test("compiles one types.ts per folder", () => {
    expect(
      typeFiles().map((file) => path.relative(srcDir, file)),
    ).toStrictEqual([
      "channels/types.ts",
      "core/types.ts",
      "external-states/types.ts",
      "resources/types.ts",
      "spec/types.ts",
    ]);
  });

  test("index.ts exports every folder's types", () => {
    const index = fs.readFileSync(path.join(srcDir, "index.ts"), "utf8");

    typeFiles().forEach((file) => {
      const folder = path.basename(path.dirname(file));
      expect(index).toContain(`export * from "./${folder}/types";`);
    });
  });

  test("the schema exports every type of the format, once", () => {
    expect(productSpecXLRs.map((t) => t.name).sort()).toStrictEqual(
      [
        "AssetLocator",
        "ChannelEntry",
        "Entry",
        "Evidence",
        "ExpressionLocator",
        "ExternalLocator",
        "ExternalStateEntry",
        "Locator",
        "ProductSpec",
        "ResourceEntry",
        "ResourceKind",
        "Target",
        "TargetSource",
        "XLRTypeNode",
      ].sort(),
    );
  });

  test("the schema is self-contained: the converter inlines every type it refers to", () => {
    expect(JSON.stringify(productSpecXLRs)).not.toContain('"type":"ref"');
  });
});
