'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExpandIcon, MinusIcon, PlusIcon } from './icons';
import RfmLightbox from './RfmLightbox';

export interface RfmDocsFigureLabels {
  /** 图框角标与触发按钮：点击放大 */
  zoom: string;
  close: string;
  zoomIn: string;
  zoomOut: string;
  fit: string;
  level: string;
  controls: string;
}

interface Fit {
  w: number;
  h: number;
}

interface View {
  /** 相对「适应窗口」的倍率，1 = 刚好放进可用区域 */
  scale: number;
  tx: number;
  ty: number;
}

const MAX_SCALE = 5;
const STEP = 1.25;
/** 放大查看时留给图注与底部工具条的边距（与 rfm-docs.css 的 .rfm-docs-zoom 对齐；窄屏收窄） */
function pads(vw: number) {
  const narrow = vw < 640;
  return { x: narrow ? 12 : 48, top: narrow ? 44 : 56, bottom: narrow ? 68 : 84 };
}

/** 从内联 SVG 的 viewBox（或 width/height）取宽高比，用来算放大层的初始尺寸 */
function readAspect(html: string | null): number {
  if (!html) return 16 / 9;
  const vb = html.match(/viewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)\s*"/);
  if (vb) {
    const w = Number(vb[1]);
    const h = Number(vb[2]);
    if (w > 0 && h > 0) return w / h;
  }
  const w = html.match(/\swidth="([\d.]+)"/);
  const h = html.match(/\sheight="([\d.]+)"/);
  if (w && h) {
    const wn = Number(w[1]);
    const hn = Number(h[1]);
    if (wn > 0 && hn > 0) return wn / hn;
  }
  return 16 / 9;
}

function computeFit(aspect: number): Fit {
  const pad = pads(window.innerWidth);
  const maxW = Math.max(1, window.innerWidth - pad.x * 2);
  const maxH = Math.max(1, window.innerHeight - pad.top - pad.bottom);
  let w = maxW;
  let h = w / aspect;
  if (h > maxH) {
    h = maxH;
    w = h * aspect;
  }
  return { w: Math.round(w), h: Math.round(h) };
}

/** 放大后平移的边界：图边最多拖到可用区域（视口减去四周留白）的边 */
function clampPan(tx: number, ty: number, scale: number, fit: Fit, vw: number, vh: number) {
  const pad = pads(vw);
  const usableW = Math.max(1, vw - pad.x * 2);
  const usableH = Math.max(1, vh - pad.top - pad.bottom);
  const maxX = Math.max(0, (fit.w * scale - usableW) / 2);
  const maxY = Math.max(0, (fit.h * scale - usableH) / 2);
  return [
    Math.max(-maxX, Math.min(maxX, tx)),
    Math.max(-maxY, Math.min(maxY, ty)),
  ] as const;
}

/** 给放大层里的 SVG 副本加 id 前缀，避免与正文图里的 `url(#…)` 遮罩 id 重名 */
function scopeSvgIds(html: string, prefix: string): string {
  const ids: string[] = [];
  let out = html.replace(/\sid="([^"]+)"/g, (_, id: string) => {
    ids.push(id);
    return ` id="${prefix}${id}"`;
  });
  if (ids.length === 0) return out;
  const set = new Set(ids);
  out = out
    .replace(/url\(\s*(['"]?)#([^)'"]+)\1\s*\)/g, (m, q: string, id: string) =>
      set.has(id) ? `url(${q}#${prefix}${id}${q})` : m,
    )
    .replace(/\shref="#([^"]+)"/g, (m, id: string) =>
      set.has(id) ? ` href="#${prefix}${id}"` : m,
    );
  return out;
}

