#!/usr/bin/env node

const fs = require("fs");
const os = require("os");
const path = require("path");

const suiteRoot = path.resolve(__dirname, "../..");
const errors = [];

function read(relativePath) {
  const absolutePath = path.join(suiteRoot, relativePath);
  if (!fs.existsSync(absolutePath)) {
    errors.push(`缺少文件：${relativePath}`);
    return "";
  }
  return fs.readFileSync(absolutePath, "utf8");
}

function requireFile(relativePath) {
  if (!fs.existsSync(path.join(suiteRoot, relativePath))) errors.push(`缺少文件：${relativePath}`);
}

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) return walk(absolutePath);
    return entry.isFile() ? [absolutePath] : [];
  });
}

function run(command, args, options = {}) {
  const result = require("child_process").spawnSync(command, args, {
    encoding: "utf8",
    ...options,
  });
  if (result.status !== 0) {
    errors.push(`${command} ${args.join(" ")} 执行失败：${(result.stderr || result.stdout || "未知错误").trim()}`);
  }
}

const suiteManifest = read("SUITE-MANIFEST.yaml");
const workflowManifest = read("shared/workflow/workflow.manifest.yaml");
const suiteVersion = (suiteManifest.match(/^version:\s*(.+)$/m) || [])[1];
const workflowVersion = (workflowManifest.match(/^version:\s*(.+)$/m) || [])[1];

if (!suiteVersion || !workflowVersion || suiteVersion !== workflowVersion) {
  errors.push(`版本不一致：SUITE-MANIFEST=${suiteVersion || "缺失"}，workflow.manifest=${workflowVersion || "缺失"}`);
}

const skillsBlock = suiteManifest.split("shared_resources:")[0];
const skills = [...skillsBlock.matchAll(/^  - ([a-z0-9-]+)$/gm)].map((match) => match[1]);
if (skills.length === 0) errors.push("SUITE-MANIFEST.yaml 未声明任何 Skill。");

for (const skill of skills) {
  const skillFile = `${skill}/SKILL.md`;
  const agentFile = `${skill}/agents/openai.yaml`;
  const skillContent = read(skillFile);
  const agentContent = read(agentFile);
  if (!/^---\nname: [a-z0-9-]+\ndescription: .+\n---/m.test(skillContent)) {
    errors.push(`${skillFile} 的 frontmatter 缺少合法 name 或 description。`);
  }
  if (!/^interface:\n  display_name: .+\n  short_description: .+/m.test(agentContent)) {
    errors.push(`${agentFile} 缺少 display_name 或 short_description。`);
  }
  if (!new RegExp(`^  ${skill}:`, "m").test(read("shared/workflow/skills.manifest.yaml"))) {
    errors.push(`skills.manifest.yaml 未声明 ${skill}。`);
  }
}

[
  "shared/prototype-resources/prototype-management.md",
  "shared/workflow/AGENT-ONBOARDING.md",
  "shared/workflow/START-HERE.md",
  "shared/workflow/PRODUCT-DESIGN-PROTOCOL.md",
  "shared/workflow/skills.manifest.yaml",
  "shared/workflow/SUITE-RESOURCE-RESOLUTION.md",
  "shared/workflow/ITERATION-VERSION-LAYOUT.md",
  "shared/tools/create-freeze-snapshot.js",
  "shared/tools/lint-product-fact-source.js",
  "shared/tools/lint-ui-system.js",
  "shared/tools/lint-workspace.js",
  "shared/tools/sync-spec-text.js",
  "shared/workspace-template/ui-system/README.md",
  "shared/workspace-template/ui-system/design-tokens.md",
  "shared/workspace-template/ui-system/page-patterns.md",
  "shared/workspace-template/ui-system/component-patterns.md",
  "shared/workspace-template/ui-system/interaction-patterns.md",
  "shared/workspace-template/ui-system/prototype-rules.md",
  "shared/workspace-template/ui-system/change-log.md",
].forEach(requireFile);

