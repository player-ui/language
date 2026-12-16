import type { Entry, XLRTypeNode } from "../core/types";

/** Names held by an asset, such as the `metaData.name` of a `widget` asset */
export interface AssetLocator {
  /** Asset type that holds the name */
  asset: string;

  /** Path to the name inside the asset. With several paths, the first that exists is used */
  path: string | Array<string>;

  /**
   * Path to the object inside the asset that is checked against the resource's `param`, such as
   * `metaData`. Without it, names found here are not checked against a `param`
   */
  paramPath?: string;
}

/** Names held by an EXTERNAL state, such as its `param.name`, or its `ref` itself */
export interface ExternalLocator {
  /** EXTERNAL state ref whose states hold the name. `*` for every EXTERNAL state */
  external: string;

  /** Path to the name inside the state, such as `param.name` or `ref`. With several paths, the first that exists is used */
  path: string | Array<string>;

  /**
   * Path to the object inside the state that is checked against the resource's `param`, such as
   * `param`. Without it, names found here are not checked against a `param`
   */
  paramPath?: string;
}

/** Names passed to an expression function. They are not checked against a `param` */
export interface ExpressionLocator {
  /** Expression function that takes the name */
  expression: string;

  /** Index of the argument that is the name */
  arg: number;
}

/** Where a resource kind's names appear in content */
export type Locator = AssetLocator | ExternalLocator | ExpressionLocator;

/** A product-specific kind of named resource, such as widgets */
export interface ResourceKind {
  /** Where names of this kind appear in content */
  locators: Array<Locator>;

  /**
   * Shape every resource of this kind takes, checked against the object at a locator's
   * `paramPath`. A resource with its own `param` uses that instead
   */
  param?: XLRTypeNode;
}

/** One named resource a host supports, such as one widget */
export interface ResourceEntry extends Entry {
  /**
   * Shape this resource takes, in place of its kind's `param`. Write it in TypeScript as an
   * interface that extends the kind's type, so it keeps the shared fields and can narrow them
   * or change their `@default`
   */
  param?: XLRTypeNode;
}
