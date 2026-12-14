# Yuuine

个人站。文章、项目、关于三块，Next.js 静态导出，部署在 GitHub Pages。

---

## 常用命令

```bash
npm run dev       # 开发 → http://localhost:3000
npm run build     # 构建 → 产物在 out/
npm run preview   # 预览构建产物（发布前用这个检查）
npm run lint      # 代码检查
npm run translate # 本地生成/更新文章机翻（需要 API key）
npm run i18n:check # 查译文缺失、过期与英文代码块残留中文，不联网
npm run test:translate # 代码块扫描与骨架校验单元测试
```

**`dev` 和 `preview` 的区别**：`dev` 是即时编译、带热更新，写东西时用；`preview` 服务的是真实的 `out/` 产物，性能和行为跟线上完全一致。改完样式想确认最终效果，必须跑 `preview`。

> ⚠️ **不要用 `npm start`**。项目配了 `output: 'export'`（静态导出），`next start` 会直接报错：
> `"next start" does not work with "output: export" configuration.`
> 静态导出没有服务端，预览产物用 `npm run preview`。

端口默认 3000，被占用会自动往后找一个，具体端口在启动日志里。

> ⚠️ **构建机需要装 Chrome**。文章里的 Mermaid 图是**构建期**用无头 Chrome 渲染成内联 SVG 的
> （页面里不加载任何图表 JS）。用系统 Chrome 是为了省掉下载 Playwright 自带浏览器的一大笔开销，
> GitHub 的 ubuntu runner 预装了它。装不上 Chrome 的话 `npm run build` 会在渲染图的那几页报错。

---

## 内容怎么写

### 文章

在 `src/content/articles/` 下按主题放进子目录（如 `ai/mcp/`、`java/juc/`、`sql/mysql/`），新建一个 `.md` 文件，开头写 front-matter：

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
代码高亮（Shiki，明暗双主题）、以及 $$公式$$（把 math 设为 true）。
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `title` | ✅ | 文章标题 |
| `date` | ✅ | 按**东八区**解析，写 `2026-09-30 14:30:00` 就行 |
| `updated` | — | 最后更新日期，写 `2026-10-03` 即可；不写就沿用 `date`。文章页底部与 sitemap 用它 |
| `description` | ✅ | 摘要，用于列表卡片 + 社交分享 |
| `categories` | ✅ | 数组，**统一小写** |
| `tags` | ✅ | 数组，**统一小写** |
| `permalink` | ✅ | **决定 URL**，必须以 `/` 开头和结尾 |
| `math` | — | 正文含公式时设 `true`，否则不加载 KaTeX 样式 |

**两个容易踩的点：**

1. **URL 由 `permalink` 决定，不是文件名。** 文件叫什么都不影响线上地址。改名随便，改 `permalink` 会让旧链接失效。子目录只用于组织文件，加载时会递归读取，既不参与 URL 也不参与分类。
2. **`categories` 和 `tags` 一定要小写。** 大小写不一致会导致分类筛选对不上（旧站就吃过这个亏：菜单指向 `/categories/sql`，实际目录是 `SQL`，线上 404）。

写完跑一次 `npm run build`，如果 front-matter 写错了（比如漏了 `title`），构建会直接失败并告诉你哪一篇有问题。

### 文章译文

文章正文以**简体中文为唯一权威**。`en` / `zh-TW` 的译文是同目录侧车文件：

```text
src/content/articles/ai/mcp/introduceMCP.md        # 中文原文
src/content/articles/ai/mcp/introduceMCP.en.md     # 英文机翻
src/content/articles/ai/mcp/introduceMCP.zh-TW.md  # 繁中机翻
```

译文文件的 front-matter：

```yaml
---
translationOf: /ai/mcp/introduceMCP/   # 必填：中文原文的 permalink
locale: en                             # 必填：en 或 zh-TW，必须与文件名后缀一致
title: What is MCP?                    # 必填：译好的标题
description: ...                       # 必填：译好的摘要
sourceHash: <64 位十六进制>            # 必填：脚本生成，用于判断译文是否过期
engine: deepseek-chat                  # 生成模型，便于追溯
translatedAt: 2026-12-13               # 译文生成日期
reviewed: false                        # 人工校对后改成 true，页面撤掉机翻横幅
codeMode: human                        # 代码块翻译范围：none / comments / human / all
---
```

译文不写 `permalink` / `date` / `categories` / `tags`，这些继承中文原文；正文从 `##` 开始。
代码块按语言拆成可译单元：注释、自然语言字符串、Mermaid/纯文本图标签、Shell 命令里的中文参数会翻译；SQL 标识符只在 `all` 模式翻成 snake_case。关键字、路径、URL、命令 flag、转义和缩进保持原样，行内代码、公式、URL、HTML 标签与属性名不翻译。落盘前比较代码骨架，单元之外的代码一变就保留该单元并告警；单个单元校验失败不会拖累整个代码块。

`codeMode` 控制范围：

- `none`：只译散文，代码块保持原样（旧侧车的缺省行为）。
- `comments`：只翻代码注释。
- `human`：注释 + 人类可读字符串 + 图标签，默认。
- `all`：在 `human` 基础上再翻 SQL 数据字符串、中文 SQL 标识符等高风险值。

旧侧车没有 `codeMode` 时按 `none` 处理，`i18n:check` 仍按代码块逐字节相等校验；要回填代码翻译需要 `--retranslate` 重新生成对应译文。`codeMode` 不是 `none` 的英文侧车如果代码块仍含中文，`i18n:check` 会直接报错，避免“结构通过但代码没翻”的情况。