const resolutionGuide = read("shared/workflow/SUITE-RESOURCE-RESOLUTION.md");
if (!resolutionGuide.includes("{resources_root}") || !resolutionGuide.includes("skills/shared")) {
  errors.push("资源定位契约必须说明 {resources_root} 和构建包中的 skills/shared 路径。");
}
if (!resolutionGuide.includes("实际存在")) {
  errors.push(
    "资源定位契约必须给出以「实际存在的 shared/」为判据的兜底口径：" +
      "扁平安装形态（如 WorkBuddy 的 skills/<package>/shared）与带 skills/ 层的构建包并存，仅靠形态二分会产生歧义。"
  );
}

// UI 规范层与事实层的边界判据必须成对出现在两侧文档中
for (const guide of ["shared/product-fact-source-workflow/README.md", "shared/workspace-template/ui-system/README.md"]) {
  const content = read(guide);
  if (!content.includes("ui-patterns") || !content.includes("ui-system")) {
    errors.push(`${guide} 必须写明 ui-patterns（事实层）与 ui-system（规范层）的边界判据。`);
  }
}

const uiSystemSkill = read("product-ui-system/SKILL.md");
if (!uiSystemSkill.includes("UIS-TOKEN-nn") || !uiSystemSkill.includes("lint-ui-system.js")) {
  errors.push("product-ui-system/SKILL.md 必须声明 ui-system/ 产出物契约（UIS 前缀）与 lint-ui-system.js 校验入口。");
}

// 冻结门禁不得被回退：冻结技能须把工作区校验写为前置条件，评审清单须有对应必查项
const freezeSkill = read("version-freeze-review-package/SKILL.md");
if (!freezeSkill.includes("lint-workspace.js")) {
  errors.push(
    "version-freeze-review-package/SKILL.md 必须把 lint-workspace.js 写为冻结前置门禁：" +
      "否则事实层/规范层漂移只能在冻结之后才被发现。"
  );
}
const readinessCheck = read("shared/checklists/hotline-review-readiness-check.md");
if (!readinessCheck.includes("lint-workspace.js")) {
  errors.push("shared/checklists/hotline-review-readiness-check.md 必须包含工作区校验（lint-workspace.js）必查项。");
}

// 交付文档链不得被回退：技能须声明校验工具与模板，阶段门禁与评审清单须有对应必查项
const deliverySkill = read("delivery-doc-compiler/SKILL.md");
for (const token of ["build-delivery-docs.js", "company-req-doc.md", "uat-test-cases.md", "AC-*"]) {
  if (!deliverySkill.includes(token)) {
    errors.push(`delivery-doc-compiler/SKILL.md 缺少交付文档契约要素：${token}`);
  }
}
const stageGateCheck = read("shared/checklists/stage-gate-check.md");
if (!stageGateCheck.includes("build-delivery-docs.js")) {
  errors.push("shared/checklists/stage-gate-check.md 必须把交付文档校验（build-delivery-docs.js）写入阶段 3 硬门禁。");
}
if (!readinessCheck.includes("build-delivery-docs.js")) {
  errors.push("shared/checklists/hotline-review-readiness-check.md 必须包含交付文档校验必查项。");
}
for (const required of ["shared/templates/company-req-doc.md", "shared/templates/uat-test-cases.md", "shared/tools/build-delivery-docs.js"]) {
  requireFile(required);
}
if (!workflowManifest.includes("uat-test-cases.md") || !workflowManifest.includes("business-requirement-doc.md")) {
  errors.push("workflow.manifest.yaml 的 stage-3 产出必须包含两份交付文档。");
}

