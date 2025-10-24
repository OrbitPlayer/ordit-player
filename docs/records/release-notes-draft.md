# OrbitPlayer 0.1.0（草案）

亮点
- 核心最小可用：播放控制、状态快照、精准订阅
- 轻量扩展点：Action Hooks、State Derivers
- Provider：Fullscreen/PiP 默认实现，可替换
- UI 独立包：@orbit-player/ui（可选引入）

API 摘要（@orbit-player/core）
- 控制：play/pause/load/setSource/setCurrentTime/setVolume/setMuted/setPlaybackRate
- 视图：requestFullscreen/exitFullscreen/requestPiP/exitPiP
- 状态：getState/subscribe(cb, keys?)/flush
- 扩展：registerActionHook、registerStateDeriver、setFullscreenProvider、setPiPProvider
- 事件：on/off/emit（包含 statechange）

开发与测试
- 构建：pnpm -w build
- 单测：pnpm test（Vitest，jsdom，覆盖率报告）
- 示例：pnpm dev:core-demo（core-only）
- E2E：pnpm test:e2e（静态构建+sirv；CI可运行）

Breaking Changes
- 组织与作用域切换：@ebin-player/* → @orbit-player/*

