import { createHash } from 'node:crypto';

/**
 * 原文指纹：译文据此判断自己是否还对得上当前原文。
 *
 * 加载器与 scripts/translate.mjs 共用这一份实现 —— 算法一旦分叉，
 * 生成端写进去的 hash 与构建端算出来的 hash 永远对不上，所有译文都会被判过期。
 *
 * @param {{ title: string; description?: string; body: string }} input
 * @returns {string}
 */
export function sourceHash({ title, description = '', body }) {
  const normalized = [title, description, body].join('\n').replace(/\r\n?/g, '\n').trim();
  return createHash('sha256').update(normalized, 'utf8').digest('hex');
}
