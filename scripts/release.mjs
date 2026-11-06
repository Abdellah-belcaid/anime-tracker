#!/usr/bin/env node
/**
 * 出荷 One-command Android release.
 *
 *   npm run release            → bump patch (1.2.1 → 1.2.2), check, build, sign, copy
 *   npm run release -- minor   → 1.2.1 → 1.3.0
 *   npm run release -- major   → 1.2.1 → 2.0.0
 *   npm run release -- none    → rebuild the current version (no bump)
 *
 * Steps: bump package.json + android versionName/versionCode → npm run check → vite build → cap sync →
 * gradlew assembleRelease (signed with android/keystore.properties) → verify signature →
 * copy to releases/kiroku-<version>-release.apk and print its SHA-256.
 * If KIROKU_DRIVE_DIR is set (e.g. a Google Drive for desktop folder), the APK is copied there too.
 */
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const win = process.platform === "win32";
const bump = (process.argv[2] ?? "patch").toLowerCase();
const step = (msg) => console.log(`\n\x1b[31m◆\x1b[0m ${msg}`);
const run = (cmd, cwd = root) => execSync(cmd, { cwd, stdio: "inherit", env: process.env });
const fail = (msg) => {
  console.error(`\n\x1b[31m✖ ${msg}\x1b[0m\n`);
  process.exit(1);
};

if (!["patch", "minor", "major", "none"].includes(bump))
  fail(`Unknown bump "${bump}". Use patch, minor, major or none.`);
if (!existsSync(join(root, "android", "keystore.properties"))) {
  fail(
    "android/keystore.properties is missing, so the APK can't be signed.\n" +
      "  Restore your keystore backup (android/keystore/ + keystore.properties) or see README → Android → Release.",
  );
}

// ── 0. Checks first, so a failure never leaves a half-bumped version ──
step("Type check, lint and format");
run("npm run check");

// ── 1. Version ────────────────────────────────────────────────────
const pkgPath = join(root, "package.json");
const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
const gradlePath = join(root, "android", "app", "build.gradle");
let gradle = readFileSync(gradlePath, "utf8");
const code = Number(/versionCode (\d+)/.exec(gradle)?.[1] ?? 1);

let version = pkg.version;
if (bump !== "none") {
  const [ma, mi, pa] = pkg.version.split(".").map(Number);
  version = bump === "major" ? `${ma + 1}.0.0` : bump === "minor" ? `${ma}.${mi + 1}.0` : `${ma}.${mi}.${pa + 1}`;
  pkg.version = version;
  writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n");
  gradle = gradle
    .replace(/versionCode \d+/, `versionCode ${code + 1}`)
    .replace(/versionName "[^"]*"/, `versionName "${version}"`);
  writeFileSync(gradlePath, gradle);
}
step(`Kiroku ${version} (versionCode ${bump === "none" ? code : code + 1})`);

// ── 2. Web build ──────────────────────────────────────────────────
step("Build the web app and copy it into Android");
run("npm run android:sync");

// ── 3. Signed release APK ─────────────────────────────────────────
step("Build the signed release APK");
// Absolute path: some Windows setups don't run programs from the current folder by bare name.
const gradlew = join(root, "android", win ? "gradlew.bat" : "gradlew");
run(`"${gradlew}" assembleRelease --console=plain`, join(root, "android"));

const outDir = join(root, "android", "app", "build", "outputs", "apk", "release");
const built = readdirSync(outDir).find((f) => f.endsWith(".apk") && !f.includes("unsigned"));
if (!built) fail("No signed APK was produced (only an unsigned one). Check android/keystore.properties.");

step("Verify the signature");
const sdk =
  process.env.ANDROID_SDK_ROOT ?? process.env.ANDROID_HOME ?? join(process.env.LOCALAPPDATA ?? "", "Android", "Sdk");
const buildTools = join(sdk, "build-tools");
if (existsSync(buildTools)) {
  const latest = readdirSync(buildTools).sort().at(-1);
  const apksigner = join(buildTools, latest, win ? "apksigner.bat" : "apksigner");
  if (existsSync(apksigner)) run(`"${apksigner}" verify --print-certs "${join(outDir, built)}"`);
} else {
  console.log("  (apksigner not found; skipping signature check)");
}

// ── 4. Copy and fingerprint ───────────────────────────────────────
mkdirSync(join(root, "releases"), { recursive: true });
const name = `kiroku-${version}-release.apk`;
const target = join(root, "releases", name);
copyFileSync(join(outDir, built), target);
const sha = createHash("sha256").update(readFileSync(target)).digest("hex").toUpperCase();
const size = (statSync(target).size / 1024 / 1024).toFixed(2);

const drive = process.env.KIROKU_DRIVE_DIR;
if (drive) {
  if (existsSync(drive)) {
    copyFileSync(target, join(drive, name));
    console.log(`  Copied to ${join(drive, name)}`);
  } else console.log(`  KIROKU_DRIVE_DIR (${drive}) doesn't exist; skipped the Drive copy.`);
}

console.log(`
\x1b[32m✔ Released Kiroku ${version}\x1b[0m
  APK     releases/${name}  (${size} MB)
  SHA-256 ${sha}

  Next: install it on your phone (over the previous release), then
  git commit -am "Release ${version}" and upload the APK to Drive (Personal/Kiroku/APK).
`);
