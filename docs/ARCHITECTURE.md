# 架构

Yuuine 个人站，包含文章、项目、关于三块，以及 RFM 的独立落地页。

核心特征：**构建期把 Markdown 渲染成静态 HTML，纯静态托管，没有自建服务端、数据库和 API。** 唯一的运行期外部请求来自 RFM 页面：浏览器直接向 GitHub API 取最新 Release，失败时回退 jsDelivr 与静态快照。

![Yuuine 个人站架构](architecture-diagram.svg)

> 可交互版本（缩放 / 明暗切换 / 路径高亮）：[architecture-diagram.html](architecture-diagram.html)
> 图源码：[architecture-diagram.json](architecture-diagram.json)

---

## 分层

两条分层规则，都是**单向依赖**，都禁止反向引用。

### 代码

```
app/  ──▶  views/  ──▶  components/  ──▶  lib/  ──▶  content/
```

| 层 | 允许 | 禁止 |
|---|---|---|
| `app/` | 定义路由、导出 metadata、按语言渲染 view | 内联业务逻辑、直接读文件系统 |
| `views/` | 取数据、拼页面、接收 `locale` | 引用 `app/`、被别的页面引用 |
| `components/` | 接收 props 渲染 | 取数据、读文件 |
| `lib/` | 纯函数、读 `content/`、字典 | 引用 `components/`、返回 JSX |
| `content/` | Markdown 与结构化数据 | — |

页面私有的模块放 `views/<页面>/`，不进 `components/`。判断依据是复用范围：首页的设计密度和其它页不是一个量级，把它专属的几何、动效放进共享层，共享层就不再是全站共用的了。目前有 `views/home/`（首页动效）与 `views/rfm/`（RFM 独立落地页）两处。

### 样式

| 层 | 文件 | 职责 |
|---|---|---|
| L1 | `tokens.css` | 设计令牌。换肤只需改 `--hue-1st` / `--hue-2nd` |
| L2 | `base.css` | reset + 排版 + `.prose` |
| L3 | `components.css` | 全站共用的组件 |
| L4 | `pages/home.css`、`pages/inner.css`、`pages/docs.css` | 页面专属。首页一份，关于/项目一份，文章区外壳一份 |
| 独立 | `pages/rfm.css`（首页）、`pages/rfm-topbar.css`（两页共用的悬浮顶栏）、`pages/rfm-docs.css`（技术文档三栏与 markdown 正文）、`pages/rfm-features.css`（Tailwind，文档页外壳页脚） | RFM 微站专用。只被 RFM 自己的路由 layout 引入，不加载 L1–L3，也不依赖站点令牌 |

颜色只能从 L1 的令牌取，L2–L4 禁止出现硬编码色值。

### 首页动效

按"它是什么"分文件，不集中在一处：

| 文件 | 职责 |
|---|---|
| `lib/wordmark.mjs` | 字标的静态几何（六个字形加圆点的路径数据，不含时序）。与 `lib/logo.mjs` 同为品牌资产的唯一来源 |
| `views/home/Wordmark.tsx` | 字标渲染，纯服务端组件 |
| `views/home/CodeMosaic.tsx` | 马赛克墙的静态渲染，服务端组件 —— 砖块和代码片段都不进客户端包 |
| `views/home/mosaic-shuffle.ts` | 华容道换块：空格游走、砖块滑动、何时停 |
| `views/home/MosaicShuffle.tsx` | 上面那套的客户端叶子（`'use client'` 下沉到叶子） |

两条硬约束：

- **动画属性必须能进合成器。** 只有 `transform` 和 `opacity` 走合成器，`offset-path`、`stroke-dashoffset` 这类都在主线程逐帧重画。所以字标那个点的起落（`wm-hop`）、马赛克换块（Web Animations），动的都是 `transform` 关键帧，不是路径动画。
- **滚出视口必须停。** 首页会停在下面读文章，看不见的墙不该继续跑。马赛克换块由 `IntersectionObserver` 控制启停。