// 一线培训交付物链不得被回退：技能须声明判定与产物，阶段 4/6 门禁须有对应硬门禁项，管线工具与模板须在包内
const enablementSkill = read("enablement-delivery/SKILL.md");
for (const token of ["capture-enablement-shots.js", "build-enablement-deck.js", "check-enablement-deck.js", "enablement-record.md"]) {
  if (!enablementSkill.includes(token)) {
    errors.push(`enablement-delivery/SKILL.md 缺少培训交付契约要素：${token}`);
  }
}
const enablementContentTpl = read("enablement-delivery/references/content-template.md");
for (const token of ["只写三件事：功能、操作路径、注意要点", "不写**设计细节**", "不写**技术细节**", "不写**编制说明与来源**"]) {
  if (!enablementContentTpl.includes(token)) {
    errors.push(`enablement-delivery/references/content-template.md 缺少一线书写范围约束：${token}`);
  }
}
if (!enablementSkill.includes("只写**功能、操作路径、注意要点**三件事")) {
  errors.push("enablement-delivery/SKILL.md 硬红线必须写明只写功能、操作路径、注意要点，不写设计/技术细节。");
}
const checkDeckScript = read("shared/tools/check-enablement-deck.js");
for (const token of ["forbidden-re", "不含设计/技术细节表述", "本稿"]) {
  if (!checkDeckScript.includes(token)) {
    errors.push(`shared/tools/check-enablement-deck.js 缺少书写范围默认拦截（${token}）。`);
  }
}
if (!freezeSkill.includes("enablement-delivery")) {
  errors.push("version-freeze-review-package/SKILL.md 必须写出冻结入口的培训门禁（一线培训交付物判定与增量短 deck）。");
}
if (!read("product-fact-source-maintain/SKILL.md").includes("enablement-delivery")) {
  errors.push("product-fact-source-maintain/SKILL.md 必须写出上线生效时滚动累积全量操作指引的步骤。");
}
if (!read("product-design-orchestrator/SKILL.md").includes("enablement-delivery")) {
  errors.push("product-design-orchestrator/SKILL.md 路由表必须包含一线培训 / 操作指引入口。");
}
if (!stageGateCheck.includes("一线培训交付物适用性")) {
  errors.push("shared/checklists/stage-gate-check.md 必须把「一线培训交付物适用性（增量短 deck）」写入阶段 4 硬门禁。");
}
if (!stageGateCheck.includes("一线培训交付物（上线全量指引）")) {
  errors.push("shared/checklists/stage-gate-check.md 必须把「一线培训交付物（上线全量指引）」写入阶段 6 硬门禁。");
}
for (const required of [
  "shared/methods/enablement-delivery/README.md",
  "shared/templates/enablement-record.md",
  "shared/tools/capture-enablement-shots.js",
  "shared/tools/build-enablement-deck.js",
  "shared/tools/check-enablement-deck.js",
  "enablement-delivery/references/annotation-spec.md",
  "enablement-delivery/references/content-template.md",
  "enablement-delivery/references/deck-design-system.css",
  "enablement-delivery/assets/deck-skeleton.html",
]) {
  requireFile(required);
}
if (!workflowManifest.includes("enablement/increments/")) {
  errors.push("workflow.manifest.yaml 的 stage-4 产出必须包含 enablement 增量目录。");
}
if (!workflowManifest.includes("enablement/enablement-record.md")) {
  errors.push("workflow.manifest.yaml 的 stage-4/stage-6 产出必须包含 enablement-record.md。");
}

// 原型基线只读三道闸不得被回退：总控停机表、阶段 2/3 硬门禁、指纹校验脚本与初始化锁
const orchestratorSkill = read("product-design-orchestrator/SKILL.md");
for (const token of ["必须停下", "未确认生效的迭代原型不得回写 `baseline/`", "check-prototype-boundary.js"]) {
  if (!orchestratorSkill.includes(token)) {
    errors.push(`product-design-orchestrator/SKILL.md 缺少未生效改基线停机约束：${token}。`);
  }
}
if (!read("html-prototype-builder/SKILL.md").includes("严禁写入 `product-prototypes/baseline/`")) {
  errors.push("html-prototype-builder/SKILL.md 缺少原型基线只读硬边界。");
}
const stage2Gate = stageGateCheck.split("## 5. 阶段 3")[0];
const stage3Gate = (stageGateCheck.split("## 5. 阶段 3")[1] || "").split("## 6. 阶段 4")[0];
for (const token of ["基线只读", "check-prototype-boundary.js"]) {
  if (!stage2Gate.includes(token)) errors.push(`stage-gate-check.md 阶段 2 硬门禁缺少基线只读约束：${token}。`);
  if (!stage3Gate.includes(token)) errors.push(`stage-gate-check.md 阶段 3 硬门禁缺少基线只读约束：${token}。`);
}
requireFile("shared/tools/check-prototype-boundary.js");

