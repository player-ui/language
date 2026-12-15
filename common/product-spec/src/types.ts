/**
 * Types of a Product Spec: what each host (target) of a product built on Player supports.
 *
 * A spec is authored per product and published as JSON. Checkers read the JSON and report
 * content that uses something a target doesn't support.
 *
 * These types are compiled to XLR (`src/xlr`), which is the schema used to validate a spec.
 * Keep them XLR-compatible: object types, string-literal unions, no tuples, no `Partial<Record<...>>`.
 */

/** How an entry is known: `observed` was read from the running host by a probe, `declared` was written by a person */
export type Evidence = "observed" | "declared";

/** One supported name, such as an expression, an EXTERNAL state ref or a pub/sub channel */
export interface Entry {
  /** How the entry is known. Treat a missing value as `declared` */
  evidence?: Evidence;

  /** First host version that supports the name, in the target's version scheme */
  since?: string;

  /** First host version that no longer supports the name, in the target's version scheme */
  until?: string;

  /** Other names the host registers for the same thing, for example a lowercase copy */
  aliases?: Array<string>;

  /** Name of a host feature flag. The entry is supported only when that flag is on */
  when?: string;
}

/** What a host does at runtime when content uses a name it doesn't support */
export type Behavior =
  | "fail-flow"
  | "error-transition-else-fail"
  | "resolve-error"
  | "no-transition"
  | "drop"
  | "warn-and-continue"
  | "fallback";

/** A Player plugin manifest whose capabilities (assets, views, expressions) a target supports */
export interface PluginReference {
  /** Manifest to read, as `<package>@<version>` */
  manifest: string;

  /** Only these capability names from the manifest are supported */
  only?: Array<string>;

  /** These capability names from the manifest are not supported */
  exclude?: Array<string>;

  /** Name of a host feature flag. The plugin is present only when that flag is on */
  when?: string;
}

/** One handler a host registers for an EXTERNAL state ref */
export interface ExternalStateEntry extends Entry {
  /** Extra properties the state must have for this handler to match, as in Player's partial matching */
  match?: Record<string, unknown>;

  /** Name of the XLR type the state's `param` must match */
  param?: string;

  /** Transitions the handler can take */
  outcomes?: Array<string>;

  /** `handler`: the handler picks the transition at runtime, and `outcomes` are only its defaults */
  outcomesFrom?: "handler";
}

/** A named resource that a resource kind locates in content, such as a widget */
export interface ResourceEntry extends Entry {
  /** Facts about the resource that its resource kind defines, such as the modes a widget supports */
  attrs?: Record<string, unknown>;
}

/** Version scheme of a target and the versions that are still in use */
export interface TargetVersions {
  /** `semver`: `27.1.0`. `build`: a build number. `rolling`: no app version (continuous deploys) */
  scheme: "semver" | "build" | "rolling";

  /** Oldest version still in use */
  minSupported?: string;

  /** Newest released version */
  current?: string;
}

/** Player and plugin bundle versions that a range of host versions runs */
export interface Runtime {
  /** Host versions this applies to, as a range in the target's version scheme. `*` for every version */
  appVersions: string;

  /** Player version */
  player: string;

  /** Plugin bundle versions, keyed by bundle name */
  bundles?: Record<string, string>;
}

/** Which host build the target's lists were read from */
export interface TargetSource {
  /** Name of the host, such as its repo or app */
  host: string;

  /** Host version the lists were read from */
  version: string;
}

/** What a host's beacon plugin accepts */
export interface Beacons {
  /** Name of the XLR type a beacon payload must match */
  contract?: string;

  /** Payload fields that reach the analytics backend */
  keptFields?: Array<string>;
}

/** What a host does with names it doesn't support, per kind */
export interface TargetBehavior {
  /** An expression function the target doesn't register */
  unknownExpression?: Behavior;

  /** An EXTERNAL state ref the target has no handler for */
  unknownExternalRef?: Behavior;

