/**
 * 固定按东八区格式化。构建机时区可能不同，不固定会让同一篇文章
 * 在不同机器上渲染出不同日期。
 */
const dateFormatter = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'Asia/Shanghai',
});

export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso)).replace(/\//g, '-');
}

/* 只取数字年份：中文格式会输出「2026年」，归档页的年份标题不需要这个后缀 */
const yearFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  timeZone: 'Asia/Shanghai',
});

/** 发布年份按东八区取 —— 跨年那几个小时不能算到 UTC 的上一年 */
export function formatYear(iso: string): string {
  return yearFormatter.format(new Date(iso));
}
