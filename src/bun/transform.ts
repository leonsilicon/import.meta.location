/**
 * Zero-dependency source transform for Bun's loader path.
 *
 * It rewrites real `import.meta.location` occurrences, skipping strings,
 * comments and regex literals, into object literals containing the original
 * file/line/column.
 */

const NEEDLE = "import.meta.location";

export type TransformOptions = {
  /** Filename baked into each rewritten location object. */
  filename: string;
};

const isWs = (ch: string): boolean =>
  ch === " " || ch === "\t" || ch === "\n" || ch === "\r" || ch === "\f" || ch === "\v";

const isIdentPart = (ch: string): boolean =>
  (ch >= "a" && ch <= "z") ||
  (ch >= "A" && ch <= "Z") ||
  (ch >= "0" && ch <= "9") ||
  ch === "$" ||
  ch === "_";

const regexAllowedBefore = (src: string, index: number): boolean => {
  let i = index - 1;
  while (i >= 0 && isWs(src[i] as string)) {
    i--;
  }
  if (i < 0) {
    return true;
  }
  const ch = src[i] as string;
  if (isIdentPart(ch) || ch === ")" || ch === "]" || ch === "}") {
    if (isIdentPart(ch)) {
      let j = i;
      while (j >= 0 && isIdentPart(src[j] as string)) {
        j--;
      }
      const word = src.slice(j + 1, i + 1);
      return new Set([
        "return",
        "typeof",
        "instanceof",
        "in",
        "of",
        "new",
        "delete",
        "void",
        "do",
        "else",
        "yield",
        "await",
        "case",
      ]).has(word);
    }
    return false;
  }
  return true;
};

type Found = { index: number; line: number; column: number };

const findOccurrences = (src: string): Found[] => {
  const out: Found[] = [];
  let line = 1;
  let column = 0;
  const len = src.length;

  const advance = (from: number, count: number): void => {
    for (let k = 0; k < count; k++) {
      if (src[from + k] === "\n") {
        line++;
        column = 0;
      } else {
        column++;
      }
    }
  };

  let i = 0;
  while (i < len) {
    const ch = src[i] as string;

    if (ch === "/" && src[i + 1] === "/") {
      while (i < len && src[i] !== "\n") {
        advance(i, 1);
        i++;
      }
      continue;
    }
    if (ch === "/" && src[i + 1] === "*") {
      advance(i, 2);
      i += 2;
      while (i < len && !(src[i] === "*" && src[i + 1] === "/")) {
        advance(i, 1);
        i++;
      }
      advance(i, 2);
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      advance(i, 1);
      i++;
      while (i < len && src[i] !== quote) {
        if (src[i] === "\\") {
          advance(i, 2);
          i += 2;
          continue;
        }
        advance(i, 1);
        i++;
      }
      advance(i, 1);
      i++;
      continue;
    }
    if (ch === "`") {
      advance(i, 1);
      i++;
      while (i < len && src[i] !== "`") {
        if (src[i] === "\\") {
          advance(i, 2);
          i += 2;
          continue;
        }
        if (src[i] === "$" && src[i + 1] === "{") {
          advance(i, 2);
          i += 2;
          let depth = 1;
          while (i < len && depth > 0) {
            if (
              src.startsWith(NEEDLE, i) &&
              !isIdentPart(src[i - 1] ?? " ") &&
              !isIdentPart(src[i + NEEDLE.length] ?? " ")
            ) {
              out.push({ index: i, line, column });
              advance(i, NEEDLE.length);
              i += NEEDLE.length;
              continue;
            }
            if (src[i] === "{") {
              depth++;
            } else if (src[i] === "}") {
              depth--;
            }
            advance(i, 1);
            i++;
          }
          continue;
        }
        advance(i, 1);
        i++;
      }
      advance(i, 1);
      i++;
      continue;
    }
    if (ch === "/" && regexAllowedBefore(src, i)) {
      advance(i, 1);
      i++;
      let inClass = false;
      while (i < len) {
        const c = src[i] as string;
        if (c === "\\") {
          advance(i, 2);
          i += 2;
          continue;
        }
        if (c === "[") {
          inClass = true;
        } else if (c === "]") {
          inClass = false;
        } else if (c === "/" && !inClass) {
          break;
        } else if (c === "\n") {
          break;
        }
        advance(i, 1);
        i++;
      }
      advance(i, 1);
      i++;
      continue;
    }
    if (
      src.startsWith(NEEDLE, i) &&
      !isIdentPart(src[i - 1] ?? " ") &&
      !isIdentPart(src[i + NEEDLE.length] ?? " ")
    ) {
      out.push({ index: i, line, column });
      advance(i, NEEDLE.length);
      i += NEEDLE.length;
      continue;
    }

    advance(i, 1);
    i++;
  }

  return out;
};

type Edit = { start: number; end: number; text: string };

const locationObject = (filename: string, line: number, column: number): string =>
  `({ line: ${line}, col: ${column}, file: ${JSON.stringify(filename)} })`;

export const transform = (source: string, options: TransformOptions): string | undefined => {
  if (!source.includes(NEEDLE)) {
    return undefined;
  }

  const occurrences = findOccurrences(source);
  if (occurrences.length === 0) {
    return undefined;
  }

  const edits: Edit[] = occurrences.map((occ) => ({
    start: occ.index,
    end: occ.index + NEEDLE.length,
    text: locationObject(options.filename, occ.line, occ.column + 1),
  }));

  edits.sort((a, b) => b.start - a.start);
  let out = source;
  for (const edit of edits) {
    out = out.slice(0, edit.start) + edit.text + out.slice(edit.end);
  }
  return out;
};

export default transform;