## 路由与 URL 契约

| 路由 | 实现 |
|---|---|
| 中文（根路径） | `app/(zh)/**`，路由组不产生 URL 段 |
| `/en/**`、`/zh-TW/**` | `app/en/**`、`app/zh-TW/**` 两个静态分支 |
| 文章区外壳 | `app/(zh)/(docs)/**`、`app/en/(docs)/**`、`app/zh-TW/(docs)/**` 各一个 `layout.tsx` |
| 19 条文章路径 | `app/**/[...slug]/page.tsx` + `generateStaticParams` + `dynamicParams = false` |
| RFM 落地页 | `app/(rfm-zh)/rfm/**`、`app/(rfm-en)/rfm/en/**`，两组静态路由，各带独立 root layout（不套 `SiteChrome`） |
| `/sitemap.xml`、`/robots.txt` | 约定文件，静态导出下必须声明 `force-static` |

**文章索引、各分类页与每篇文章同属 `(docs)` 路由组**，共用 `components/DocsShell.tsx` 提供的左栏。组不产生路径段，所以这些 URL 一个都没变；关于与项目留在组外 —— 它们不是这本手册的章节。组内优先级与分组前一致：`articles` 是静态段，压过 `[...slug]`；`category/[name]` 是具名动态段，也压过 catch-all。

**中文留根路径是为了 URL 不迁移。** 静态导出做不了重定向，一旦给中文加前缀就没有退路。代价是路由分成三支，而 `<html>` 只能由 root layout 渲染，所以 `(zh)/layout.tsx`、`app/en/layout.tsx`、`app/zh-TW/layout.tsx` 各是一个 root layout：`<html>/<body>` 在 `components/RootShell.tsx`。RFM 落地页的两个路由组同理，各有自己的 root layout（`(rfm-zh)/layout.tsx`、`(rfm-en)/layout.tsx`），只是它们不经过 `RootShell`，也不套 `SiteChrome`。

**带前缀语言用静态目录而不是 `[lang]` 动态段。** 根路径的 `(zh)/[...slug]` 与 `[lang]/[...slug]` 会同时匹配 `/ai/...` 这类中文文章路径；开发模式下 `[lang]` 抢先命中，又因 `output: export` 要求这些路径出现在 `generateStaticParams` 里而报 500。把 `en`、`zh-TW` 改成静态目录后，中文 catch-all 不再有竞争者。新增语言因此需要复制一份路由目录，而不只是加字典。

站点外壳（全局样式、预绘制脚本、页头、页脚、`<main>`、冬季雪花 `<Snowfall />`）单独收在 `components/SiteChrome.tsx`：`out/404.html` 由 `app/not-found.tsx` 生成，而它落在两个 root layout 之外，不单拆一份就拿不到 `<html>` 和全局样式。代价是 404 页的 `<html lang>` 为空 —— `<html>` 只能由 root layout 渲染，这是两个 root layout 架构的固有约束。

