# Monorepo 分步实施计划（责任人/依赖/工期预估）

> 范围：采用 pnpm Workspaces 的 Monorepo，将核心最小化，UI/插件/兼容增强/适配器拆分为独立子包。以下为任务分解（不涉及编码细节），供排期与人员分配参考。

## 角色说明（占位）
- FE-Core：核心与兼容负责人
- FE-UI：UI 与 UIHost 负责人
- FE-Plugin：插件与插件管理负责人
- Infra：构建、脚手架与发布
- Docs：文档与示例
- QA：用例与回归

## Phase 0 · 准备与对齐（0.5–1 天）
- 任务
  - 确认包列表与命名：core/ui-minimal/plugin-manager/plugin-playback-rate/compat-extras/adapter-hls（预留）
  - `pnpm-workspace.yaml` 检查与 `packages/` 目录规划
  - 确认版本与发布方案：Changesets
- 负责人：Infra、FE-Core
- 依赖：无
- 产出：决策记录、目录框架

## Phase 1 · 核心瘦身（必要兼容保留）（1.5–2 天）
- 任务
  - 保留必要兼容（Fullscreen/PiP/playsInline/高频事件节流）
  - 移除自定义 UI 初始化逻辑，限定 UI 模式为 native/none
  - 清理导出：仅核心 API 与类型
- 负责人：FE-Core
- 依赖：Phase 0
- 产出：最小可用 core；示例：core-native（仅原生控件）
- 风险/缓解：iOS 内联与全屏差异 → 增加手测清单

## Phase 2 · UI 最小化子包（1–1.5 天）
- 任务
  - 新建 `packages/ui-minimal`，迁移 `src/ui/**` 与样式，裁剪为极简控制条
  - 导出 `installUIMinimal(player, options?)` 与 `./styles`
- 负责人：FE-UI
- 依赖：Phase 1
- 产出：示例：core + ui-minimal
- 风险/缓解：移动端交互细节 → 保持按钮最小集、规避复杂动画

## Phase 3 · 插件系统拆包（1.5–2 天）
- 任务
  - 新建 `packages/plugin-manager`，迁移 `PluginManager` 与 `BasePlugin`
  - 新建 `packages/plugin-playback-rate`，迁移倍速插件，适配 UIHost 注册（后续）
- 负责人：FE-Plugin
- 依赖：Phase 1
- 产出：示例：core + plugin-manager + playback-rate（与 ui-minimal 组合）
- 风险/缓解：插件上下文变化 → 文档化新导入路径与用法

## Phase 4 · 可选兼容增强（1 天）
- 任务
  - 新建 `packages/compat-extras`，迁移 autoplay/capabilities/subtitle
  - core 不再导出这些能力，按需安装使用
- 负责人：FE-Core
- 依赖：Phase 1
- 产出：示例：core + compat-extras（独立 API 演示）
- 风险/缓解：能力检测差异 → 文档说明不同平台期望值

## Phase 5 · 适配器预留（0.5 天，设计）
- 任务
  - 设计 `adapter-hls` 接口（`MediaAdapter` 契约）与使用示例
  - 不实现，后续按需排期
- 负责人：FE-Core、FE-Plugin
- 依赖：Phase 4
- 产出：接口文档草案

## Phase 6 · 示例与文档（1 天）
- 任务
  - 新增三个示例：core-native / core-ui-minimal / core-plugins-rate
  - 编写组合指南、平台兼容注意事项
- 负责人：Docs、FE-Core、FE-UI、FE-Plugin
- 依赖：Phase 2/3/4
- 产出：docs 与可运行示例

## Phase 7 · 构建与脚本（0.5–1 天）
- 任务
  - 标准化每包脚本：build/test/lint/type-check
  - `sideEffects` 与 `exports` 设置；核心额外 UMD
  - 体积预算：filesize 或 size-limit
- 负责人：Infra
- 依赖：Phase 2/3/4
- 产出：一致的构建产物与体积报告

## Phase 8 · 质量与边界（1 天）
- 任务
  - 根级 ESLint/TSConfig；包内 tsconfig 继承；`no-restricted-imports`
  - Jest：核心（状态/事件/销毁/全屏/PiP）与 UI/插件最小用例
  - 可选 CI：全量 `pnpm -r`，缓存 node_modules 与 jest 缓存
- 负责人：Infra、QA、各 FE
- 依赖：Phase 2/3/4/7
- 产出：本地/CI 质量闸口

## Phase 9 · 版本与发布（0.5–1 天）
- 任务
  - Changesets 初始化、version 与 publish 流程
  - 首发包：core/ui-minimal/plugin-manager/plugin-playback-rate/compat-extras
- 负责人：Infra、Docs
- 依赖：Phase 7/8
- 产出：npm 包发布与变更日志

## 总工期预估
- 约 6–9 天（单人并行少、串行多时），多人并行可压缩到 4–6 天。
- 关键路径：Phase 1 → Phase 2/3 → Phase 7/8/9。

## 风险与缓解
- 体积超标：严格预算与构建报告；必要时进一步裁剪 UI/依赖。
- 兼容分歧：先以核心“必要兼容”为准，extras 文档说明差异与降级策略。
- API 变动：因无历史包袱，尽快定型核心 API，减少后续大幅调整。

