'use client';

import { useEffect, useState, type ReactNode } from 'react';

/** 本页目录的一项，由服务端从 Fumadocs 的 TOC（page.data.load() 的 toc）映射而来 */
export interface RfmDocsTocEntry {
  /** 标题锚点 id（Fumadocs 的 url 去掉开头的 #） */
  id: string;
  title: ReactNode;
}

/**
 * 右侧「本页目录」：章节不多，整列吸顶不滚动；滚动时高亮当前所在的标题。
 * 单层平铺：h2 与带 [toc] 的 h3 子锚点一律同一层级、左对齐，不缩进；
 * 当前项加粗并在左侧显示一段蓝色短竖条（样式见 rfm-docs.css 的 .rfm-docs-toc）。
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
    return (
      <a
        key={item.id}
        href={`#${item.id}`}
        className={on ? 'is-active' : undefined}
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