**冬季雪花（`components/Snowfall.tsx`）** 挂在 `SiteChrome`（主站所有页面与 404 页）和 RFM 两个 root layout（`(rfm-zh)/layout.tsx`、`(rfm-en)/layout.tsx`），全站都有；样式 `.snowfall` 单独放在 `styles/snowfall.css`，由这几个入口引入。它是一个固定铺满视口、`z-index: 40`（正文之上，吸顶页头 / RFM 顶栏 50 与下拉菜单、抽屉 60+ 之下）、`pointer-events: none` 的 `<canvas>`。雪花是六角雪晶造型（6 条主臂 + 每臂两对 V 形小枝 + 中心六边形，圆头描边，`lineWidth = px / r` 保持 0.75–1.55px 线宽），参照 getdesign.md 的稀疏灰白飘雪：数量按视口面积约 1 片 / 2.2 万 px²（24–96 片），每片大小（6–17px）/ 下落速度（12–46 px/s）/ 摆动相位 / 透明度 / 旋转角与角速度随机，叠加一条缓慢变化的横向风；近处（depth > 0.78）的雪花先垫一层柔边光斑做轻微景深虚化。浅色主题用中性灰 `rgb(96,102,112)`、深色主题用白色，`MutationObserver` 监听 `<html>` 的 class 切换。只在飘雪季节渲染：每年 **11 月 15 日至次年 3 月 1 日**（两端都含），按北京时间（`Asia/Shanghai`）取日期判断（`isSnowSeason()`），3 月 2 日起到 11 月 14 日不渲染 canvas；页面常开时每 60 秒与 `visibilitychange` 时复查一次，跨过季初 / 季末自动出现或停掉。`prefers-reduced-motion: reduce` 时不绘制、不启动 rAF；标签页隐藏（`visibilitychange`）时暂停；打印时 `display: none`。纯装饰，无依赖，不影响点击、选中与滚动。页头右上角有飘雪开关（`components/SnowToggle.tsx`，与主题切换同款的 `.icon-btn`，只在飘雪季出现）：主站放在 `SiteHeader` 的 `.header__actions` 里（主题切换左侧），RFM 放在 `RfmTopbar` 的 `.rfm-topbar__actions` 里主题切换左侧（样式 `rfm-topbar.css` 的 `.rfm-topbar__ghost--btn` / `.rfm-topbar__snow`）。偏好存在 `localStorage` 的 `snow` 键（`'on'` / `'off'`，没存过按开启处理），读写与订阅收在 `components/snow-preference.ts`：同一页面用自定义事件 `snow-pref-change` 通知 `Snowfall`，跨标签页用 `storage` 事件同步；关闭后立即停掉动画并清空画布，按钮压暗并叠一条斜线（`aria-pressed="false"`，斜线规则在 `styles/snowfall.css`）。

**URL 由 front-matter 的 `permalink` 决定，与文件名无关。**

`dynamicParams = false` 是刻意的：不在 `generateStaticParams` 列表里的路径直接 404，catch-all 不会吞掉未定义路径。

## 文章区外壳

左栏两级折叠，状态存在两个不同的地方：

| | 存哪 | 为什么 |
|---|---|---|
| 整条左栏收起 | `<html data-nav>` + localStorage | 外壳在 layout 里、开关在组件里，中间隔着组件边界，只有写在 `<html>` 上的属性两边都够得着；而且它要在首次绘制前生效，由预绘制脚本写、CSS 直接读，布局不能等 hydration |
| 每个分组展开 | 只在内存里（React state） | 默认一律收起，不自动展开当前页所在的那一组；位置提示由标签自己承担 —— 当前组染主色。不落 localStorage 是有意的：落盘就得在预绘制阶段一并恢复，否则静态 HTML 先画出一堆展开的分组、hydration 后再折起来，会跳一下 |

宽度不再按视口断点硬算，而是问「正文区自己有多宽」。`.docs__main` 是命名容器（`container-name: docs-main`），文章页的列由容器查询决定：

- 容器 ≥63.5rem（正文 46rem + 目录 15rem + 间距）才显示目录；1280px 这类中间宽度，左栏展开时目录隐藏，左栏收起、正文区变宽后目录自动出现。
- 容器 ≥78rem（通常只有左栏收起后才够）才把正文从 46rem 放宽到 50rem；行宽仍有上限，不随窗口无限拉长。
- `--width-docs-main` 是左栏收起后的封顶宽度，必须大于展开时的可用宽度，否则「收起左栏」反而让正文变窄。当前是 80rem。

**目录固定在视口右侧，不参与文章网格。** 展开时占 15rem、离右缘 `--sp-5`，目录栏左侧竖线顶端是一个圆形折叠箭头；文章在主列右侧留出等宽 padding，正文按 `--measure` 居中。收起后变成视口右缘 2rem 宽的竖条（竖线居中、箭头反向），正文回到 52rem；左右两栏都收起且容器 ≥70rem 时再放宽到 56rem。竖条和箭头都不占正文宽度，也不会压字。

