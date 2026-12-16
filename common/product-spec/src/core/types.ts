/**
 * Building blocks every part of a Product Spec uses.
 *
 * Every `types.ts` in this package is compiled to XLR (`src/xlr`), which is the schema used to
 * validate a spec. Keep the types XLR-compatible: object types, string-literal unions, no tuples,
 * no `Partial<Record<...>>`, and import other files' types with `import type` at the top.
 */

/** How an entry is known: `observed` was read from the running host by a probe, `declared` was written by a person */
export type Evidence = "observed" | "declared";

/** One supported name, such as an EXTERNAL state ref or a pub/sub channel */
export interface Entry {
  /** How the entry is known. Treat a missing value as `declared` */
  evidence?: Evidence;
}

/**
 * An XLR type, as `player xlr compile` writes it for a TypeScript type, such as
 * `{ "type": "object", "properties": { ... } }`. Used for the shape of a param
 */
export interface XLRTypeNode {
  /** Kind of XLR node, such as `object`, `string` or `or` */
  type: string;

  /** The rest of the XLR node */
  [key: string]: unknown;
}

/** Which host build a target's lists were read from */
export interface TargetSource {
  /** Name of the host, such as its repo or app */
  host: string;

  /** Host version the lists were read from */
  version: string;
}
