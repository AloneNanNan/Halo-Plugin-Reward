# GitHub Actions 工作流说明

## 总览

| 工作流 | 触发方式 | 用途 |
| --- | --- | --- |
| `ci.yaml` | push 到 `main`（版本提升时）/ 手动 | 构建插件包 + 质量门 + 发布 GitHub Release，并派发事件通知 CD |
| `cd.yaml` | Release 发布（tag 以 `v` 开头）/ 手动 / 被 ci 派发 | 把 Release 中的插件包同步到 Halo 应用商店 |
| `codeql.yml` | push / PR 到 `main` / 手动 | CodeQL 静态安全扫描（Java + 前端），结果见仓库 `Security → Code scanning` |

辅助脚本与配置：

| 文件 | 用途 |
| --- | --- |
| `scripts/check-version-bump.mjs` | 读取 `plugin.yaml` 的 `spec.version` 与 `gradle.properties` 的 `version`，校验两处一致、semver 合规、且较上一提交提升；可本地独立运行 |
| `.github/dependabot.yml` | 每月自动开 PR 升级 Actions 版本、`ui/` 的 npm 依赖与 Gradle 依赖 |

## 发版流程（推荐路径）

1. 修改 `gradle.properties` 的 `version` 与 `src/main/resources/plugin.yaml` 的 `spec.version`（**两处必须相同**）
2. 推送到 `main`
3. `ci.yaml` 检测到版本提升 → 构建 → 质量门 → 建 tag `v<version>` → 发布 Release（上传 JAR）→ 派发 `plugin-release` 事件
4. `cd.yaml` 被派发事件唤起 → 下载 JAR → 校验 → 同步到 Halo 应用商店

本地可以先自检版本检测结果：

```bash
node scripts/check-version-bump.mjs          # 基线取 HEAD~1
node scripts/check-version-bump.mjs 1.0.0    # 指定基线，验证判定逻辑
```

退出码 `0` = 会触发构建，`1` = 不会。

## ci.yaml — 构建与发布

**触发**：

- **push 到 `main`**：版本未提升、格式不合规、或两处版本不一致时整个 job 跳过（只打印检测结果，不构建）
- **手动（workflow_dispatch）**：用于「重新发布当前版本」（如 Release 资产丢失）。**不支持在 CI 里改版本号**——发新版本必须先提升版本号再推送，否则会与仓库状态不一致

**手动参数**：

| 参数 | 默认 | 说明 |
| --- | --- | --- |
| `publish` | `true` | `false` 时仅构建并上传 artifact，不创建 Release |
| `tag` | 空 | 留空按版本推导为 `v<version>`；填写时必须与推导结果一致，否则不发布 |
| `release-type` | `latest` | `pre-release` 会给 Release 打上预发布标记；版本号自带 `-beta.1` 这类后缀时也会自动标记，避免被当成最新正式版 |
| `sync-halo` | `true` | `false` 时向 Release 说明注入 `<!-- skip-halo-sync -->`，CD 检测到即跳过商店同步（适用于「只发 Release、暂不上架」） |

**质量门**（任一失败即终止，不会产出错误的 Release）：

1. `gradle.properties` 与 `plugin.yaml` 版本号一致
2. 版本号符合 semver（应用商店要求 `MAJOR.MINOR.PATCH`，可带 `-beta.1` 之类后缀）
3. 产物 `build/libs/plugin-reward-<version>.jar` 存在
4. JAR 内 `plugin.yaml` 的 `version` 与本次版本一致
5. JAR 内含 `ui/ui-plugin.json`（控制台产物缺失说明前端没构建成功）
6. JAR 内含 `logo.png`（应用商店要求清单 logo 可解析）

**幂等与安全**：

- tag 已存在且指向当前提交 → 跳过创建；指向别的提交 → 失败（版本号被复用，继续发布会覆盖已发布制品）
- Release 已存在 → `--clobber` 更新资产
- `concurrency` 按分支串行，避免并发上传同一个 Release

## cd.yaml — 同步应用商店

**触发**：`release: published`（tag 以 `v` 开头）/ 手动输入 tag / 被 `ci.yaml` 派发的 `plugin-release`

> CI 用 `GITHUB_TOKEN` 创建的 Release **不会**触发 `release: published`（GitHub 防递归机制），所以 `ci.yaml` 末尾显式派发 `repository_dispatch`。

**同步前校验**：

1. Release 说明不含 `skip-halo-sync` 标记
2. 附件中存在 JAR
3. JAR 内可读到 `plugin.yaml`（否则不是合法插件包）

**令牌未配置时的行为**：`HALO_PAT` 为空只输出 warning、不失败。首次上架前可以先只发 Release，配好令牌后手动重跑本工作流补同步。

## 需要配置的 Secrets

| Secret | 必填 | 说明 |
| --- | --- | --- |
| `HALO_PAT` | 同步应用商店时必填 | 在 Halo 官网个人中心创建个人令牌，勾选「应用市场开发者 > 版本管理」（如需同步 README 再加「同步 GitHub README」） |
| `APP_ID` | 同步应用商店时必填 | 应用市场中的应用 ID，形如 `app-xxxxxxxx`，见应用管理页面 |

配置位置：仓库 `Settings → Secrets and variables → Actions`。

## codeql.yml — 安全扫描

- **Java**：`build-mode: manual`，先跑 `./gradlew compileJava` 再分析。`compileJava` 不依赖 `processResources`，不会触发前端构建，因此无需安装 `ui` 依赖
- **前端**：`build-mode: none`，纯静态分析，无需构建
- 手动触发时可选 `security-extended` / `security-and-quality` 查询套件，默认用标准安全查询
- 同一分支有新提交时取消旧扫描（`cancel-in-progress: true`）
- 私有仓库需要 GitHub Advanced Security 才能使用，本仓库为公开仓库

## dependabot.yml — 依赖更新

每月自动开 PR：Actions 版本、`ui/` 的 npm 依赖、Gradle 依赖。Gradle 中 Halo platform 版本的提升可能影响兼容性，合并前需要真机验证。

合并 `ui/` 的依赖 PR 后，本地跑一次 `./gradlew clean build` 确认产物正常（`ui/build/`、`ui/node_modules/` 不入库，构建时自动安装依赖）。

## 其他约定

- **版本号来源**：`plugin.yaml` 的 `spec.version` 与 `gradle.properties` 的 `version` 必须同步；两处不一致时 CI 直接失败
- **tag 格式固定为 `v<version>`**，与应用商店版本号一致（`v1.0.0` → `1.0.0`）
- **预发布版本**（如 `1.0.0-beta.1`）：版本号合法即可构建发布，Release 会带预发布标记；应用商店是否接收预发布版本官方文档未明确，以提交结果为准
- **产物只有 JAR**：`plugin.yaml` 在 JAR 内，不需要单独上传
- **Release 说明**：仓库根目录存在 `release.md` 时用其内容作为 Release 说明（写法见 AGENTS.md 的「更新日志规范」），不存在则用 GitHub 自动生成的提交记录
- **ci.yaml 不跑 PR**：版本未提升时 push 只跑版本检测（几秒），不会编译；PR 阶段只有 `codeql.yml` 扫描（Java 仅 `compileJava`），完整构建与打包仍以本地 `./gradlew clean build` 为准
