'use client';

import { useEffect } from 'react';
import { scrollToAnchor } from './scrollToAnchor';

const COPY_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
const CHECK_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

/**
 * 对服务端渲染出的 markdown 正文做渐进增强：
 * 给每个代码块套一层 .rfm-docs-code 并在右上角放「复制」按钮；
 * 代码块带 title（```rust title="src/app.rs"）时在顶部补一条文件名栏（样式见 rfm-docs.css）。
 * 另外拦截 .rfm-docs 里指向本页锚点的 <a href="#…">（右侧本页目录、正文里的 # 链接），
 * 改成带缓动的平滑滚动（scrollToAnchor.ts），地址栏 hash 照常更新。
 * 没有 JS 时代码块照常显示（只是没有复制按钮与文件名栏），目录链接按原生锚点跳转。
 */
export default function RfmDocsEnhance({
  copyLabel,
  copiedLabel,
}: {
  copyLabel: string;
  copiedLabel: string;
}) {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.rfm-docs');
    if (!root) return;

    const preList = Array.from(root.querySelectorAll<HTMLPreElement>('.md pre')).filter(
      (pre) => !pre.parentElement?.classList.contains('rfm-docs-code'),
    );
    const cleanups: (() => void)[] = [];

    // 本页锚点的平滑滚动：只处理左键、无修饰键的点击，找不到目标就交回浏览器
    const onAnchorClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.('a[href^="#"]');
      if (!(anchor instanceof HTMLAnchorElement) || !root.contains(anchor)) return;
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      let id = href.slice(1);
      try {
        id = decodeURIComponent(id);
      } catch {
        return;
      }
      if (scrollToAnchor(id)) event.preventDefault();
    };
    root.addEventListener('click', onAnchorClick);
    cleanups.push(() => root.removeEventListener('click', onAnchorClick));

    for (const pre of preList) {
      const wrap = document.createElement('div');
      wrap.className = 'rfm-docs-code';
      pre.parentNode?.insertBefore(wrap, pre);
      wrap.appendChild(pre);

      const title = pre.getAttribute('title');
      if (title) {
        const bar = document.createElement('div');
        bar.className = 'rfm-docs-code__bar';
        bar.textContent = title;
        wrap.insertBefore(bar, pre);
        wrap.classList.add('has-bar');
      }

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'rfm-docs-copy';
      button.setAttribute('aria-label', copyLabel);
      button.title = copyLabel;
      button.innerHTML = COPY_ICON;
      wrap.appendChild(button);

      let timer: number | undefined;
      const restore = () => {
        button.classList.remove('is-copied');
        button.innerHTML = COPY_ICON;
        button.setAttribute('aria-label', copyLabel);
      };
      const onClick = async () => {
        try {
          await navigator.clipboard.writeText(pre.textContent ?? '');
        } catch {
          return;
        }
        button.classList.add('is-copied');
        button.innerHTML = CHECK_ICON;
        button.setAttribute('aria-label', copiedLabel);
        window.clearTimeout(timer);
        timer = window.setTimeout(restore, 1600);
      };
      button.addEventListener('click', onClick);

      cleanups.push(() => {
        window.clearTimeout(timer);
        button.removeEventListener('click', onClick);
        button.remove();
        // 还原 DOM，StrictMode 卸载后再挂载时才能重新识别这些代码块
        wrap.parentNode?.insertBefore(pre, wrap);
        wrap.remove();
      });
    }

    return () => cleanups.forEach((cleanup) => cleanup());
  }, [copyLabel, copiedLabel]);

  return null;
}
