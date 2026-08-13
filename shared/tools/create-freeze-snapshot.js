#!/usr/bin/env node

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

function fail(message) {
  console.error(`错误：${message}`);
  process.exit(2);
}

function digest(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function listFiles(root) {
  return fs.readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const target = path.join(root, entry.name);
    if (entry.isDirectory()) return listFiles(target);
    return entry.isFile() ? [target] : [];
  });
}

function writeManifest(snapshotRoot, sourceRoot, version) {
  const files = listFiles(snapshotRoot)
    .filter((file) => path.basename(file) !== "snapshot-manifest.json")
    .map((file) => ({ path: path.relative(snapshotRoot, file), sha256: digest(file) }))
    .sort((left, right) => left.path.localeCompare(right.path));
  const manifest = {
    version,
    generated_at: new Date().toISOString(),
    source: sourceRoot,
    files,
  };
  fs.writeFileSync(path.join(snapshotRoot, "snapshot-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  return digest(path.join(snapshotRoot, "snapshot-manifest.json"));
}

const [iterationArg, prototypeArg, version] = process.argv.slice(2);
if (!iterationArg || !prototypeArg || !version) {
  fail("用法：node create-freeze-snapshot.js <iteration目录> <prototype迭代目录> <version>");
}
if (!/^v[0-9]+\.[0-9]+(?:-[a-z0-9.]+)?$/.test(version)) fail(`版本格式不合法：${version}`);

const iterationRoot = path.resolve(iterationArg);
const prototypeRoot = prototypeArg === "-" ? null : path.resolve(prototypeArg);
const requirementWorking = path.join(iterationRoot, "working");
const prototypeWorking = prototypeRoot && path.join(prototypeRoot, "working");
const requirementRelease = path.join(iterationRoot, "releases", version);
const prototypeRelease = prototypeRoot && path.join(prototypeRoot, "releases", version);
if (!fs.existsSync(requirementWorking)) fail(`需求工作稿目录不存在：${requirementWorking}`);
if (prototypeWorking && !fs.existsSync(prototypeWorking)) fail(`原型工作稿目录不存在：${prototypeWorking}`);
if (fs.existsSync(requirementRelease) || (prototypeRelease && fs.existsSync(prototypeRelease))) fail(`冻结版本已存在，不可覆盖：${version}`);

try {
  fs.mkdirSync(requirementRelease, { recursive: true });
  fs.cpSync(requirementWorking, requirementRelease, { recursive: true });
  for (const file of ["state.md", "change-log.md", "README.md", "consistency-check.md"]) {
    const source = path.join(iterationRoot, file);
    if (fs.existsSync(source)) fs.copyFileSync(source, path.join(requirementRelease, file));
  }
  if (prototypeRelease) {
    fs.mkdirSync(prototypeRelease, { recursive: true });
    fs.cpSync(prototypeWorking, prototypeRelease, { recursive: true });
  }
  const requirementHash = writeManifest(requirementRelease, requirementWorking, version);
  const prototypeHash = prototypeRelease && writeManifest(prototypeRelease, prototypeWorking, version);
  console.log(JSON.stringify({ version, requirement_release: requirementRelease, requirement_manifest_sha256: requirementHash, prototype_release: prototypeRelease, prototype_manifest_sha256: prototypeHash }, null, 2));
} catch (error) {
  fs.rmSync(requirementRelease, { recursive: true, force: true });
  if (prototypeRelease) fs.rmSync(prototypeRelease, { recursive: true, force: true });
  fail(`生成冻结快照失败：${error.message}`);
}
