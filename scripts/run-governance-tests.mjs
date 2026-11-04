// Bundles scripts/test-governance.ts (it imports from the app via "@/...") and runs it with node.
import { build } from "esbuild";
import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(mkdtempSync(path.join(tmpdir(), "athena-tests-")), "test.cjs");
await build({
  entryPoints: [path.join(root, "scripts/test-governance.ts")],
  bundle: true,
  platform: "node",
  outfile: out,
  alias: { "@": path.join(root, "src") },
  logLevel: "error",
});
const r = spawnSync(process.execPath, [out], { stdio: "inherit" });
process.exit(r.status ?? 1);
