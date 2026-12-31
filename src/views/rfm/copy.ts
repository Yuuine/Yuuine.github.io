export type RfmLocale = 'zh' | 'en';

/** 左侧章节导航的一项。只有已撰写的章节带 href；其余为占位，不可点击。 */
export interface RfmDocsNavItem {
  id: string;
  title: string;
  href?: string;
}

/** RFM 技术文档页（/rfm/features/）的文案：章节导航与界面标签（本页目录由 Fumadocs 从正文标题提取）。 */
export interface RfmDocsCopy {
  meta: { title: string; description: string };
  /** 章节导航，按视觉分组排列：组没有标题，只靠分组间距区分 */
  groups: RfmDocsNavItem[][];
  navLabel: string;
  tocLabel: string;
  openNav: string;
  closeNav: string;
  comingSoon: string;
  copyCode: string;
  copied: string;
  /** 图框角标与放大查看（灯箱）的标签 */
  zoomFigure: string;
  closeFigure: string;
  zoomIn: string;
  zoomOut: string;
  zoomFit: string;
  zoomLevel: string;
  zoomControls: string;
  /** 正文里「实现细节」折叠块的摘要标签 */
  implDetails: string;
  /** 标题下的元信息：{n} 替换为格式化后的字数 / 分钟数 */
  wordsLabel: string;
  minutesLabel: string;
  updatedPrefix: string;
  /** 章节页尾的上一章 / 下一章 */
  prevChapter: string;
  nextChapter: string;
  pagerLabel: string;
}

export interface RfmCopy {
  meta: { title: string; description: string };
  hero: {
    title: string;
    subtitle: string;
    lead: string;
    portableBtn: string;
    portableFile: string;
    installerBtn: string;
    installerFile: string;
    featuresLink: string;
    sourceLink: string;
    licenseLink: string;
    shotAlt: string;
    zoom: string;
    closeImage: string;
    platformValue: string;
  };
  nav: {
    skip: string;
    overview: string;
    features: string;
    changelog: string;
    github: string;
    githubLabel: string;
    lang: string;
    langLabel: string;
    snowLabel: string;
    themeLabel: string;
  };
  docs: RfmDocsCopy;
  footer: {
    tagline: string;
    github: string;
    releases: string;
    changelog: string;
    license: string;
    usage: string;
    copy: string;
    site: string;
  };
}

