// Publishes every workspace package whose current version is not on npm yet.
//
// Auth is npm Trusted Publishing (OIDC): there is no npm token anywhere. The GitHub Actions job
// proves its identity to npm, which checks it against the trusted publisher configured for each
// package on npmjs.com (repo jeoooo/periodic-kit, workflow release.yml). Needs npm >= 11.5.1.
//
// `pnpm pack` first, because it rewrites `workspace:*` ranges to real versions; then `npm publish`
// on the tarball, because npm is the client that does the OIDC exchange and provenance.
//
// PUBLISH_DRY_RUN=1 packs and runs `npm publish --dry-run` without needing any credentials.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const DRY = process.env.PUBLISH_DRY_RUN === "1";
const PNPM = (process.env.PNPM ?? "pnpm").split(" ");
const run = (cmd, args, opts = {}) =>
  execFileSync(cmd, args, { stdio: ["ignore", "pipe", "inherit"], encoding: "utf8", shell: process.platform === "win32", ...opts });

function onNpm(name, version) {
  const r = spawnSync("npm", ["view", `${name}@${version}`, "version"], { encoding: "utf8", shell: process.platform === "win32" });
  return r.status === 0 && r.stdout.trim() === version;
}

const dirs = readdirSync("packages").map((d) => join("packages", d)).filter((d) => existsSync(join(d, "package.json")));
let published = 0;
let failed = false;

for (const dir of dirs) {
  const { name, version, private: isPrivate } = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  if (isPrivate) continue;
  if (onNpm(name, version)) {
    console.log(`skip    ${name}@${version} (already on npm)`);
    continue;
  }
  const out = mkdtempSync(join(tmpdir(), "pk-pack-"));
  try {
    run(PNPM[0], [...PNPM.slice(1), "pack", "--pack-destination", out], { cwd: dir });
    const tgz = join(out, readdirSync(out).find((f) => f.endsWith(".tgz")));
    const args = ["publish", tgz, "--access", "public", "--provenance"];
    if (DRY) args.push("--dry-run");
    console.log(`${DRY ? "dry-run" : "publish"} ${name}@${version}`);
    run("npm", args, { stdio: "inherit" });
    published++;
  } catch (e) {
    failed = true;
    console.error(`FAILED  ${name}@${version}: ${e.message}`);
  }
}

console.log(`${DRY ? "dry-ran" : "published"} ${published} package(s)`);
process.exit(failed ? 1 : 0);