// 阶段 4 两项强制判定（前端交接物 / 一线培训交付物）的记录与提效入口不得被回退
const freezeTemplate = read("shared/templates/version-freeze.md");
for (const token of ["前端交接物适用性", "8.1 一线培训交付物判定", "8.2 前端交接物判定"]) {
  if (!freezeTemplate.includes(token)) {
    errors.push(`shared/templates/version-freeze.md 缺少阶段 4 判定记录：${token}。`);
  }
}
const freezeFlatScript = read("shared/tools/freeze-flat.js");
for (const token of ["一线培训交付物判定", "前端交接物判定", "前端交接物适用性", "一线培训交付物已判定"]) {
  if (!freezeFlatScript.includes(token)) {
    errors.push(`freeze-flat.js 的 --write-freeze-record 骨架缺少阶段 4 判定预留：${token}。`);
  }
}
const hardeningSkill = read("prototype-iteration-hardening/SKILL.md");
for (const token of ["enablement-delivery", "check-dev-annotation.js", "§8.1", "§8.2", "--no-design"]) {
  if (!hardeningSkill.includes(token)) {
    errors.push(`prototype-iteration-hardening/SKILL.md 必须写明一键冻结不免除阶段 4 两项判定，缺少：${token}。`);
  }
}

// workflow 阶段 skills 清单须与 skills.manifest 的 used_in 双向一致
const skillsManifestText = read("shared/workflow/skills.manifest.yaml");
const usedIn = {};
{
  let curSkill = null;
  let inSkills = false;
  let mode = "";
  for (const line of skillsManifestText.split(/\r?\n/)) {
    if (/^skills:\s*$/.test(line)) { inSkills = true; continue; }
    if (!inSkills) continue;
    const m = line.match(/^  ([a-z][a-z-]+):\s*$/);
    if (m) { curSkill = m[1]; usedIn[curSkill] = []; mode = ""; continue; }
    if (!curSkill) continue;
    if (/^    used_in:\s*\[/.test(line)) {
      const inline = line.match(/^    used_in:\s*\[([^\]]*)\]/);
      usedIn[curSkill] = inline[1].split(",").map((s) => s.trim()).filter(Boolean);
      mode = "";
      continue;
    }
    if (/^    used_in:\s*$/.test(line)) { mode = "used"; continue; }
    if (/^    [a-z_]+:/.test(line)) { mode = ""; continue; }
    if (mode === "used") {
      const item = line.match(/^      - (stage-\d)/);
      if (item) usedIn[curSkill].push(item[1]);
    }
  }
}
const stageSkillLists = {};
{
  let curStage = null;
  let mode = "";
  for (const line of workflowManifest.split(/\r?\n/)) {
    const s = line.match(/^  - id: (stage-\d)/);
    if (s) { curStage = s[1]; stageSkillLists[curStage] = []; mode = ""; continue; }
    if (/^  - id: /.test(line)) { curStage = null; mode = ""; continue; }
    if (!curStage) continue;
    if (/^    skills:\s*$/.test(line)) { mode = "skills"; continue; }
    if (/^    [a-z_]+:/.test(line)) { mode = ""; continue; }
    if (mode === "skills") {
      const item = line.match(/^      - (.+)$/);
      if (item) stageSkillLists[curStage].push(item[1].trim());
    }
  }
}
for (const [skillName, stages] of Object.entries(usedIn)) {
  for (const st of stages) {
    if (!stageSkillLists[st]) {
      errors.push(`skills.manifest.yaml 中 ${skillName} 的 used_in 指向不存在的阶段：${st}。`);
      continue;
    }
    if (!stageSkillLists[st].includes(skillName)) {
      errors.push(`workflow.manifest.yaml 的 ${st} skills 清单缺少 ${skillName}（skills.manifest 的 used_in 含该阶段）。`);
    }
  }
}
for (const [st, list] of Object.entries(stageSkillLists)) {
  for (const skillName of list) {
    if (!usedIn[skillName]) {
      errors.push(`workflow.manifest.yaml 的 ${st} 引用了 skills.manifest 未登记的 Skill：${skillName}。`);
      continue;
    }
    if (!usedIn[skillName].includes(st)) {
      errors.push(`skills.manifest.yaml 中 ${skillName} 的 used_in 未包含 ${st}（workflow.manifest 的 ${st} 已列入）。`);
    }
  }
}

