# @player-lang/product-spec

Types and schema for a Product Spec: a record of what each host of a product supports, so content can be checked against every host before it ships.

A product built on Player runs its content on several hosts, such as a web app and native apps. Each host registers its own EXTERNAL state handlers, pub/sub subscribers and so on. A Product Spec lists those per host (a **target**), and is published as JSON. Checkers read the JSON and report content that uses something a target doesn't support.

## Example

```ts
import { validateProductSpec, type ProductSpec } from "@player-lang/product-spec";

const spec: ProductSpec = {
  specVersion: 1,
  product: "example",
  targets: {
    web: {
      platform: "web",
      source: { host: "example-web-host", version: "3.5.0" },
      externalStates: { loadWidget: { evidence: "observed" } },
      channels: { "example.channel": {} },
    },
    ios: {
      platform: "ios",
      externalStates: { loadWidget: {} },
      closed: ["externalStates"],
    },
  },
};

validateProductSpec(spec); // []
```

## What's in the package

The types are split by what they describe. Each folder has a `types.ts`; read only the folders you need.

| Folder | Types | What it describes |
|---|---|---|
| `core` | `Entry`, `Evidence`, `XLRTypeNode`, `TargetSource` | Building blocks the other folders use |
| `external-states` | `ExternalStateEntry` | One EXTERNAL state ref a host handles |
| `channels` | `ChannelEntry` | One pub/sub channel a host subscribes to |
| `resources` | `ResourceKind`, `Locator`, `ResourceEntry` | Named resources, such as widgets: where their names appear in content and what each one takes |
| `spec` | `Target`, `ProductSpec` | A host's lists, and the spec that holds every target |

| Export | What it is |
|---|---|
| The types above | TypeScript types of the format |
| `PRODUCT_SPEC_FORMAT_VERSION` | Version of the format, written as `specVersion` in every spec (`1`) |
| `productSpecXLRs` | The schema (`src/xlr/schema.json`): the rules a spec must follow, as XLR types. `ProductSpec` is the root type |
| `validateProductSpec(spec)` | Checks a whole spec against the schema |
| `validateTarget(target)` | Checks one target, such as a probe's output before it goes into a spec |

### `core`

Every listed name is an `Entry`. Its only field is `evidence`: `observed` when a probe read it from the running host, `declared` when a person wrote it. A missing value means `declared`.

`XLRTypeNode` is a type in XLR form, as `player xlr compile` writes it for a TypeScript type. A spec uses it for the shape of a `param`: write the shape as a TypeScript interface, compile it, and put the result in the spec.

### `external-states`

`externalStates` maps each EXTERNAL state ref to one `ExternalStateEntry`. `param` is the shape the state's `param` must have:

```json
"externalStates": {
  "jumpTo": {
    "param": { "type": "object", "properties": { "topic": { "required": true, "node": { "type": "string" } } } }
  }
}
```

### `channels`

`channels` maps each pub/sub channel to a `ChannelEntry`. A subscriber to `a.b` also gets `a.b.c`, and the channel `*` gets every event. `publishFunctions` on the spec names the expression functions that publish; their first argument is the channel.

### `resources`

A resource kind is a product-specific kind of named resource, such as widgets. The spec defines each kind once in `resourceKinds`:

- `locators`: where names of this kind appear in content. An asset (`{ "asset": "widget", "path": "metaData.name" }`), an EXTERNAL state (`{ "external": "loadWidget", "path": "param.name" }`; `external: "*"` with `path: "ref"` when the ref itself is the name), or an expression argument (`{ "expression": "showWidget", "arg": 0 }`). An asset or EXTERNAL locator can add `paramPath`, the object that is checked against the resource's `param` (`"metaData"`, `"param"`). Names found by a locator without one are not checked against a `param`.
- `param`: the shape every resource of the kind takes.

Each target lists the resources it supports in `resources`, by kind and then by name. A resource can have its own `param` in place of the kind's. Write it in TypeScript as an interface that extends the kind's type, so it keeps the shared fields and can narrow them or change their default:

```ts
interface WidgetParam {
  name: string;
  data?: object;
}

interface TeamWidgetParam extends WidgetParam {
  name: "team/widget";
  data: {
    screenName: string;
    /** @default "small" */
    size?: string;
  };
}
```

The XLR converter merges the base fields into `TeamWidgetParam`, with its own fields taking priority. `@default` is kept as text on the field; validation doesn't fill it in.

### `spec`

A target lists what one host supports:

| Field | Meaning |
|---|---|
| `platform` | `web`, `ios`, `android`, ... |
| `source` | Host and host version the lists were read from |
| `externalStates` | EXTERNAL state refs the host handles |
| `channels` | Pub/sub channels the host subscribes to |
| `resources` | Named resources the host supports, by kind |
| `closed` | Kinds whose list is complete. A name missing from a complete list is a real gap; a name missing from any other list may still work |

A spec has product-level settings and one target per key:

| Field | Meaning |
|---|---|
| `specVersion` | Format version, `1` |
| `product` | Product the spec describes |
| `version` | Version of the spec, set when it's built |
| `publishFunctions` | Expression functions that publish to a pub/sub channel |
| `resourceKinds` | The product's resource kinds |
| `targets` | The targets, keyed by target ID |

## Validation

Both functions return the problems found, each with a message, the path to the field and a severity. Only `error` problems make a value invalid. An `info` problem adds detail to the error at the same path, such as the values a field accepts:

```ts
validateProductSpec({ ...spec, targets: { web: { platform: "web", extends: "core" } } });
// [{ message: 'Unexpected properties on "Target": extends', path: ["targets", "web"], severity: "error" }]

validateTarget({ platform: "web", channels: { a: { evidence: "guessed" } } });
// [
//   { message: "Does not match any of the expected types for type: 'Evidence'", path: ["channels", "a", "evidence"], severity: "error" },
//   { message: "Got: guessed and expected: observed | declared", path: ["channels", "a", "evidence"], severity: "info" },
// ]
```

`validateProductSpec` also checks that every resource kind a target uses is defined in `resourceKinds`: each key of `resources`, and each value of `closed` other than `externalStates` and `channels`. A typo such as `closed: ["widgts"]` would otherwise pass, and a checker would treat the widget list as open. `validateTarget` can't check this, since only the spec has `resourceKinds`.

Values are checked in their JSON form. A value with no JSON form (a function, a circular object) gives one error, `The spec is not JSON` or `The target is not JSON`.

A `param` is checked only for being an XLR node (an object with a `type`). Whether it's a correct XLR type is up to the tool that compiled it.

## Changing the types

Each folder's `src/<folder>/types.ts` is the source. The schema in `src/xlr/schema.json` is compiled from all of them with the XLR converter, and a test fails when the two differ. After changing the types, regenerate the schema, then run the tests again (the validation tests read the committed schema):

```bash
npx vitest run common/product-spec -u
npx vitest run common/product-spec
```

Keep the types XLR-compatible:

- Object types and string-literal unions. No tuples, no `Partial<Record<...>>`.
- Import another folder's types with `import type` at the top of the file. An inline `import("...")` type fails to compile.
- A file that only re-exports (`export * from`) compiles to no types, so each folder keeps its types in its own `types.ts`.
- A new folder is picked up by the schema test when it has a `types.ts`. Also add `export * from "./<folder>/types";` to `src/index.ts`; a test fails until you do.