**宽表格由渲染层包一层 `.table-scroll`。** 表格的最小内容宽度可能超过正文列，直接溢出会压住右侧目录；现在它在正文列内部横向滚动，不再撑破网格。`min-width: 0` 同时加在 `.docs__main` 和 `.article__main` 上，防止 grid item 的自动最小尺寸把轨道撑开。

**展开/收起用 CSS 过渡，不用 JS 量高度。** 整条左栏把 `grid-template-columns` 从 17rem 过渡到 0（导航轨道留在网格里，只有开关改成 fixed）；分组列表和右侧目录用 `grid-template-rows: 0fr → 1fr`，内层 `min-height: 0; overflow: hidden`；文章主列、目录轨道与 `max-width` 同步过渡，收起目录时正文和按钮一起动，不会先跳完再移动。`prefers-reduced-motion` 下设计令牌把 `--dur` 降到 1ms，所有过渡自动退化。

## RFM 独立落地页

`/rfm/`、`/rfm/features/`（简中）与 `/rfm/en/`、`/rfm/en/features/`（英文）是一组不套站点外壳的页面：`app/(rfm-zh)/layout.tsx` 与 `app/(rfm-en)/layout.tsx` 是独立 root layout，只提供 `<html>/<body>` 与 `geist` 自托管字体，不加载站点的 tokens / base / components，也不渲染 `SiteChrome` 的页头页脚；具体样式由各路由的嵌套 layout 引入（首页 `rfm-topbar.css` + `rfm.css`；技术文档页 `rfm-features.css`（Tailwind，外壳页脚）+ `rfm-topbar.css` + `rfm-docs.css`），两份 root layout 还引入 `rfm-theme.css`（根级 `color-scheme` 与 View Transition 过渡）并在 `<body>` 最前注入 `src/lib/theme.ts#THEME_PREPAINT_SCRIPT`。明暗主题与主站共用 `html.is-dark-mode` + `localStorage` 的 `theme` 键：暗色令牌分层覆盖在 `rfm.css`（`--rfm-*`）/ `rfm-topbar.css`（`--rt-*`）/ `rfm-docs.css`（`--rd-*` 与 `--rd-diag-*`）/ `rfm-features.css`（Tailwind 语义变量），代码高亮用 Latte / Mocha 双主题并切 `--shiki-dark*`，文档图的 SVG 用带浅色 fallback 的 `--rd-diag-*` CSS 变量（drawio 源保持浅色）；`RfmThemeToggle` 与主站 `ThemeToggle` 共用 `toggleColorTheme`。文档页正文在浅色下是白色地板，页脚用 `.rfm-docs-footer`（`rfm-docs.css`：`--rd-footer-bg` + 顶线）与正文区分，与首页「灰底 + 白页脚」相反。

