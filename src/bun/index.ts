import { transform } from "./transform.ts";

type BunPlugin = Bun.BunPlugin;
type Loader = Bun.OnLoadResultSourceCode["loader"];

export type BunPluginOptions = {
  /** Glob-ish filter for files to transform. Defaults to JS/TS source outside node_modules. */
  filter?: RegExp;
};

const DEFAULT_FILTER = /^(?:(?!node_modules).)*\.(?:mjs|mts|jsx?|tsx?)$/;
const NEEDLE = "import.meta.location";

const loaderFor = (path: string): Loader => {
  if (path.endsWith(".tsx")) {
    return "tsx";
  }
  if (path.endsWith(".ts") || path.endsWith(".mts")) {
    return "ts";
  }
  if (path.endsWith(".jsx")) {
    return "jsx";
  }
  return "js";
};

export const importMetaLocationPlugin = (options: BunPluginOptions = {}): BunPlugin => {
  const filter = options.filter ?? DEFAULT_FILTER;

  return {
    name: "import.meta.location",
    setup(build): void {
      build.onLoad({ filter }, async ({ path }) => {
        const source = await Bun.file(path).text();
        const loader = loaderFor(path);

        if (!source.includes(NEEDLE)) {
          return { contents: source, loader };
        }

        return {
          contents: transform(source, { filename: basename(path) }) ?? source,
          loader,
        };
      });
    },
  };
};

const basename = (path: string): string => {
  const slash = Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\"));
  return slash === -1 ? path : path.slice(slash + 1);
};

export default importMetaLocationPlugin;
