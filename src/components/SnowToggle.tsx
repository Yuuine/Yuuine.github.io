'use client';

import { useEffect, useState } from 'react';
import { isSnowSeason } from './Snowfall';
import { readSnowPref, subscribeSnowPref, writeSnowPref } from './snow-preference';

const ARM = 'M12 2.5v19M12 6.2 9.9 4.4M12 6.2l2.1-1.8M12 17.8l-2.1 1.8M12 17.8l2.1 1.8';

/**
 * 飘雪开关：与主题切换同款的图标按钮，放在页头右上角（RFM 顶栏同理）。
 * 只在飘雪季节出现（与 Snowfall 共用 isSnowSeason 判断）；关闭时图标压暗并加斜线，
 * 偏好记在 localStorage `snow`（见 snow-preference.ts），Snowfall 监听同一份偏好。
 */
export default function SnowToggle({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  // 服务端不知道访客的日期：挂载前一律渲染空，挂载后再决定是否出现，避免 hydration 不一致
  const [visible, setVisible] = useState(false);
  // 首帧就在客户端读偏好；渲染空时不产出任何 DOM，不影响 hydration
  const [on, setOn] = useState<boolean>(() =>
    typeof window === 'undefined' ? true : readSnowPref(),
  );

  useEffect(() => {
    const check = () => setVisible(isSnowSeason());
    check();
    const unsubscribe = subscribeSnowPref(setOn);
    const timer = window.setInterval(check, 60_000);
    document.addEventListener('visibilitychange', check);
    return () => {
      unsubscribe();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      className={`snow-toggle${className ? ` ${className}` : ''}`}
      aria-label={label}
      aria-pressed={on}
      onClick={() => writeSnowPref(!on)}
    >
      <svg
        viewBox="0 0 24 24"
        width="18"
        height="18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={ARM} />
        <path d={ARM} transform="rotate(60 12 12)" />
        <path d={ARM} transform="rotate(120 12 12)" />
        <path className="snow-toggle__slash" d="M4.5 4.5l15 15" />
      </svg>
    </button>
  );
}
