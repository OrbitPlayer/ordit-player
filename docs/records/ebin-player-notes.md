# Ebin Player 问答记录（Monorepo 精简化与扩展设计）

> 说明：本文件整理自本次对话的问答内容，涵盖项目现状、极简化与拆包蓝图、Monorepo/Nx 取舍、分步实施任务、插件与扩展体系设计等，便于后续评审与落地。

---

## 1. 项目概况（仓库扫描与总结）

- 定位：基于 TypeScript 的现代化网页视频播放器，插件化、可扩展、支持多框架绑定（React/Vue2/Vue3/Angular）。
- 包与产物：`@orbit-player/core` v0.0.5；UMD/ESM/类型声明；样式 `dist/styles.css`。
- 关键模块：
  - 播放器实例：`src/core/Player.ts:1`
  - 播放核心：`src/core/PlayerCore.ts:1`
  - 插件管理：`src/plugin/PluginManager.ts:1`
  - 类型聚合：`src/types/core-player.ts:1`
- 构建：Rollup + TS + Babel（`rollup.config.js:1`），Tailwind 产出 CSS。
- 测试：Jest + jsdom（`tests/`）。
- 使用：ESM/UMD/工厂函数 `createPlayer`；UI 模式：native/custom/none；内置倍速插件（当前在 core 中）。

---

## 2. 精简播放器方案（不编码的方案建议）

- 总体：Headless Core + 可选 UI 包 + 插件/适配器按需加载（推荐）。
- MVP 范围（≤ 8–10KB gz 目标）：video 基础控制、typed events、惰性状态/订阅、默认原生 UI、零/近零依赖。
- 插件系统：极简生命周期与上下文，默认无头，UI 注入为可选；高频事件合帧（rAF）。
- UI 分层：阶段 1 仅原生控件；阶段 2 极简 UI 包；阶段 3 主题/响应式增强。
- 流媒体适配器：HLS/DASH 以适配器包按需引入。

---

## 3. 极简构建配置 + 拆分子包蓝图（必要兼容进核心）

- 包结构：
  - `@orbit-player/core`（最小核心，保留必要兼容）
  - `@orbit-player/ui-minimal`（极简 UI，纯 DOM/CSS）
  - `@orbit-player/plugin-manager`（插件内核）
  - `@orbit-player/plugin-playback-rate`（倍速插件）
  - `@orbit-player/compat-extras`（可选兼容增强：自动播放策略、能力检测、字幕渲染）
  - `@orbit-player/adapter-hls`/`adapter-dash`（可选流媒体适配器）
- 必要兼容（进核心）：
  - 全屏统一：标准 + webkit 事件
  - 画中画：标准 + WebKit `webkitSetPresentationMode`
  - iOS 内联：`playsInline` + `playsinline`/`webkit-playsinline`
  - 高频事件节流：`timeupdate/progress` rAF 合帧
- 非必要兼容（按需）：自动播放策略（`src/compat/autoplay.ts:1`）、能力检测（`src/compat/capabilities.ts:1`）、字幕渲染（`src/compat/subtitle.ts:1`）。
- 迁移蓝图：
  - 移除 core 内置自定义 UI（`PlayerCore.initializeCustomUI`），迁到 `ui-minimal`。
  - 将内置倍速插件迁出为独立包；`PluginManager` 迁入 `plugin-manager`。
  - 在 core 内联必要 compat，实现统一 API。
- 构建规范：ESM 优先、核心额外 UMD、`exports`/`types` 明确、`sideEffects: false`（UI 包保留样式副作用）。

---

## 4. 无历史包袱前提

- 不考虑现有使用者的兼容成本，可直接按“核心最小 + 子包”定型包名与 API。

---

## 5. 文档化输出

- 已输出《极简化与子包拆分蓝图（提案）》要点，集成在本记录中。

---

## 6. Monorepo + Nx 的优缺点（中文）

- 优点：
  - 增量构建/测试（受影响图），本地/远程缓存，CI 加速。
  - 统一命令与可视化依赖图；生成器与模板便于新增包/插件。
  - 依赖边界治理（tags/dep-constraints），统一 TS/ESLint/Prettier。
- 缺点：
  - 学习成本与配置开销；与自定义 Rollup/Jest 的整合需要额外配置。
  - 发版流程更复杂（Changesets 或 Nx Release）。
- 适用：5+ 互相依赖包、需要快速 CI 与边界治理。
- 结论：可先用 Nx package-based 轻量接入，后续视规模升级。

---

## 7. 仅用 Monorepo 是否合适

