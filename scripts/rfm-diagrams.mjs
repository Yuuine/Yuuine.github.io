#!/usr/bin/env node
/**
 * 生成 RFM 技术文档的 8 张图（中英各一份 .svg 与 .drawio）。
 *
 * 用法：node scripts/rfm-diagrams.mjs [name ...]
 * 结构定义在 scripts/lib/rfm-diagrams/<name>.mjs，渲染器在 scripts/lib/diagram-kit.mjs；
 * 改图只改结构定义，然后重新运行本脚本。输出：
 *   public/rfm/docs/<name>.svg（中文）/ <name>.en.svg（英文）
 *   public/rfm/docs/<name>.zh.drawio / <name>.en.drawio（draw.io 可编辑源）
 */
import { readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { renderSvg, renderDrawio } from './lib/diagram-kit.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SPEC_DIR = path.join(ROOT, 'scripts/lib/rfm-diagrams');
const OUT_DIR = path.join(ROOT, 'public/rfm/docs');
const ONLY = process.argv.slice(2);

const files = (await readdir(SPEC_DIR)).filter((f) => f.endsWith('.mjs')).sort();
let count = 0;
for (const file of files) {
  const name = file.replace(/\.mjs$/, '');
  if (ONLY.length && !ONLY.includes(name)) continue;
  const spec = (await import(pathToFileURL(path.join(SPEC_DIR, file)).href)).default;
  for (const locale of ['zh', 'en']) {
    const base = locale === 'zh' ? `${name}` : `${name}.en`;
    await writeFile(path.join(OUT_DIR, `${base}.svg`), renderSvg(spec, locale));
    await writeFile(path.join(OUT_DIR, `${base.startsWith(name) && locale === 'zh' ? `${name}.zh` : `${name}.en`}.drawio`), renderDrawio(spec, locale));
    count += 2;
  }
  console.log(`✓ ${name} (${spec.width}×${spec.height})`);
}
console.log(`wrote ${count} files`);
