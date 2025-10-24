# OrbitPlayer

轻量、模块化、可扩展的视频播放器。核心最小，仅提供必要能力；UI/插件/适配器按需引入，不用不打包。

## 快速了解
- 架构总览：docs/architecture/overview.md
- 插件使用与约定：docs/plugins/usage-and-conventions.md
- 贡献路线图：docs/records/contribution-roadmap.md
- 版本计划：docs/records/release-plan-0.1.0.md
- 启动指引（组织/仓库/品牌/发布）：docs/records/orbitplayer-bootstrapping.md

## 目标
- 核心最小（FS/PiP/iOS/事件节流）
- 扩展可插拔（Action Hooks / Providers / Derivers）
- UI 子路径导出（installMinimalUI / styles）
- ESM 优先，tree‑shaking 友好

## 路线
- 0.1.0：核心增强 + 轻量扩展点 + UI 子路径
- 0.2.x：HLS 适配器、兼容增强、UI 插槽拓展

## 开发与测试
- 安装依赖：pnpm i
- 构建所有包：pnpm build
- 单元测试（Vitest）：pnpm test（默认 jsdom 环境）
- 示例（仅 core）：pnpm dev:core-demo 打开 http://localhost:5173
- 端到端（Playwright）：pnpm test:e2e（会先启动示例）

说明：当前包作用域为 `@orbit-player/*`，在本地工作区内无需发布即可互相引用。

### 示例页说明（core-only）
- 地址：examples/core-only
- 默认视频源：Google 公共示例 WeAreGoingOnBullrun.mp4
- 功能：输入 URL 后点击“加载”，使用底部按钮进行播放/暂停/进度/音量/倍速/FS/PiP 操作。
- 提示：受浏览器自动播放与跨域策略影响，建议先静音（默认已静音）。
