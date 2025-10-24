# 0.1.0 版本计划（草案）

> 目标：在不破坏现有 API 的前提下，落地“核心增强 + 轻量扩展点 + UI 子路径”的第一阶段能力，便于后续生态扩展。

## 范围（Features）
- Providers（必要能力间接化）
  - setFullscreenProvider / setPiPProvider（返回 reset()）
  - 默认 Provider 内置于核心，覆盖不影响原有行为
- Action Hooks（前/后置钩子）
  - registerActionHook({ before?, after?, priority? })
  - 首批覆盖动作：play/pause/setSource/requestFullscreen/requestPictureInPicture/destroy
- State Derivers（只读派生）
  - registerStateDeriver(id, compute)
  - 示例派生：progressPercent/firstFrameCost
- UI 子路径（最小实现）
  - 新入口：@orbit-player/ui（installMinimalUI）
  - 样式：@orbit-player/ui/styles（CSS 变量主题）
  - 与 PluginManager 对接：setUIHost(host)（可选）

## 不在本次范围（后续）
- MediaAdapter 槽位与 HLS 适配器（0.2.x 或 next 通道）
- 完整 UI 插槽协议与丰富控件（逐步增强）
- 自动化构建期注入器（Vite/Rollup）

## 兼容与破坏性变更
- 无破坏性变更：保留现有 API；新增均为增量能力
- 主入口不引入 UI 代码；UI 以子路径导出，确保不用不打包

## 文档与示例
- 更新 README：徽章、3 步上手、Architecture/Plugins 文档链接（已完成）
- 新增 docs：architecture/overview.md、plugins/usage-and-conventions.md（已完成）
- 示例（最小）：
  - core-native（仅核心 + 原生控件）
  - core-ui（核心 + UI 子路径）
  - core-plugins-ui（核心 + UI + 倍速示例）

## 发版渠道与里程碑
- 分支：feature/0.1.0-core-ux
- 标签：v0.1.0（latest）
- 时间：完成 Phase A–D 后发布（参考 docs/architecture/overview.md）

## 风险与回退
- 体积回归：检查构建报告与 size-limit；UI 未引入时核心体积不应增长
- 兼容差异：iOS 内联/全屏回归；失败时回退默认 Provider
- 回退方案：发布前打 next 标签进行短期灰度；必要时回滚到 0.0.5
