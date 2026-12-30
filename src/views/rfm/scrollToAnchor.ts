/**
 * 文档页的锚点平滑滚动（右侧本页目录、正文里的 # 链接共用）。
 * 页面加载时由 rfm-docs.css 的 html { scroll-padding-top: 92px } 留出顶栏偏移，
 * 这里用同一偏移手算目标位置。
 *
 * 滚动由 requestAnimationFrame 驱动，缓动是 easeInOutCubic：慢起步 → 中段加速 → 临近目标减速，
 * 时长随滚动距离在 420–900ms 之间变化，不是匀速直线。
 * prefers-reduced-motion: reduce 时直接跳到目标；动画途中用户滚轮 / 触摸 / 翻页键会立即中止。
 */

/** 锚点定位时给顶栏留出的偏移，与 rfm-docs.css 的 scroll-padding-top 保持一致 */
export const ANCHOR_OFFSET = 92;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

let cancelActive: (() => void) | null = null;
let rafId = 0;

/** 中止正在进行的锚点滚动（切换章节、点击另一个目录项时先调它） */
export function cancelAnchorScroll() {
  cancelActive?.();
}

/**
 * 平滑滚动到 id 对应的元素。找不到元素时返回 false（调用方交回浏览器默认行为）。
 * 找到时立即更新地址栏 hash（不触发浏览器原生跳转）并开始动画，返回 true。
 */
export function scrollToAnchor(id: string): boolean {
  const target = document.getElementById(id);
  if (!target) return false;

  cancelAnchorScroll();

  const from = window.scrollY;
  const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const destination = Math.max(
    0,
    Math.min(max, Math.round(target.getBoundingClientRect().top + from - ANCHOR_OFFSET)),
  );

  const hash = `#${id}`;
  if (window.location.hash !== hash) {
    window.history.pushState(null, '', hash);
  }

  const distance = Math.abs(destination - from);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || distance < 2) {
    window.scrollTo(0, destination);
    return true;
  }

  const duration = Math.min(900, Math.max(420, distance * 0.5));
  const root = document.documentElement;
  const prevBehavior = root.style.scrollBehavior;
  // 动画期间逐帧 scrollTo 写绝对位置；避免页面若设了 scroll-behavior: smooth 与 rAF 互相打架
  root.style.scrollBehavior = 'auto';

  const cleanup = () => {
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('wheel', onInterrupt);
    window.removeEventListener('touchstart', onInterrupt);
    window.removeEventListener('keydown', onKeyInterrupt);
    root.style.scrollBehavior = prevBehavior;
    if (cancelActive === cleanup) cancelActive = null;
  };
  const onInterrupt = () => cleanup();
  const onKeyInterrupt = (event: KeyboardEvent) => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) {
      cleanup();
    }
  };

  window.addEventListener('wheel', onInterrupt, { passive: true });
  window.addEventListener('touchstart', onInterrupt, { passive: true });
  window.addEventListener('keydown', onKeyInterrupt);
  cancelActive = cleanup;

  let start: number | null = null;
  const step = (now: number) => {
    if (cancelActive !== cleanup) return;
    if (start === null) start = now;
    const progress = Math.min(1, (now - start) / duration);
    if (progress >= 1) {
      window.scrollTo(0, destination);
      cleanup();
      return;
    }
    window.scrollTo(0, from + (destination - from) * easeInOutCubic(progress));
    rafId = window.requestAnimationFrame(step);
  };
  rafId = window.requestAnimationFrame(step);
  return true;
}
