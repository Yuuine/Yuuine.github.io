# Yuuine

Yuuine 是一个个人技术站，包含文章、项目、关于和 RFM 产品介绍页面。

基于 Next.js 16 构建，采用静态导出（`output: 'export'`），部署在 GitHub Pages。

- **在线站点**：<https://www.yuuine.cn>
- **GitHub**：<https://github.com/Yuuine/Yuuine.github.io>

## 项目结构

| 内容 | 位置 |
|---|---|
| 文章 | `src/content/articles/` |
| 项目列表 | `src/data/projects.ts` |
| 关于页 | `src/views/AboutView.tsx` |
| 界面文案 | `src/lib/dictionaries/` |
| RFM 页面 | `src/views/rfm/` |
| RFM 技术文档 | `src/content/rfm/docs/` |
| 样式与设计令牌 | `src/styles/`（令牌在 `tokens.css`） |

## 本地开发

**环境要求**：Node.js 22（22.18 及以上，`next.config.mts` 与 fumadocs-mdx 需要）、npm，以及构建期渲染 Mermaid 图表用的 Chrome。

```bash
git clone https://github.com/Yuuine/Yuuine.github.io.git
cd Yuuine.github.io
npm ci
npm run dev
```

开发服务器默认使用 <http://localhost:3000>，端口被占用时会自动往后找一个，实际端口看启动日志。

### 常用命令

| 命令 | 作用 |
|---|---|
| `npm run dev` | 启动开发服务器（热更新） |
| `npm run build` | 构建静态产物，输出到 `out/` |
| `npm run preview` | 本地预览 `out/` 里的构建产物 |
| `npm run lint` | ESLint 检查 |
| `npm run translate` | 生成或更新文章译文（需要 API key，见「文章译文」） |
| `npm run i18n:check` | 检查译文缺失、过期与结构，不联网 |
| `npm run test:translate` | 代码块扫描与骨架校验的单元测试 |

**开发预览与发布预览**：`npm run dev` 开发时用；`npm run preview` 预览真实静态构建产物，更接近实际发布结果，发布前建议跑一遍。项目是静态导出、没有 Node 服务端，不要用 `npm start` 或 `next start`（会直接报错）。

> 文章里的 Mermaid 图在构建期用无头 Chrome 渲染成内联 SVG（页面不加载图表 JS），所以 `npm run build` 的机器需要装 Chrome。GitHub Actions 的 ubuntu runner 已预装。

CI（`.github/workflows/pages.yml`）只跑 `npm ci` 和 `npm run build`；`npm run lint`、`npm run i18n:check`、`npm run test:translate` 提交前在本地自行运行。改样式或布局时再跑一次 `npm run preview`，浅色、深色、窄屏各看一眼。

## 内容维护

### 文章

在 `src/content/articles/` 下按主题放进子目录（如 `ai/mcp/`、`java/juc/`、`sql/mysql/`），新建 `.md` 文件，开头写 front-matter：

```yaml
---
title: 文章标题
date: 2026-09-30 14:30:00
description: 一句话摘要，会用在列表卡片和搜索结果里
categories: [ ai ]
tags: [ mcp, llm ]
permalink: /ai/mcp/example/
math: false
---

正文用标准 Markdown。支持 GFM（表格、任务列表、删除线）、
代码高亮（Shiki，明暗双主题）、Mermaid 图表，以及 $$公式$$（把 math 设为 true）。
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `title` | ✅ | 文章标题 |
| `date` | ✅ | 按**东八区**解析，写 `2026-09-30 14:30:00` 即可 |
| `updated` | — | 最后更新日期，写 `2026-10-03` 即可；不写沿用 `date`。文章页底部与 sitemap 用它 |
| `description` | ✅ | 摘要，用于列表卡片 + 社交分享 |
| `categories` | ✅ | 数组，**统一小写** |
| `tags` | ✅ | 数组，**统一小写** |
| `permalink` | ✅ | **决定 URL**，必须以 `/` 开头和结尾 |
| `math` | — | 正文含公式时设 `true`，否则不加载 KaTeX 样式 |

- **URL 由 `permalink` 决定，与文件名和子目录无关。** 改名随意，改 `permalink` 会让旧链接失效；子目录只用于组织文件。
- **`categories` 和 `tags` 必须小写**，否则分类筛选会对不上。
- 新增或修改后跑 `npm run build`：front-matter 写错（比如漏了 `title`）构建会直接失败并指出是哪一篇。

### 文章译文

简体中文是文章的唯一原文，英文和繁体中文是同目录的侧车文件：

```text
introduceMCP.md          # 中文原文
introduceMCP.en.md       # 英文译文
introduceMCP.zh-TW.md    # 繁中译文
```

译文由脚本生成，使用前把 `.env.example` 复制为 `.env.local` 并填入 `TRANSLATE_API_KEY`（不入库）：

```bash
# 查看待翻译内容（不联网、不写文件、不需要 key）
node scripts/translate.mjs --missing --dry-run

