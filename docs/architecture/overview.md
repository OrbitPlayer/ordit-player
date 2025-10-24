# Ebin Player 架构设计（总体设计 · 详细设计 · 落地实施）

> 版本：v1 · 面向当前仓库与近期落地；不引入重量级“扩展体系”，在插件机制上增加轻量扩展点；自定义 UI 与核心并列存放，通过子路径导出按需引入，不影响主包体积。

## 0. 架构总览图

```
+------------------------- App (使用方) -------------------------+
| import PlayerInstance from '@orbit-player/core'                |
| (可选) import { installMinimalUI } from '@orbit-player/ui'    |
| (可选) import { SomePlugin } from '@orbit-player/plugin-xxx'  |
+---------------------------------------------------------------+

   new PlayerInstance ───────────────▶ [PlayerInstance]
                                      │
                                      │ controls
                                      ▼
                                 [PlayerCore] ── manages ──▶ <video>
                                      │
        rAF throttle ◀─────────────── │ ────────── media events
                                      ▼
                             [PlayerStore] ⇄ subscribers (UI/Plugins)

[PluginManager] ◀──── PlayerInstance
      │  ctx.player/events/services
      ▼
   Plugins ... ──────(可选 UI 贡献)──────▶ [UIHost/Minimal UI]

可选注入：
- Providers: Fullscreen/PiP/Media（覆盖核心默认）
- MediaAdapter(HLS/DASH)：attach/detach 到 <video>
- Compat Extras：autoplay/capabilities/subtitle（以插件/模块接入）
```

### 0.1 典型时序（ASCII，无兼容性依赖）

初始化流程（创建 → 绑定事件 → 首次状态同步）
```
App
  │ new PlayerInstance(container, options)
  ▼
PlayerInstance ----create----> PlayerCore ----append----> <video>
  │                                   │
  │            bind media/fullscreen/pip events         │
  │                                   │
  │ <----- get initial state ---------┘
  │
  └──► PlayerStore.setState(initial)
           │
           └──► subscribers (UI/Plugins) receive first snapshot
```

播放与状态传播（含 Hooks 合帧节流）
```
UI/Plugin click/play
  │
  ├─► ActionHooks.before('play')  (可选，多路，按优先级)
  │
  └─► PlayerInstance.play()
         │
         └─► PlayerCore.play() ──► <video>.play()
                                      │
                                      ├─► 'play' event
                                      ├─► 'timeupdate' (高频)
                                      └─► ...
         ▲                                │
         │  Core.updateState() ◄──────────┘
         │
         ├─► PlayerInstance.schedule(rAF)
         │        └─► PlayerStore.setState(snapshot)
         │                    └─► subscribers(UI/Plugins) 更新视图/逻辑
         │
         └─► ActionHooks.after('play')  (可选)
```

全屏与画中画（Provider 覆盖 + 事件回传）
```
UI fullscr btn
  │
  └─► PlayerInstance.requestFullscreen()
         │
         └─► FullscreenProvider.request(container)
                  │
                  └─► browser fullscreen enter
                          │
                          └─► 'fullscreenchange' on document
                                   │
                                   └─► PlayerCore.emit('fullscreenchange')
                                           │
                                           └─► PlayerStore.notifyEvent
                                                   └─► UI/Plugins 感知变更

PiP 同理：PlayerInstance.requestPictureInPicture() → PiPProvider.request(video)
```

### 0.2 状态数据流（ASCII）

```
<video> media events
    │
    ▼
PlayerCore.updateState()  -- snapshot -->
    │
    ▼
PlayerInstance.schedule(rAF)
    │
    ▼
PlayerStore.setState(snapshot)
    │
    ├─► UI (render minimal controls / slots)
    ├─► Plugins (logic/UI contributions)
    └─► Telemetry/Observers (QoE/metrics)
```

## 1. 总体设计

### 1.1 目标与原则
- 核心最小：核心只负责 video 基础控制、状态、必要兼容（Fullscreen/PiP/playsInline/高频节流）。
- 按需引入：UI、兼容增强、协议适配器、功能插件均可单独引入；不用不打包。
- 稳定契约：公开 API 与类型清晰，扩展点固定，利于生态贡献与长期维护。
- 体积优先：ESM 优先、tree‑shaking 友好；核心 gz 目标 ≤ 8–10KB。
- 渐进演进：先交付“可用的最小集合”，再按扩展点逐步增强。