  /** An asset or view type the target doesn't register */
  unknownAsset?: Behavior;

  /** A pub/sub channel nothing on the target subscribes to */
  unknownChannel?: Behavior;

  /** A resource the target doesn't list, keyed by resource kind */
  unknownResource?: Record<string, Behavior>;
}

/** One Player setup that runs content, such as an app or a web host */
export interface Target {
  /** Platform the target runs on, for example `web`, `ios` or `android` */
  platform: string;

  /** Identifier the runtime uses for this app, if any */
  appOffering?: string;

  /** Which host build the lists were read from */
  source?: TargetSource;

  /** Version scheme and the versions still in use */
  versions?: TargetVersions;

  /** Player and plugin bundle versions per range of host versions */
  runtimes?: Array<Runtime>;

  /** Plugin manifests whose capabilities the target supports */
  plugins?: Array<PluginReference>;

  /** Asset types the host registers outside the listed manifests */
  assets?: Record<string, Entry>;

  /** View types the host registers outside the listed manifests */
  views?: Record<string, Entry>;

  /** Expression functions the host registers outside the listed manifests */
  expressions?: Record<string, Entry>;

  /** EXTERNAL state refs the host handles, each with its handlers */
  externalStates?: Record<string, Array<ExternalStateEntry>>;

  /**
   * Pub/sub channels the host subscribes to. A subscriber to `a.b` also gets `a.b.c`.
   * The key `*` means something subscribes to every channel.
   */
  channels?: Record<string, Entry>;

  /** Named resources, keyed by resource kind and then by name */
  resources?: Record<string, Record<string, ResourceEntry>>;

  /** What the host's beacon plugin accepts */
  beacons?: Beacons;

  /** What the host does with names it doesn't support */
  behavior?: TargetBehavior;

  /**
   * Kinds whose list is complete for this target: `assets`, `views`, `expressions`,
   * `externalStates`, `channels`, or a resource kind such as `widgets`.
   * A name missing from a complete list is a real gap; a name missing from any other list may still work.
   */
  closed?: Array<string>;
}

/** A condition in content whose value is known per target */
export interface Guard {
  /** Binding or context path the condition reads */
  binding: string;

  /** Value of the binding on each target, keyed by target ID */
  values: Record<string, boolean | string | null>;
}

/** Where a resource kind's names appear in content */
export interface Locator {
  /** Asset type that holds the name */
  asset?: string;

  /** EXTERNAL state ref whose state holds the name */
  external?: string;

  /** Expression function whose argument is the name */
  expression?: string;

  /** Path to the name inside the asset or state. With several paths, the first that exists is used */
  path?: string | Array<string>;

  /** Index of the expression argument that is the name */
  arg?: number;

  /** Mode recorded for names found here, such as `inline` or `external` */
  mode?: string;
}

/** A product-specific kind of named resource, such as widgets */
export interface ResourceKind {
  /** Where names of this kind appear in content */
  locators: Array<Locator>;
}

/** Severity a finding is reported with */
export type Severity = "error" | "warning" | "info";

/** How the product wants findings reported */
export interface Policy {
  /** Severity per finding code, overriding the default */
  severity?: Record<string, Severity>;
}

/** What each target of a product supports */
export interface ProductSpec {
  /** Version of this format */
  specVersion: 1;

  /** Product the spec describes */
  product: string;

  /** Version of this spec, set when it's built */
  version?: string;

  /** Expression functions that publish to a pub/sub channel. Their first argument is the channel */
  publishFunctions?: Array<string>;

  /** Conditions in content whose value is known per target */
  guards?: Record<string, Guard>;

  /** Product-specific kinds of named resources, such as widgets */
  resourceKinds?: Record<string, ResourceKind>;

  /** How findings are reported */
  policy?: Policy;

  /** Targets, keyed by target ID */
  targets: Record<string, Target>;
}
