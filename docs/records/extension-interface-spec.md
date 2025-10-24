# 扩展体系（Extension）接口定义清单（草案）

> 目标：在现有插件体系之外，提供高权限、可覆写能力的扩展机制，支持动作拦截、中台化能力提供者（Fullscreen/PiP/Media/Compat）、系统级 UI 扩展与全局存储。本文为接口与行为契约草案，便于后续编码与测试落地。

## 1. 术语与范围
- 插件（Plugin）：低权限、可插拔增强，默认无头；通过 PluginManager 管理，不能覆写核心能力。
- 扩展（Extension）：高权限、系统级增强；可注册/替换能力提供者、拦截动作、汇总插件数据，可选 UI 扩展；由 ExtensionManager 管理。
- 提供者（Provider）：能力实现的可选候选，如 FullscreenProvider、PiPProvider、MediaAdapter、CompatProvider。
- 动作（Action）：对核心能力的标准化调用，如 play/pause/load、requestFullscreen、requestPictureInPicture 等。

## 2. 权限模型（建议）
- `core:override`：允许注册/替换核心提供者与动作中间件。
- `compat:override`：允许覆盖兼容策略（如 PiP/Fullscreen 细节）。
- `ui:inject`：允许向 UIHost 注册系统级 UI 贡献。
- `plugins:read`：可读取插件清单、配置与服务。
- `plugins:write`（慎用）：可注册/卸载插件或修改配置。
- `storage:global`：读写全局 KV 存储。
- `metrics:write`、`network`：指标上报与网络访问。

## 3. 动作与中间件
- ActionName（建议最小集）：
  - `play` `pause` `load` `setCurrentTime` `setVolume` `setMuted` `setPlaybackRate`
  - `setSource`
  - `requestFullscreen` `exitFullscreen`
  - `requestPictureInPicture` `exitPictureInPicture`
  - `destroy`
- Action 结构：
```ts
interface Action<T = any> {
  type: ActionName;
  payload?: T;
  meta?: Record<string, unknown>;
}
```
- 中间件签名（洋葱模型）：
```ts
type Next = (action: Action) => Promise<unknown>;
interface ActionMiddleware {
  (action: Action, ctx: ExtensionContext, next: Next): Promise<unknown>;
}
```
- 执行顺序：按注册顺序执行；可通过 `priority` 影响顺序（数值大者先）。
- 失败与回滚：中间件需捕获自身异常并妥善返回/透传；ExtensionManager 兜底捕获，保证核心不崩溃。

## 4. 提供者注册表（Providers）
- 通用注册接口：
```ts
interface ProviderEntry<T> { impl: T; priority?: number; id?: string }
interface ProviderRegistry<T> {
  register(entry: ProviderEntry<T>): void;           // 需要 core:override / compat:override
  unregister(id: string): void;
  getActive(): T;                                    // 选取优先级最高且可用的实现
  list(): ProviderEntry<T>[];
}
```
- FullscreenProvider：
```ts
interface FullscreenProvider {
  isFullscreen(): boolean;
  request(element: HTMLElement): Promise<void>;
  exit(): Promise<void>;
  onChange(handler: () => void): () => void;
}
```
- PiPProvider：
```ts
interface PictureInPictureProvider {
  isActive(video: HTMLVideoElement): boolean;
  request(video: HTMLVideoElement): Promise<void>;
  exit(video: HTMLVideoElement): Promise<void>;
}
```
- MediaAdapter（示例：HLS/DASH）：
```ts
interface MediaAdapter {
  canPlay(src: string, mime?: string): boolean;
  attach(video: HTMLVideoElement, src: string, opts?: Record<string, unknown>): Promise<void>;
  detach(): Promise<void>;
}
```
- CompatProvider（可选）：封装自动播放策略、能力检测等（默认不在核心中激活）。

## 5. 扩展生命周期与定义
```ts
interface ExtensionMeta {
  id: string;
  version: string;
  displayName?: string;
  description?: string;
  requires?: Record<string, string>;  // 依赖范围，如 core 版本
  capabilities?: string[];
}

type ExtensionPermission =
  | 'core:override' | 'compat:override' | 'ui:inject'
  | 'plugins:read' | 'plugins:write' | 'storage:global'
  | 'metrics:write' | 'network';

interface ExtensionHooks<Config = unknown, Exports = unknown> {
  onRegister?(ctx: ExtensionContext): void | Promise<void>;
  onInit?(ctx: ExtensionContext): void | Promise<void>;
  onEnable?(ctx: ExtensionContext): void | Promise<void>;
  onState?(prev: Readonly<PlayerState>, next: Readonly<PlayerState>, reason?: string): void;
  onEvent?<T extends PlayerEventType>(event: PlayerEventBase<T>, ctx: ExtensionContext): void;
  onDisable?(ctx: ExtensionContext): void | Promise<void>;
  onDestroy?(ctx: ExtensionContext): void | Promise<void>;
}

interface ExtensionDefinition<Config = unknown, Exports = unknown> extends ExtensionHooks<Config, Exports> {
  meta: ExtensionMeta;
  defaultConfig?: Config;
  validateConfig?(config: unknown): { valid: boolean; errors?: string[] };
  configVersion?: number;
  migrations?: Array<{ from: number; to: number; migrate: (oldConfig: unknown) => unknown }>;
}
```