### 1.2 分层与模块
- Core（`src/core`）：
  - PlayerCore：video 元素生命周期、媒体事件到状态映射、必要兼容、视图控制（FS/PiP）。
  - PlayerInstance：对外 API 门面，协调 Core/Store/Plugin，管理订阅、合帧同步与销毁。
- Store（`src/core/PlayerStore.ts`）：
  - 惰性快照 + 精准订阅（`subscribe(keys?)`），typed 事件分发与状态流。
- Plugin（`src/plugin`）：
  - PluginManager、BasePlugin、插件上下文；插件默认无头，UI 注入走 UIHost（后续）。
- UI（`src/ui`，与核心并列）：
  - Minimal UI + UIHost（后续）：控制条、插槽、主题（CSS 变量）、与 PluginManager 的桥接。
  - UI 作为独立包：`@orbit-player/ui`（JS）与 `@orbit-player/ui/styles`（CSS）。
- Compat（必要内联 + 可选增强）：
  - 必要兼容（进核心）：Fullscreen/PiP 统一、iOS playsInline、事件节流。
  - 可选增强（独立包/插件）：autoplay 策略、能力检测、字幕渲染、手势等（后续）。
- Adapters（协议适配）：
  - HLS/DASH 等以“媒体适配器”注入实现（可放独立包，按需引入）。

### 1.3 包与导出（多包）
- 包：
  - `@orbit-player/core`：核心 API 与类型。
  - `@orbit-player/ui`：最小 UI，样式通过子路径 `@orbit-player/ui/styles` 导入。
- 构建：各包使用 Rollup；类型 d.ts 同步产出；`sideEffects: false`（样式除外）。

---

## 2. 详细设计

### 2.1 Core（PlayerCore/PlayerInstance）
- PlayerCore
  - 创建/管理 `<video>`；设置默认属性：`preload: 'metadata'`、`playsInline: true`、海报/尺寸等。
  - 事件监听：标准媒体事件；状态更新（合帧）、生命周期（INIT/READY/PLAYING/...）。
  - 必要兼容：
    - Fullscreen：`requestFullscreen/exitFullscreen/isFullscreen` 统一，监听 `fullscreenchange` 与 `webkitfullscreenchange`。
    - PiP：标准 `requestPictureInPicture/exitPictureInPicture` + WebKit `webkitSetPresentationMode` 兜底。
    - iOS 内联：设置 `playsInline`、`playsinline`、`webkit-playsinline` 属性。
  - UI 初始化：默认 `native/none`；自定义 UI 不在 Core 内部创建，由 UI 子路径引入时安装。
- PlayerInstance
  - 外观 API：play/pause/load/setCurrentTime/setVolume/setMuted/setPlaybackRate/getState/subscribe/on/off/emit/destroy；元素访问、FS/PiP API。
  - 与 Store：高频事件（`timeupdate/progress`）rAF 合帧同步；精准订阅 keys。
  - 与插件：内置 PluginManager；后续 UI 安装时注入 UIHost 到插件上下文。

### 2.2 Store（状态/事件）
- 单一真相：核心快照只读暴露；写入统一经 Core 方法。
- 订阅优化：`subscribe(cb, keys?)` 支持按键监听，减少无关重渲染。
- 事件桥：typed 事件，支持全量或按类型订阅。

### 2.3 Plugin（插件）
- PluginManager/ BasePlugin：已有实现；维持“默认无头”的设计。
- 插件上下文：`player/logger/on/off/emit/get/setConfig/storage`、插件间事件、服务注册/发现。
- 推荐用法：显式 import + `player.use(...)`；插件工厂 `createXxxPlugin(config)` 注入初始配置。
- 配置变更：优先经插件 API；如需统一入口可提供 `player.updatePluginConfig(id, partial)` 转发到 Manager。

