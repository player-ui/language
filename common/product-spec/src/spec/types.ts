import type { TargetSource } from "../core/types";
import type { ChannelEntry } from "../channels/types";
import type { ExternalStateEntry } from "../external-states/types";
import type { ResourceEntry, ResourceKind } from "../resources/types";

/** What one host supports, such as a web app or a native app */
export interface Target {
  /** Platform the target runs on, for example `web`, `ios` or `android` */
  platform: string;

  /** Which host build the lists were read from */
  source?: TargetSource;

  /** EXTERNAL state refs the host handles, keyed by ref */
  externalStates?: Record<string, ExternalStateEntry>;

  /** Pub/sub channels something on the host subscribes to, keyed by channel */
  channels?: Record<string, ChannelEntry>;

  /** Named resources the host supports, keyed by resource kind and then by name */
  resources?: Record<string, Record<string, ResourceEntry>>;

  /**
   * Kinds whose list is complete for this target: `externalStates`, `channels`, or a resource
   * kind such as `widgets`. A name missing from a complete list is a real gap; a name missing
   * from any other list may still work
   */
  closed?: Array<string>;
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

  /** Product-specific kinds of named resources, such as widgets, keyed by kind */
  resourceKinds?: Record<string, ResourceKind>;

  /** Targets, keyed by target ID */
  targets: Record<string, Target>;
}
