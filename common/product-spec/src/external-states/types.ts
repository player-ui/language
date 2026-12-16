import type { Entry, XLRTypeNode } from "../core/types";

/** What a host does for one EXTERNAL state ref */
export interface ExternalStateEntry extends Entry {
  /** Shape the state's `param` must have. Without it, any `param` is accepted */
  param?: XLRTypeNode;
}
