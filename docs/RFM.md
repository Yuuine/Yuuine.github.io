# RFM 开发说明

> 相关文档：[README](../README.md)（怎么跑起来）、[ARCHITECTURE](./ARCHITECTURE.md)（RFM 独立落地页的架构与取舍）、[REDIRECTS](./REDIRECTS.md)。

RFM 是站点里的独立产品介绍页，包含中英文首页和技术文档。它**不使用个人站的公共布局**：有自己的 root layout、自己的样式文件（不加载站点的 tokens / base / components，也不渲染 `SiteChrome`），视图、文案、样式和内容都在 `rfm` 相关目录里独立维护。

## 页面与路由

| 页面 | 路径 | 入口 |
|---|---|---|
| 中文首页 | `/rfm/` | `src/app/(rfm-zh)/rfm/(home)/page.tsx` |
| 中文技术文档 | `/rfm/features/` | `src/app/(rfm-zh)/rfm/features/page.tsx` |
| 中文文档章节 | `/rfm/features/<slug>/` | `src/app/(rfm-zh)/rfm/features/[slug]/page.tsx` |
| 英文首页 | `/rfm/en/` | `src/app/(rfm-en)/rfm/en/(home)/page.tsx` |
| 英文技术文档 | `/rfm/en/features/` | `src/app/(rfm-en)/rfm/en/features/page.tsx` |
| 英文文档章节 | `/rfm/en/features/<slug>/` | `src/app/(rfm-en)/rfm/en/features/[slug]/page.tsx` |

- 两组路由各有独立 root layout：`app/(rfm-zh)/layout.tsx`、`app/(rfm-en)/layout.tsx`，只提供 `<html>/<body>` 与 `geist` 自托管字体；这两个 layout 同时引入主站共用的 `components/Snowfall.tsx` 与 `styles/snowfall.css`，所以 RFM 页面也有和主站一致的冬季雪花（`z-index: 40`，在悬浮顶栏 `50`、抽屉 `80+` 与图的放大灯箱 `100` 之下；只在每年 11 月 15 日至次年 3 月 1 日按北京时间显示，见 `components/Snowfall.tsx#isSnowSeason`）。顶栏最右侧同样有主站同款的飘雪开关（`components/SnowToggle.tsx`，标签在 `copy.ts` 的 `nav.snowLabel`），偏好与主站共用 `localStorage` 的 `snow` 键。
- 样式由各路由的嵌套 layout 引入：首页 `(home)/layout.tsx` → `rfm.css` + `rfm-topbar.css`；技术文档 `features/layout.tsx` → `rfm-features.css`（Tailwind）+ `rfm-topbar.css` + `rfm-docs.css`。
- 目录速查：

| 内容 | 位置 |
|---|---|
| 视图与组件 | `src/views/rfm/` |
| 中英文文案 | `src/views/rfm/copy.ts`（只有简中 / 英文，不走字典） |
| 下载、仓库、许可等外链 | `src/views/rfm/links.ts` |
| 技术文档内容 | `src/content/rfm/docs/<slug>.zh.mdx` / `<slug>.en.mdx` |
| 内容源配置 | `source.config.ts`、`src/lib/rfm-docs-source.ts`、`next.config.mts` |
| 样式 | `src/styles/pages/rfm-theme.css`、`rfm.css`、`rfm-topbar.css`、`rfm-docs.css`、`rfm-features.css` |
| 截图、图标、文档图 | `public/rfm/`（文档图在 `public/rfm/docs/`） |

## 首页

`RfmView`（服务端）套 `RfmShell` 外壳与 `RfmTopbar` 悬浮顶栏。要改文案改 `copy.ts` 的 `hero` / `meta` / `nav` / `footer` 两套；要改下载地址或仓库地址改 `links.ts`。