for (const skill of skills) {
  const skillContent = read(`${skill}/SKILL.md`);
  if (!skillContent.includes("SUITE-RESOURCE-RESOLUTION.md")) {
    errors.push(`${skill}/SKILL.md 未声明套件资源定位契约。`);
  }
  if (!skillContent.includes("shared/workflow/skills.manifest.yaml")) {
    errors.push(
      `${skill}/SKILL.md 未给出 {resources_root} 的可自足定位判据：应写明「向上查找包含 shared/workflow/skills.manifest.yaml 的目录」，` +
        `否则会出现"用尚未定位的根去定位定位文档"的自闭环（解析文档本身位于 {resources_root}/workflow/）。`
    );
  }
  if (/node \.\.\/shared\//.test(skillContent) || /node \.\.\/scripts\//.test(skillContent)) {
    errors.push(`${skill}/SKILL.md 仍使用依赖当前工作目录的 Node 相对路径。`);
  }
  if (/`\.\.\//.test(skillContent)) {
    errors.push(`${skill}/SKILL.md 仍使用 \`../\` 相对路径引用套件资源，应统一为 {resources_root}/。`);
  }
}

const obsoletePrototypePath = "product-prototypes/docs/prototype-management.md";
for (const file of walk(path.join(suiteRoot, "shared"))) {
  if (!file.endsWith(".md") && !file.endsWith(".yaml")) continue;
  if (fs.readFileSync(file, "utf8").includes(obsoletePrototypePath)) {
    errors.push(`仍引用已废弃的原型管理路径：${path.relative(suiteRoot, file)}`);
  }
}

const packageRoot = fs.mkdtempSync(path.join(os.tmpdir(), "product-design-suite-package-"));
const packageOutput = path.join(packageRoot, "generic");
run(process.execPath, [path.join(suiteRoot, "scripts/build-runtime-package.js"), "--runtime", "generic", "--output", packageOutput]);
[
  "SUITE-MANIFEST.yaml",
  "skills/shared/workflow/SUITE-RESOURCE-RESOLUTION.md",
  "skills/shared/tools/validate-skill-suite.js",
  "skills/shared/tools/lint-ui-system.js",
  "skills/shared/tools/lint-workspace.js",
  "skills/shared/workspace-template/ui-system/README.md",
].forEach((relativePath) => {
  if (!fs.existsSync(path.join(packageOutput, relativePath))) {
    errors.push(`构建包缺少文件：${relativePath}`);
  }
});

const workspaceRoot = path.join(packageRoot, "workspace");
run(process.execPath, [path.join(packageOutput, "skills/scripts/init-product-design-workspace.js"), workspaceRoot, "--name", "validation-workspace"]);
[
  "product-design.workspace.yaml",
  "product-fact-source/index.md",
  "requirements/pending-change-register.md",
  "product-prototypes/shared/prototype-runtime.js",
  "requirements/iterations/.template/README.md",
  "product-prototypes/iterations/.template/README.md",
  "ui-system/README.md",
].forEach((relativePath) => {
  if (!fs.existsSync(path.join(workspaceRoot, relativePath))) {
    errors.push(`初始化工作区缺少文件：${relativePath}`);
  }
});