- **视图**：`views/rfm/` —— `RfmView`（首页）、`RfmDocsView`（服务端：从 Fumadocs 内容源取当前章节并渲染 MDX 正文，统计字数 / 阅读时间并按左侧导航顺序算出相邻章节，再交给 `RfmDocsPage`）、`RfmDocsDiagram`（MDX 正文里的图组件，服务端：按 `src` 读取并内联 `public/rfm/docs/` 下的 SVG，找不到文件时退化为 `<img>`，交给客户端组件 `RfmDocsFigure`）、`RfmDocsFigure`（图框 + 放大查看：正文里是铺满图框的 `<button>`，悬停 / 聚焦出现「点击放大」角标)，点击后打开全屏灯箱，支持工具条与键盘 `+` `-` `0` 缩放（100%–500%，矢量不失真）、滚轮以光标为中心缩放、双击在 100% 与 200% 间切换、放大后拖拽平移；放大层里的 SVG 副本给 `id` 加了 `rfm-lb-` 前缀避免与正文图里的 `url(#…)` 遮罩 id 重名）、`RfmLightbox`（通用灯箱外壳：Portal 到 body、Esc / 点遮罩关闭、Tab 焦点锁在浮层内、锁 body 滚动、关闭后焦点回到触发元素；首页截图与文档图共用）、`RfmDocsCallout`（MDX 正文里的提示块）、`RfmDocsImpl`（MDX 正文里的实现细节块：服务端 `<details open>`，默认展开可折叠，摘要显示标签与 `source` 路径），`RfmDocsPage`（客户端组合：外壳 + 三栏 + 章节页眉（标题与字数 / 阅读时间 / 更新时间元信息行）与页尾上一章 / 下一章），`RfmDocsNav`（章节导航与窄屏抽屉，含顶栏菜单按钮）、`RfmDocsToc`（本页目录：h2 与 `[toc]` 子锚点同一层级平铺，滚动高亮当前项）、`RfmDocsEnhance`（给代码块套一层容器，按 `pre[title]` 加文件名标题栏并放复制按钮到右上角；并在 `.rfm-docs` 上委托监听 `a[href^="#"]` 点击，交给 `scrollToAnchor.ts` 做缓动滚动：rAF + easeInOutCubic，时长随距离 420–900ms，目标位置减 92px 顶栏偏移，`pushState` 更新 hash，`prefers-reduced-motion` 直接跳，滚轮 / 触摸 / 翻页键中止动画）、`RfmTopbar`（两页共用的悬浮玻璃顶栏，样式在 `rfm-topbar.css`，`menu` 插槽放文档页的抽屉开关，右侧放语言、GitHub、飘雪与 `RfmThemeToggle` 明暗切换）、`RfmShell` / `RfmFeaturesShell`（各自页面外壳与页脚）、`RfmScreenshot`（首页截图 + 点击放大，灯箱用 `RfmLightbox`，样式 `.rfm-lightbox` 在 `rfm.css`；灯箱 Portal 到 body 不在 `.rfm` 里，所以颜色直接写在 `.rfm-lightbox` 规则里，不依赖 `--rfm-*` 变量）、`RfmVersionLine` / `RfmVersionBadge`（版本号）。两种语言的文案集中在 `copy.ts`，不经过字典。
- **技术文档**（`/rfm/features/` 是文档首页）：左侧章节导航（256px，吸顶不滚动，四组八章）+ 中间 markdown 渲染区（约 688px）+ 右侧本页目录（224px，吸顶不滚动，单层平铺、所有条目左对齐同级，当前项加粗并在左侧显示 3px 宽、14px 高的蓝色短竖条）；≤1023 左侧导航收进顶栏开关的抽屉，≤1179 隐藏本页目录。正文用 Fumadocs 内容层（`fumadocs-mdx` + `fumadocs-core`）编写：源文件是 `src/content/rfm/docs/<slug>.<locale>.mdx`（dot parser，中文为默认语言），`source.config.ts` 配全局 MDX 选项（rehype-code 用 Catppuccin Latte 浅色 / Mocha 暗色高亮并把颜色直接写进行内样式，同时产出 `--shiki-dark*` 变量由 `rfm-docs.css` 在暗色下切换，`tokens: 'jsx'` 保留 HAST 行结构；追加两个 rehype 插件：一个把宽表格包进横向滚动容器，一个 `rehypeCodeLineIndent` 把代码行行首空白收进隐藏 span 并写入 `--rfm-line-indent` 列数），`src/lib/rfm-docs-source.ts` 用 `defineDocs` 宏 + `loader()` 建内容源，`next.config.mts` 用 `createMDX()` 包一层（fumadocs-mdx 是 ESM-only，所以配置文件用 `.mts`，要求 Node 22.18+）。`RfmDocsView` 用 `rfmDocsSource.getPage([slug], locale)` 取页，`page.data.load()` 得到 MDX 正文与 TOC，在服务端渲染 `<MDX components={{ RfmDocsDiagram, RfmDocsCallout, RfmDocsImpl }} />`，并把标题、frontmatter 的 `updated`、`src/lib/rfm-docs-stats.ts` 统计的字数 / 阅读时间与按 `copy.ts#docs.groups` 展平顺序取到的上一章 / 下一章传给 `RfmDocsPage`，由它渲染 `<h1>{title}</h1>`、标题下的元信息行（`N 字` / `≈ N 分钟` / `更新于 YYYY-MM-DD`，英文 `N words` / `N min read` / `Updated YYYY-MM-DD`，每项前 14px 线性图标、项间距 18px，14.5px、数值略深）和正文末尾的 `.rfm-docs-pager` 上一章 / 下一章卡片（≤639 单列）；TOC 来自正文标题（`### 架构图 [#diagram] [toc]` 这类带 `[toc]` 的标题只进目录不渲染，就是「架构图」子项的来源），标题锚点写成 `## 标题 [#id]`，frontmatter 必填 `title`（页面 h1 与侧栏标题）、`description`（章节页 SEO 描述）与 `updated`（YYYY-MM-DD，schema 校验；显示在标题下，改内容时同步更新），字数与阅读时间在构建期从 MDX 原文统计（不计 frontmatter、围栏代码块、MDX 标签属性、标题锚点与链接 URL；中文 300 字/分钟，英文 200 词/分钟）。正文排版：正文列 688px、17px/1.75、段距 1.2em，导语 19px（`.rfm-docs-chapter-head + p`，窄屏 17px）、标题下元信息 14.5px，h1 40px，h2 25px 上边距 52px + 28px 上内边距与 1px 顶线，h3 20px，h4 17px；表格 15px、代码 14.5px、提示块与实现细节块正文 15.5px；行内代码只留浅底色不加边框；表头浅灰底 + 圆角外框；提示块 `RfmDocsCallout` 是圆角信息卡：1px 浅蓝描边 + 浅蓝底，标题行带一个信息图标，正文与标题文字左对齐（不用左侧竖条）；实现细节块 `RfmDocsImpl` 是浅灰底 + 细边框的弱化面板（14.5px/1.7），摘要行有折叠箭头、「实现细节」标签与等宽 `source` 路径；代码块带文件名标题栏，支持高亮行与 diff 行，窄屏折行时首行保持原缩进、续行按原缩进 + 4ch 悬挂缩进（复制代码仍保留原始缩进空格）；宽屏（≥1180）时图比正文列左右各宽 20px 保证图内文字可读。每张图都可点击放大查看（`RfmDocsFigure`，浮层样式 `.rfm-docs-zoom*` 在 `rfm-docs.css`，同样因为 Portal 到 body 而自带颜色）：初始按视口「适应窗口」（四周留白，窄屏收窄），底部悬浮工具条（缩小 / 百分比 / 放大 / 适应窗口）、键盘 `+` `-` `0`、滚轮缩放、双击切换 100% / 200%、放大后拖拽平移；顶部左侧显示图注、右上角关闭。放大层里的 SVG 是正文 SVG 的副本并加了 `rfm-lb-` id 前缀。
- **入口与 SEO**：`meta.ts#rfmMetadata`（首页与文档首页）与 `rfmChapterMetadata`（章节页）生成标题、描述、canonical、中英 hreflang 与分享卡；`sitemap.ts` 里 RFM 单独列出首页、文档首页以及从 `rfmDocsSource.getPages('zh')` 得到的其余章节（中英各一条），不走 `localeHref` 的语言前缀规则。项目页里 RFM 的 `link` 写 `/rfm/`，英文页由 `ProjectsView` 换成 `/rfm/en/`。
- **最新版本**：浏览器端 `fetch` GitHub API 的 `releases/latest`，失败回退 jsDelivr 上的 `Cargo.toml` 版本，再失败用 `latestRelease.ts` 的静态快照（与最近一次 Release 一致）；结果写进 sessionStorage，1 小时有效。全站只有这里的版本号会在运行期发外部请求，失败不影响页面其余部分。
- **取舍**：与全站不共享样式和导航，换来的是可以按产品落地页的密度独立设计；新页面照现有结构加视图和两种语言的文案，再在两个路由组各加一个 `page.tsx`。本章偏架构；日常维护（写章节、画图、改文案）见 [RFM](./RFM.md)。