- **主界面截图**：`RfmScreenshot`（客户端）渲染截图按钮，点击打开灯箱；灯箱用共用外壳 `RfmLightbox`（Portal 到 body、Esc / 点遮罩关闭、焦点锁在浮层内、关闭后焦点回到触发按钮），样式是 `rfm.css` 的 `.rfm-lightbox`。注意灯箱不在 `.rfm` 节点里，所以 `.rfm-lightbox` 的颜色直接写成具体值，不依赖 `--rfm-*` 变量。
- **版本号与安装包大小**：`RfmVersionLine` / `RfmVersionBadge` 经 `latestRelease.ts` 在浏览器里取 GitHub API 的 `releases/latest`；失败回退到 jsDelivr 上的 `Cargo.toml` 版本，再失败用 `latestRelease.ts` 里的静态快照（与最近一次 Release 一致）。结果写进 sessionStorage，1 小时有效。这是**全站唯一在运行期发外部请求的地方**，请求失败不影响页面其余部分。

## 明暗主题

- 机制与主站一致：主题只写在 `<html>` 的 `is-dark-mode` class 上，偏好存 `localStorage` 的 `theme` 键（默认浅色）。两份 RFM root layout（`(rfm-zh)/layout.tsx`、`(rfm-en)/layout.tsx`）在 `<body>` 最前注入 `src/lib/theme.ts#THEME_PREPAINT_SCRIPT`，首屏绘制前恢复 class，深色访客不会看到闪白。
- 顶栏切换：`RfmTopbar` 的右侧动作区放 `RfmThemeToggle`（与主站 `ThemeToggle` 共用 `toggleColorTheme`：有 View Transitions 时淡入切换，`prefers-reduced-motion` 直接切）；图标显隐由 `html` class 控制，文案在 `copy.ts#nav.themeLabel`。≤639 时顶栏隐藏 GitHub 图标（首页 hero 与页脚仍有链接），给语言、飘雪、主题按钮留出宽度。
- 暗色令牌分层：`rfm-theme.css` 管根级 `color-scheme` 与切换过渡；`rfm.css` 覆盖 `--rfm-*`、`rfm-topbar.css` 覆盖 `--rt-*`（含玻璃底、边框、阴影、hover、激活页签）、`rfm-docs.css` 覆盖 `--rd-*`、`rfm-features.css` 覆盖 Tailwind 语义变量。配色沿用冷灰 + Windows 蓝：暗底 `#0e1014`、面板 `#16191f`、强调蓝 `#6ea8ff`；主按钮在暗色下反转为浅底深字（`--rfm-on-strong`）。
- 文档页里原先硬编码的浅色（正文选中、行内代码、表格底、代码块底与文件名栏、复制按钮、高亮 / diff 行、图框与角标、提示块、实现细节、分页卡片、移动抽屉、页脚）都收进 `--rd-*` 令牌；暗色值写在 `html.is-dark-mode .rfm-docs-shell`。
- 代码高亮：`source.config.ts` 用 `catppuccin-latte`（浅）/ `catppuccin-mocha`（暗）双主题，Shiki 把暗色写进 `--shiki-dark*` 变量；`rfm-docs.css` 在暗色下切换 `pre` 与 `span` 的文字颜色（背景仍由 `.line` 控制，高亮行背景不被覆盖），代码块底 `--rd-code-bg: #1e1e2e`、文件名栏 `--rd-code-bar-bg`。
- 文档图：`diagram-kit.mjs` 的 SVG 颜色输出为带浅色 fallback 的 CSS 变量（`var(--rd-diag-blue-fill, #eef4ff)` 等），变量定义在 `rfm-docs.css` 的 `:root`（浅色）与 `html.is-dark-mode`（暗色）；正文内联图与 Portal 到 body 的灯箱副本都继承 `html` 上的变量，无需两套 SVG，drawio 源仍写浅色值。首页 `main-window.png` 保留浅色应用截图，只适配外框与阴影。

## 技术文档

### 结构

