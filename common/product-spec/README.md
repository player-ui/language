# @player-lang/product-spec

Types and schema for a Product Spec: a record of what each host of a product supports, so content can be checked against every host before it ships.

A product built on Player runs its content on several hosts, such as a web app and native apps. Each host registers its own plugins, EXTERNAL state handlers, pub/sub subscribers and so on. A Product Spec lists those per host (a **target**), and is published as JSON. Checkers read the JSON and report content that uses something a target doesn't support.

This package holds:

| Export | What it is |
|---|---|
| `ProductSpec`, `Target`, `Entry`, ... | TypeScript types of the format |
| `PRODUCT_SPEC_FORMAT_VERSION` | Version of the format, written as `specVersion` in every spec (`1`) |
| `productSpecXLRs` | The schema, as XLR types. `ProductSpec` is the root type |
| `validateProductSpec(spec)` | Checks a value against the schema and returns the problems found |

## Example

```ts
import { validateProductSpec, type ProductSpec } from "@player-lang/product-spec";

const spec: ProductSpec = {
  specVersion: 1,
  product: "example",
  targets: {
    web: {
      platform: "web",
      externalStates: { openWidget: [{ evidence: "observed" }] },
      channels: { "example.channel": {} },
    },
    ios: {
      platform: "ios",
      externalStates: { openWidget: [{}] },
      closed: ["externalStates"],
    },
  },
};

validateProductSpec(spec); // []
```

`validateProductSpec` returns the problems found, each with a message, the path to the field and a severity. Only `error` problems make a spec invalid. An `info` problem adds detail to the error at the same path, such as the values a field accepts:

```ts
validateProductSpec({ ...spec, targets: { web: { platform: "web", extends: "core" } } });
// [{ message: 'Unexpected properties on "Target": extends', path: ["targets", "web"], severity: "error" }]

validateProductSpec({ ...spec, targets: { web: { platform: "web", channels: { a: { evidence: "guessed" } } } } });
// [
//   { message: "Does not match any of the expected types for type: 'Evidence'", path: ["targets", "web", "channels", "a", "evidence"], severity: "error" },
//   { message: "Got: guessed and expected: observed | declared", path: ["targets", "web", "channels", "a", "evidence"], severity: "info" },
// ]
```

The spec is checked in its JSON form. A value with no JSON form (a function, a circular object) gives one error, `The spec is not JSON`.

## The format

A spec has product-level settings and one entry per target, keyed by target ID.

| Field | Meaning |
|---|---|
| `specVersion` | Format version, `1` |
| `product` | Product the spec describes |
| `version` | Version of the spec, set when it's built |
| `publishFunctions` | Expression functions that publish to a pub/sub channel; their first argument is the channel |
| `guards` | Conditions in content whose value is known per target |
| `resourceKinds` | Product-specific kinds of named resources (for example widgets) and where their names appear in content |
| `policy` | Severity per finding code |
| `targets` | The targets |

A target lists what one host supports:

| Field | Meaning |
|---|---|
| `platform` | `web`, `ios`, `android`, ... |
| `source` | Host and host version the lists were read from |
| `versions`, `runtimes` | Version scheme and versions in use; Player and bundle versions per host version range |
| `plugins` | Plugin manifests whose assets, views and expressions the target supports, with `only` / `exclude` |
| `assets`, `views`, `expressions` | Names the host registers outside those manifests |
| `externalStates` | EXTERNAL state refs, each with its handlers (`match`, `param`, `outcomes`) |
| `channels` | Pub/sub channels something subscribes to. `a.b` also receives `a.b.c`; `*` receives everything |
| `resources` | Named resources per resource kind |
| `beacons` | Beacon payload contract and kept fields |
| `behavior` | What the host does with an unsupported name, per kind |
| `closed` | Kinds whose list is complete. A name missing from a complete list is a real gap; a name missing from any other list may still work |

Each listed name is an `Entry`: `evidence` (`observed` by a probe, or `declared` by a person), `since` / `until` host versions, `aliases`, and `when` (a host feature flag).

## Changing the types

`src/types.ts` is the source. The schema in `src/xlr/product-spec.json` is compiled from it with the XLR converter, and a test fails when the two differ. After changing the types, regenerate the schema:

```bash
npx vitest run common/product-spec -u
```

Keep the types XLR-compatible: object types, string-literal unions, no tuples, no `Partial<Record<...>>`.
