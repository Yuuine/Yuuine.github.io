'use client';

import { useEffect, useState } from 'react';
import { rfmCopy, type RfmLocale } from './copy';
import { ArrowUpRightIcon } from './icons';
import { RFM_CHANGELOG } from './links';
import { FALLBACK_RELEASE, fetchLatestRelease, type LatestRelease } from './latestRelease';

/**
 * 首屏版本信息行：v0.1.4 · 2026-12-30 · 平台 · 更新日志
 * SSR 先渲染构建时快照，挂载后静默替换为最新 Release。
 */
export default function RfmVersionLine({ locale }: { locale: RfmLocale }) {
  const c = rfmCopy[locale];
  const [release, setRelease] = useState<LatestRelease>(FALLBACK_RELEASE);

  useEffect(() => {
    let alive = true;
    fetchLatestRelease().then((latest) => {
      if (alive) setRelease(latest);
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <p className="rfm-hero__version" aria-live="polite">
      <span className="rfm-mono">{release.tag}</span>
      {release.publishedAt && (
        <>
          <span className="rfm-sep" aria-hidden="true">
            ·
          </span>
          <span className="rfm-mono">{release.publishedAt}</span>
        </>
      )}
      <span className="rfm-sep" aria-hidden="true">
        ·
      </span>
      <span>{c.hero.platformValue}</span>
      <span className="rfm-sep" aria-hidden="true">
        ·
      </span>
      <a
        className="rfm-quiet-link"
        href={RFM_CHANGELOG}
        target="_blank"
        rel="noreferrer noopener"
      >
        {c.footer.changelog}
        <ArrowUpRightIcon />
      </a>
    </p>
  );
}