- 三栏：左侧章节导航（256px，吸顶不滚动，四组八章）、中间 markdown 渲染区（约 688px）、右侧本页目录（224px，吸顶不滚动，单层平铺、全部条目左对齐同级，当前项左侧为蓝色短竖条）；≤1023 左侧导航收进顶栏开关的抽屉，≤1179 隐藏本页目录。排版参数与响应式细节见 `src/styles/pages/rfm-docs.css` 与 [ARCHITECTURE](./ARCHITECTURE.md)。
- 文档页正文是白色地板；页脚 `RfmFeaturesShell` 的 `<footer className="rfm-docs-footer">` 用站点浅灰底 `#f4f5f6` + 顶线，与正文区分。
- 章节页眉：正文列顶部直接是 `h1`，标题下紧跟一行元信息（`4,318 字　≈ 12 分钟　更新于 2026-12-31`，英文 `4,318 words　12 min read　Updated 2026-12-31`；每项前 14px 线性图标（文字 / 时钟 / 日历，`--rd-ink-4`），图标与文字间距 5px，项间距 18px，无分隔符；14.5px、文字 `--rd-ink-3`、数值与日期 `--rd-ink-2` 字重 500、`tabular-nums`，窄屏自动换行；正文列顶部留白 68px、≤1023 为 44px）。更新时间取 frontmatter 的 `updated`，字数与预计阅读时间由 `src/lib/rfm-docs-stats.ts` 在构建期从对应语言 MDX 原文统计（不计 frontmatter、围栏代码块、MDX 标签属性、标题锚点与链接 URL；中文汉字逐字 + 英文/数字词按 300 字/分钟，英文英文/数字词 + 夹带汉字按 200 词/分钟，向上取整最少 1 分钟）。
- 章节页尾：正文结束后是 `.rfm-docs-pager` 的「上一章 / 下一章」两张卡片，各带方向标签与章节标题，顺序按 `copy.ts#docs.groups` 展平后的 8 章，首末章缺的一侧留空；≤639 改为单列堆叠。
- 正文用 **Fumadocs** 内容层（`fumadocs-mdx` + `fumadocs-core`，没有装 fumadocs-ui）：
  - `source.config.ts`：全局 MDX 选项——rehype-code 用 Catppuccin Latte（浅）/ Catppuccin Mocha（暗），`defaultColor: 'light'` 把浅色写进行内样式并同时产出 `--shiki-dark` 系列变量，`icon: false`，`tokens: 'jsx'` 保留 HAST 行结构；`remarkStructureOptions: false`；追加 rehype 插件 `rehypeWrapTables` 把宽表格包进 `.rfm-docs-table-scroll` 横向滚动容器，`rehypeCodeLineIndent` 把每行行首空白收进隐藏 span（复制仍保留缩进）并写入 `--rfm-line-indent` 缩进列数。
  - `src/lib/rfm-docs-source.ts`：`defineDocs` 宏（内容目录 `src/content/rfm/docs`，dot parser，中文默认语言、英文第二）+ `loader()`（`architecture` 映射到文档首页，其余映射到 `/<base>/<slug>/`）。
  - `next.config.mts`：用 `createMDX()` 包一层；fumadocs-mdx 是 ESM-only，所以配置文件用 `.mts`，要求 Node 22.18+。
  - `RfmDocsView`（服务端）：`rfmDocsSource.getPage([slug], locale)` 取页，`page.data.load()` 得到 `{ body: MDX, toc }`，服务端渲染 `<h1>{title}</h1>` 与 `<MDX components={{ RfmDocsDiagram, RfmDocsCallout, RfmDocsImpl }} />`，按当前语言注入图组件与实现细节块的文案。
  - `RfmDocsPage`（客户端）组合 `RfmDocsNav`（章节导航与抽屉）、`RfmDocsToc`（本页目录滚动高亮）、`RfmDocsEnhance`（代码块标题栏 + 复制按钮），并渲染章节页眉（`h1` + 元信息行）与页尾的上一章 / 下一章；`RfmDocsView` 负责统计字数、阅读时间与相邻章节。

