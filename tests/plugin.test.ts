import { transformSync } from "@babel/core";
import { describe, expect, test } from "vite-plus/test";
import plugin from "../src/plugin/index.ts";

const transform = (source: string): string => {
  const result = transformSync(source, {
    filename: "sample.ts",
    configFile: false,
    babelrc: false,
    parserOpts: {
      sourceType: "module",
      plugins: ["typescript"],
    },
    plugins: [[plugin, { filename: "sample.ts" }]],
  });
  return result?.code ?? "";
};

describe("babel plugin", () => {
  test("rewrites import.meta.location to a source location object", () => {
    const code = transform(`
			const here = import.meta.location;
		`);

    expect(code).toContain("line: 2");
    expect(code).toContain("col: 17");
    expect(code).toContain('file: "sample.ts"');
    expect(code).not.toContain("import.meta.location");
  });

  test("supports property access on the transformed object", () => {
    const code = transform(`
			const file = import.meta.location.file;
		`);

    expect(code).toContain('file: "sample.ts"');
    expect(code).toContain(".file");
  });
});
