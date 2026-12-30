'use client';

import { useEffect, useRef, useState } from 'react';
import { readSnowPref, subscribeSnowPref } from './snow-preference';

/**
 * 飘雪季节：每年 11 月 15 日至次年 3 月 1 日（两端都含），按北京时间（Asia/Shanghai）的日期判断，
 * 与站点文章日期的东八区口径一致。3 月 2 日 0 点起、到 11 月 14 日结束前不飘雪。
 */
const DATE_PARTS = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Shanghai',
  month: 'numeric',
  day: 'numeric',
});

export function isSnowSeason(now: Date = new Date()): boolean {
  const parts = DATE_PARTS.formatToParts(now);
  const month = Number(parts.find((part) => part.type === 'month')?.value);
  const day = Number(parts.find((part) => part.type === 'day')?.value);
  if (month === 11) return day >= 15;
  if (month === 12 || month === 1 || month === 2) return true;
  if (month === 3) return day <= 1;
  return false;
}

interface Flake {
  x: number;
  y: number;
  /** 深度：0 远（小、慢、淡）→ 1 近（大、快、清楚） */
  depth: number;
  /** 雪花直径（px） */
  size: number;
  /** 下落速度（px/s） */
  vy: number;
  /** 左右摆动的幅度（px/s）与频率（rad/s） */
  swayAmp: number;
  swayFreq: number;
  phase: number;
  /** 初始旋转角与角速度（rad、rad/s） */
  rot: number;
  rotSpeed: number;
  alpha: number;
}

/** 生成一张柔边圆形光斑（给近处的雪花垫一层轻微的景深虚化） */
function makeHalo(rgb: string): HTMLCanvasElement {
  const size = 64;
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const g = sprite.getContext('2d');
  if (g) {
    const half = size / 2;
    const grad = g.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, `rgba(${rgb}, 0.9)`);
    grad.addColorStop(0.5, `rgba(${rgb}, 0.35)`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  }
  return sprite;
}

/**
 * 单位半径（r = 1）的六角雪花：6 条主臂，每条臂上两对 V 形小枝，中心一个小六边形。
 * 绘制时 translate → rotate → scale(r, r) 后 stroke，坐标全部在单位空间里。
 */
function makeSnowflakePath(): Path2D {
  const p = new Path2D();
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    p.moveTo(0, 0);
    p.lineTo(dx, dy);
    for (const [t, len] of [
      [0.54, 0.27],
      [0.8, 0.18],
    ] as const) {
      const bx = dx * t;
      const by = dy * t;
      for (const s of [-1, 1]) {
        const ba = a + s * (Math.PI / 3);
        p.moveTo(bx, by);
        p.lineTo(bx + Math.cos(ba) * len, by + Math.sin(ba) * len);
      }
    }
  }
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI / 3) * i;
    const x = Math.cos(a) * 0.15;
    const y = Math.sin(a) * 0.15;
    if (i === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  p.closePath();
  return p;
}

function makeFlake(width: number, height: number, fromTop: boolean): Flake {
  const depth = Math.random();
  return {
    x: Math.random() * width,
    y: fromTop ? -14 - Math.random() * 40 : Math.random() * height,
    depth,
    size: 6 + depth * 11,
    vy: 12 + depth * 34,
    swayAmp: 4 + depth * 9,
    swayFreq: 0.4 + Math.random() * 0.9,
    phase: Math.random() * Math.PI * 2,
    rot: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() - 0.5) * 0.5,
    alpha: 0.3 + depth * 0.34,
  };
}

/**
 * 冬季雪花：全站（主站 SiteChrome 与 RFM 两个 root layout）上飘落的一层轻量六角雪花。
 *
 * 造型是真正的雪花图标（6 条主臂 + 两对小枝 + 中心六边形，圆头线条），不是圆点：
 * 参照 getdesign.md 那种稀疏、安静、灰白色的飘雪——数量按视口面积约 1 片 / 2.2 万 px²（24–96 片），
 * 每片大小（6–17px）、下落速度、摆动相位、透明度、旋转角与角速度都随机，叠加一条缓慢变化的横向风；
 * 近处（depth 大的）雪花再垫一层柔和光斑，形成一点景深虚化。
 *
 * - 固定铺满视口的 <canvas>，pointer-events: none，不影响点击、选中与滚动；z-index 40 在页头之下
 * - 颜色跟随站点主题：浅色模式是中性灰（浅底上可见），深色模式是白色，监听 html 的 class 切换
 * - 只在飘雪季节渲染（见 isSnowSeason）：11 月 15 日至次年 3 月 1 日，按北京时间；
 *   页面一直开着时每分钟复查一次，跨过季末 / 季初会自动停掉或出现（标签页切回前台也会立即复查）
 * - 受页头右上角的飘雪开关（SnowToggle）控制：偏好存在 localStorage `snow`（见 snow-preference.ts），
 *   关闭后立即停掉动画并清空画布，重新开启或换标签页修改都会同步过来
 * - prefers-reduced-motion: reduce 时不绘制、不启动动画；标签页隐藏时暂停；打印时隐藏
 * - 不引入任何依赖，每帧约 60–100 次描边 / 绘制
 */