### 章节一览

八章均已写完，中英各一份：

| slug | 中文标题 | 英文标题 | 图 |
|---|---|---|---|
| `architecture`（文档首页） | 设计 | Design | `architecture` + `sequence` |
| `stack` | 技术栈与单 crate 架构 | Tech stack & single-crate layout | `stack` |
| `threads` | 线程模型与通信 | Threading model & messaging | `threads` |
| `transfers` | 传输与续传 | Transfers & resume | `transfers` |
| `data` | 数据、配置与凭据 | Data, config & credentials | 无 |
| `recovery` | 日志、看守与恢复 | Logging, crash guard & recovery | `recovery` |
| `ui` | 界面与设计系统 | UI & design system | `ui` |
| `build` | 构建、发布与更新 | Build, release & updates | `build` |

各章的锚点 id 与结构见 [ARCHITECTURE](./ARCHITECTURE.md)。内容只写技术路线，不写设计取舍与优先级；事实以 RFM 仓库代码为准（例如 `RequestId` 只有 FsService 的浏览命令 / 事件携带，SshService 事件不带 id）。

### 写一章 / 改一章

1. 在 `src/content/rfm/docs/` 新建 `<slug>.zh.mdx` 与 `<slug>.en.mdx`（新增章节时），frontmatter 写 `title`、一句 `description` 与 `updated`（`YYYY-MM-DD`，必填并校验格式）：

   ```yaml
   ---
   title: 章节标题
   description: 一句话摘要，用作章节页的 SEO 描述
   updated: "2026-12-31"
   ---
   ```

   `updated` 显示为标题下的「更新于」，改内容时同步更新（中英文各记各的日期）；字数与阅读时间自动统计，不用手写。

2. 正文首段是导语；`title` 同时是页面 h1 与侧栏标题（`copy.ts#docs.groups` 里也有标题，两处保持一致）。
3. 行文节奏：策略层每段 1–2 句、一段只讲一件事；并列规则改无序列表，顺序步骤改有序列表；文件路径、函数名等实现细节放进 `<RfmDocsImpl source="…">`（或表格 / 代码块标题），不写进策略段正文。
4. 标题锚点：`## 标题 [#id]`；`### … [#id] [toc]` 只进本页目录、不渲染（用来给图、流程挂子锚点，如 `### 架构图 [#diagram] [toc]`）。
5. MDX 注意事项：正文是标准 Markdown + GFM 表格；行文里的 `{` `}` `<` `>` 只能出现在反引号或代码块里；只识别已注册的三个组件 `<RfmDocsDiagram>`、`<RfmDocsCallout>` 与 `<RfmDocsImpl>`，其它原始 HTML 不渲染。
6. 代码块用围栏加 `title` 生成文件名标题栏，高亮行 / diff 行用 rehype-code 的标记：

   ````md
   ```rust title="src/app.rs"
   pub const POLL_INTERVAL_MS: u64 = 25; // [!code highlight]
   // [!code ++]
   ```
   ````

   代码块内容按 rustfmt 风格格式化，可见行宽控制在 70 字符以内，避免桌面端折行：长赋值在 `=` 后换行并缩进 4 空格（长 URL 用 `concat!` 分段），方法链在 `.` 前换行，长函数签名参数每行一个。窄屏必然折行时由 CSS 做悬挂缩进：首行保持原缩进，续行缩进到原缩进 + 4ch（高亮行 / diff 行同样按 `--rfm-line-indent` 计算）。

