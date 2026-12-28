/**
 * 最新 Release 信息。
 *
 * 依次尝试：
 * 1. GitHub API 的 releases/latest（数据最全，带日期与安装包大小，CORS 可用但未登录有频率限制）
 * 2. jsDelivr 上仓库 Cargo.toml 的 version（release-plz 会把新版本写回文件名，CORS 稳定，只拿得到版本号）
 * 3. 构建时的静态快照 —— 网络不可用时页面照常展示完整信息
 *
 * 成功结果写入 sessionStorage，同一个标签页内只请求一次。
 */

export interface LatestRelease {
  version: string;
  tag: string;
  publishedAt: string;
  sizes: { portable?: number; installer?: number };
}

/** 与当前最新 Release（v0.1.3）一致的静态回退值 */
export const FALLBACK_RELEASE: LatestRelease = {
  version: '0.1.3',
  tag: 'v0.1.3',
  publishedAt: '2026-12-28',
  sizes: { portable: 30407680, installer: 9123516 },
};

const API_URL = 'https://api.github.com/repos/Yuuine/RFM/releases/latest';
const JSDELIVR_CARGO = 'https://cdn.jsdelivr.net/gh/Yuuine/RFM@main/Cargo.toml';
const CACHE_KEY = 'rfm-latest-release';
const CACHE_TTL = 60 * 60 * 1000; // 1 小时

function readCache(): LatestRelease | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at?: number; release?: LatestRelease };
    if (!parsed.release || typeof parsed.release.version !== 'string') return null;
    if (!parsed.at || Date.now() - parsed.at > CACHE_TTL) return null;
    return parsed.release;
  } catch {
    return null;
  }
}

function writeCache(release: LatestRelease) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), release }));
  } catch {
    /* 隐私模式等场景写不了缓存，忽略即可 */
  }
}

async function readApi(): Promise<LatestRelease> {
  const res = await fetch(API_URL, {
    headers: { Accept: 'application/vnd.github+json' },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`api ${res.status}`);
  const data = await res.json();
  if (typeof data?.tag_name !== 'string') throw new Error('api: bad tag');
  const findSize = (name: string) =>
    Array.isArray(data.assets)
      ? data.assets.find((a: { name?: string }) => a?.name === name)?.size
      : undefined;
  return {
    version: data.tag_name.replace(/^v/, ''),
    tag: data.tag_name,
    publishedAt: typeof data.published_at === 'string' ? data.published_at.slice(0, 10) : '',
    sizes: {
      portable: findSize('RFM.exe'),
      installer: findSize('RFM-Setup.exe'),
    },
  };
}

async function readJsDelivr(): Promise<LatestRelease> {
  const res = await fetch(JSDELIVR_CARGO, { cache: 'no-store' });
  if (!res.ok) throw new Error(`jsdelivr ${res.status}`);
  const text = await res.text();
  const match = text.match(/^\s*version\s*=\s*"([^"]+)"/m);
  if (!match) throw new Error('cargo: no version');
  const version = match[1];
  const sameAsFallback = version === FALLBACK_RELEASE.version;
  return {
    version,
    tag: `v${version}`,
    // jsDelivr 拿不到发布日期；版本恰好是回退值时可以用回退值里的日期和体积
    publishedAt: sameAsFallback ? FALLBACK_RELEASE.publishedAt : '',
    sizes: sameAsFallback ? FALLBACK_RELEASE.sizes : {},
  };
}

let pending: Promise<LatestRelease> | null = null;

export function fetchLatestRelease(): Promise<LatestRelease> {
  if (!pending) {
    pending = (async () => {
      const cached = readCache();
      if (cached) return cached;

      let release: LatestRelease | null = null;
      try {
        release = await readApi();
      } catch {
        try {
          release = await readJsDelivr();
        } catch {
          release = FALLBACK_RELEASE;
        }
      }
      if (release !== FALLBACK_RELEASE) writeCache(release);
      return release;
    })();
  }
  return pending;
}

/** 字节 → “8.7 MB” 这样的展示文本，约等于前缀由文案决定 */
export function formatMegabytes(bytes?: number): string | null {
  if (!bytes || bytes <= 0) return null;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}