### 2.4 UI（可选，子路径导入）
- Minimal UI：
  - 控件最小集：播放/暂停、进度/时间、音量/静音、全屏、（可选）倍速挂点。
  - 插槽（后续）：`control.left/center/right`、`menu.more`；贡献排序 `order`。
  - 主题：CSS 变量（主色/文本/背景/对比度/高度/圆角）。
- UIHost（后续）：
  - `register(contrib) -> unsubscribe`、`defineSlot(slot, mount)`、`update(id, patch)`、`onThemeChange(cb)`。
  - `installMinimalUI(player, options)` 内部创建 UIHost，并通过 `player.pluginManager.setUIHost(host)` 注入；未安装 UI 时插件降级无头。

### 2.5 轻量扩展点（不引入“大扩展体系”）
- Action Hooks（v1.5）
  - 目的：在不改核心代码路径的前提下，插入前/后置逻辑（降级策略/埋点/轻覆写）。
  - 动作集：`play/pause/load/setCurrentTime/setVolume/setMuted/setPlaybackRate/setSource/requestFullscreen/exitFullscreen/requestPictureInPicture/exitPictureInPicture/destroy`。
  - API：`registerActionHook({ before?, after?, priority? }): () => void`；优先级降序，异常隔离。
- Providers（v1.5）
  - 槽位：`FullscreenProvider`、`PiPProvider`（可选：`MediaAdapter`）。
  - API：`setFullscreenProvider(p)` / `setPiPProvider(p)`（返回 `reset()`）；默认实现留在核心。
- State Derivers（v1.5）
  - 只读派生：`progressPercent`、`firstFrameCost` 等，通过 `registerStateDeriver(id, compute)` 合并到可订阅快照；不写回核心。

### 2.6 兼容策略
- 核心内联：Fullscreen/PiP 统一、iOS playsInline、事件节流。
- 可选增强：autoplay 策略（静音回退/交互恢复）、能力检测（codec/MSE/EME/HLS 原生）、字幕渲染增强等以插件/独立模块按需引入。

### 2.7 插件加载策略（共识）
- 默认：显式 import + 显式 use（或工厂），最利于 tree‑shaking 与稳定构建。
- 未来：提供 Vite/Rollup 构建期“自动注入器”，读取声明式清单→注入 import/use，减少样板但保持显式心智。
- 不建议：仅安装即自动发现启用，或运行时拉远程脚本启用（体积/安全/稳定性风险）。

### 2.8 构建与导出
- Rollup 多入口：
  - `src/index.ts` → `dist/ebin-player.esm.js` / UMD + `dist/ebin-player.d.ts`
  - `src/ui/index.ts` → `dist/ui/index.esm.js` + `dist/ui/index.d.ts`
  - `src/ui/styles.css`（由 Tailwind 或原生 CSS 生成）→ `dist/ui/styles.css`
- package.json `exports`：
  - `".": { import, require, types }`
  - `"./ui": { import, types }`
  - `"./ui/styles": "./dist/ui/styles.css"`
- sideEffects：`false`；样式作为单独导入。

### 2.9 性能与资源
- 高频事件 rAF 合帧；订阅 keys 降低无关更新。
- 插件/钩子执行 O(n)，n 保持很小；异常隔离。
- 销毁：取消帧同步、解绑事件、撤销 provider 覆盖、卸载插件，移除 video。

### 2.10 测试与质量
- 核心：状态/事件/销毁/FS/PiP 路径；合帧节流行为。
- UI：插槽注册/排序/显示、控件交互。
- 插件：初始化/配置变更/卸载、服务/事件通信、与 UIHost 的注入/更新。
- 扩展点：Action Hooks 顺序与隔离、Provider 覆盖/回退、Deriver 合并与订阅粒度。
- 体积：filesize/size‑limit；类型检查 + Lint（限制跨目录内部引用）。

### 2.11 安全与稳定
- 不在核心内做网络请求；插件与适配器的网络能力通过上层明确控制。
- 错误不冒泡：插件/钩子/适配器内部 try/catch 并记录日志。
- UI 与核心解耦：主入口永不 import UI；UI 仅消费公开 API。

---

## 3. 落地实施任务细化（分阶段）