7. 提示块（约定、规则）用 `<RfmDocsCallout title="标题">正文 Markdown</RfmDocsCallout>`，渲染为圆角信息卡（1px 浅蓝描边 + 浅蓝底 + 信息图标，不用左侧竖条）。
8. 实现细节块用 `<RfmDocsImpl source="src/logging.rs">正文 Markdown</RfmDocsImpl>`，渲染为默认展开、可点击摘要折叠的浅灰面板（摘要标签「实现细节 / Implementation details」由 `copy.ts#docs.implDetails` 注入，`source` 等宽显示在摘要右侧）；策略叙述留在块外，文件路径优先放进 `source`、多个路径用 ` · ` 分隔。
9. 图用 `<RfmDocsDiagram id="diagram" src="/rfm/docs/<name>.svg" alt="说明" caption="图 1 · 图注" />`（英文文件用 `/rfm/docs/<name>.en.svg` 与英文 `alt` / `caption`）。
10. 新增章节时在 `copy.ts#docs.groups` 对应分组里加一项（`id`、`title`、`href: '/rfm/features/<slug>/'` 或 `/rfm/en/features/<slug>/`）；`features/[slug]/page.tsx` 的 `generateStaticParams` 直接从内容源取 slug（排除 `architecture`），`dynamicParams = false` 只导出内容目录里存在的章节，`sitemap.ts` 也会自动列出。`architecture` 是文档首页，固定走 `features/page.tsx`。
11. 改完跑 `npm run build`，再 `npm run preview` 看中英文两页。

### 图

8 张图：`architecture`（整体架构）、`sequence`（一次连接的消息往返时序图）、`stack`（模块分层）、`threads`（通道拓扑）、`transfers`（状态图）、`recovery`（看守进程退出流程）、`ui`（窗口结构与弹层顺序）、`build`（发布与更新链路）。

- 单一来源：结构定义在 `scripts/lib/rfm-diagrams/<name>.mjs`（中英文案成对写在一起），渲染器在 `scripts/lib/diagram-kit.mjs`，由 `scripts/rfm-diagrams.mjs`（`npm run diagrams [name …]`）输出 4 个文件：`public/rfm/docs/<name>.svg`（中文）、`<name>.en.svg`（英文）、`<name>.zh.drawio` / `<name>.en.drawio`（draw.io 可编辑源，由同一份结构生成）。改图只改结构定义再重新生成，不要手改输出文件；
- SVG 的约定：根 `<svg>` 带 `viewBox`（统一宽 880，高随内容）、`aria-hidden="true"`、`focusable="false"`、`class="rfm-diagram"`；颜色用带浅色 fallback 的 CSS 变量（`--rd-diag-*`，见「明暗主题」），字体为站点字体栈；纯 SVG 元素（无 `foreignObject`、无 `id` / `marker`），箭头用显式多边形绘制，正文多处内联与灯箱副本都不会撞 id；
- 可读性：正文列 688px（宽屏出血到 728px），图按宽度缩放约 0.83；框内主文字 15.5–16px、说明 14.5px、连线标签 14.5px，保证正文里有效字号 ≥ 12px。每张图只回答一个核心问题，实现细节留在正文、表格与 `RfmDocsImpl`；去掉与正文重复的说明后再安排布局；
- 改完图后跑 `npm run build` + `npm run preview` 验证；
- `RfmDocsDiagram`（服务端）只接受 `^/rfm/docs/[a-z0-9.-]+\.svg$` 的本地路径，构建期读入内联进 HTML；读取失败退化为 `<img>`；
- 放大层里的 SVG 是正文 SVG 的副本，`scopeSvgIds` 会把副本的 `id` 加上 `rfm-lb-` 前缀并改写 `url(#…)` / `href="#…"`（当前生成的 SVG 不含 id，这一步对它无操作）。

### 图的放大查看

每张图都渲染成 `RfmDocsFigure`（客户端）：

