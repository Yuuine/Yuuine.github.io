'use client';

import { toggleColorTheme } from '@/lib/theme';

/**
 * RFM 顶栏里的明暗切换按钮。与主站 ThemeToggle 共用 toggleColorTheme 与 localStorage 的
 * `theme` 键；图标显隐由 html.is-dark-mode 控制，组件不持有状态。
 */
export default function RfmThemeToggle({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="rfm-topbar__ghost rfm-topbar__ghost--btn rfm-topbar__theme"
      aria-label={label}
      title={label}
      onClick={toggleColorTheme}
    >
      <svg className="rfm-topbar__theme-moon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"
        />
      </svg>
      <svg className="rfm-topbar__theme-sun" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z"
        />
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4"
        />
      </svg>
    </button>
  );
}
