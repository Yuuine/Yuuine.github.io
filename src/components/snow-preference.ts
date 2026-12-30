/**
 * 飘雪开关的访客偏好，存在 localStorage 的 `snow` 键（'on' | 'off'，没存过按开启处理）。
 * 主题能直接写在 <html> 的 class 上，飘雪只是一层 canvas，没有可依附的全局 class，
 * 于是偏好放在 localStorage：同一标签页内靠自定义事件、跨标签页靠 storage 事件，
 * 同步给 Snowfall 与 SnowToggle。
 */
export const SNOW_PREF_KEY = 'snow';

const SNOW_PREF_EVENT = 'snow-pref-change';

/** 访客是否想要飘雪；读不到存储（隐私模式等）时按默认开启 */
export function readSnowPref(): boolean {
  try {
    return localStorage.getItem(SNOW_PREF_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function writeSnowPref(on: boolean): void {
  try {
    localStorage.setItem(SNOW_PREF_KEY, on ? 'on' : 'off');
  } catch {
    // 存储不可用时仍通知本页生效
  }
  window.dispatchEvent(new Event(SNOW_PREF_EVENT));
}

/** 订阅偏好变化（本页开关与其它标签页的修改），返回取消订阅函数 */
export function subscribeSnowPref(onChange: (on: boolean) => void): () => void {
  const onPref = () => onChange(readSnowPref());
  const onStorage = (event: StorageEvent) => {
    if (event.key === SNOW_PREF_KEY || event.key === null) onPref();
  };
  window.addEventListener(SNOW_PREF_EVENT, onPref);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(SNOW_PREF_EVENT, onPref);
    window.removeEventListener('storage', onStorage);
  };
}
