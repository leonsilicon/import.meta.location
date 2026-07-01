# import.meta.location

`import.meta.location` becomes a plain object with the source file location
baked in at build time:

```ts
const here = import.meta.location;
```

becomes:

```ts
const here = { line: 1, col: 14, file: "entry.ts" };
```

Property access works too:

```ts
console.log(import.meta.location.file);
```

## Install

```sh
npm install --save-dev import.meta.location
```

## Babel

Add the plugin:

```js
// babel.config.js
module.exports = {
  plugins: ["import.meta.location"],
};
```

The package also exposes the same plugin at `import.meta.location/plugin`.

### Options

```js
[
  "import.meta.location",
  {
    // Override the filename in generated objects. By default the plugin
    // uses the basename of Babel's current filename.
    filename: "entry.ts",
  },
];
```

## Bun

For code run directly with Bun, use the preload entry:

```toml
# bunfig.toml
preload = ["import.meta.location/bun/preload"]
```

For custom setup:

```ts
import { importMetaLocationPlugin } from "import.meta.location/bun";

Bun.plugin(importMetaLocationPlugin());
```

## TypeScript

Ambient typings are available at:

```ts
/// <reference types="import.meta.location/types" />
```

They add:

```ts
interface ImportMeta {
  readonly location: {
    readonly line: number;
    readonly col: number;
    readonly file: string;
  };
}
```

## License

MIT.
