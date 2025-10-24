# 开源贡献路线图与分工建议（按需引入，分步实现）

> 目标：明确“你负责的核心与基础能力（可按需引入，分步实现）”与“社区适合贡献的功能/生态扩展”，并给出优先级与参考包名，便于协作与规划。

## 你负责（基础能力 + 核心扩展点，按需引入）

- P0 核心扩展点（优先）
  - 动作钩子 Action Hooks（before/after + priority）
  - 能力提供者 Providers（Fullscreen/PiP；可选 MediaAdapter）
  - 状态派生 Derivers（如 progressPercent、首帧耗时）
- P0 协议适配（最小版）
  - HLS 适配器：`@orbit-player/adapter-hls`（`canPlay/attach/detach` + 错误/事件桥接）
- P1 UI 基座（最小实现）
  - `@orbit-player/ui-minimal`（基础控件，纯 DOM/CSS；可选少量插槽：`control.left/right`, `menu.more`）
- P1 兼容增强（按需拆包）
  - `@orbit-player/compat-autoplay`（静音回退、交互恢复；基于 Action Hook）
  - `@orbit-player/compat-capabilities`（codec/MSE/EME/HLS 原生能力检测）
- P2 可观测性基础
  - `@orbit-player/telemetry-basic`（事件/错误/首帧/卡顿次数；Console/HTTP 适配器）
- P2 快捷键/手势（基础版）
  - `@orbit-player/plugin-hotkeys`（空格/方向键/J L/数字跳转）
  - `@orbit-player/plugin-gestures`（双击快进/快退、滑动音量/亮度/进度）
- P3 字幕增强（轻量）
  - `@orbit-player/subtitles-core`（VTT/SRT 解析与样式；优先使用浏览器原生 track）

说明：以上均建议为独立包，满足“按需引入、可渐进实现”的原则；每个包保持体积小、API 清晰、示例完备。

## 社区适合贡献（功能增强 + 生态适配，独立演进）

- 高优先功能增强
  - UI 缩略图预览（VTT sprite）
  - UI 主题包（暗色/品牌色）
  - 清晰度/画质选择器（固定清晰度 + 自动）
  - 将倍速从示例抽离成独立包：`@orbit-player/plugin-playback-rate`
- 协议与平台适配
  - `@orbit-player/adapter-dash`（dash.js）
  - 投屏适配器（Chromecast/AirPlay/DLNA）
  - DRM/EME 基础封装（Widevine/FairPlay/PlayReady，接口设计为主）
- 业务与生态
  - 广告最小集成（VAST/VMAP）
  - 下载/离线（片段导出 demo）
  - 国际化（词典 + 切换）
  - 无障碍 A11y（ARIA/焦点管理/对比度）
- 可观测与容错
  - telemetry-* 上报适配器（GA/HTTP/Prometheus Gateway）
  - 错误重试/备用源插件（指数回退）
- 其他“小而美”增强
  - 水印/截图/GIF、A-B 循环、书签/片段管理
  - 自定义右键菜单/更多设置面板

说明：以上能力场景差异大、第三方依赖多，适合社区以“一个能力一个包”的方式贡献与维护。

## 分步实施（你的路线图，建议顺序）

1) Phase A（P0，1–2 天）：Action Hooks + Fullscreen/PiP Providers（含默认实现与 setter）
2) Phase B（P0，0.5–1 天）：State Derivers（+ 精准订阅）
3) Phase C（P0/P1，1 天）：`@orbit-player/adapter-hls`（最小实现）
4) Phase D（P1，1–1.5 天）：`@orbit-player/ui-minimal`（基础控件 + 2–3 插槽）
5) Phase E（P1，0.5 天/包）：`compat-autoplay`、`compat-capabilities`
6) Phase F（P2，1 天）：`telemetry-basic`、`plugin-hotkeys`
7) Phase G（P2，1 天）：`plugin-gestures`（基础）

每步产出：独立 npm 包 + 最小示例 + 简短测试；核心不引入第三方依赖。

## Good First Issues 建议（标签/验收点）

- 统一标签：`good-first-issue`、类型标签（`plugin`/`ui`/`adapter`/`compat`/`telemetry`）
- 通用验收：
  - 有 README（用法 + API + 示例）
  - 有类型声明（TS）
  - 有最小用例与截图/GIF（可选）
  - 体积预算（≤ 4–8KB gz，视能力而定）

推荐优先发布的 8 个 issues：
1) 将倍速抽离为独立包（plugin）
2) 清晰度/画质选择器（plugin + ui）
3) UI 主题包（ui）
4) 缩略图预览（ui）
5) Telemetry HTTP 适配器（telemetry）
6) DASH 适配器（adapter）
7) 国际化基础（ui/i18n）
8) A11y 加强（ui/a11y）

---

> 维护边界：核心不引第三方；协议/平台/生态能力走独立包；插件/适配器仅使用公开 API/事件/派生状态，避免耦合核心内部。
