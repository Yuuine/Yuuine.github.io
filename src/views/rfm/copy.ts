export type RfmLocale = 'zh' | 'en';

export interface RfmFeatureDetail {
  id: string;
  title: string;
  paragraphs: string[];
  points?: string[];
  related?: string[];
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
    features: string;
    changelog: string;
    github: string;
    githubLabel: string;
    download: string;
    lang: string;
    langLabel: string;
  };
  featureDetail: {
    meta: { title: string; description: string };
    title: string;
    tocLabel: string;
    sections: RfmFeatureDetail[];
    moreTitle: string;
    more: string[];
    faqTitle: string;
    faq: { q: string; a: string }[];
    relatedLabel: string;
    back: string;
  };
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
      featuresLink: '功能介绍',
      sourceLink: 'GitHub 源码',
      licenseLink: '许可',
      shotAlt: 'RFM 主界面截图：标签栏、左侧快捷访问、远程文件列表与权限列',
      zoom: '点击放大',
      closeImage: '关闭大图',
      platformValue: 'Windows 10 1903+ / 11（x64）',
    },
    nav: {
      skip: '跳到正文',
      features: '功能',
      changelog: '更新日志',
      github: 'GitHub',
      githubLabel: 'RFM 的 GitHub 仓库',
      download: '下载',
      lang: 'English',
      langLabel: 'Switch to English',
    },
    featureDetail: {
      meta: {
        title: '功能介绍 — RFM',
        description:
          'RFM 功能详细介绍：资源管理器式文件管理、多标签、SFTP 传输与续传、凭据与主机指纹、外观设置与更新、Rust + GPUI 实现。',
      },
      title: '功能介绍',
      tocLabel: '目录',
      sections: [
        {
          id: 'files',
          title: '资源管理器式文件管理',
          paragraphs: [
            '单栏文件列表，操作远程目录的方式与 Windows 资源管理器一致。常用操作集中在工具栏与右键菜单中，快捷键按 Explorer 习惯统一。',
          ],
          points: [
            '新建文件、新建文件夹、重命名、删除、上传文件与文件夹、下载',
            '多选、右键菜单与 Explorer 风格快捷键',
            '显示或隐藏隐藏文件（以 . 开头的文件）',
            '权限列可显示或隐藏，支持 rwx 与四位八进制（如 0755）两种格式',
            '记住排序方式、列宽与上次下载目录',
            '文件与文件夹使用 Material 图标，普通文件夹使用传统黄色文件夹图标',
            '可将远程目录固定到左侧「快捷访问」，也可取消固定',
          ],
          related: ['设置 → 常规 → 权限列', '设置 → 常规 → 权限格式', '右键菜单 → 固定到快捷访问'],
        },
        {
          id: 'tabs',
          title: '单窗口多标签',
          paragraphs: [
            '一个窗口里打开多个远程标签，每个标签拥有独立的连接、当前目录与前进/后退历史。',
            '标签页状态随应用重启恢复；未激活的远程标签保持待连接，切换到它时才建立连接。',
          ],
          points: [
            '每个标签独立的 SSH 连接与 SFTP 会话',
            '重启后恢复标签顺序、激活标签、设置分类、远程目录与导航历史',
            '可在设置中关闭「记住打开的标签页」',
            '后台标签的事件不会抢占当前标签的焦点',
          ],
          related: ['设置 → 常规 → 记住打开的标签页'],
        },
        {
          id: 'transfers',
          title: 'SFTP 传输与续传',
          paragraphs: [
            '每个标签拥有独立的传输队列，目录浏览与文件传输使用不同的 SFTP 通道，互不阻塞。',
            '传输中断后可以继续，不必从头开始。',
          ],
          points: [
            '上传与下载队列按标签隔离',
            '未完成的分片保存为 .rfmpart，重连后继续',
            '文件冲突处理与失败自动重试',
            '聚合显示当前传输速度',
            '断线时传输随连接关闭，重连后按 .rfmpart 续传',
          ],
          related: ['.rfmpart'],
        },
        {
          id: 'security',
          title: '凭据、主机指纹与连接保持',
          paragraphs: [
            'RFM 不需要账号，也没有云端服务，直接连接你指定的服务器。',
            '敏感信息保存在本机，主机身份由你确认。',
          ],
          points: [
            '密码与私钥口令存入 Windows 凭据管理器（服务名 RemoteFileManager）',
            '首次连接需确认主机指纹，指纹变化默认拒绝连接',
            'known_hosts 保存在本机配置目录 %APPDATA%\\RemoteFileManager\\',
            '日志只记录错误类型与阶段，不记录凭据',
            'KeepAlive 与断线自动重连；从睡眠或休眠恢复后检测连接并在需要时唤醒 SFTP',
          ],
          related: ['%APPDATA%\\RemoteFileManager\\known_hosts', 'RemoteFileManager'],
        },
        {
          id: 'appearance',
          title: '外观、设置、更新与恢复',
          paragraphs: [
            '界面字体与等宽字体可在设置中选择，未安装的字体静默回退到默认字体；界面字号提供 5 档。',
          ],
          points: [
            '设置 → 外观：界面字体、等宽字体，支持实时预览与重启后恢复',
            '字号 5 档：小、中、大、超大、最大；文字与行高按比例缩放',
            '设置 → 常规：权限列显示、权限格式（rwx / 八进制）、记住打开的标签页',
            '记住窗口位置与大小（可在设置中关闭）',
            '安装版支持应用内更新：读取 latest.json，下载并校验 SHA-256 后启动安装器；绿色版跳转 Releases',
            '新功能说明页、日志抽屉，以及崩溃看守进程与恢复页',
            '开发版使用独立的 RemoteFileManager-dev 配置、日志与凭据目录',
          ],
          related: ['设置 → 外观 → 界面字体 / 等宽字体', '设置 → 外观 → 字号'],
        },
        {
          id: 'native',
          title: '实现：Rust + GPUI',
          paragraphs: [
            '界面与网络层均由 Rust 实现，使用 GPUI 原生渲染，不依赖 Electron 或 WebView。',
            '单文件绿色版 RFM.exe 约 29 MB，下载即可运行。',
          ],
          points: [
            'Rust 1.100.1 + GPUI 0.3.0 原生渲染',
            'SSH 基于 russh 0.67.1，SFTP 基于 russh-sftp 4.0.0，tokio 作为后台运行时',
            '网络 I/O 在后台线程执行，不阻塞界面渲染',
            '依赖仅使用 MIT / Apache / BSD 许可',
            '以 MIT OR Apache-2.0 双许可开源，可任选其一',
          ],
          related: ['RFM.exe', 'MIT OR Apache-2.0'],
        },
      ],
      moreTitle: '其他细节',
      more: [
        'Material 文件图标',
        '快捷访问固定',
        '字体与 5 档字号',
        '窗口位置与大小记忆',
        '日志抽屉与崩溃恢复页',
        '开发版数据隔离',
      ],
      faqTitle: '常见问题',
      faq: [
        {
          q: '安装版和便携版有什么区别？',
          a: '两者功能相同。安装版使用 Inno Setup 并支持应用内更新；绿色便携版是单个 RFM.exe，更新时跳转到 GitHub Releases 下载。',
        },
        {
          q: '需要什么系统？',
          a: 'Windows 10 1903+ 或 Windows 11（x64）。',
        },
        {
          q: '密码和私钥保存在哪里？',
          a: '密码与私钥口令保存在本机的 Windows 凭据管理器（服务名 RemoteFileManager）。',
        },
        {
          q: '文件会经过云端吗？开源协议是什么？',
          a: '不会。RFM 不需要账号，也没有云端服务，文件只在你和服务器之间通过 SSH/SFTP 传输。项目以 MIT OR Apache-2.0 双许可开源，可任选其一。',
        },
      ],
      relatedLabel: '相关链接',
      back: '返回首页',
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
      featuresLink: 'Features',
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
      features: 'Features',
      changelog: 'Changelog',
      github: 'GitHub',
      githubLabel: 'RFM GitHub repository',
      download: 'Download',
      lang: '简体中文',
      langLabel: '切换到简体中文',
    },
    featureDetail: {
      meta: {
        title: 'Features — RFM',
        description:
          'Detailed RFM features: Explorer-style file management, tabs, SFTP transfers with resume, credentials and host keys, appearance and updates, and the Rust + GPUI implementation.',
      },
      title: 'Features',
      tocLabel: 'Contents',
      sections: [
        {
          id: 'files',
          title: 'Explorer-style file management',
          paragraphs: [
            'A single-pane file list that works the same way as Windows Explorer. Common actions live in the toolbar and context menu, with shortcuts aligned to Explorer conventions.',
          ],
          points: [
            'Create files and folders, rename, delete, upload files and folders, download',
            'Multi-select, context menus, and Explorer-style shortcuts',
            'Show or hide hidden files (dotfiles)',
            'Permission column can be toggled; supports rwx and four-digit octal (e.g. 0755)',
            'Remembers sort order, column widths, and the last download folder',
            'Material file icons, with the classic yellow folder icon for ordinary folders',
            'Pin remote folders to Quick Access in the sidebar, and unpin them again',
          ],
          related: ['Settings → General → Permission column', 'Settings → General → Permission format', 'Context menu → Pin to Quick Access'],
        },
        {
          id: 'tabs',
          title: 'Tabs in one window',
          paragraphs: [
            'Open multiple remote tabs in one window. Each tab keeps its own connection, current directory, and back/forward history.',
            'Tab state is restored after a restart; inactive remote tabs stay disconnected and connect when selected.',
          ],
          points: [
            'An independent SSH connection and SFTP session per tab',
            'Restores tab order, active tab, settings section, remote directories, and navigation history',
            '“Remember open tabs” can be turned off in settings',
            'Events from background tabs do not steal focus from the active tab',
          ],
          related: ['Settings → General → Remember open tabs'],
        },
        {
          id: 'transfers',
          title: 'SFTP transfers & resume',
          paragraphs: [
            'Each tab has its own transfer queue. Directory browsing and file transfers use separate SFTP channels, so they do not block each other.',
            'Interrupted transfers can resume instead of starting over.',
          ],
          points: [
            'Upload and download queues isolated per tab',
            'Incomplete parts are stored as .rfmpart and resumed after reconnecting',
            'File conflict handling and automatic retries',
            'Aggregated transfer speed',
            'Transfers close with the connection and resume from .rfmpart on reconnect',
          ],
          related: ['.rfmpart'],
        },
        {
          id: 'security',
          title: 'Credentials, host keys & connection',
          paragraphs: [
            'RFM needs no account and has no cloud service — it connects directly to the servers you specify.',
            'Sensitive data stays on your machine, and you confirm each host’s identity.',
          ],
          points: [
            'Passwords and key passphrases are stored in Windows Credential Manager (service name RemoteFileManager)',
            'Host keys are confirmed on first connect; a changed key is rejected by default',
            'known_hosts is stored in the local config directory %APPDATA%\\RemoteFileManager\\',
            'Logs record error kinds and stages, never credentials',
            'KeepAlive and automatic reconnect; after sleep or hibernation the connection is checked and SFTP woken if needed',
          ],
          related: ['%APPDATA%\\RemoteFileManager\\known_hosts', 'RemoteFileManager'],
        },
        {
          id: 'appearance',
          title: 'Appearance, settings, updates & recovery',
          paragraphs: [
            'The UI and monospace fonts can be chosen in settings; missing fonts fall back silently to the defaults. The interface offers 5 text size levels.',
          ],
          points: [
            'Settings → Appearance: UI font and monospace font, with live preview and restore after restart',
            '5 text sizes: Small, Medium, Large, Extra Large, Largest; text and line height scale proportionally',
            'Settings → General: permission column, permission format (rwx / octal), remember open tabs',
            'Remembers window position and size (can be turned off in settings)',
            'In-app updates in the installer build: reads latest.json, verifies SHA-256, then launches the installer; portable build opens Releases',
            'What’s-new page, log drawer, and a crash guard process with a recovery page',
            'Debug builds use a separate RemoteFileManager-dev folder for config, logs, and credentials',
          ],
          related: ['Settings → Appearance → UI font / Monospace font', 'Settings → Appearance → Text size'],
        },
        {
          id: 'native',
          title: 'Implementation: Rust + GPUI',
          paragraphs: [
            'Both the UI and networking layers are written in Rust and rendered natively with GPUI — no Electron and no WebView.',
            'The portable RFM.exe is a single file of about 29 MB.',
          ],
          points: [
            'Rust 1.100.1 + GPUI 0.3.0 native rendering',
            'SSH via russh 0.67.1, SFTP via russh-sftp 4.0.0, with tokio as the background runtime',
            'Network I/O runs on background threads and never blocks UI rendering',
            'Dependencies are limited to MIT / Apache / BSD licenses',
            'Dual-licensed under MIT OR Apache-2.0, at your option',
          ],
          related: ['RFM.exe', 'MIT OR Apache-2.0'],
        },
      ],
      moreTitle: 'Small details',
      more: [
        'Material file icons',
        'Pinned Quick Access',
        'Fonts and 5 text size levels',
        'Window size and position memory',
        'Log drawer and crash recovery page',
        'Separate data folder for debug builds',
      ],
      faqTitle: 'Frequently asked questions',
      faq: [
        {
          q: 'Installer or portable — what is the difference?',
          a: 'They have the same features. The installer uses Inno Setup and supports in-app updates; the portable build is a single RFM.exe whose update action opens GitHub Releases.',
        },
        {
          q: 'What are the system requirements?',
          a: 'Windows 10 1903+ or Windows 11 (x64).',
        },
        {
          q: 'Where are passwords and keys stored?',
          a: 'Passwords and private-key passphrases are stored in Windows Credential Manager on your machine (service name RemoteFileManager).',
        },
        {
          q: 'Does any data go through the cloud? What license is it under?',
          a: 'No. RFM needs no account and has no cloud service. Files travel directly between your machine and your server over SSH/SFTP. RFM is dual-licensed under MIT OR Apache-2.0, at your option.',
        },
      ],
      relatedLabel: 'Related links',
      back: 'Back to home',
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
