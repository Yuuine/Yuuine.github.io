'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from './icons';

/**
 * 应用截图 + 点击放大。
 * 放大层 Portal 到 body，Esc / 点击遮罩关闭；打开时锁滚动、焦点移到关闭按钮，
 * 关闭后焦点回到原来的截图按钮。
 */
export default function RfmScreenshot({
  src,
  alt,
  zoomLabel,
  closeLabel,
}: {
  src: string;
  alt: string;
  zoomLabel: string;
  closeLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const trigger = triggerRef.current;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        closeRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      trigger?.focus();
    };
  }, [open]);

  return (
    <figure className="rfm-figure">
      <button
        ref={triggerRef}
        type="button"
        className="rfm-shot"
        onClick={() => setOpen(true)}
        aria-label={`${zoomLabel}: ${alt}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} width={1120} height={719} decoding="async" />
      </button>

      {open &&
        createPortal(
          <div
            className="rfm-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={alt}
            onClick={() => setOpen(false)}
          >
            <button
              ref={closeRef}
              type="button"
              className="rfm-lightbox__close"
              onClick={() => setOpen(false)}
              aria-label={closeLabel}
            >
              <CloseIcon />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={alt} onClick={(e) => e.stopPropagation()} />
          </div>,
          document.body,
        )}
    </figure>
  );
}