/**
 * 文档里的图框 + 放大查看（RfmDocsFigure，由服务端的 RfmDocsDiagram 传入内联 SVG）：
 * - 正文里的图是 <button>（放大镜光标），右上角悬停 / 聚焦时出现「点击放大」角标
 * - 点击打开全屏浮层（RfmLightbox，className="rfm-docs-zoom"）：
 *   图按视口「适应窗口」显示；工具条与键盘可缩放（+ / -，范围 100%–500%），
 *   滚轮以光标为中心缩放，双击在 100% 与 200% 间切换，放大后可拖拽平移（指针事件）
 * - Esc、关闭按钮、点击图外空白或遮罩关闭；SVG 是矢量，放大后仍清晰
 * - 样式在 rfm-docs.css（.rfm-docs-figure__* 与 .rfm-docs-zoom*），浮层 Portal 到 body，
 *   所以 .rfm-docs-zoom 不依赖 .rfm-docs-shell 上的 --rd-* 变量
 */
export default function RfmDocsFigure({
  id,
  html,
  src,
  alt,
  caption,
  labels,
}: {
  id?: string;
  /** 服务端读到的 SVG 源码；读取失败时为 null，退回 <img src> */
  html: string | null;
  src: string;
  alt: string;
  caption: string;
  labels: RfmDocsFigureLabels;
}) {
  const [open, setOpen] = useState(false);
  const [fit, setFit] = useState<Fit>({ w: 0, h: 0 });
  const [view, setView] = useState<View>({ scale: 1, tx: 0, ty: 0 });
  const [dragging, setDragging] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: number; x: number; y: number; tx: number; ty: number } | null>(null);

  const aspect = useMemo(() => readAspect(html), [html]);
  const lightboxHtml = useMemo(() => (html ? scopeSvgIds(html, 'rfm-lb-') : null), [html]);

  /** 以 (clientX, clientY) 为中心把当前倍率乘以 factor（不传坐标时以视口中心为准） */
  const zoomBy = useCallback((factor: number, clientX?: number, clientY?: number) => {
    setView((v) => {
      const scale = Math.max(1, Math.min(MAX_SCALE, v.scale * factor));
      if (scale === v.scale) return v;
      const vp = viewportRef.current;
      if (!vp) return { ...v, scale };
      const rect = vp.getBoundingClientRect();
      const px = clientX === undefined ? 0 : clientX - (rect.left + rect.width / 2);
      const py = clientY === undefined ? 0 : clientY - (rect.top + rect.height / 2);
      const k = scale / v.scale;
      const tx = px - (px - v.tx) * k;
      const ty = py - (py - v.ty) * k;
      const [cx, cy] = clampPan(tx, ty, scale, fit, rect.width, rect.height);
      return { scale, tx: cx, ty: cy };
    });
  }, [fit]);

  const resetView = useCallback(() => setView({ scale: 1, tx: 0, ty: 0 }), []);

  const openViewer = () => {
    setFit(computeFit(aspect));
    setView({ scale: 1, tx: 0, ty: 0 });
    setOpen(true);
  };

  const closeViewer = useCallback(() => setOpen(false), []);

  // 打开期间：滚轮以光标为中心缩放（React 的 onWheel 是 passive，这里挂原生非 passive 监听）
  useEffect(() => {
    if (!open) return;
    const vp = viewportRef.current;
    if (!vp) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const delta = -event.deltaY * (event.deltaMode === 1 ? 16 : 1);
      if (delta === 0) return;
      const factor = Math.exp(delta * 0.0015);
      zoomBy(factor, event.clientX, event.clientY);
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, [open, zoomBy]);

  // 打开期间：视口尺寸变化时重算「适应窗口」尺寸，并把平移量收回边界内
  useEffect(() => {
    if (!open) return;
    const onResize = () => {
      const next = computeFit(aspect);
      setFit(next);
      setView((v) => {
        const [tx, ty] = clampPan(v.tx, v.ty, v.scale, next, window.innerWidth, window.innerHeight);
        return { ...v, tx, ty };
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [open, aspect]);

  const handleKey = useCallback(
    (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        zoomBy(STEP);
      } else if (event.key === '-' || event.key === '_') {
        event.preventDefault();
        zoomBy(1 / STEP);
      } else if (event.key === '0') {
        event.preventDefault();
        resetView();
      }
    },
    [zoomBy, resetView],
  );

  const onDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
    if (view.scale > 1) resetView();
    else zoomBy(2 / view.scale, event.clientX, event.clientY);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (view.scale <= 1 || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY, tx: view.tx, ty: view.ty };
    setDragging(true);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    const vp = viewportRef.current;
    if (!vp) return;
    const [tx, ty] = clampPan(
      drag.tx + (event.clientX - drag.x),
      drag.ty + (event.clientY - drag.y),
      view.scale,
      fit,
      vp.clientWidth,
      vp.clientHeight,
    );
    setView((v) => ({ ...v, tx, ty }));
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.id !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const canvasProps = {
    role: 'img' as const,
    'aria-label': alt,
    className: 'rfm-docs-zoom__canvas',
    style: {
      width: fit.w,
      height: fit.h,
      transform: `translate3d(${view.tx}px, ${view.ty}px, 0) scale(${view.scale})`,
    },
    onClick: (event: React.MouseEvent<HTMLDivElement>) => event.stopPropagation(),
    onMouseDown: (event: React.MouseEvent<HTMLDivElement>) => event.preventDefault(),
    onDoubleClick,
    onPointerDown,
    onPointerMove,
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
  };

  return (
    <>
      <figure id={id} className="rfm-docs-figure">
        <button
          type="button"
          className="rfm-docs-figure__trigger"
          onClick={openViewer}
          aria-label={`${labels.zoom}: ${alt}`}
        >
          {html ? (
            <span
              className="rfm-docs-figure__canvas"
              // 服务端从 public/rfm/docs/ 读到的静态 SVG，不是用户输入
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="rfm-docs-figure__canvas" src={src} alt="" />
          )}
          <span className="rfm-docs-figure__hint" aria-hidden="true">
            <ExpandIcon />
            {labels.zoom}
          </span>
        </button>
        <figcaption>{caption}</figcaption>
      </figure>

      <RfmLightbox
        open={open}
        onClose={closeViewer}
        label={caption}
        closeLabel={labels.close}
        className="rfm-docs-zoom"
        onKeyDown={handleKey}
      >
        <div className="rfm-docs-zoom__caption" aria-hidden="true">
          {caption}
        </div>
        <div
          ref={viewportRef}
          className={`rfm-docs-zoom__viewport${view.scale > 1 ? ' is-zoomed' : ''}${dragging ? ' is-dragging' : ''}`}
        >
          {fit.w > 0 &&
            (lightboxHtml ? (
              <div {...canvasProps} dangerouslySetInnerHTML={{ __html: lightboxHtml }} />
            ) : (
              <div {...canvasProps}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={alt} draggable={false} />
              </div>
            ))}
        </div>
        <div
          className="rfm-docs-zoom__bar"
          role="toolbar"
          aria-label={labels.controls}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => zoomBy(1 / STEP)}
            disabled={view.scale <= 1}
            aria-label={labels.zoomOut}
          >
            <MinusIcon />
          </button>
          <output className="rfm-docs-zoom__pct" aria-label={labels.level}>
            {Math.round(view.scale * 100)}%
          </output>
          <button
            type="button"
            onClick={() => zoomBy(STEP)}
            disabled={view.scale >= MAX_SCALE}
            aria-label={labels.zoomIn}
          >
            <PlusIcon />
          </button>
          <span className="rfm-docs-zoom__sep" aria-hidden="true" />
          <button
            type="button"
            className="rfm-docs-zoom__fit"
            onClick={resetView}
            disabled={view.scale === 1 && view.tx === 0 && view.ty === 0}
          >
            {labels.fit}
          </button>
        </div>
      </RfmLightbox>
    </>
  );
}
