/**
 * 明暗主题的最小共享逻辑：主站与 RFM 微站都通过 <html> 的 `is-dark-mode` class 切换，
 * 偏好存 localStorage 的 `theme` 键（默认浅色）。root layout 会在首屏绘制前用
 * THEME_PREPAINT_SCRIPT 恢复 class，避免深色访客看到闪白。
 */
export const THEME_STORAGE_KEY = 'theme';

/** 首屏绘制前恢复访客的深色偏好；放在 <body> 最前面同步执行。 */
export const THEME_PREPAINT_SCRIPT = `(function(){try{if(localStorage.getItem('${THEME_STORAGE_KEY}')==='dark'){document.documentElement.classList.add('is-dark-mode');}}catch{}})();`;

/**
 * 切换明暗主题。逐元素颜色过渡代价太高（color 可继承，整棵样式树每帧重算），
 * 有 View Transitions 时交给合成器做一次淡入；减弱动态效果或无 API 时直接切换。
 */
export function toggleColorTheme() {
  const root = document.documentElement;
  const apply = () => {
    const dark = root.classList.toggle('is-dark-mode');
    localStorage.setItem(THEME_STORAGE_KEY, dark ? 'dark' : 'light');
  };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || typeof document.startViewTransition !== 'function') {
    apply();
    return;
  }
  document.startViewTransition(apply);
}
