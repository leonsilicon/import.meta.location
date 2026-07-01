import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vite-plus/test";

const preload = fileURLToPath(new URL("__fixtures__/preload.ts", import.meta.url));
const entry = fileURLToPath(new URL("__fixtures__/entry.ts", import.meta.url));

type Run = { stdout: string; stderr: string; exitCode: number };

const spawnBun = (args: string[], cwd?: string): Promise<Run> =>
  new Promise((resolve, reject) => {
    const child = spawn("bun", args, { cwd, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.on("error", reject);
    child.on("close", (code) => {
      resolve({ stdout, stderr, exitCode: code ?? 0 });
    });
  });

describe("bun plugin", () => {
  test("transforms import.meta.location in the entry and imported modules", async () => {
    const { stdout, stderr, exitCode } = await spawnBun(["--preload", preload, entry]);

    expect(exitCode).toBe(0);
    expect(stderr).toBe("");
    expect(stdout).toContain('entry {"line":4,"col":37,"file":"entry.ts"}');
    expect(stdout).toContain('dep {"line":1,"col":34,"file":"dep.ts"}');
  });

  test("works via bunfig.toml preload", async () => {
    const cwd = fileURLToPath(new URL("__fixtures__/bunfig/", import.meta.url));
    const { stdout, exitCode } = await spawnBun(["entry.ts"], cwd);

    expect(exitCode).toBe(0);
    expect(stdout).toContain('bunfig {"line":1,"col":18,"file":"entry.ts"}');
  });
});
