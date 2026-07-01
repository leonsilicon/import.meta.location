/**
 * Babel plugin: rewrites `import.meta.location` into an object literal with
 * the source location baked in at build time.
 *
 *   import.meta.location
 *
 * becomes:
 *
 *   ({ line: 12, col: 3, file: "entry.ts" })
 */
import { basename } from "node:path";
import type { NodePath, PluginObj, PluginPass } from "@babel/core";
import type * as BabelTypes from "@babel/types";

export type PluginOptions = {
  /** Override the filename baked into each object. Defaults to basename(state.filename). */
  filename?: string;
};

const NEEDLE = "import.meta.location";

type BabelApi = { types: typeof BabelTypes };

const resolveFilename = (state: PluginPass, override: string | undefined): string | undefined => {
  if (override !== undefined && override !== "") {
    return override;
  }
  const { filename } = state;
  if (filename === undefined || filename === "") {
    return;
  }
  return basename(filename);
};

const isImportMetaLocation = (node: BabelTypes.Node): boolean => {
  if (node.type !== "MemberExpression" && node.type !== "OptionalMemberExpression") {
    return false;
  }
  if (node.computed || node.property.type !== "Identifier" || node.property.name !== "location") {
    return false;
  }
  const obj = node.object;
  return obj.type === "MetaProperty" && obj.meta.name === "import" && obj.property.name === "meta";
};

const createLocationObject = (
  t: typeof BabelTypes,
  filename: string,
  line: number,
  column: number,
): BabelTypes.ObjectExpression =>
  t.objectExpression([
    t.objectProperty(t.identifier("line"), t.numericLiteral(line)),
    t.objectProperty(t.identifier("col"), t.numericLiteral(column)),
    t.objectProperty(t.identifier("file"), t.stringLiteral(filename)),
  ]);

const plugin = ({ types: t }: BabelApi): PluginObj<PluginPass> => ({
  name: "transform-import-meta-location",

  visitor: {
    Program(programPath, state): void {
      const source = state.file.code;
      if (typeof source !== "string" || !source.includes(NEEDLE)) {
        return;
      }

      const options = (state.opts as PluginOptions | undefined) ?? {};
      const filename = resolveFilename(state, options.filename);
      if (filename === undefined) {
        return;
      }

      const rewrite = (
        locationPath:
          | NodePath<BabelTypes.MemberExpression>
          | NodePath<BabelTypes.OptionalMemberExpression>,
      ): void => {
        const { node } = locationPath;
        if (!isImportMetaLocation(node) || !node.loc) {
          return;
        }
        locationPath.replaceWith(
          createLocationObject(t, filename, node.loc.start.line, node.loc.start.column + 1),
        );
      };

      programPath.traverse({
        MemberExpression(path): void {
          rewrite(path);
        },
        OptionalMemberExpression(path): void {
          rewrite(path);
        },
      });
    },
  },
});

export default plugin;
