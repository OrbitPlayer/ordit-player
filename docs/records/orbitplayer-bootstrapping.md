# OrbitPlayer 启动指引（组织/仓库/品牌/发布）

## 1. 组织与命名
- GitHub 组织：OrbitPlayer
- npm Scope：@orbit-player（推荐，易读且规范）
- 核心包：@orbit-player/core（UI 走子路径导出）
- 插件/适配器：@orbit-player/plugin-xxx、@orbit-player/adapter-hls 等

## 2. 仓库初始化
- 新建仓库：core（或 orbit-player-core），MIT 许可，保护 main 分支
- 目录结构：
  - src/core, src/plugin, src/ui, src/types, src/styles
  - docs/architecture, docs/plugins, docs/records, examples/core-native, examples/core-ui
- 构建：Rollup 多入口（核心 + UI），d.ts 产物
- exports：
  - ".": { import, require, types }
  - "./ui": { import, types }
  - "./ui/styles": "./dist/ui/styles.css"
- sideEffects: false（样式单独引入）
- 质量：TS/ESLint/Prettier、Jest(jsdom)、size-limit
- CI：GitHub Actions（install → lint → test → build → size）

## 3. 最小能力（0.1.0-rc）
- Core：HTMLVideoElement 管理、typed 事件、状态与精准订阅、FS/PiP 统一、iOS playsInline、rAF 合帧
- 轻量扩展点：
  - Providers（FS/PiP setter+reset）
  - Action Hooks（before/after + priority）
  - State Derivers（progressPercent/firstFrameCost）
- UI 子路径：installMinimalUI + 样式（2–3 基础控件）
- 文档与示例：README 三步上手、架构图（ASCII）、插件约定、示例 2 个

## 4. 发布策略
- 0.1.0-rc：npm tag=next；0.1.0：latest
- 变更日志：standard-version；语义化版本
- 关键词：video-player, modular, plugin, typescript, hls, dash

## 5. 老包引导（@orbit-player/core）
- README 顶部加迁移提示与链接：主线迁移至 OrbitPlayer
- 说明：老包用于另一条路线或实验；避免破坏性改动

## 6. 品牌与传播
- 徽章：npm version/downloads、bundle size、license、types
- README 首屏：一句话价值、3 步上手、架构图链接、最小动图（后补）
- Topics/keywords：video-player, modular, plugin, hls, dash, typescript

## 7. 里程碑（4 周）
- M0：仓库骨架 + 核心最小可用
- M1：Providers/Action Hooks/Derivers
- M2：UI 子路径 + 示例
- M3：HLS 适配器 MVP 与 compat-*（可选）