章节与路由：`architecture`（设计）是文档首页（`/rfm/features/`、`/rfm/en/features/`），其余七章 `stack`、`threads`、`transfers`、`data`、`recovery`、`ui`、`build` 各占一条动态路由 `app/(rfm-zh)/rfm/features/[slug]/page.tsx` 与 `app/(rfm-en)/rfm/en/features/[slug]/page.tsx`：`generateStaticParams` 从 `rfmDocsSource.getPages(locale)` 取除 `architecture` 外的单段 slug，`dynamicParams = false` 只导出内容目录里存在的章节；`generateMetadata` 走 `meta.ts#rfmChapterMetadata`。

- `architecture`（设计）：两个执行域 `#architecture`（架构图 `#diagram`）、两个执行域怎样对话 `#messages`、一次请求的往返 `#round-trip`（时序图 `#sequence` 与 `RfmDocsCallout`）、独立传输通道 `#transfer-channel`；不放代码块。
- `stack`（技术栈与单 crate 架构）：依赖 `#dependencies`（`Cargo.toml` 代码块）、模块划分 `#modules`（模块分层图 `#diagram`）、启动顺序 `#startup`、平台 `#platform`。
- `threads`（线程模型与通信）：后台运行时 `#runtime`（通道拓扑图 `#diagram`）、UI 消息循环 `#poll`、请求标识 `#request-id`、不阻塞约定 `#blocking`。
- `transfers`（传输与续传）：调度 `#scheduling`、流水线 `#pipeline`、状态 `#states`（状态图 `#diagram`）、续传 / 冲突 / 重试 `#resume`（`#resume-part`、`#conflicts`、`#retry`）。
- `data`（数据、配置与凭据）：数据落点 `#locations`、配置文件 `#config-files`（`#profiles`、`#settings`）、读写与备份 `#persistence`、凭据与主机指纹 `#secrets-hosts`（`#credentials`、`#host-keys`）；无图。
- `recovery`（日志、看守与恢复）：日志 `#logging`（`#events`）、看守进程 `#crash-guard`（退出流程图 `#flow`）、连接恢复 `#reconnect`、启动与更新恢复 `#startup-update`。
- `ui`（界面与设计系统）：渲染基础 `#rendering`、RFM Light 设计系统 `#tokens`、组件与图标 `#components`、界面结构与交互 `#interaction`（`#layout`、结构图 `#diagram`、`#shortcuts`、`#overlays`、搜索 `#search`、剪贴板粘贴 `#clipboard`）。
- `build`（构建、发布与更新）：构建 `#build`、CI 与发布 `#ci`（发布与更新链路图 `#flow`）、产物与清单 `#artifacts`、应用内更新 `#update`（`#install-mode`、`#check-verify`）。

