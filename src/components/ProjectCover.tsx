'use client';

import Image from 'next/image';
import { useRef } from 'react';

/**
 * 项目封面。点击后走原生 <dialog> 的 showModal：
 * 自带焦点圈定、Esc 关闭和顶层遮罩，不用自己处理 body 滚动锁。
 */
export default function ProjectCover({
  src,
  alt,
  zoomLabel,
}: {
  src: string;
  alt: string;
  zoomLabel: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <>
      <figure className="project__cover">
        <button
          type="button"
          className="project__cover-btn"
          aria-label={zoomLabel}
          onClick={() => dialogRef.current?.showModal()}
        >
          <Image
            src={src}
            alt={alt}
            width={1200}
            height={800}
            sizes="(max-width: 720px) 94vw, 240px"
          />
        </button>
      </figure>

      <dialog
        ref={dialogRef}
        className="cover-dialog"
        aria-label={alt}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <Image
          src={src}
          alt={alt}
          width={1200}
          height={800}
          sizes="94vw"
          className="cover-dialog__img"
        />
      </dialog>
    </>
  );
}
