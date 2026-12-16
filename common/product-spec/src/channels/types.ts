import type { Entry } from "../core/types";

/**
 * A pub/sub channel something on the host subscribes to.
 * A subscriber to `a.b` also gets `a.b.c`, and the channel `*` gets every event.
 * It has no fields beyond `Entry` yet; it is its own named type so the schema and
 * the docs have a place for channel fields
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface ChannelEntry extends Entry {}
