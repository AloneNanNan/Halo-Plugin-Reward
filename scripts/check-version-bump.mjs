// @ts-check
// 供 CI 判断是否该发版：plugin.yaml 的 spec.version 是否较上一提交增大且为合法 semver，
// 同时校验 gradle.properties 的 version 与之一致（AGENTS 硬规则：两处必须相同）。
// 可独立运行：node scripts/check-version-bump.mjs [基线版本]，缺省基线 = HEAD~1 中的 plugin.yaml。
// 退出码：0 = 应触发构建；1 = 不触发。stdout 始终输出 JSON。
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const PLUGIN_YAML = new URL("../src/main/resources/plugin.yaml", import.meta.url);
const GRADLE_PROPERTIES = new URL("../gradle.properties", import.meta.url);
const PLUGIN_YAML_PATH = "src/main/resources/plugin.yaml";

/**
 * 只读 spec 块下的 version：plugin.yaml 里 metadata 与 spec.requires 都可能出现 "version" 字样，
 * 直接全文取第一个 version 键会随文件结构调整而失效。
 * @param {string} content
 */
function readPluginVersion(content) {
  const lines = content.split(/\r?\n/);
  let inSpec = false;
  for (const line of lines) {
    if (/^spec:\s*$/.test(line)) {
      inSpec = true;
      continue;
    }
    if (!inSpec) continue;
    // 顶格的下一行说明已离开 spec 块
    if (/^\S/.test(line)) {
      inSpec = false;
      continue;
    }
    const matched = line.match(/^\s+version:\s*["']?([^"'\s#]+)["']?/);
    if (matched) return matched[1].trim();
  }
  return null;
}

/**
 * 读 gradle.properties 的 version：本工程版本号写在属性文件里，build.gradle 不声明 version。
 * @param {string} content
 */
function readGradlePropertiesVersion(content) {
  return content.match(/^version\s*=\s*([^\s#]+)/m)?.[1]?.trim() ?? null;
}

// 基线：显式参数优先；否则取 HEAD~1 提交中的 plugin.yaml（首次提交时无历史 → null）
/** @param {string | undefined} explicit */
function readBaselineVersion(explicit) {
  if (explicit) return explicit;
  try {
    const content = execFileSync("git", ["show", `HEAD~1:${PLUGIN_YAML_PATH}`], {
      encoding: "utf8",
    });
    return readPluginVersion(content);
  } catch {
    return null;
  }
}

// semver 解析（x.y.z，允许 -预发布 后缀），非法返回 null
/** @param {unknown} raw */
function parseVersion(raw) {
  const m = String(raw).match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/);
  if (!m) return null;
  if ([m[1], m[2], m[3]].some((part) => part.length > 1 && part.startsWith("0"))) {
    return null;
  }
  if (
    m[4]
      ?.split(".")
      .some((part) => /^\d+$/.test(part) && part.length > 1 && part.startsWith("0"))
  ) {
    return null;
  }
  return { major: +m[1], minor: +m[2], patch: +m[3], pre: m[4] ?? "" };
}

// a > b → 1；a == b → 0；a < b → -1
/**
 * @param {{ major: number; minor: number; patch: number; pre: string }} a
 * @param {{ major: number; minor: number; patch: number; pre: string }} b
 */
function compareVersions(a, b) {
  if (a.major !== b.major) return a.major > b.major ? 1 : -1;
  if (a.minor !== b.minor) return a.minor > b.minor ? 1 : -1;
  if (a.patch !== b.patch) return a.patch > b.patch ? 1 : -1;
  if (a.pre === b.pre) return 0;
  if (!a.pre) return 1; // 正式版大于同版本号的预发布
  if (!b.pre) return -1;
  const aParts = a.pre.split(".");
  const bParts = b.pre.split(".");
  const length = Math.max(aParts.length, bParts.length);
  for (let index = 0; index < length; index++) {
    if (index >= aParts.length) return -1;
    if (index >= bParts.length) return 1;
    const aPart = aParts[index];
    const bPart = bParts[index];
    if (aPart === bPart) continue;
    const aNumeric = /^\d+$/.test(aPart);
    const bNumeric = /^\d+$/.test(bPart);
    if (aNumeric && bNumeric) {
      return BigInt(aPart) > BigInt(bPart) ? 1 : -1;
    }
    if (aNumeric !== bNumeric) return aNumeric ? -1 : 1;
    return aPart > bPart ? 1 : -1;
  }
  return 0;
}

const pluginVersion = readPluginVersion(readFileSync(PLUGIN_YAML, "utf8"));
const gradlePropertiesVersion = readGradlePropertiesVersion(
  readFileSync(GRADLE_PROPERTIES, "utf8"),
);
const consistent = Boolean(pluginVersion) && pluginVersion === gradlePropertiesVersion;

const baseline = readBaselineVersion(process.argv[2]);
const cur = pluginVersion ? parseVersion(pluginVersion) : null;
const base = baseline ? parseVersion(baseline) : null;

// 触发条件：两处版本一致、格式合法，且（无历史基线 或 当前 > 基线）
const trigger = Boolean(
  cur && consistent && (baseline === null || (base !== null && compareVersions(cur, base) > 0)),
);

console.log(
  JSON.stringify(
    {
      version: pluginVersion,
      gradlePropertiesVersion,
      consistent,
      baseline,
      valid: Boolean(cur),
      trigger,
    },
    null,
    2,
  ),
);
process.exit(trigger ? 0 : 1);
