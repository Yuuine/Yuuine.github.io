'use client';

import { useEffect, useState } from 'react';
import { FALLBACK_RELEASE, fetchLatestRelease } from './latestRelease';

/** Hero 里的版本标签：先显示静态回退值，挂载后换成 GitHub 上的最新 Release。 */
export default function RfmVersionBadge() {
  const [tag, setTag] = useState(FALLBACK_RELEASE.tag);

  useEffect(() => {
    let alive = true;
    fetchLatestRelease().then((release) => {
      if (alive) setTag(release.tag);
    });
    return () => {
      alive = false;
    };
  }, []);

  return <span>{tag}</span>;
}
