/** RFM 页面只保留功能性线性图标（继承 currentColor，stroke 1.75）。 */

export function GitHubIcon({ size = 15 }: { size?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

function Stroke({
  size = 16,
  children,
}: {
  size?: number;
  children: React.ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function DownloadIcon({ size = 16 }: { size?: number }) {
  return (
    <Stroke size={size}>
      <path d="M12 4v11" />
      <path d="m7.5 10.5 4.5 4.5 4.5-4.5" />
      <path d="M5 19h14" />
    </Stroke>
  );
}

export function ArrowRightIcon({ size = 14 }: { size?: number }) {
  return (
    <Stroke size={size}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </Stroke>
  );
}

export function ArrowUpRightIcon({ size = 12 }: { size?: number }) {
  return (
    <Stroke size={size}>
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </Stroke>
  );
}

export function CloseIcon({ size = 18 }: { size?: number }) {
  return (
    <Stroke size={size}>
      <path d="M6 6l12 12M18 6 6 18" />
    </Stroke>
  );
}

/** 放大查看（图框右下/右上角的提示与触发器） */
export function ExpandIcon({ size = 14 }: { size?: number }) {
  return (
    <Stroke size={size}>
      <path d="M9 4H4v5" />
      <path d="M15 4h5v5" />
      <path d="M9 20H4v-5" />
      <path d="M15 20h5v-5" />
    </Stroke>
  );
}

export function PlusIcon({ size = 16 }: { size?: number }) {
  return (
    <Stroke size={size}>
      <path d="M12 5v14M5 12h14" />
    </Stroke>
  );
}

export function MinusIcon({ size = 16 }: { size?: number }) {
  return (
    <Stroke size={size}>
      <path d="M5 12h14" />
    </Stroke>
  );
}
