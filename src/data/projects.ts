import type { Locale } from '@/lib/i18n';

/**
 * 可翻译文本：简体中文是源语言、必填；其余语言可省略，缺省时回退到中文。
 * 技术名（stack）不翻译，保持字符串数组。
 */
export type Localized<T = string> = { 'zh-CN': T } & Partial<
  Record<Exclude<Locale, 'zh-CN'>, T>
>;

/**
 * 项目 / 作品集数据。
 *
 * 加一个项目 = 往这个数组里加一条。字段都是可选的，缺省就不渲染那一行，
 * 不需要为了占位去填假数据。
 */
export interface Project {
  /** 项目名 */
  name: Localized;
  /** 一句话说明它解决什么问题 */
  summary: Localized;
  /** 详细一点的背景，可省略 */
  detail?: Localized;
  /** 技术栈标签 */
  stack: string[];
  /** 预览图，放在 public/ 下的绝对路径；缺省就不渲染图片 */
  cover?: string;
  /** 预览图的替代文本 */
  coverAlt?: Localized;
  /** 仓库地址 */
  repo?: string;
  /** 线上地址 */
  link?: string;
  /** 年份，用于排序和分组 */
  year: string;
  /** 是否在首页/列表里置顶 */
  featured?: boolean;
}

export const projects: Project[] = [
  {
    name: {
      'zh-CN': '本站（yuuine.cn）',
      'zh-TW': '本站（yuuine.cn）',
      en: 'This site (yuuine.cn)',
    },
    summary: {
      'zh-CN': '个人技术站点，集成文章内容管理、代码展示和数学公式排版。',
      'zh-TW': '個人技術站點，整合文章內容管理、程式碼展示與數學公式排版。',
      en: 'Personal tech site with article management, code highlighting, and math typesetting.',
    },
    stack: ['Next.js 16', 'TypeScript', 'React 19', 'Shiki', 'KaTeX'],
    cover: '/projects/yuuine.webp',
    coverAlt: {
      'zh-CN': '本站首页截图',
      'zh-TW': '本站首頁截圖',
      en: 'Homepage screenshot of this site',
    },
    repo: 'https://github.com/Yuuine/Yuuine.github.io',
    link: 'https://www.yuuine.cn',
    year: '2026',
    featured: true,
  },
  {
    name: {
      'zh-CN': 'RFM（Remote File Manager）',
      'zh-TW': 'RFM（Remote File Manager）',
      en: 'RFM (Remote File Manager)',
    },
    summary: {
      'zh-CN': '轻量的 Windows SSH/SFTP 客户端，以资源管理器风格浏览和操作远程 Linux 文件。',
      'zh-TW': '輕量的 Windows SSH/SFTP 用戶端，以檔案總管風格瀏覽與操作遠端 Linux 檔案。',
      en: 'A lightweight Windows SSH/SFTP client that browses and manages remote Linux files in an Explorer-style interface.',
    },
    stack: ['Rust', 'GPUI', 'SFTP'],
    cover: '/projects/rfm.webp',
    coverAlt: {
      'zh-CN': 'RFM 主界面截图',
      'zh-TW': 'RFM 主介面截圖',
      en: 'RFM main window screenshot',
    },
    repo: 'https://github.com/Yuuine/RFM',
    // 站内独立落地页（简中 / 英文），ProjectsView 会按当前语言选择对应地址
    link: '/rfm/',
    year: '2026',
  },
  // 下面保留一个模板，填好字段即可出现在列表里：
  // {
  //   name: { 'zh-CN': '项目名', en: 'Project name' },
  //   summary: { 'zh-CN': '一句话说明它解决什么问题', en: 'What problem it solves' },
  //   detail: { 'zh-CN': '背景、你负责的部分、有什么取舍' },
  //   stack: ['Java', 'Spring Boot', 'MySQL'],
  //   cover: '/projects/xxx.webp',
  //   coverAlt: { 'zh-CN': '项目界面截图', en: 'Screenshot of the project' },
  //   repo: 'https://github.com/Yuuine/xxx',
  //   link: 'https://example.com',
  //   year: '2025',
  // },
];
