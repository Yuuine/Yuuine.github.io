# 文章翻译说明

> 相关文档：[README](../README.md)（快速上手与常用命令）、[ARCHITECTURE](./ARCHITECTURE.md)（多语言在页面上的呈现）。

文章正文以**简体中文为唯一权威**。英文（`en`）与繁体中文（`zh-TW`）是机器翻译 + 人工校对的侧车文件，和中文原文放在同一目录、共用 permalink：译文不新增 URL，只在语言前缀（`/en/`、`/zh-TW/`）下换一份正文。

翻译脚本 `scripts/translate.mjs` 只在开发机本地运行，调用 OpenAI 兼容接口，产物（侧车 Markdown）提交进仓库；**构建与 CI 不联网**。

## 文件与命名

```text
src/content/articles/ai/mcp/
├── introduceMCP.md          # 中文原文
├── introduceMCP.en.md       # 英文译文
└── introduceMCP.zh-TW.md    # 繁中译文
```

- 侧车文件与原文同目录，文件名在原文 `.md` 前加 `.en` / `.zh-TW`。
- `translationOf` 是原文与译文之间**唯一的关联键**（写原文 permalink），文件名后缀只做组织约定并校验 `locale` 是否与后缀一致；移动原文文件不会丢译文。
- 找不到原文的孤儿译文、原文文件名以 `.en.md` / `.zh-TW.md` 结尾，都会让构建失败。
- 没有译文的文章页回退到中文正文并显示提示，canonical 指中文，不进 sitemap；译文页的 hreflang 只列真实存在的语言，`x-default` 指中文。

## 译文 front matter

```yaml
---
translationOf: /ai/mcp/introduceMCP/   # 必填：中文原文的 permalink
locale: en                             # 必填：en 或 zh-TW，必须与文件名后缀一致
title: What is MCP?                    # 必填：译好的标题
description: ...                       # 必填：译好的摘要
sourceHash: <64 位小写十六进制>        # 必填：脚本生成，用于判断译文是否过期
engine: deepseek-chat                  # 生成模型，便于追溯
translatedAt: 2026-12-13               # 译文生成日期，YYYY-MM-DD
reviewed: false                        # 人工校对后改成 true，页面撤掉机翻横幅
codeMode: human                        # 代码块翻译范围：none / comments / human / all
---
```

| 字段 | 生成 / 维护 | 校验 |
|---|---|---|
| `translationOf` | 脚本写原文 permalink | 必须以 `/` 开头和结尾，且能对上某篇原文 |
| `locale` | 脚本按目标语言写 | 必须与文件名后缀一致 |
| `title` / `description` | 脚本调用模型翻译 | 必填，非空 |
| `sourceHash` | 脚本按当前原文计算 | 64 位小写十六进制 |
| `engine` | 脚本写 `TRANSLATE_MODEL` | 可选，仅追溯 |
| `translatedAt` | 脚本写上海时区当天日期 | 可选，`YYYY-MM-DD` |
| `reviewed` | 人工校对后改 `true` | 布尔值；为 `true` 时页面不显示机翻横幅，脚本默认跳过 |
| `codeMode` | 脚本按 `--code-mode` 写 | `none` / `comments` / `human` / `all`；缺省按 `none` 处理 |

译文**不写** `permalink`、`date`、`categories`、`tags`（这些继承原文，写了会报错），正文从 `##` 开始、不能出现一级标题。

## sourceHash 与过期判定

原文指纹是 `title`、`description`、`body` 以换行拼接、`\r\n` 归一为 `\n` 并去掉首尾空白后做 SHA-256。实现只有一份：`src/lib/source-hash.mjs`，构建期的文章加载器与 `scripts/translate.mjs` 共用，避免两端算法分叉。

- 原文改动后 `sourceHash` 对不上：文章页提示译文过期，`npm run i18n:check` 报「原文已更新，译文过期」，`npm run translate` 会重新生成该译文（`reviewed: true` 的除外）。

## 生成译文

### 环境变量

复制 `.env.example` 为 `.env.local`（不入库），脚本自己读取：

| 变量 | 说明 |
|---|---|
| `TRANSLATE_API_KEY` | 必填（`--dry-run` / `--check` 不需要） |
| `TRANSLATE_BASE_URL` | OpenAI 兼容接口地址，默认 `https://api.deepseek.com/v1` |
| `TRANSLATE_MODEL` | 模型名，默认 `deepseek-chat`，同时写入译文的 `engine` |

### 命令与参数

npm 脚本只是 `scripts/translate.mjs` 的薄封装：

| 命令 | 等价于 |
|---|---|
| `npm run translate` | `node scripts/translate.mjs`（默认 `--code-mode human`、`--locale en` 与 `zh-TW`） |
| `npm run i18n:check` | `node scripts/translate.mjs --check` |
| `npm run test:translate` | `node --test scripts/code-i18n.test.mjs`（不联网的单元测试） |

脚本参数：

