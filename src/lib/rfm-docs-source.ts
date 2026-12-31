import { defineDocs } from 'fumadocs-mdx/macro';
import { defineI18n } from 'fumadocs-core/i18n';
import { loader } from 'fumadocs-core/source';
import { pageSchema } from 'fumadocs-core/source/schema';
import { z } from 'zod';

/**
 * RFM 技术文档的 Fumadocs 内容源。
 *
 * 正文文件：src/content/rfm/docs/<slug>.<locale>.mdx（dot parser，中文为默认语言）。
 * fumadocs-mdx 在构建期把它们编译成 MDX 组件（frontmatter、[#id] 标题锚点、TOC、代码高亮），
 * 这里定义的 docs 集合再交给 loader() 变成按 slug + locale 取页面的 source。
 * defineDocs 是宏：调用必须位于模块顶层、选项内联（见 fumadocs-mdx/macro 的约束）。
 */
export const rfmDocsI18n = defineI18n({
  defaultLanguage: 'zh',
  languages: ['zh', 'en'],
  /** 缺译文时直接报缺页，不悄悄回退成另一种语言 */
  fallbackLanguage: null,
});

const docs = defineDocs({
  dir: 'src/content/rfm/docs',
  docs: {
    schema: pageSchema.extend({
      /** 每篇文档必须写 frontmatter title（页面 h1 与侧栏标题都取它） */
      title: z.string(),
      /** 更新时间（YYYY-MM-DD），显示在标题下方；改内容时同步更新 */
      updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'updated 必须是 YYYY-MM-DD 格式的日期'),
    }),
  },
});

export const rfmDocsSource = loader(docs.toFumadocsSource(), {
  baseUrl: '/rfm/features',
  i18n: rfmDocsI18n,
  url(slugs, locale) {
    // 文档挂在两个固定的路由前缀下：/rfm/features/（中文）与 /rfm/en/features/（英文）
    const base = locale === 'en' ? '/rfm/en/features' : '/rfm/features';
    // 第一篇「设计」（slug: architecture）就是文档首页；后续章节按 slug 挂在 /rfm/features/<slug>/
    const rest = slugs[0] === 'architecture' ? slugs.slice(1) : slugs;
    return rest.length === 0 ? `${base}/` : `${base}/${rest.join('/')}/`;
  },
});