所有章节只写技术路线，不写设计取舍与优先级，事实以 RFM 仓库代码为准（例如 `RequestId` 只有 FsService 的浏览命令 / 事件携带，SshService 事件不带 id）。`copy.ts#docs.groups` 列出左侧导航的四组章节（全部为链接），`docs.meta` 是文档首页的 SEO，章节页描述取各文件 frontmatter 的 `description`。

图由 `scripts/rfm-diagrams.mjs` 从 `scripts/lib/rfm-diagrams/<name>.mjs` 的结构定义统一生成：`public/rfm/docs/<name>.svg`（中文）与 `<name>.en.svg`（英文）由 `<RfmDocsDiagram>` 构建期内联，`<name>.zh.drawio` / `<name>.en.drawio` 是同一份结构导出的 draw.io 可编辑源。`name` 有 `architecture`（整体架构）、`sequence`（一次连接的消息往返时序图）、`stack`、`threads`、`transfers`、`recovery`、`ui`、`build` 共 8 张。

## 多语言

界面文案三语；文章正文以简体中文为唯一权威，en / zh-TW 提供可选的机器翻译版本。译文不新增 URL，和中文原文共用 permalink，只在语言前缀下换个正文。

| 关注点 | 做法 |
|---|---|
| 字典 | `lib/dictionaries/{zh-CN,zh-TW,en}.ts`，类型由简中推导，漏字段构建期报错 |
| 取词 | `getDictionary(locale)`，组件接收 `locale` 或文案 props |
| 路径 | 一律写「默认语言下的路径」，渲染时过 `localeHref(locale, path)` |
| 内容模型 | 中文原文是 `Article`；译文是同目录侧车 `.en.md` / `.zh-TW.md`，按 `translationOf` 挂到原文上；视图只读 `resolveArticle(article, locale)` |
| 译文状态 | `reviewed: false` 显示机翻横幅；`true` 撤标。`sourceHash` 与当前原文不一致时提示译文过期 |
| 未翻译内容 | 回退中文正文 + 提示；canonical 指中文、不发该语言 hreflang、不进 sitemap |
| 已翻译内容 | 自 canonical；hreflang 只列真实存在的语言，`x-default` 指中文；机翻页照常收录 |
| 生成 | `scripts/translate.mjs` 在本地调 OpenAI 兼容接口，译文入库；构建与 CI 不联网 |
| 切换器 | `LanguageSwitcher` 基座是 `<details>`，原生开合、无 JS 可用；只补了原生缺的点外部关闭与 Esc 关闭。href 由 `usePathname()` 剥掉当前语言前缀得到，在文章页也能停在原篇 |
| 项目数据 | `data/projects.ts` 的可翻译字段是 `Localized` 对象：`zh-CN` 必填，其余语言缺省回退中文（`lib/localize.ts#getLocalizedProjects`）；`stack` 与链接不翻译。项目封面 `cover` 是单份路径，替代文本 `coverAlt` 走同一套回退 |
| RFM 落地页 | 只有简中与英文两份，文案在 `views/rfm/copy.ts`，不进字典、不走 `localeHref` |

