import { defineConfig } from 'fumadocs-mdx/config';
import type { Element, Root } from 'hast';
import type { Plugin } from 'unified';

/**
 * 宽表格套一层横向滚动容器，装不下时在正文列内部滚动而不是撑破三栏网格。
 * （原先由 src/lib/rfm-docs.ts 里的自定义渲染管线负责，迁到 Fumadocs 后作为 rehype 插件挂进预设）
 */
const rehypeWrapTables: Plugin<[], Root> = () => (tree) => {
  const walk = (node: Root | Element) => {
    if (!('children' in node) || !Array.isArray(node.children)) return;
    node.children = node.children.map((child) => {
      if (child.type === 'element' && child.tagName === 'table') {
        return {
          type: 'element',
          tagName: 'div',
          properties: { className: ['rfm-docs-table-scroll'], tabIndex: 0 },
          children: [child],
        } satisfies Element;
      }
      walk(child as Element);
      return child;
    });
  };
  walk(tree);
};

/**
 * Fumadocs MDX 全局配置（RFM 技术文档，内容目录 src/content/rfm/docs）。
 * 不传 preset 时默认使用 Fumadocs 的 docs 预设：remark-gfm、标题锚点（[#id] / [toc]）、
 * TOC 提取（rehype-toc）、代码高亮（rehype-code）。
 */
export default defineConfig({
  mdxOptions: {
    /**
     * 代码高亮：文档页固定浅色主题，浅色 / 深色用同一套 Catppuccin Latte 色板；
     * defaultColor: 'light' 把颜色直接写进行内样式（不依赖 fumadocs-ui 的 --shiki-light 变量），
     * icon: false 不往 <pre> 上塞语言图标 SVG。
     */
    rehypeCodeOptions: {
      themes: { light: 'catppuccin-latte', dark: 'catppuccin-latte' },
      defaultColor: 'light',
      icon: false,
    },
    /** 搜索索引（structuredData）目前用不到，跳过以减少编译产物 */
    remarkStructureOptions: false,
    /** 在预设的 rehype 插件之后追加：表格横向滚动包裹 */
    rehypePlugins: (plugins) => [...plugins, rehypeWrapTables],
  },
});