- 正文里是铺满图框的 `<button>`（放大镜光标），悬停 / 聚焦时右上角出现「点击放大」角标（触屏设备常显）。
- 点击打开全屏灯箱（`RfmLightbox`，根类名 `rfm-docs-zoom`）：初始按视口「适应窗口」（四周留白，窄屏收窄）；底部悬浮工具条（缩小 / 百分比 / 放大 / 适应窗口）；键盘 `+` `-` 缩放、`0` 重置；滚轮以光标为中心缩放；双击在 100% 与 200% 间切换；放大后拖拽平移（100%–500%，SVG 矢量不失真）。
- 顶部左侧显示图注，右上角关闭；Esc / 点图外空白或遮罩也会关闭，关闭后焦点回到触发按钮。
- 灯箱样式 `.rfm-docs-zoom*` 在 `rfm-docs.css`，同样因为 Portal 到 body 而不依赖 `--rd-*` 变量。界面文案在 `copy.ts#docs` 的 `zoomFigure` / `closeFigure` / `zoomIn` / `zoomOut` / `zoomFit` / `zoomLevel` / `zoomControls`。

### 组件索引

| 组件 | 职责 |
|---|---|
| `RfmDocsView` | 服务端：取章节、加载 MDX 与 TOC、渲染 h1 与正文 |
| `RfmDocsPage` | 客户端：`RfmFeaturesShell` + 三栏 + 目录滚动高亮 + 章节页眉（标题 / 字数 / 阅读时间 / 更新时间）与页尾上一章 / 下一章 |
| `RfmDocsNav` | 章节导航与窄屏抽屉（含顶栏菜单按钮 `RfmDocsMenuButton`） |
| `RfmDocsToc` | 本页目录与滚动高亮（单层平铺、左对齐；132px 阈值，触底高亮最后一项；当前项左侧蓝色短竖条） |
| `RfmDocsEnhance` | 给代码块套容器、按 `pre[title]` 加标题栏、放复制按钮；拦截本页 `#` 锚点点击走 `scrollToAnchor.ts` 的缓动滚动 |
| `RfmDocsDiagram` / `RfmDocsFigure` | 图的构建期内联 / 交互图框与放大查看 |
| `RfmDocsCallout` | 提示块（圆角信息卡） |
| `RfmDocsImpl` | 实现细节块（服务端渲染的 `<details open>`：摘要标签 + 等宽 `source`，浅灰弱化面板，点击摘要折叠） |
| `RfmLightbox` | 通用灯箱外壳（截图与文档图共用） |
| `RfmTopbar` | 两页共用的悬浮玻璃顶栏（`menu` 插槽放抽屉开关；右侧放语言、GitHub、飘雪与 `RfmThemeToggle` 明暗切换） |
| `RfmShell` / `RfmFeaturesShell` | 首页外壳（`rfm.css`）/ 文档页外壳（Tailwind + `.rfm-docs-footer`） |
| `RfmScreenshot` | 首页截图 + 点击放大 |
| `RfmVersionLine` / `RfmVersionBadge` | 最新版本号与安装包大小 |

### 文案与 SEO

- `copy.ts` 的 `docs` 段：`meta`（文档首页 SEO）、`groups`（左侧导航四组章节，`id` / `title` / `href`）、界面标签（`navLabel`、`tocLabel`、`openNav`、`closeNav`、`copyCode`、`copied`、图放大的标签与 `implDetails`）。
- `meta.ts`：`rfmMetadata(locale, 'home' | 'features')` 给首页与文档首页；`rfmChapterMetadata(locale, slug, title, description?)` 给章节页（标题 `章节 — RFM 技术文档` / `章节 — RFM docs`，描述优先用 frontmatter 的 `description`，缺省回退到 `docs.meta.description`）。两者都生成 canonical、中英 hreflang 与分享卡。
- `sitemap.ts`：RFM 单独列出首页、文档首页与内容源里的其余章节（中英各一条），不走 `localeHref`。
- 项目页里 RFM 的 `link` 写 `/rfm/`，英文页由 `ProjectsView` 换成 `/rfm/en/`。

### 样式

