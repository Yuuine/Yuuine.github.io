'use client';

import { useEffect, useState } from 'react';

/**
 * 功能介绍页目录：
 * - 桌面端：左侧吸顶文字目录，滚动时以左竖条高亮当前章节
 * - 移动端：正文上方可换行的文字目录
 */
export default function RfmFeaturesToc({
  items,
  tocLabel,
}: {
  items: { id: string; title: string }[];
  tocLabel: string;
}) {
  const [active, setActive] = useState(items[0]?.id ?? '');

  useEffect(() => {
    const ids = items.map((item) => item.id);
    if (ids.length === 0) return;

    const update = () => {
      const doc = document.documentElement;
      const line = Math.min(240, window.innerHeight * 0.3);
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      if (window.innerHeight + window.scrollY >= doc.scrollHeight - 4) {
        current = ids[ids.length - 1];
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
  }, [items]);

  return (
    <>
      <aside className="rfm-doc__toc">
        <nav aria-label={tocLabel}>
          <p className="rfm-doc__toc-title">{tocLabel}</p>
          <ul>
            {items.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className={active === item.id ? 'is-active' : undefined}
                  aria-current={active === item.id ? 'location' : undefined}
                >
                  {item.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <nav className="rfm-doc__toc-mobile" aria-label={tocLabel}>
        {items.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className={active === item.id ? 'is-active' : undefined}
            aria-current={active === item.id ? 'location' : undefined}
          >
            {item.title}
          </a>
        ))}
      </nav>
    </>
  );
}
