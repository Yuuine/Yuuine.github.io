'use client';

import { useState } from 'react';
import RfmLightbox from './RfmLightbox';

/**
 * 应用截图 + 点击放大。
 * 放大层用共享的 RfmLightbox 外壳（Portal 到 body、Esc / 点遮罩关闭、焦点锁在浮层内、
 * 关闭后焦点回到截图按钮）；样式见 rfm.css 的 .rfm-lightbox。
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

  return (
    <figure className="rfm-figure">
      <button
        type="button"
        className="rfm-shot"
        onClick={() => setOpen(true)}
        aria-label={`${zoomLabel}: ${alt}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} width={1120} height={719} decoding="async" />
      </button>

      <RfmLightbox open={open} onClose={() => setOpen(false)} label={alt} closeLabel={closeLabel}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} onClick={(e) => e.stopPropagation()} />
      </RfmLightbox>
    </figure>
  );
}