- 合适。当前阶段用 pnpm workspaces + Changesets 足够简单稳定。
- 轻量落地：根级 `pnpm -r build/test`、统一 ESLint/TS、`no-restricted-imports` 管控跨包内部引用、TS 项目引用加速类型。
- 何时升级：包 > 8、CI 变慢、需要可视化依赖/严格边界时再引入 Nx/Turbo。

---

## 8. 使用 Monorepo 的分步实施任务（不编码）

- Phase 0 准备：确认包清单、工作区与发布策略（Changesets）。
- Phase 1 核心瘦身：保留必要兼容，移除自定义 UI，精简导出。
- Phase 2 UI 包：`ui-minimal` 迁移 UI 与样式，导出 `installUIMinimal`。
- Phase 3 插件系统：`plugin-manager` + `plugin-playback-rate` 拆包。
- Phase 4 兼容增强：`compat-extras` 迁出自动播放/能力检测/字幕渲染。
- Phase 5 适配器预留：规划 `adapter-hls/dash` 的接口（不实现）。
- Phase 6 示例与文档：三套示例与组合指南、平台注意事项。
- Phase 7 构建与脚本：标准化包脚本与体积预算。
- Phase 8 质量与边界：ESLint/TS 项目引用、测试、可选 CI。
- Phase 9 版本与发布：Changesets `version/publish`。

---

## 9. 插件在内置 UI 与自定义 UI 中的扩展（UIHost 协议）

- 原则：插件默认无头；UI 贡献通过 `UIHost`/插槽注入。
- UIHost：由 UI 层实现，暴露 `register(contrib) -> unsubscribe`、`defineSlot(slot)`、`update(...)`、`onThemeChange`。
- 插槽：`control.left/center/right`、`overlay.*`、`menu.more`、`panel.right` 等，`order` 控制排序。
- 兼容：内置 UI 与自定义 UI 只要实现同一 UIHost，插件 UI 即可复用；无 UI 时降级为无头。

---

## 10. 我对“插件”和“扩展”的理解

- 插件：低权限、可插拔增强，使用生命周期钩子与上下文；默认无头，UI 注入可选；不覆写核心能力。
- 扩展：更高权限的系统级构件，可补充 UI 与能力，访问更全面的数据与管理器，能注册/替换提供者、拦截动作、集成监控等。

---

## 11. 扩展体系（Extension）设计草案

- 角色与管理：
  - `ExtensionManager`（新增）：管理扩展生命周期、权限与冲突，连接核心动作与提供者注册表，可可选绑定 UIHost。
  - `ExtensionContext`（超集）：`player/core/store`、`pluginManager`（读）、`events`、`actions`（中间件拦截）、`providers`（Fullscreen/PiP/Media/Compat 注册）、`storage.global`、`uiHost?`、`logger`、`get/setConfig`、`hasPermission`。
- 生命周期：`onRegister`（声明提供者/依赖）、`onInit`、`onEnable`、`onState`、`onEvent`、`onDisable`、`onDestroy`。
- 权限建议：`core:override`、`compat:override`、`ui:inject`、`plugins:read`、`plugins:write`（慎用）、`storage:global`、`metrics:write`、`network`。
- 关键机制：
  - 动作中间件：拦截 `play/pause/load/setCurrentTime/setVolume/setMuted/setPlaybackRate/setSource/requestFullscreen/exitFullscreen/requestPictureInPicture/exitPictureInPicture/destroy`。
  - 提供者注册：`fullscreen/pip/media/compat` 可被扩展注册与覆盖，按优先级/可用性选择激活提供者，卸载时回滚到默认。
  - UI 增强：若存在 `uiHost`，扩展可注入系统级 UI（设置面板/调试等）。
- 冲突与稳定：权限优先 + 优先级 + 显式覆盖，失败隔离与回滚，核心暴露只读/受控写接口。
- 典型扩展：Compat 增强（PiP/自动播放）、媒体适配（HLS）、手势快捷键（系统级）、监控扩展（QoE 指标）。

---

## 12. 是否保存在 ChatGPT 历史

- 视入口与设置而定：网页版通常会保留；API/CLI 场景不保证持久化。
- 已将本次问答整理为仓库文档，路径见下文。

---

## 13. 本记录落库位置

- 文件：`docs/records/ebin-player-notes.md`
- 用途：评审与决策依据；编码前的蓝图与任务清单。

---

## 14. 附：后续可选输出

- 扩展类型与上下文的完整字段清单（字段说明与权限要求）。
- 动作中间件调用顺序与错误回滚约定。
- Provider 分类与默认实现清单（Fullscreen/PiP/Media/Compat）。
- 倍速插件改造为 UI 贡献示例（契约级示例）。
- Monorepo 根/包级模板（package.json、rollup.config、tsconfig、Changesets 初始化）。
