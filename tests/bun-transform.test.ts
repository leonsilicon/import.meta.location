import { describe, expect, test } from "vite-plus/test";
import { transform } from "../src/bun/transform.ts";

describe("bun transform", () => {
  test("rewrites real import.meta.location occurrences", () => {
    const code = transform(
      ["const first = import.meta.location;", "const second = import.meta.location.file;"].join(
        "\n",
      ),
      { filename: "entry.ts" },
    );

    expect(code).toContain('const first = ({ line: 1, col: 15, file: "entry.ts" });');
    expect(code).toContain('const second = ({ line: 2, col: 16, file: "entry.ts" }).file;');
  });

  test("does not rewrite strings or comments", () => {
    const source = [
      'const text = "import.meta.location";',
      "// import.meta.location",
      "const here = import.meta.location;",
    ].join("\n");

    const code = transform(source, { filename: "entry.ts" });

    expect(code).toContain('"import.meta.location"');
    expect(code).toContain("// import.meta.location");
    expect(code).toContain('const here = ({ line: 3, col: 14, file: "entry.ts" });');
  });
});
