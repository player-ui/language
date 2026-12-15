import type { ProductSpec } from "../..";

/** The smallest spec the schema accepts */
export const minimalSpec: ProductSpec = {
  specVersion: 1,
  product: "example",
  targets: {
    web: { platform: "web" },
  },
};

/** A spec that sets every field, with two targets */
export const fullSpec: ProductSpec = {
  specVersion: 1,
  product: "example",
  version: "2026.12.0",
  publishFunctions: ["publish", "publishEvent"],
  guards: {
    isNative: {
      binding: "flags.isNative",
      values: { web: false, ios: true },
    },
  },
  resourceKinds: {
    widgets: {
      locators: [
        { asset: "widget", path: "metaData.name", mode: "inline" },
        {
          external: "openWidget",
          path: ["param.name", "param"],
          mode: "external",
        },
        { expression: "showWidget", arg: 0, mode: "expression" },
      ],
    },
  },
  policy: {
    severity: {
      "unknown-external-ref": "error",
      "channel-not-literal": "warning",
      "unknown-widget": "info",
    },
  },
  targets: {
    web: {
      platform: "web",
      appOffering: "example.web",
      source: { host: "example-web-host", version: "3.5.0" },
      versions: { scheme: "rolling" },
      runtimes: [
        {
          appVersions: "*",
          player: "1.4.0",
          bundles: { "example-core": "6.0.4" },
        },
      ],
      plugins: [
        { manifest: "@example/core-plugin@6.0.4" },
        {
          manifest: "@example/web-plugin@6.0.4",
          exclude: ["legacy-asset"],
          when: "web-plugin-flag",
        },
      ],
      assets: { "web-only-asset": { evidence: "observed" } },
      views: { "web-only-view": {} },
      expressions: { openHelp: { evidence: "declared", since: "3.0.0" } },
      externalStates: {
        openWidget: [
          {
            evidence: "observed",
            param: "OpenWidgetParam",
            outcomes: ["success", "back", "error"],
            outcomesFrom: "handler",
          },
        ],
        jumpTo: [
          { match: { kind: "page" }, outcomes: ["success"] },
          { match: { kind: "section" }, outcomes: ["success", "error"] },
        ],
      },
      channels: {
        "example.channel": { evidence: "observed" },
        "*": {},
      },
      resources: {
        widgets: {
          "team/widget": {
            evidence: "observed",
            attrs: { modes: ["inline", "external"] },
          },
        },
      },
      beacons: { contract: "ExampleBeacon", keptFields: ["action", "element"] },
      behavior: {
        unknownExpression: "fail-flow",
        unknownExternalRef: "error-transition-else-fail",
        unknownAsset: "drop",
        unknownChannel: "no-transition",
        unknownResource: { widgets: "resolve-error" },
      },
      closed: ["widgets"],
    },
    ios: {
      platform: "ios",
      source: { host: "example-ios-app", version: "27.1" },
      versions: { scheme: "semver", minSupported: "26.0", current: "27.1" },
      plugins: [{ manifest: "@example/core-plugin@6.0.0", only: ["text"] }],
      externalStates: {
        openWidget: [
          {
            aliases: ["openwidget"],
            until: "28.0",
            outcomesFrom: "handler",
          },
        ],
      },
      channels: { OPEN_WIDGET: { when: "native-widgets-flag" } },
      closed: ["externalStates"],
    },
    "ios-onboarding": {
      platform: "ios",
      externalStates: { startSession: [{}] },
    },
  },
};
