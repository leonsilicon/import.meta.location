/* eslint-disable @typescript-eslint/consistent-type-definitions */

declare global {
  interface ImportMetaLocation {
    readonly line: number;
    readonly col: number;
    readonly file: string;
  }

  interface ImportMeta {
    readonly location?: ImportMetaLocation;
  }
}

export {};

/* eslint-enable @typescript-eslint/consistent-type-definitions */
