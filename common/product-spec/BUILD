load("@npm//:defs.bzl", "npm_link_all_packages")
load("@rules_player//javascript:defs.bzl", "js_pipeline")
load("//helpers:defs.bzl", "tsup_config", "vitest_config", "COMMON_TEST_DEPS")

npm_link_all_packages(name = "node_modules")

tsup_config(name = "tsup_config")

vitest_config(name = "vitest_config")

js_pipeline(
    package_name = "@player-lang/product-spec",
    test_deps = [
        "//:node_modules/@xlr-lib/xlr-converters",
        "//:node_modules/typescript",
    ] + COMMON_TEST_DEPS,
    deps = [
        "//:node_modules/@xlr-lib/xlr",
        "//:node_modules/@xlr-lib/xlr-sdk",
        "//:node_modules/jsonc-parser",
    ],
)