| 参数 | 作用 |
|---|---|
| `--locale en\|zh-TW` | 目标语言，可重复；默认两种都做 |
| `--slug <permalink\|slug>` | 只处理指定文章，可重复；接受 permalink 或 slug |
| `--missing` | 只补缺失的译文，不更新过期译文 |
| `--force` | 覆盖 `reviewed: true` 的译文；已是最新的普通译文仍会跳过 |
| `--retranslate` | 重新翻译选中的全部译文（含已是最新的，也含 `reviewed: true`）；与 `--missing` 互斥 |
| `--dry-run` | 只打印计划（新建 / 更新、代码块与可译单元计数），不联网、不写文件、不需要 key |
| `--check` | 只检查覆盖率、过期与结构，不联网 |
| `--code-mode none\|comments\|human\|all` | 代码块翻译范围，默认 `human` |

选择规则（不带 `--retranslate` 时）：

1. 没有译文 → 新建。
2. 已有译文且 `sourceHash` 已是最新：
   - 题目要求的 `codeMode` 比已有译文更高（覆盖不了）→ 跳过并提示需要 `--retranslate`；
   - `reviewed: true` 且没带 `--force` → 跳过；
   - 其余情况跳过（`--force` 不会重翻已是最新的普通译文，要重翻用 `--retranslate`）。
3. 已有译文但已过期：`reviewed: true` 且没带 `--force` → 跳过；带 `--missing` → 跳过；其余更新。
4. `--retranslate`：跳过上面所有判断，选中范围内全部重新生成（含 reviewed）。

> npm 12 的 `npm run` 不保证把 `--` 后面的参数转给脚本。需要带 `--slug` / `--locale` / `--dry-run` / `--code-mode` / `--retranslate` 等参数时，直接跑 `node scripts/translate.mjs ...`；`npm run translate` 不带参数，只补缺失并更新过期机翻。

常用示例：

```bash
# 只看计划：哪些文章缺译文 / 过期，各有多少可译代码单元
node scripts/translate.mjs --missing --dry-run

# 只译一篇、一种语言
node scripts/translate.mjs --locale en --slug /ai/mcp/introduceMCP/ --code-mode human

# 批量补缺失、更新过期（跳过 reviewed）
npm run translate

# 已有译文提升代码翻译范围（重翻）
node scripts/translate.mjs --retranslate --code-mode all

# 只覆盖人工校对过的译文
node scripts/translate.mjs --force

# 提交前检查覆盖率、过期与结构，并跑代码块单元测试
npm run i18n:check
npm run test:translate
```

## 正文翻译与保护

1. 原文按 `##` 标题分块，超过 8000 字符的块在不位于代码块内的空行处再切；逐块翻译后用空行拼回，再对整篇做一次结构校验（分块可能掩盖跨块问题）。
2. 送模型前把不可翻译的片段替换成占位符（`[[[LABEL_n]]]`），模型在物理上碰不到它们：围栏代码块、行内代码、**链接目标地址**（链接文字仍翻译）、`$$…$$` 公式块、`$…$` 行内公式。还原时若模型把 `[[[INLINE_CODE_1]]]` 改写成 `[[INLINE_CODE_1]]` 之类也尽量认回。
3. 模型偶尔把提示词（`Article title:`、`Translate this section:`、`<source>` 标签）抄进译文，先清理，清理后仍有残留则判失败。
4. 译文结构校验失败或丢失占位符时，带着「原文 + 上次译文 + 失败原因 + 缺失的占位符」再请求一次修复；仍缺占位符时兜底把缺失片段补在段末并告警，再做结构校验；还不过则这篇报错。单篇失败不影响其它篇继续生成，最后脚本以非零退出并列出失败清单。
5. 结构校验用 remark 解析后比较 AST 的形状（`structure()`）：
   - 标题、列表、表格、代码块、HTML 节点、分隔线、引用按顺序逐项比较；译文不能有一级标题。
   - 行内代码、公式、链接、图片、引用定义**只比集合**（语序变化会改变出现顺序），不比较顺序；行内代码允许译文额外把术语包成行内代码，只要原文里的片段都在。
   - 代码块比较语言与内容：`codeMode` 为 `none` 时要求与原文逐字相等，其它模式走下文 `validateCodeBlock`。

## 代码块翻译

目标不是整体翻译代码块，而是只翻**人类可读的单元**；代码 token、引号、转义、缩进、图示语法由脚本保留。核心逻辑在 `scripts/lib/code-i18n.mjs`（纯函数，不联网，配 `scripts/code-i18n.test.mjs` 单测）。

### 语言家族与可译单元

`normalizeLanguage()` 把代码块语言归到若干家族：`javascript`（js / ts / jsx / tsx）、`clike`（java / kotlin / c# / c / c++ / go / rust / php / swift / scala）、`python`、`shell`（bash / sh / zsh / console / terminal）、`sql`、`yaml`、`json`、`markup`（html / xml / svg）、`ini`（properties / conf / env）、`dockerfile`、`mermaid`、`plain`（text / txt / output / http 等）。**未知语言**的代码块整体保持原样。

