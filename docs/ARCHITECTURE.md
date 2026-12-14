# 架构

Yuuine 个人站，包含文章、项目、关于三块。

核心特征：**构建期把 Markdown 渲染成静态 HTML，纯静态托管，运行期没有服务端、数据库和 API。**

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

页面私有的模块放 `views/<页面>/`，不进 `components/`。判断依据是复用范围：首页的设计密度和其它页不是一个量级，把它专属的几何、动效放进共享层，共享层就不再是全站共用的了。目前只有 `views/home/` 一个。

### 样式

| 层 | 文件 | 职责 |
|---|---|---|
| L1 | `tokens.css` | 设计令牌。换肤只需改 `--hue-1st` / `--hue-2nd` |
| L2 | `base.css` | reset + 排版 + `.prose` |
| L3 | `components.css` | 全站共用的组件 |
| L4 | `pages/home.css`、`pages/inner.css`、`pages/docs.css` | 页面专属。首页一份，关于/项目一份，文章区外壳一份 |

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
| `/sitemap.xml`、`/robots.txt` | 约定文件，静态导出下必须声明 `force-static` |

**文章索引、各分类页与每篇文章同属 `(docs)` 路由组**，共用 `components/DocsShell.tsx` 提供的左栏。组不产生路径段，所以这些 URL 一个都没变；关于与项目留在组外 —— 它们不是这本手册的章节。组内优先级与分组前一致：`articles` 是静态段，压过 `[...slug]`；`category/[name]` 是具名动态段，也压过 catch-all。

**中文留根路径是为了 URL 不迁移。** 静态导出做不了重定向，一旦给中文加前缀就没有退路。代价是路由分成三支，而 `<html>` 只能由 root layout 渲染，所以 `(zh)/layout.tsx`、`app/en/layout.tsx`、`app/zh-TW/layout.tsx` 各是一个 root layout：`<html>/<body>` 在 `components/RootShell.tsx`。

**带前缀语言用静态目录而不是 `[lang]` 动态段。** 根路径的 `(zh)/[...slug]` 与 `[lang]/[...slug]` 会同时匹配 `/ai/...` 这类中文文章路径；开发模式下 `[lang]` 抢先命中，又因 `output: export` 要求这些路径出现在 `generateStaticParams` 里而报 500。把 `en`、`zh-TW` 改成静态目录后，中文 catch-all 不再有竞争者。新增语言因此需要复制一份路由目录，而不只是加字典。

站点外壳（全局样式、预绘制脚本、页头、页脚、`<main>`）单独收在 `components/SiteChrome.tsx`：`out/404.html` 由 `app/not-found.tsx` 生成，而它落在两个 root layout 之外，不单拆一份就拿不到 `<html>` 和全局样式。代价是 404 页的 `<html lang>` 为空 —— `<html>` 只能由 root layout 渲染，这是两个 root layout 架构的固有约束。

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

侧车文件的 `translationOf` 是唯一关联键，文件名后缀只做组织约定；移动源文件不会丢译文，找不到原文的孤儿译文会让构建失败。`sourceHash` 的算法在 `lib/source-hash.mjs`，加载器与翻译脚本共用，避免两份实现漂移。

机翻脚本先保护代码块、行内代码、公式、URL 和 HTML，再对代码块做可译单元翻译：注释、自然语言字符串、Mermaid/纯文本图标签、Shell 中文参数按语言抽取后交给模型；SQL 标识符只在 `all` 模式翻译。代码 token、引号、转义、缩进和图示语法由脚本保留。落盘前用 remark 做整体结构校验，并逐单元比较代码骨架；单元之外的代码被改动或模型插入换行时只保留该单元，不丢弃整块。代码翻译范围记在侧车的 `codeMode`（`none` / `comments` / `human` / `all`，缺省 `none`）。`reviewed: true` 的译文不会被默认覆盖。

---

其余文档：[README](../README.md)（跑起来 / 写内容 / 部署）、[CLAUDE.md](../CLAUDE.md)（开发约定与工作准则）。
