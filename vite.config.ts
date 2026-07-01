import { defineConfig } from "vite-plus";

export default defineConfig({
  staged: {
    "*": "vp check --fix",
  },
  pack: [
    {
      entry: { "plugin/index": "src/plugin/index.ts" },
      format: ["esm", "cjs"],
      platform: "node",
      dts: true,
      clean: true,
    },
    {
      entry: {
        "bun/index": "src/bun/index.ts",
        "bun/preload": "src/bun/preload.ts",
      },
      format: ["esm"],
      platform: "node",
      dts: true,
    },
  ],
  lint: {
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
  fmt: {},
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