// 初始化工作区即带基线只读指纹，保证迭代开工前基线已锁定
if (!fs.existsSync(path.join(workspaceRoot, "product-prototypes/baseline/.baseline-lock.json"))) {
  errors.push("初始化工作区缺少 product-prototypes/baseline/.baseline-lock.json 基线指纹。");
}
run(process.execPath, [path.join(packageOutput, "skills/shared/tools/check-prototype-boundary.js"), workspaceRoot]);

// 空工作区不应因"尚未登记 UI 规则"而失败：未建立规范属合法状态
run(process.execPath, [path.join(packageOutput, "skills/shared/tools/lint-ui-system.js"), workspaceRoot]);

// 门禁入口必须在真实初始化的工作区上跑通（退出码 0），否则冻结流程会整体卡死
run(process.execPath, [path.join(packageOutput, "skills/shared/tools/lint-workspace.js"), workspaceRoot]);

const iterationRoot = path.join(workspaceRoot, "requirements/iterations/validation-iteration");
const prototypeRoot = path.join(workspaceRoot, "product-prototypes/iterations/validation-iteration");
fs.mkdirSync(path.join(iterationRoot, "working/surfaces/admin"), { recursive: true });
fs.mkdirSync(path.join(prototypeRoot, "working/admin"), { recursive: true });
fs.writeFileSync(path.join(iterationRoot, "working/surfaces/admin/prd.md"), "# 验证 PRD\n");
fs.writeFileSync(path.join(iterationRoot, "state.md"), "# 状态\n");
fs.writeFileSync(path.join(iterationRoot, "change-log.md"), "# 修改记录\n");
fs.writeFileSync(path.join(prototypeRoot, "working/admin/index.html"), "<!doctype html><title>验证原型</title>\n");
run(process.execPath, [path.join(packageOutput, "skills/shared/tools/create-freeze-snapshot.js"), iterationRoot, prototypeRoot, "v0.1-review.1"]);
[
  "requirements/iterations/validation-iteration/releases/v0.1-review.1/snapshot-manifest.json",
  "requirements/iterations/validation-iteration/releases/v0.1-review.1/surfaces/admin/prd.md",
  "product-prototypes/iterations/validation-iteration/releases/v0.1-review.1/snapshot-manifest.json",
  "product-prototypes/iterations/validation-iteration/releases/v0.1-review.1/admin/index.html",
].forEach((relativePath) => {
  if (!fs.existsSync(path.join(workspaceRoot, relativePath))) errors.push(`冻结快照缺少文件：${relativePath}`);
});
const validationDelivery = path.join(workspaceRoot, "reviews/hotline/pending/validation-iteration/delivery/v0.1-review.1");
fs.mkdirSync(validationDelivery, { recursive: true });
fs.writeFileSync(path.join(validationDelivery, "hotline-review-package.md"), "# 验证评审包\n\n> **Hotline 请从本文件开始。**\n");
fs.writeFileSync(path.join(validationDelivery, "package-manifest.json"), `${JSON.stringify({ schema_version: 1, entrypoint: "hotline-review-package.md", files: [] })}\n`);
const validationFreeze = path.join(iterationRoot, "freeze-record.md");
fs.writeFileSync(validationFreeze, "# 冻结记录\n\n| 快照清单哈希 | validation-hash |\n");
run(process.execPath, [
  path.join(packageOutput, "skills/shared/tools/verify-freeze.js"),
  validationFreeze,
  validationDelivery,
  path.join(iterationRoot, "releases/v0.1-review.1"),
  path.join(prototypeRoot, "releases/v0.1-review.1"),
]);
fs.rmSync(packageRoot, { recursive: true, force: true });

if (errors.length > 0) {
  console.error(`产品设计 Skill 套件校验失败（${errors.length} 项）：`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log(`产品设计 Skill 套件校验通过：${skills.length} 个 Skill，版本 ${suiteVersion}。`);