## 6. 扩展上下文（ExtensionContext）
```ts
interface ExtensionContext {
  // 播放器与核心
  player: PlayerInstance;                      // 对外 API
  core: {                                      // 受控暴露，避免直接替换内部方法
    getVideoElement(): HTMLVideoElement;
  };
  store: {
    getState(): PlayerState;
    subscribe(cb: (s: PlayerState) => void, keys?: (keyof PlayerState)[]): () => void;
  };

  // 插件管理（默认只读）
  pluginManager: {
    list(): string[];                          // 插件 ID 列表
    getConfig<T = unknown>(pluginId: string): T | undefined;
    getService<T = unknown>(name: string): T | undefined;
    // 需权限 plugins:write 时才可用：
    use?(def: PluginDefinition): void;
    unuse?(id: string): void;
    updateConfig?<T = unknown>(id: string, partial: Partial<T>): void;
  };

  // 事件与动作
  events: {
    on<T extends PlayerEventType>(event: T, cb: (e: PlayerEventBase<T>) => void): () => void;
    off<T extends PlayerEventType>(event: T, cb: (e: PlayerEventBase<T>) => void): void;
    emit<T extends PlayerEventType>(event: T, data?: EventPayloadMap[T]): void;
    onAny(cb: (e: PlayerEvent) => void): () => void;
  };
  actions: {
    use(mw: ActionMiddleware, priority?: number): () => void;    // 注册中间件
    dispatch(action: Action): Promise<unknown>;                  // 走中间件再落到核心
  };

  // 能力提供者注册
  providers: {
    fullscreen: ProviderRegistry<FullscreenProvider>;
    pip: ProviderRegistry<PictureInPictureProvider>;
    media: ProviderRegistry<MediaAdapter>;
    compat?: ProviderRegistry<unknown>;
  };

  // UI 扩展（可选）
  uiHost?: UIHost;  // 与 UIHost 协议一致（参考 UI 扩展设计）

  // 存储与配置
  storage: {
    get<T = unknown>(key: string): T | undefined;
    set<T = unknown>(key: string, value: T): void;
    delete(key: string): void;
    keys(): string[];
  };
  getConfig<T = unknown>(): T;
  setConfig<T = unknown>(partial: Partial<T>): void;

  // 其他
  logger: Logger;
  hasPermission(perm: ExtensionPermission): boolean;
}
```

## 7. 冲突处理与优先级
- Provider 冲突：按 `priority` 选择最高者作为激活实现；若实现不可用（运行期开关/异常），回退到次优或核心默认。
- 中间件冲突：并存，按 `priority` + 注册时间排序；统一由 ExtensionManager 管理链路。
- 覆写策略：需 `core:override`/`compat:override` 权限；可显式声明“替代某扩展的提供者”。

## 8. UIHost 集成（摘要）
- `UIHost` 由 UI 包实现，扩展/插件通过 `ctx.uiHost?.register(contrib)` 注入 UI 控件。
- 插槽与排序规则：`control.left/center/right`、`overlay.*`、`menu.more`、`panel.right` 等；`order` 越小越靠左/上。
- 主题：通过 CSS 变量与 `onThemeChange` 联动。

## 9. 错误与稳定性
- 扩展必须幂等、可清理：`onDestroy` 回滚所有注入（中间件/提供者/UI/订阅）。
- ExtensionManager 负责失败隔离：单扩展异常不影响核心与其他扩展。
- 严格权限检查：无权限的写操作拒绝并记录告警。

## 10. 性能与测试要点
- 高频路径（timeupdate/progress）依赖核心节流；扩展侧避免重活于回调内。
- 合同测试：
  - 中间件顺序与异常隔离
  - Provider 激活/回退与冲突
  - 无 UI 场景下的降级
  - 权限与写操作拦截

> 备注：本清单为“接口与契约”草案，具体落地时可按包划分：`@orbit-player/extension-core`（管理器与类型）、具体扩展若干（compat/media/metrics/gesture）。
