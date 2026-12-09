load("@npm//:defs.bzl", "npm_link_all_packages")
load("@rules_player//javascript:defs.bzl", "js_pipeline")
load("//helpers:defs.bzl", "tsup_config", "vitest_config", "COMMON_TEST_DEPS")

npm_link_all_packages(name = "node_modules")

tsup_config(name = "tsup_config")

vitest_config(name = "vitest_config")

js_pipeline(
    package_name = "@player-lang/metrics-output-plugin",
    test_deps = [
        ":node_modules/@player-lang/static-xlrs",
        ":node_modules/@player-lang/complexity-check-plugin",

    ] + COMMON_TEST_DEPS,
    deps = [
        ":node_modules/@player-lang/json-language-service",
        "//:node_modules/jsonc-parser",
        "//:node_modules/typescript-template-language-service-decorator",
        "//:node_modules/vscode-languageserver-types",
        "//:node_modules/vscode-languageserver-textdocument",
        "//:node_modules/typescript",
        "//:node_modules/ts-deepmerge",
    ],
    peer_deps = [
        "//:node_modules/@player-ui/player"
    ]
)