**生成译文**

1. 复制 `.env.example` 为 `.env.local`，填入 `TRANSLATE_API_KEY`。脚本会自己读取 `.env.local`，key 不入库。
2. 先看计划，不联网、不写文件：

   ```bash
   node scripts/translate.mjs --missing --dry-run
   ```

3. 只译一篇、一种语言：

   ```bash
   node scripts/translate.mjs --locale en --slug /ai/mcp/introduceMCP/ --code-mode human
   ```

4. 批量补缺失（默认跳过已是最新的译文，只更新已过期的机翻；`reviewed: true` 的译文默认不动，`--force` 才覆盖）：

   ```bash
   npm run translate
   ```

   `--force` **不会**重翻已是最新的普通译文；要重新翻译已有内容，必须显式使用 `--retranslate`：

   ```bash
   node scripts/translate.mjs --retranslate --code-mode all
   ```

   `--retranslate` 与 `--missing` 互斥。只想覆盖 `reviewed: true` 的译文时用 `--force`；想整体重来用 `--retranslate`。

5. 提交前检查覆盖率与过期：

   ```bash
   npm run i18n:check
   npm run test:translate
   ```

> npm 12 的 `npm run` 不保证把 `--` 后面的参数转给脚本。需要带 `--slug` / `--locale` / `--dry-run` / `--code-mode` / `--retranslate` 时，直接跑 `node scripts/translate.mjs ...`；`npm run translate` 不带参数，跳过最新译文，只补缺失并更新过期机翻。

没有译文的文章页会回退到中文正文并显示提示，canonical 指中文，不会进 sitemap。

### 项目

编辑 `src/data/projects.ts`，往数组里加一条：

```ts
{
  name: '项目名',
  summary: '一句话说明它解决什么问题',
  detail: '背景、你负责的部分、有什么取舍',   // 可选
  stack: ['Java', 'Spring Boot', 'MySQL'],
  repo: 'https://github.com/Yuuine/xxx',      // 可选
  link: 'https://example.com',                // 可选
  year: '2025',
  featured: true,                             // 可选，置顶
}
```

文件里保留了一段注释掉的模板，照着填即可。

### 关于页

文字在 `src/lib/dictionaries/*.ts` 的 `about` 段里，**三份字典都要改**。其中标着「待填 / TODO」的几段是需要你补真实内容的地方 —— 填完之后，把那段文字从字典里删掉，并把 `src/views/AboutView.tsx` 里对应的 `<Placeholder>` 换成普通的 `<p>`，否则页面上会一直显示待填标签。

### 改界面文案 / 加语言

界面文案有三种语言：简体中文（根路径）、繁體中文（`/zh-TW/`）、English（`/en/`）。

| 要做什么 | 改哪里 |
|---|---|
| 改导航、页脚、页面标题这些文案 | `src/lib/dictionaries/` 下的三份文件，漏改一份构建会直接失败 |
| 加一种语言 | `src/lib/i18n.ts` 的 `LOCALES` 加一项、新建一份字典，再复制 `src/app/en/` 为新语言的静态路由目录（`LOCALES` 只影响切换器与 sitemap） |
| 文章正文 | 简体中文是原文；en / zh-TW 用侧车机翻，见上文「文章译文」 |

中文刻意留在根路径、不加前缀，这样 19 篇文章的地址和以前完全一致。静态导出做不了重定向，加了前缀就没有退路。

---

## 部署说明

推到 `main` 分支即自动部署，不需要手动操作。

```
git push origin main
   ↓
GitHub Actions「Pages」workflow
   checkout → Node 22 → npm ci → npm run build → 上传 out/
   ↓
GitHub Pages 托管（自定义域 www.yuuine.cn）
   ↓
Cloudflare 反代 + 缓存
```

**workflow 文件**：`.github/workflows/pages.yml`，只在 `main` 分支的 push 触发。重构分支（`refactor/*`）推上去不会影响线上。

### 两个必需的产物文件

它们放在 `public/`，构建时会被拷到 `out/` 根目录：

| 文件 | 作用 |
|---|---|
| `public/.nojekyll` | **必需**。GitHub Pages 默认会跑 Jekyll 处理，而 Jekyll 会忽略 `_` 开头的目录——正好把 Next 的 `_next/`（全部 CSS 和 JS）吃掉。这个空文件用来关闭 Jekyll |
| `public/CNAME` | 自定义域名 `www.yuuine.cn` |

删掉 `.nojekyll` 的后果是线上页面**样式和脚本全部 404**，页面变成裸 HTML。

### 本地验证部署产物

推送前建议先在本地确认产物是完整的：

```bash
npm run build
npm run preview
```

然后访问 http://localhost:3000，检查首页、文章页、`/sitemap.xml` 是否都正常。

### 域名与 DNS

域名的解析和 HTTPS 由 **Cloudflare** 托管，不在这套 CI 里。换服务器或换平台时才需要动 DNS，日常发文章不用管。

---

## 遇到问题

**`npm run dev` 端口不是 3000** —— 说明 3000 被占用了，看启动日志里实际用的端口。

**构建报 front-matter 错误** —— 报错信息会指出是哪一篇的哪个字段，照着改。

**线上样式丢失、控制台一堆 `_next/...` 404** —— `public/.nojekyll` 没了，补回来重新部署。
