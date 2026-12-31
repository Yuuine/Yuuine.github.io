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

type HastNode = Element['children'][number];

function takeLeadingWhitespace(node: Element): { ws: string; stopped: boolean } {
  let ws = '';
  while (node.children.length > 0) {
    const child: HastNode = node.children[0];
    if (child.type === 'text') {
      const match = /^[ \t]+/.exec(child.value);
      if (!match) return { ws, stopped: true };
      ws += match[0];
      child.value = child.value.slice(match[0].length);
      if (child.value.length > 0) return { ws, stopped: true };
      node.children.shift();
      continue;
    }
    if (child.type === 'element') {
      const inner = takeLeadingWhitespace(child);
      ws += inner.ws;
      if (inner.stopped) return { ws, stopped: true };
      node.children.shift();
      continue;
    }
    return { ws, stopped: true };
  }
  return { ws, stopped: false };
}

function indentColumns(ws: string): number {
  let cols = 0;
  for (const ch of ws) cols += ch === '\t' ? 4 - (cols % 4) : 1;
  return cols;
}

/**
 * Shiki 输出的代码行带着字面缩进空格（如 `    "https://…"`）。保留这些空格时，
 * 窄屏折行会在行首空格处先断一次，再让整行从最左侧重新开始；这里把每行行首空白
 * 收进隐藏 span（复制代码时仍保留缩进），用 CSS 变量记录缩进列数，
 * 由 rfm-docs.css 换算成 padding + 悬挂缩进，让续行缩进到原缩进 + 4ch。
 */
const rehypeCodeLineIndent: Plugin<[], Root> = () => (tree) => {
  const walk = (node: Root | Element) => {
    if (!('children' in node) || !Array.isArray(node.children)) return;
    if (node.type === 'element' && node.tagName === 'span') {
      const props = node.properties as Record<string, unknown> | undefined;
      const rawClass = props?.class ?? props?.className;
      const hasLineClass =
        typeof rawClass === 'string'
          ? rawClass.split(/\s+/).includes('line')
          : Array.isArray(rawClass) && rawClass.includes('line');
      if (hasLineClass) {
        const { ws } = takeLeadingWhitespace(node);
        if (ws) {
          const cols = indentColumns(ws);
          const properties = (node.properties ??= {});
          const style = typeof properties.style === 'string' ? properties.style : '';
          properties.style = `${style ? `${style};` : ''}--rfm-line-indent:${cols}`;
          node.children.unshift({
            type: 'element',
            tagName: 'span',
            properties: { className: ['rfm-code-indent'], ariaHidden: 'true' },
            children: [{ type: 'text', value: ws }],
          });
        }
        return;
      }
    }
    node.children.forEach((child) => {
      if ('children' in child) walk(child as Element);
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
     * 代码高亮：浅色 Catppuccin Latte、暗色 Catppuccin Mocha；
     * defaultColor: 'light' 把颜色直接写进行内样式（同时生成 --shiki-dark 系列变量，暗色由 rfm-docs.css 切换），
     * icon: false 不往 <pre> 上塞语言图标 SVG。
     */
    rehypeCodeOptions: {
      themes: { light: 'catppuccin-latte', dark: 'catppuccin-mocha' },
      defaultColor: 'light',
      icon: false,
      /** 保留 HAST span 结构（而不是内嵌 HTML 字符串），后续 rehype 插件才能调整代码行 */
      tokens: 'jsx',
    },
    /** 搜索索引（structuredData）目前用不到，跳过以减少编译产物 */
    remarkStructureOptions: false,
    /** 在预设的 rehype 插件之后追加：表格横向滚动包裹、代码行缩进换算 */
    rehypePlugins: (plugins) => [...plugins, rehypeWrapTables, rehypeCodeLineIndent],
  },
});