> 注：以下为实施清单（不涉及实际编码），用于计划管理与验收。若结合 Monorepo，可将适配器/兼容增强拆到独立包；UI 与核心在同包通过子路径导出。

### Phase A（核心必要能力 · 0.5–1 天）
- 内容：
  - Fullscreen/PiP 调用“间接化”，实现 `setFullscreenProvider/setPiPProvider`；默认 provider 内置。
  - iOS playsInline 与属性设置核对；高频事件节流路径确认。
- 验收：
  - 回归 FS/PiP 行为；provider 覆盖与 `reset()` 回滚；iOS 内联不强制全屏。

### Phase B（Action Hooks · 0.5 天）
- 内容：
  - 在 PlayerInstance 层实现 `registerActionHook`（before/after + priority）。
  - 覆盖动作：play/pause/setSource/requestFullscreen/requestPictureInPicture/destroy（首批）。
- 验收：
  - 钩子执行顺序正确，异常隔离；“自动播放静音回退”示例通过。

### Phase C（State Derivers · 0.5–1 天）
- 内容：
  - `registerStateDeriver(id, compute)`；`subscribe(keys?)` 支持派生键。
- 验收：
  - `progressPercent/firstFrameCost` 派生示例；派生更新不回写核心。

### Phase D（UI 子路径 · 1–1.5 天）
- 内容：
  - 新增入口 `src/ui/index.ts` 与 `styles`；实现 `installMinimalUI(player, options)`（最小控件）。
  - UIHost（可选 v1）：`register/defineSlot/update/onThemeChange` 最小实现；与 PluginManager 注入对接。
  - Rollup 多入口与 exports 子路径配置。
- 验收：
  - 不引 UI 时主 bundle 不增大；静态/动态导入 UI 工作正常；最小 UI 控件可控。

### Phase E（HLS 适配器 · 1 天，可选）
- 内容：
  - `setMediaAdapter(adapter)` 与示例 `adapter-hls`（`canPlay/attach/detach`）。
- 验收：
  - m3u8 源自动接管；错误/事件桥接正确；可以 detach 回退直连 src。

### Phase F（兼容增强 · 各 0.5 天，可选）
- 内容：
  - `compat-autoplay`（静音回退/交互恢复，基于 Action Hook）。
  - `compat-capabilities`（codec/MSE/EME/HLS 原生检测）。
- 验收：
  - 示例页面验证策略有效；能力检测输出符合预期。

### Phase G（可观测/输入增强 · 各 ~1 天，可选）
- 内容：
  - `telemetry-basic`（事件/错误/QoE 上报适配器）。
  - `plugin-hotkeys`、`plugin-gestures`（基础操作）。
- 验收：
  - 本地 mock 上报；键盘/触摸操作与核心 API 联动正确。

### 文档与示例（贯穿）
- 文档：
  - 插件使用与约定（已新增：`docs/plugins/usage-and-conventions.md`）。
  - 本架构文档与各阶段小结。
- 示例：
  - `core-native`（仅核心原生控件）
  - `core-ui`（核心 + UI 子路径）
  - `core-plugins-ui`（核心 + UI + 倍速插件 贡献）

### 风险与缓解
- 体积回归：
  - 不在主入口 import UI；UI 独立入口与动态导入；启用 size 限制与构建报告。
- 兼容差异：
  - iOS/Android/桌面差异文档化；提供降级策略示例（autoplay/fallback）。
- API 演进：
  - 先定型核心 API 与扩展点；破坏性改动集中在小版本初期交付。

---

## 4. 开源协作与演进
- 插件使用范式：显式 import + use（或工厂）；未来可选构建期自动注入。
- 社区贡献方向（Good First Issues 已提供模板）：
  - UI 主题/缩略图/清晰度/倍速独立插件
  - DASH/投屏/DRM 适配器，广告、i18n、A11y、错误重试、Telemetry 适配器
- 约束：扩展均仅使用公开 API/事件/派生状态，不触达核心私有实现；保持包体积预算与契约测试。

---

如需将本方案进一步细化为“接口签名级别”的任务单（按文件/函数列变更点），可在 Issue 中提出，我们将基于 Phase A–G 生成对应的编码清单与验收用例。
