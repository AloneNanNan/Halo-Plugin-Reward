# 贡献指南

欢迎参与 **打赏插件（plugin-reward）** 的开发。本项目是 Halo 插件，构建分后端（Gradle + Java）与控制台前端（Vue + Vite）两部分，构建方式与普通前端项目略有不同，动手前建议先看一下这份说明。

这里只写参与贡献的流程：准备环境、本地调试、自检、提交 PR。代码库知识（目录约定、构建产物、权限模型、注释规范、发布说明写法以及常见坑）统一放在根目录的 [`AGENTS.md`](./AGENTS.md)，修改代码前请先读对应章节。使用 AI 辅助开发时，也请先让工具阅读 AGENTS.md 的「硬规则」，并由你自己把关提交与推送。

## 开始之前

- 小改动（错别字、文案、样式微调等）可以直接提 PR。
- 新功能或较大的改动，建议先开 [Issue](https://github.com/AloneNanNan/Halo-Plugin-Reward/issues/new/choose) 说明想法，确认方向后再动手。
- Bug 反馈请使用 Issue 模板；使用上的疑问可先查阅 [README](./README.md) 与 [`dev/`](./dev) 下的接口文档。

## 快速开始

环境要求：**Halo >= 2.27.0**、**JDK 21**、**Node.js 22+** 与 **pnpm 9**；用 DevTools 起本地 Halo 还需要 **Docker**。

```bash
# 克隆项目（Fork 后请 clone 你自己的仓库）
git clone https://github.com/AloneNanNan/Halo-Plugin-Reward.git
cd Halo-Plugin-Reward

# 安装控制台前端依赖
pnpm --dir ui install
```

常用命令：

| 命令 | 作用 |
| --- | --- |
| `./gradlew haloServer` | 起本地 Halo（Docker），默认 <http://localhost:8090/console>，账号 `admin` / `admin` |
| `./gradlew reload` | 把当前代码热加载进本地 Halo |
| `./gradlew clean build` | 完整构建：控制台 UI → 插件 JAR，产物在 `build/libs/` |
| `./gradlew compileJava` | 只编译后端，改 Java 时快速验证 |
| `pnpm --dir ui build` | 只构建控制台 UI（含 `vue-tsc` 类型检查） |
| `pnpm --dir ui dev` | 控制台 UI 的 watch 模式 |
| `pnpm --dir ui lint` | 控制台 UI 的 oxlint + eslint 检查（带 `--fix`） |

> 说明：`build/`、`ui/build/` 都是构建产物，勿手改也勿提交。注意 `src/main/resources/static/dist/` 是主题侧 `/reward` 页面用的**手写**脚本与样式（不是构建产物），需要随代码提交。

## 本地调试

1. `./gradlew haloServer` 启动后，在后台「插件」里启用打赏插件，进入设置完成收款码等配置。
2. 打开 <http://localhost:8090/reward> 查看看前台页面；提交一条记录后到「内容 → 打赏」确认，确认后应出现在赞助者墙。
3. 主题侧片段可在任意主题模板中用 `th:replace="~{plugin:plugin-reward:reward-modal :: button}"` 引用。
4. 爱发电相关功能需要开发者 `user_id` 与 API Token：Token 存进 Halo 的「密钥」后在插件设置里选择，**不要写进代码或配置文件**。回调地址为 `https://你的域名/apis/api.reward.nanzhiy.cn/v1alpha1/afdian/webhook`，本地调试需要公网可达地址。

## 提交前自检

仓库的 CI（`.github/workflows/ci.yaml`）只在 push 到 `main` 且插件版本提升时构建并发布，PR 阶段不会自动构建，提交前请先在本机跑通：

```bash
./gradlew clean build     # 后端编译 + 控制台 UI 构建 + 打包，必须通过
git status --short        # 确认没有 build/、ui/build/、node_modules、generated-images 混入
```

改到下列内容时，请额外做一次冒烟验证：

| 改动范围 | 冒烟项 |
| --- | --- |
| 前台模板或 `static/dist` | `/reward` 页面样式、二维码放大、弹窗提交、赞助者墙加载更多 |
| 后台记录页 | 列表、筛选、确认 / 拒绝、批量操作、CSV 导出（用表格软件打开确认无公式执行） |
| 权限模板 | 只给「查看」权限的角色应看不到新增 / 导出 / 批量 / 确认 / 删除 |
| 爱发电 | 「同步爱发电」能拉到订单，昵称头像补全；回调能入库 |
| 设置表单 | 新增或改名的字段能在后台保存并读到 |

## 交互与视觉一致性

新增功能时，请先参考插件已有的实现（前台脚本与样式、后台 Vue 组件、表格与弹窗的交互写法、接口错误的提示方式等），能复用就直接复用，保持与现有页面一致的交互与视觉，不要自己另写一套。

## 提 PR 流程

整体流程：Fork 仓库 → 新建分支 → 修改代码 → 本地自检 → 提交 → 发起 PR。

### 1. 建分支

```bash
git checkout -b feat/xxx        # 新功能
git checkout -b fix/xxx         # 修复
git checkout -b refactor/xxx    # 重构
git checkout -b docs/xxx        # 文档
```

### 2. 提交信息规范

格式：`<type>: <中文描述>`，关联 issue 时在末尾加 `(#N)`，多个用空格分隔。

- 常用 `type`：`feat`（新功能）、`fix`（修复）、`refactor`（重构）、`perf`（性能）、`style`（界面视觉表现调整）、`docs`（文档）、`build`（构建脚本、依赖、打包）、`ci`（CI 与工作流）、`chore`（杂项，如版本号、目录调整）、`revert`（回滚）；各类型的选取原则见 [AGENTS.md](./AGENTS.md) 的「提交规范」。
- 关联的 issue 编号写在括号里，多个用空格分隔（如 `(#17 #19)`）。
- 一次提交只做一件事；复杂改动在正文用 `-` 逐项列出；只说明最终交付的改动，不要写开发过程。

示例：

```
feat: 支持按状态筛选打赏记录
fix: 修复弹窗提交成功后按钮无法再次点击
```

> 完整规则（含 AI 侧约束）见 AGENTS.md 的「提交规范」。

### 3. PR 描述模板

PR 描述可以参考下面的结构，方便维护者快速了解改动：

```markdown
## 改动内容

（这次改了什么，一句话或列表说明）

## 为什么需要

（修复的问题 / 需求背景）

## 验证方式

（本地跑过哪些命令，在哪个 Halo 版本上验证过，如何复现验证）

## 是否涉及设置项 / 权限 / 数据模型

（改动了 settings.yaml、role-templates.yaml 或 RewardRecord 字段？是的话说明对现有站点的影响）

## 参考的开源项目

（如有参考或复用其他开源项目，请注明项目、链接与许可证；没有可写「无」）
```

## 其他

- **注意事项**：不要修改版本号（`src/main/resources/plugin.yaml` 的 `spec.version` 与 `gradle.properties` 的 `version`，由维护者按发布节奏统一提升），也不要提交构建产物；版本号与构建产物相关说明见 AGENTS.md 的「硬规则」。
- **发布 / CI 流程文件**：`.github/workflows/`、`build.gradle` 等涉及自动构建、发版与商店发布，确需调整时请先开 Issue 沟通。
- **功能与设置项**：不要擅自删除已有功能、修改默认值或公开行为；调整 `extensions/settings.yaml` 设置项时需同步 `config/` 字段与 `RewardConfigVo`（改动会影响到现有站点的已存设置，请在 PR 中说明）。
- **参考开源项目与第三方资源**：参考或复用其他开源项目的代码、样式或思路时，请在 PR 中注明项目、链接与许可证；不要删除第三方资源已有的版权 / 许可证信息。
- **PR 范围**：一个 PR 尽量聚焦一件事，不要夹带无关重构或修改。
- **数据与安全**：涉及访客隐私字段（联系方式、交易单号）、导出、权限、外部请求的改动，请在 PR 描述中写明影响面；爱发电 Token 只存 Halo 密钥，不要在日志、截图或描述中泄露原文。
- **报 Bug / 提建议**：请在 [Issues](https://github.com/AloneNanNan/Halo-Plugin-Reward/issues) 中说明 Halo 版本、插件版本、复现步骤与预期结果。
- **许可证**：本项目基于 [GPL-3.0](./LICENSE) 开源，提交贡献即代表同意代码以 GPL-3.0 协议分发。项目最初由 Halo 官方脚手架 [`halo-dev/plugin-starter`](https://github.com/halo-dev/plugin-starter) 生成。