侧车文件的 `translationOf` 是唯一关联键，文件名后缀只做组织约定；移动源文件不会丢译文，找不到原文的孤儿译文会让构建失败。`sourceHash` 的算法在 `lib/source-hash.mjs`，加载器与翻译脚本共用，避免两份实现漂移。译文格式、脚本参数与代码块翻译规则详见 [TRANSLATIONS](./TRANSLATIONS.md)。

机翻脚本先保护代码块、行内代码、公式、URL 和 HTML，再对代码块做可译单元翻译：注释、自然语言字符串、Mermaid/纯文本图标签、Shell 中文参数按语言抽取后交给模型；SQL 标识符只在 `all` 模式翻译。代码 token、引号、转义、缩进和图示语法由脚本保留。落盘前用 remark 做整体结构校验，并逐单元比较代码骨架；单元之外的代码被改动或模型插入换行时只保留该单元，不丢弃整块。代码翻译范围记在侧车的 `codeMode`（`none` / `comments` / `human` / `all`，缺省 `none`）。`reviewed: true` 的译文不会被默认覆盖。

---

其余文档：[README](../README.md)（跑起来 / 写内容 / 部署）、[TRANSLATIONS](./TRANSLATIONS.md)（文章译文与翻译脚本）、[RFM](./RFM.md)（RFM 页面与技术文档维护）、[REDIRECTS](./REDIRECTS.md)（旧站 URL 中转）、[AGENTS.md](../AGENTS.md)（Next.js 开发注意事项，由 `next dev` 自动维护）。
