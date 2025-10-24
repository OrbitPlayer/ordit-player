# 插件使用与约定（推荐实践）

> 目标：统一插件的使用方式与行为约定，保证按需引入、良好可维护性与可扩展性。本规范不强制编码风格，仅约束外部契约与基本实践。

## 推荐用法：显式引入 + 启用（首选）

- 显式 import 插件包，再通过 `player.use(...)` 启用，最利于 Tree‑shaking 与可控性。

示例：直接启用现成插件实例
```ts
import { PlayerInstance } from '@orbit-player/core';
import { PlaybackRatePlugin } from '@orbit-player/plugin-playback-rate';

const player = new PlayerInstance(container, {/* core options */});
player.use(PlaybackRatePlugin);
```

示例：插件工厂（推荐插件侧导出）
```ts
import { PlayerInstance } from '@orbit-player/core';
import { createPlaybackRatePlugin } from '@orbit-player/plugin-playback-rate';

const player = new PlayerInstance(container, {});
player.use(createPlaybackRatePlugin({ defaultRate: 1.25 }));
```

说明：
- 显式 import 最清晰，避免“魔法发现/自动启用”。
- 插件工厂让配置在安装时就注入，减少外部强行改内部配置的耦合。

## 配置与生命周期约定

- 初始配置：
  - 推荐通过“插件工厂”注入：`player.use(createXxxPlugin(config))`。
  - 或插件在 `defaultConfig` 基础上自处理。
- 运行期更新配置：
  - 优先通过插件自身暴露的 API/命令/服务来修改。
  - 如需统一入口，可提供：`player.updatePluginConfig(pluginId, partial)`（内部转发到 PluginManager）。
- 卸载/替换插件：
  - `player.unuse('plugin-id')` → `player.use(newPlugin)`。
- 插件基线规范（建议）：
  - `meta.id` 全局唯一；提供 `version/displayName/description`。
  - `defaultConfig` + `validateConfig(config)`（返回 `{valid, errors?}`）。
  - 生命周期幂等：`onInit/onDestroy` 可重复调用、可完全清理；异常内部消化并日志记录。
  - 体积预算：建议单插件 ≤ 4–8KB gz；只使用公开 API/事件，不访问核心私有实现。
  - UI 约定：不直接操作宿主 UI DOM。待 UI 插槽/Host 就绪后，通过稳定接口注入（可后续升级）。

## 进阶建议（可选）

- 插件能力暴露：
  - 通过 `registerService/getService` 暴露能力（如 `playbackRate.set`），供其他插件或上层调用。
  - 通过 `onPluginEvent/emitPluginEvent` 进行点对点事件通信。
- Typed 事件与状态：
  - 使用类型安全的事件签名与 `subscribe(keys?)` 精准订阅，减少无关更新开销。
- 性能实践：
  - 高频事件（`timeupdate/progress`）下避免重活；按需节流/合帧。

## 错误处理与可观测性

- 插件内部异常需 try/catch 并记录日志，不应导致播放器崩溃。
- 建议与可观测性方案集成（如 `@orbit-player/telemetry-basic`）：
  - 记录关键指标：起播时间、卡顿次数、错误信息、用户交互等。

## 未来自动化（构建期增强，保持显式心智）

- 不改变“显式启用”原则的前提下，可提供构建工具减少样板：
  - Vite/Rollup 插件：读取一份插件清单文件，在构建期自动注入 `import + player.use(...)`。
  - 支持动态 `import()` 实现按需分包；SSR/CSP 环境建议使用同步 import。
- 不建议：仅凭安装就自动发现启用，或运行时从远程拉取脚本启用（体积、安全、稳定性隐患）。

## 最小插件模板（参考）

```ts
import type { PluginDefinition, PluginContext } from '@orbit-player/core';

type Config = { defaultRate?: number; options?: Array<{ value: number; label: string }>; };

export function createPlaybackRatePlugin(initial?: Config): PluginDefinition<Config, void> {
  const meta = {
    id: 'builtin.playback-rate',
    version: '1.0.0',
    displayName: 'Playback Rate',
    capabilities: ['ui:inject']
  } as const;

  const defaultConfig: Config = { defaultRate: 1, options: [{ value: 0.5, label: '0.5x' }, { value: 1, label: '1x' }, { value: 1.5, label: '1.5x' }, { value: 2, label: '2x' }] };

  return {
    meta,
    defaultConfig,
    validateConfig(config: unknown) {
      const c = config as Partial<Config>;
      const ok = !c || typeof c.defaultRate === 'number';
      return { valid: ok, errors: ok ? [] : ['defaultRate must be number'] };
    },
    async onInit(ctx: PluginContext) {
      const conf = { ...defaultConfig, ...(initial || {}) };
      // 安装时根据配置初始化，必要时注册服务/API
      if (typeof conf.defaultRate === 'number') {
        ctx.player.setPlaybackRate(conf.defaultRate);
      }
    },
    onDestroy(_ctx) {
      // 清理事件/DOM/定时器等资源
    }
  };
}
```

---

如需将此规范同步到 README 或生成“插件模板仓库”，可在 Issue 中提出，我们会根据优先级安排。 