# 批量补充缺失、更新过期译文
npm run translate

# 检查译文完整性、过期与结构；跑代码块单元测试
npm run i18n:check
npm run test:translate
```

译文可以人工校对，校对后把侧车文件里的 `reviewed` 改成 `true`，页面撤掉机翻横幅。译文格式、代码块翻译（`codeMode`）、失败恢复与全部参数见 [文章翻译说明](docs/TRANSLATIONS.md)。

### 项目

编辑 `src/data/projects.ts`，向数组里加一条（文件末尾保留了注释掉的模板）：

```ts
{
  name: { 'zh-CN': '项目名', 'zh-TW': '專案名', en: 'Project name' }, // 可翻译字段，zh-CN 必填
  summary: { 'zh-CN': '一句话说明它解决什么问题', en: '…' },
  detail: { 'zh-CN': '背景、负责的部分、取舍' },        // 可选
  stack: ['Java', 'Spring Boot', 'MySQL'],             // 技术名不翻译
  cover: '/projects/xxx.webp',                         // 可选：预览图放 public/projects/
  coverAlt: { 'zh-CN': '项目界面截图', en: 'Screenshot' }, // 可选：预览图替代文本
  repo: 'https://github.com/Yuuine/xxx',               // 可选，显示为「GitHub ↗」
  link: '/rfm/',                                       // 可选，站内写路径、外链写完整 URL
  year: '2025',
  featured: true,                                      // 可选，重点项目排在最前
}
```

- `name`、`summary`、`detail`、`coverAlt` 是 `Localized` 对象：`zh-CN` 必填，`zh-TW` / `en` 缺省时回退到简体中文；`stack` 和链接不翻译。
- `link` 以 `/` 开头时按站内链接渲染、不新开标签页，`/rfm/` 在英文页会自动换成 `/rfm/en/`。
- 带 `cover` 的项目渲染成左缩略图 + 右文案，缩略图可点击放大。

### 关于页与界面文案

界面文案有三种语言，统一维护在 `src/lib/dictionaries/`：`zh-CN.ts`（根路径）、`zh-TW.ts`（`/zh-TW/`）、`en.ts`（`/en/`）。改导航、页脚、按钮、页面标题等文案时三份同步改，漏一份构建会直接失败。

关于页正文在 `src/views/AboutView.tsx`，目前只有页头和一个 GitHub 链接，正文是故意留空的。

### RFM 页面

RFM 是站点里的独立产品介绍页，包含中英文首页和技术文档，不使用个人站的公共布局与样式，视图、文案、样式和内容均独立维护：

- 首页 `/rfm/`、`/rfm/en/`；技术文档 `/rfm/features/`、`/rfm/en/features/`，文档章节 `/rfm/features/<slug>/`、`/rfm/en/features/<slug>/`。
- 文案在 `src/views/rfm/copy.ts`（只有简中 / 英文，不走字典）；技术文档是 `src/content/rfm/docs/` 下的 MDX，共八章：设计 / 技术栈与单 crate 架构 / 线程模型与通信 / 传输与续传 / 数据、配置与凭据 / 日志、看守与恢复 / 界面与设计系统 / 构建、发布与更新。
- 图用 draw.io 绘制，SVG 与 `.drawio` 源文件在 `public/rfm/docs/`；样式在 `src/styles/pages/rfm*.css`，截图与图标在 `public/rfm/`。

页面结构、章节怎么写、图怎么画与放大查看等见 [RFM 开发说明](docs/RFM.md)。

## 部署

推送到 `main` 分支后，GitHub Actions（`.github/workflows/pages.yml`）自动执行 `npm ci` → `npm run build`，把 `out/` 发布到 GitHub Pages，再由 Cloudflare 反代与缓存；其它分支的 push 不影响线上。

发布前建议本地验证：

```bash
npm run build
npm run preview
```

检查首页、文章页、`/sitemap.xml` 等关键页面。

**下面两个文件必须保留：**

| 文件 | 作用 |
|---|---|
| `public/.nojekyll` | 关闭 GitHub Pages 的 Jekyll 处理，否则 `_next/` 静态资源会被忽略（线上样式和脚本全部 404） |
| `public/CNAME` | 自定义域名 `www.yuuine.cn` |

域名解析与 HTTPS 由 Cloudflare 管理。旧站 Hexo 列表页的 URL 中转规则见 [旧站 URL 中转](docs/REDIRECTS.md)。

## 文档

| 文档 | 内容 |
|---|---|
| [架构说明](docs/ARCHITECTURE.md) | 代码与样式分层、路由与 URL 契约、多语言设计、RFM 页面实现与取舍 |
| [文章翻译说明](docs/TRANSLATIONS.md) | 译文格式、生成脚本、代码块翻译规则与全部参数 |
| [RFM 开发说明](docs/RFM.md) | RFM 页面结构、路由、文案、技术文档与图的维护 |
| [旧站 URL 中转](docs/REDIRECTS.md) | Hexo 旧链接与 Cloudflare 中转规则 |