| 文件 | 负责 |
|---|---|
| `rfm-theme.css` | 根级 `color-scheme` 与 View Transitions 明暗过渡（两份 RFM root layout 引入） |
| `rfm-topbar.css` | 两页共用的悬浮玻璃顶栏、主题按钮与暗色 `--rt-*` 令牌 |
| `rfm.css` | 首页布局、组件、`.rfm-lightbox` 截图灯箱与暗色 `--rfm-*` 令牌 |
| `rfm-docs.css` | 文档三栏、markdown 排版（正文列 688px、正文 17px/1.75、段距 1.2em、导语 19px（`.rfm-docs-chapter-head + p`，窄屏 17px）、标题下元信息 `.rfm-docs-chapter-meta` 14.5px、h1 40px、h2 25px 带顶线与 28px 上内边距、h3 20px、h4 17px、行内代码浅底色、表格 15px 与圆角外框、代码 14.5px、提示块与实现细节块正文 15.5px）、提示块、实现细节块 `.rfm-docs-impl`、代码块标题栏与高亮行、代码行悬挂缩进（`.line` 按 `--rfm-line-indent` 计算 +4ch 缩进，隐藏 `.rfm-code-indent`）、章节页尾 `.rfm-docs-pager`（上一章 / 下一章）、图框与放大灯箱、页脚 `.rfm-docs-footer`；含暗色 `--rd-*` 覆盖、Shiki 暗色切换与 `--rd-diag-*` 图表令牌 |
| `rfm-features.css` | Tailwind v4 + shadcn 令牌，供文档页外壳（`RfmFeaturesShell`）使用；暗色覆盖 Tailwind 语义变量 |

注意文档页的 `--rd-*` 界面令牌定义在 `.rfm-docs-shell` 上，暗色覆盖写 `html.is-dark-mode .rfm-docs-shell`；Portal 到 body 的灯箱（`.rfm-docs-zoom`）拿不到 `.rfm-docs-shell` 上的变量，所以界面色仍直接写，但图表颜色令牌 `--rd-diag-*` 定义在 `:root` / `html.is-dark-mode`，灯箱里的 SVG 和画布底色会自动跟随主题。`rfm.css` 的 `.rfm-lightbox` 同理（界面色直接写；首页截图保留浅色原图）。

## 验证

```bash
npm run build
npm run preview
```

然后分别检查 `/rfm/`、`/rfm/en/`、`/rfm/features/`（设计）与各章节的 `/rfm/features/<slug>/`、`/rfm/en/features/<slug>/`：中英文切换、目录跳转（缓动滚动）与高亮、代码块复制、图点击放大与缩放、390px 窄屏下的章节抽屉；首页检查截图放大与版本号。明暗主题需在浅 / 暗两套下各看一遍：顶栏切换按钮、刷新后主题保持且无闪白、暗色代码块高亮与 diff 行、文档图与灯箱、移动抽屉、390px / 360px 顶栏不溢出；并确认与主站共用 `theme` 偏好。改动视图组件后跑 `npm run lint`。

## 相关文件

| 文件 | 作用 |
|---|---|
| `src/lib/rfm-docs-source.ts` | Fumadocs 内容源（defineDocs 宏 + loader + i18n / url 映射；schema 校验 `title`、`updated`） |
| `src/lib/rfm-docs-stats.ts` | 从 MDX 原文统计字数与预计阅读时间（构建期，供标题下元信息使用） |
| `src/lib/theme.ts` | 明暗主题共享逻辑：`theme` 存储键、首屏恢复脚本 `THEME_PREPAINT_SCRIPT` 与 `toggleColorTheme`（主站 / RFM 共用） |
| `src/views/rfm/RfmThemeToggle.tsx` | RFM 顶栏里的明暗切换按钮 |
| `source.config.ts` | MDX 全局选项（Latte / Mocha 双主题代码高亮、表格滚动包裹、代码行缩进换算） |
| `src/views/rfm/meta.ts` | 页面与章节的 metadata、canonical、hreflang |
| `src/views/rfm/latestRelease.ts` | 运行期取最新 Release 与回退 / 缓存 |
| `src/app/sitemap.ts` | 站点 sitemap（含 RFM 章节） |
| `docs/ARCHITECTURE.md` | RFM 独立落地页的架构细节与取舍 |
