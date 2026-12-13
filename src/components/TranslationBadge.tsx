/**
 * 译文状态短标。文章页有完整横幅，列表里只需要一个不打断阅读的标记：
 * 机翻 / 中文回退。文案由调用方从字典取，组件不读字典。
 */
export default function TranslationBadge({
  kind,
  label,
}: {
  kind: 'machine' | 'fallback';
  label: string;
}) {
  return <span className={`translation-badge translation-badge--${kind}`}>{label}</span>;
}
