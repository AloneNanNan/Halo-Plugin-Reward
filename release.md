<h1 align="center">Halo-Plugin-Reward 1.1.0</h1>

<p align="center">
  <a href="https://github.com/AloneNanNan/Halo-Plugin-Reward/issues">反馈与建议</a> ｜ <a href="https://qm.qq.com/q/onMpJjYvgQ">交流群</a> ｜ <a href="https://docs.nanzhiy.cn/reward/index.html">使用文档</a>
</p>

## 更新说明

欢迎使用 **打赏插件 v1.1.0**。本次更新适配 Halo 2.28.0，后台打赏页接入新的统一页面布局、列表工具栏与悬浮批量操作栏，支持深色模式与新日期时间选择器，同时补充交易单号查重与角色权限说明。

此版本要求 Halo 2.28.0 或更高版本。

## 站点兼容

- 新增 适配 Halo 2.28.0，插件最低支持版本提升至 2.28.0
- 优化 后台打赏页接入 Halo 2.28 统一页面布局，页头、内容留白与分页样式与其他后台页面一致
- 优化 后台界面配色、圆角与状态标签跟随 Halo 2.28 主题与深色模式，切换浅色或深色外观后显示更协调
- 优化 打赏时间输入改用新的日期时间选择器，支持一键清空

## 记录提交与限流

- 优化 限流来源 IP 改由 Halo 2.28 按可信代理配置解析，反向代理后可识别真实访客、防止伪造转发头绕过限流
- 修复 同一交易单号可重复提交到多条待确认或已确认记录的问题

## 权限与角色

- 优化 打赏记录查看与打赏记录管理两个权限模板补充说明文案，在角色管理与授权选择权限时可直接看到各自的作用范围

## 其它

- 升级 Gradle Wrapper 至 9.9.4，Halo 构建平台升级至 2.28.0，DevTools 与 Lombok 插件同步更新
- 升级控制台构建依赖至 Vue 3.5、Vite 8、Vitest 5、ESLint 10 等，TypeScript 固定在 6.0
- 通过依赖覆盖将 minimatch 统一至 11.0.19，清除旧版本与安全告警
- 新增自动构建发布、Halo 应用商店同步、依赖自动更新与代码安全扫描工作流
- 更新 README 与接口文档中的环境要求、代理与限流说明
- 更新开发约定、提交规范与贡献指南，精简代码与文档中的冗余注释
- 版本号提升至 v1.1.0

## 本次更新处理的 Issue 与 PR

### Issue

- #1 [Bug] [1.0.0] 三处问题反馈：提交成功文案与状态不符、限流不解析 X-Forwarded-For、交易单号缺格式校验

### PR

- #2 升级 actions/setup-java 至 v6
- #3 升级 Gradle 与 Halo 构建依赖
- #6 升级控制台依赖并修复类型检查兼容与安全告警

**Full Changelog**: https://github.com/AloneNanNan/Halo-Plugin-Reward/compare/v1.0.0...v1.1.0