抽取出的单元类型：

| kind | 内容 | 何时翻译 |
|---|---|---|
| `comment` | 代码注释 | `comments` 及以上 |
| `string` | 字符串字面量 | 只翻「像人写的」：含中日韩字符、不是 URL / 路径、不是占位符、不是纯标识符；SQL 字符串只在 `all` 翻 |
| `label` | Mermaid / 纯文本图里的标签 | `human` 及以上（SQL 只在 `all` 翻）；要求保持引号、括号、冒号结构 |
| `text` | 纯文本 / 图示里的自由文本 | 同上 |
| `identifier` | SQL 标识符（反引号 / 引号标识的中文名） | 只在 SQL 且 `all`：模型输出小写 `snake_case` |

### codeMode

| 模式 | 翻什么 | 说明 |
|---|---|---|
| `none` | 只译散文 | 代码块整体与原文逐字相等；旧侧车没有 `codeMode` 时按 `none` 处理 |
| `comments` | 只翻注释 | |
| `human`（默认） | 注释 + 人类可读字符串 + 图标签 / 纯文本 | 不碰 SQL 数据字符串与 SQL 标识符 |
| `all` | 在 `human` 基础上再翻 SQL 数据字符串、中文 SQL 标识符等高风险值 | SQL 里的中文人名用拼音（如 `Li Si`） |

- 模型要求按单元返回严格 JSON（`{"translations": [...]}`），长度与顺序必须与输入一致，单行单元不能含换行；连续失败重试 2 次。
- 单元按批发送（每批最多 24 个单元 / 4000 字符），上下文取单元所在行前后最多 240 字符；同一次运行里相同的单元（语言家族 + kind + 原文）会命中缓存不重复请求。
- `--code-mode` 比已有译文的 `codeMode` 高时，常规流程跳过并提示需要 `--retranslate`；想提升旧侧车的代码翻译范围，用 `node scripts/translate.mjs --retranslate --code-mode <模式>`（或指定 `--slug`）。

### 校验与失败恢复

`validateCodeBlock(lang, source, translated)`：

- 可译单元的数量、顺序、kind 必须一致；单行单元出现换行判失败；图示标签单元要求引号 / 括号 / 冒号这些结构字符不变。
- 把可译单元替换成 `\0kind\0` 后得到的**代码骨架**必须与原文完全一致（单元之外的代码一个字都不能变）。
- `plain` 家族要求行数不变；未知语言的代码块必须与原文逐字相等。

落盘前的恢复策略：

- 逐单元试替换：每个候选单元先在已接受的译文基础上试替换并跑一遍 `validateCodeBlock`，不通过（如模型插了换行、改了引号或括号结构）就保留该单元原文并打警告；**单个单元失败不拖累整个代码块**。
- 整个代码块没有可用译文（或批量请求两次都失败）时，代码块保持原文并记录警告 / 错误，文章其余部分照常生成；最终 `validateStructure` 会按 `codeMode` 再校验一次所有代码块。
- 空译文、单行单元被压成单行（`sanitizeUnitTranslation`）等都会在校验前处理。

## 人工校对与 reviewed

- 译文可以人工修改；校对完把侧车里的 `reviewed` 改成 `true`，页面撤掉「机器翻译」横幅。
- 常规生成（不带参数、`--missing`、`--force`）对 `reviewed: true` 的处理：过期时默认跳过，只有 `--force` 才覆盖；已是最新时只有 `--retranslate` 才会重翻（`--force` 不会）。
- `--retranslate` 不区分是否 reviewed，选中范围内的译文全部重新生成。

## 检查与测试

`npm run i18n:check`（`--check`，不联网）对选中的原文 × 目标语言报告问题并列出：

- 原文 / 译文 front matter 与文件名问题、重复 permalink、孤儿译文；
- 缺少译文、`sourceHash` 过期；
- 非 `zh-TW` 语言且 `codeMode` 不是 `none` 的译文，代码块里仍含中日韩字符（结构通过但代码没翻）；
- 未标记 `reviewed` 的译文按 `codeMode` 重跑一遍结构校验。

`npm run test:translate` 运行 `scripts/code-i18n.test.mjs`，覆盖单元抽取、`codeMode` 过滤、替换与骨架校验等纯函数逻辑，不需要 API key。

## 相关文件

| 文件 | 作用 |
|---|---|
| `scripts/translate.mjs` | 翻译 / 检查 CLI（参数解析、分块、占位符保护、结构校验、落盘） |
| `scripts/lib/code-i18n.mjs` | 代码块单元抽取、替换、骨架与代码块校验（纯函数） |
| `scripts/code-i18n.test.mjs` | 上述纯函数的单元测试 |
| `src/lib/source-hash.mjs` | 原文指纹（加载器与脚本共用） |
| `src/lib/articles.ts` | 构建期加载原文与侧车、校验 front matter、回退与 hreflang |
| `.env.example` | 本地翻译脚本的环境变量模板 |
