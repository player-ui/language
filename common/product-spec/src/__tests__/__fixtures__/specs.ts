import type { ProductSpec, XLRTypeNode } from "../..";

/** The smallest spec the schema accepts */
export const minimalSpec: ProductSpec = {
  specVersion: 1,
  product: "example",
  targets: {
    web: { platform: "web" },
  },
};

/** XLR, trimmed, for what every widget takes: `interface WidgetParam { name: string; data?: object }` */
export const widgetParam: XLRTypeNode = {
  type: "object",
  properties: {
    name: { required: true, node: { type: "string" } },
    data: { required: false, node: { type: "object", properties: {} } },
  },
  additionalProperties: false,
};

/**
 * XLR, trimmed, for one widget's own shape: an interface that extends `WidgetParam`, with
 * `name` narrowed to the widget's name and `data` required, with its own props and a default
 */
export const teamWidgetParam: XLRTypeNode = {
  type: "object",
  properties: {
    name: { required: true, node: { type: "string", const: "team/widget" } },
    data: {
      required: true,
      node: {
        type: "object",
        properties: {
          screenName: { required: true, node: { type: "string" } },
          size: {
            required: false,
            node: { type: "string", default: '"small"' },
          },
        },
        additionalProperties: false,
      },
    },
  },
  additionalProperties: false,
};

/** A spec that sets every field, with two targets */
export const fullSpec: ProductSpec = {
  specVersion: 1,
  product: "example",
  version: "2026.12.0",
  publishFunctions: ["publish", "publishEvent"],
  resourceKinds: {
    widgets: {
      locators: [
        { asset: "widget", path: "metaData.name", paramPath: "metaData" },
        { external: "loadWidget", path: "param.name", paramPath: "param" },
        { external: "*", path: "ref" },
        { expression: "showWidget", arg: 0 },
      ],
      param: widgetParam,
    },
  },
  targets: {
    web: {
      platform: "web",
      source: { host: "example-web-host", version: "3.5.0" },
      externalStates: {
        loadWidget: { evidence: "observed", param: widgetParam },
        jumpTo: {
          evidence: "declared",
          param: {
            type: "object",
            properties: { topic: { required: true, node: { type: "string" } } },
          },
        },
      },
      channels: {
        "example.channel": { evidence: "observed" },
        "*": {},
      },
      resources: {
        widgets: {
          "team/widget": { evidence: "observed", param: teamWidgetParam },
          "team/other-widget": {},
        },
      },
      closed: ["widgets"],
    },
    ios: {
      platform: "ios",
      source: { host: "example-ios-app", version: "27.1" },
      externalStates: { loadWidget: {} },
      channels: { OPEN_WIDGET: {} },
      closed: ["externalStates"],
    },
  },
};
