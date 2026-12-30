'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from './icons';

/**
 * 全屏浮层（灯箱）的通用外壳，首页截图（RfmScreenshot，类名 rfm-lightbox）
 * 与文档图放大查看（RfmDocsFigure，类名 rfm-docs-zoom）共用：
 * - Portal 到 body，role="dialog" + aria-modal，点遮罩或右上角关闭按钮关闭
 * - Esc 关闭；Tab / Shift+Tab 的焦点锁在浮层内；打开时焦点落在关闭按钮
 * - 打开时锁 body 滚动，关闭后焦点回到打开前的元素
 * - 额外的按键（如 + / - / 0）通过 onKeyDown 传入
 * 各页面自己的样式按 className 区分（根元素 className，关闭按钮 `${className}__close`）。
 */
export default function RfmLightbox({
  open,
  onClose,
  label,
  closeLabel,
  className = 'rfm-lightbox',
  onKeyDown,
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** 对话框的无障碍名称（截图 / 图的说明） */
  label: string;
  closeLabel: string;
  className?: string;
  onKeyDown?: (event: KeyboardEvent) => void;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const onKeyDownRef = useRef(onKeyDown);
  useEffect(() => {
    onCloseRef.current = onClose;
    onKeyDownRef.current = onKeyDown;
  });

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key === 'Tab') {
        const root = dialogRef.current;
        if (!root) return;
        const items = Array.from(
          root.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (items.length === 0) {
          event.preventDefault();
          return;
        }
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement;
        if (event.shiftKey) {
          if (active === first || !root.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !root.contains(active)) {
          event.preventDefault();
          first.focus();
        }
        return;
      }
      onKeyDownRef.current?.(event);
    };

    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      previous?.focus();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      ref={dialogRef}
      className={className}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onClick={onClose}
    >
      <button
        ref={closeRef}
        type="button"
        className={`${className}__close`}
        onClick={onClose}
        aria-label={closeLabel}
      >
        <CloseIcon />
      </button>
      {children}
    </div>,
    document.body,
  );
}
