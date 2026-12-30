'use client';

import { useEffect, useState, type ReactNode } from 'react';

/** 本页目录的一项，由服务端从 Fumadocs 的 TOC（page.data.load() 的 toc）映射而来 */
export interface RfmDocsTocEntry {
  /** 标题锚点 id（Fumadocs 的 url 去掉开头的 #） */
  id: string;
  title: ReactNode;
  /** 标题层级：2 为 h2，3 为 h3……；比最浅一级更深的项缩进显示 */
  depth: number;
}

/**
 * 右侧「本页目录」：章节不多，整列吸顶不滚动；滚动时高亮当前所在的标题
 * （结构与样式参照 Bootstrap docs：激活项加粗并带 2px 墨色左边框，子项缩进）。
 */
export default function RfmDocsToc({
  items,
  label,
}: {
  items: RfmDocsTocEntry[];
  label: string;
}) {
  const ids = items.map((item) => item.id);
  const key = ids.join(',');
  const [active, setActive] = useState(ids[0] ?? '');
  const baseDepth = items.length > 0 ? Math.min(...items.map((item) => item.depth)) : 2;

  useEffect(() => {
    const list = key.split(',').filter(Boolean);
    if (list.length === 0) return;

    const update = () => {
      let current = list[0];
      for (const id of list) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 132) current = id;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 6) {
        current = list[list.length - 1];
      }
      setActive(current);
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [key]);

  const link = (item: RfmDocsTocEntry) => {
    const on = active === item.id;
    const sub = item.depth > baseDepth;
    return (
      <a
        key={item.id}
        href={`#${item.id}`}
        className={`${sub ? 'is-sub' : ''}${on ? ' is-active' : ''}`.trim() || undefined}
        aria-current={on ? 'location' : undefined}
      >
        {item.title}
      </a>
    );
  };

  return (
    <aside className="rfm-docs__toc" aria-label={label}>
      <nav className="rfm-docs-toc" aria-label={label}>
        {items.map(link)}
      </nav>
    </aside>
  );
}