export const rfmCopy: Record<RfmLocale, RfmCopy> = {
  zh: {
    meta: {
      title: 'RFM — Windows SSH/SFTP 客户端',
      description:
        'RFM（Remote File Manager）是一款轻量的 Windows SSH/SFTP 客户端，以资源管理器风格浏览和操作远程 Linux 文件。',
    },
    hero: {
      title: 'RFM',
      subtitle: 'Remote File Manager',
      lead: '一款轻量的 Windows SSH/SFTP 客户端：连接远程 Linux，以 Windows 资源管理器风格浏览与操作远程文件。',
      portableBtn: '下载便携版',
      portableFile: 'RFM.exe',
      installerBtn: '下载安装版',
      installerFile: 'RFM-Setup.exe',
      featuresLink: '技术文档',
      sourceLink: 'GitHub 源码',
      licenseLink: '许可',
      shotAlt: 'RFM 主界面截图：标签栏、左侧快捷访问、远程文件列表与权限列',
      zoom: '点击放大',
      closeImage: '关闭大图',
      platformValue: 'Windows 10 1903+ / 11（x64）',
    },
    nav: {
      skip: '跳到正文',
      overview: '概览',
      features: '文档',
      changelog: '更新日志',
      github: 'GitHub',
      githubLabel: 'RFM 的 GitHub 仓库',
      lang: 'English',
      langLabel: 'Switch to English',
      snowLabel: '切换飘雪特效',
      themeLabel: '切换明暗主题',
    },
    docs: {
      meta: {
        title: '设计 — RFM 技术文档',
        description:
          'RFM 技术文档：设计。UI 线程与 rfm-ssh 后台线程两个执行域、Command / Event 通信、每标签三个常驻任务与独立传输通道。',
      },
      groups: [
        [{ id: 'architecture', title: '设计', href: '/rfm/features/' }],
        [
          { id: 'stack', title: '技术栈与单 crate 架构', href: '/rfm/features/stack/' },
          { id: 'threads', title: '线程模型与通信', href: '/rfm/features/threads/' },
          { id: 'transfers', title: '传输与续传', href: '/rfm/features/transfers/' },
        ],
        [
          { id: 'data', title: '数据、配置与凭据', href: '/rfm/features/data/' },
          { id: 'recovery', title: '日志、看守与恢复', href: '/rfm/features/recovery/' },
        ],
        [
          { id: 'ui', title: '界面与设计系统', href: '/rfm/features/ui/' },
          { id: 'build', title: '构建、发布与更新', href: '/rfm/features/build/' },
        ],
      ],
      navLabel: '文档章节',
      tocLabel: '本页目录',
      openNav: '打开文档导航',
      closeNav: '关闭导航',
      comingSoon: '待撰写',
      copyCode: '复制代码',
      copied: '已复制',
      zoomFigure: '点击放大',
      closeFigure: '关闭大图',
      zoomIn: '放大',
      zoomOut: '缩小',
      zoomFit: '适应窗口',
      zoomLevel: '缩放比例',
      zoomControls: '图片缩放控制',
      implDetails: '实现细节',
      wordsLabel: '{n} 字',
      minutesLabel: '≈ {n} 分钟',
      updatedPrefix: '更新于',
      prevChapter: '上一章',
      nextChapter: '下一章',
      pagerLabel: '章节翻页',
    },

    footer: {
      tagline: 'Remote File Manager',
      github: 'GitHub',
      releases: 'Releases',
      changelog: '更新日志',
      license: '许可',
      usage: '使用须知',
      copy: '© 2026 Yuuine',
      site: 'yuuine.cn',
    },
  },
  en: {
    meta: {
      title: 'RFM — Windows SSH/SFTP client',
      description:
        'RFM (Remote File Manager) is a lightweight Windows SSH/SFTP client that browses and manages remote Linux files in an Explorer-style interface.',
    },
    hero: {
      title: 'RFM',
      subtitle: 'Remote File Manager',
      lead: 'A lightweight Windows SSH/SFTP client that connects to remote Linux hosts and manages files in a Windows Explorer-style interface.',
      portableBtn: 'Download portable',
      portableFile: 'RFM.exe',
      installerBtn: 'Download installer',
      installerFile: 'RFM-Setup.exe',
      featuresLink: 'Docs',
      sourceLink: 'GitHub source',
      licenseLink: 'License',
      shotAlt:
        'RFM main window screenshot: tab bar, Quick Access sidebar, remote file list and permission column',
      zoom: 'Click to enlarge',
      closeImage: 'Close image',
      platformValue: 'Windows 10 1903+ / 11 (x64)',
    },
    nav: {
      skip: 'Skip to content',
      overview: 'Overview',
      features: 'Docs',
      changelog: 'Changelog',
      github: 'GitHub',
      githubLabel: 'RFM GitHub repository',
      lang: '简体中文',
      langLabel: '切换到简体中文',
      snowLabel: 'Toggle snowfall effect',
      themeLabel: 'Toggle color theme',
    },
    docs: {
      meta: {
        title: 'Design — RFM docs',
        description:
          'RFM documentation: design. Two execution domains (the GPUI UI thread and the rfm-ssh background thread), Command / Event messaging, three resident tasks per tab and a separate transfer channel.',
      },
      groups: [
        [{ id: 'architecture', title: 'Design', href: '/rfm/en/features/' }],
        [
          { id: 'stack', title: 'Tech stack & single-crate layout', href: '/rfm/en/features/stack/' },
          { id: 'threads', title: 'Threading model & messaging', href: '/rfm/en/features/threads/' },
          { id: 'transfers', title: 'Transfers & resume', href: '/rfm/en/features/transfers/' },
        ],
        [
          { id: 'data', title: 'Data, config & credentials', href: '/rfm/en/features/data/' },
          { id: 'recovery', title: 'Logging, crash guard & recovery', href: '/rfm/en/features/recovery/' },
        ],
        [
          { id: 'ui', title: 'UI & design system', href: '/rfm/en/features/ui/' },
          { id: 'build', title: 'Build, release & updates', href: '/rfm/en/features/build/' },
        ],
      ],
      navLabel: 'Documentation chapters',
      tocLabel: 'On this page',
      openNav: 'Open documentation navigation',
      closeNav: 'Close navigation',
      comingSoon: 'Coming soon',
      copyCode: 'Copy code',
      copied: 'Copied',
      zoomFigure: 'Click to enlarge',
      closeFigure: 'Close image',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      zoomFit: 'Fit to window',
      zoomLevel: 'Zoom level',
      zoomControls: 'Image zoom controls',
      implDetails: 'Implementation details',
      wordsLabel: '{n} words',
      minutesLabel: '{n} min read',
      updatedPrefix: 'Updated',
      prevChapter: 'Previous chapter',
      nextChapter: 'Next chapter',
      pagerLabel: 'Chapter navigation',
    },

    footer: {
      tagline: 'Remote File Manager',
      github: 'GitHub',
      releases: 'Releases',
      changelog: 'Changelog',
      license: 'License',
      usage: 'Usage notes',
      copy: '© 2026 Yuuine',
      site: 'yuuine.cn',
    },
  },
};