export default function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // null = 还没在客户端判断过（首屏服务端渲染出空 canvas，避免 hydration 不一致）；false = 非冬季，不渲染
  const [inSeason, setInSeason] = useState<boolean | null>(null);
  // 访客的开关偏好；首帧就在客户端读 localStorage（服务端按默认开启，渲染结果与偏好无关，不产生 hydration 差异）
  const [snowOn, setSnowOn] = useState<boolean>(() =>
    typeof window === 'undefined' ? true : readSnowPref(),
  );

  useEffect(() => {
    const check = () => setInSeason((prev) => {
      const next = isSnowSeason();
      return prev === next ? prev : next;
    });
    check();
    const timer = window.setInterval(check, 60_000);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);

  useEffect(() => subscribeSnowPref(setSnowOn), []);

  useEffect(() => {
    if (inSeason !== true || !snowOn) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const path = makeSnowflakePath();
    // 浅色底上用中性灰（叠在近白底上约等于参照图的灰白雪晶），深色底上用白色
    const haloLight = makeHalo('96, 102, 112');
    const haloDark = makeHalo('235, 240, 248');

    let dark = document.documentElement.classList.contains('is-dark-mode');
    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let raf = 0;
    let running = false;
    let last = 0;
    let time = 0;

    const frame = (now: number) => {
      if (!running) return;
      const dt = last === 0 ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;

      ctx.clearRect(0, 0, width, height);
      const halo = dark ? haloDark : haloLight;
      // 缓慢来回的横向风 + 每片自己的正弦摆动
      const wind = -7 + Math.sin(time * 0.11) * 5;

      for (const f of flakes) {
        f.y += f.vy * dt;
        f.x += (wind + Math.cos(time * f.swayFreq + f.phase) * f.swayAmp) * dt;
        f.rot += f.rotSpeed * dt;
        if (f.y - f.size > height + 6) {
          f.y = -f.size - Math.random() * 40;
          f.x = Math.random() * width;
        }
        if (f.x < -f.size) f.x = width + f.size;
        else if (f.x > width + f.size) f.x = -f.size;

        const r = f.size / 2;

        // 近处的雪花：先垫一层柔和光斑（景深虚化）
        if (f.depth > 0.78) {
          const s = f.size * 2.1;
          ctx.globalAlpha = f.alpha * 0.16;
          ctx.drawImage(halo, f.x - s / 2, f.y - s / 2, s, s);
        }

        // 雪花本体：单位路径缩放到半径 r，线宽按屏幕像素换算
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.scale(r, r);
        ctx.globalAlpha = f.alpha;
        ctx.strokeStyle = dark ? 'rgb(255, 255, 255)' : 'rgb(96, 102, 112)';
        ctx.lineWidth = (0.75 + f.depth * 0.8) / r;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke(path);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      raf = window.requestAnimationFrame(frame);
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.max(24, Math.min(96, Math.round((width * height) / 22000)));
      if (flakes.length === 0) {
        flakes = Array.from({ length: count }, () => makeFlake(width, height, false));
      } else if (flakes.length < count) {
        for (let i = flakes.length; i < count; i += 1) flakes.push(makeFlake(width, height, true));
      } else if (flakes.length > count) {
        flakes.length = count;
      }
    };

    const stop = () => {
      running = false;
      window.cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, width, height);
    };

    const start = () => {
      if (running || reduceQuery.matches || document.hidden) return;
      running = true;
      last = 0;
      raf = window.requestAnimationFrame(frame);
    };

    const onReduceChange = () => (reduceQuery.matches ? stop() : start());
    const onVisibility = () => (document.hidden ? stop() : start());

    const themeObserver = new MutationObserver(() => {
      dark = document.documentElement.classList.contains('is-dark-mode');
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    reduceQuery.addEventListener('change', onReduceChange);

    resize();
    start();

    return () => {
      stop();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      reduceQuery.removeEventListener('change', onReduceChange);
      themeObserver.disconnect();
    };
  }, [inSeason, snowOn]);

  if (inSeason === false) return null;
  return <canvas ref={canvasRef} className="snowfall" aria-hidden="true" />;
}
