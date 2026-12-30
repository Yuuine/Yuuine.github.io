'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { rfmCopy, type RfmLocale } from './copy';

interface RfmDocsNavState {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const RfmDocsNavContext = createContext<RfmDocsNavState | null>(null);

function useRfmDocsNav(): RfmDocsNavState {
  const ctx = useContext(RfmDocsNavContext);
  if (!ctx) throw new Error('RfmDocsNavProvider is missing');
  return ctx;
}

const MENU_ICON = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);

const CLOSE_ICON = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

/**
 * 文档页左侧导航的抽屉状态（窄屏 ≤1023 才出现）：
 * 顶栏菜单按钮与抽屉里的关闭按钮、遮罩、Esc 共用同一份 open 状态。
 * body 上同步 rfm-docs-nav-open，用来锁定滚动并触发抽屉/遮罩过渡（样式见 rfm-docs.css）。
 */
export function RfmDocsNavProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.classList.toggle('rfm-docs-nav-open', open);
    return () => document.body.classList.remove('rfm-docs-nav-open');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    mq.addEventListener('change', onChange);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      mq.removeEventListener('change', onChange);
    };
  }, [open]);

  return (
    <RfmDocsNavContext.Provider value={{ open, setOpen }}>{children}</RfmDocsNavContext.Provider>
  );
}

/** 顶栏里的抽屉开关（插槽给 RfmTopbar 的 menu），只在 ≤1023 由 CSS 显示。 */
export function RfmDocsMenuButton({ label }: { label: string }) {
  const { open, setOpen } = useRfmDocsNav();
  return (
    <button
      id="rfm-docs-menu-btn"
      className="rfm-docs-menu-btn"
      type="button"
      aria-label={label}
      aria-controls="rfm-docs-sidebar"
      aria-expanded={open}
      onClick={() => setOpen(true)}
    >
      {MENU_ICON}
    </button>
  );
}

/**
 * 左侧章节导航：桌面端是吸顶的章节列表（不滚动），窄屏收进左侧抽屉。
 * 已撰写的章节（copy.docs.groups 里带 href 的项）渲染为链接，其余是待撰写的占位。
 */
export function RfmDocsSidebar({ locale, current }: { locale: RfmLocale; current: string }) {
  const { setOpen } = useRfmDocsNav();
  const c = rfmCopy[locale].docs;
  const homeHref = locale === 'zh' ? '/rfm/' : '/rfm/en/';

  return (
    <>
      <aside id="rfm-docs-sidebar" className="rfm-docs__sidebar" aria-label={c.navLabel}>
        <div className="rfm-docs-drawer-head">
          <a className="rfm-docs-drawer-head__brand" href={homeHref}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/rfm/app-icon.svg" alt="" width={24} height={24} aria-hidden="true" />
            <span className="rfm-docs-drawer-head__name">RFM</span>
            <span className="rfm-docs-drawer-head__sep" aria-hidden="true" />
            <span className="rfm-docs-drawer-head__sub">Remote File Manager</span>
          </a>
          <button
            id="rfm-docs-drawer-close"
            className="rfm-docs-drawer-close"
            type="button"
            aria-label={c.closeNav}
            onClick={() => {
              setOpen(false);
              document.getElementById('rfm-docs-menu-btn')?.focus();
            }}
          >
            {CLOSE_ICON}
          </button>
        </div>

        <nav className="rfm-docs-nav" aria-label={c.navLabel}>
          {c.groups.map((group, groupIndex) => (
            <div className="rfm-docs-nav__group" key={groupIndex}>
              {group.map((item) => {
                if (!item.href) {
                  return (
                    <span
                      key={item.id}
                      className="rfm-docs-nav__item is-disabled"
                      aria-disabled="true"
                      title={c.comingSoon}
                    >
                      {item.title}
                    </span>
                  );
                }
                const active = item.id === current;
                return (
                  <a
                    key={item.id}
                    className={`rfm-docs-nav__item${active ? ' is-active' : ''}`}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setOpen(false)}
                  >
                    {item.title}
                  </a>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>
      <div
        className="rfm-docs-overlay"
        aria-hidden="true"
        onClick={() => {
          setOpen(false);
          document.getElementById('rfm-docs-menu-btn')?.focus();
        }}
      />
    </>
  );
}
