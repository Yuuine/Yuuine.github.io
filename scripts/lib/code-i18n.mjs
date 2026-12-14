/**
 * 代码块内的可译单元抽取、替换与骨架校验。
 *
 * 目标不是“翻译整个代码块”，而是只翻译注释、自然语言字符串和图示标签；
 * 代码 token、缩进、引号、转义符由调用方原样保留。
 *
 * 这个模块保持纯函数：不联网、不读文件，方便单元测试。
 */

const CJK = /[\u3400-\u9fff\uf900-\ufaff]/;
const URL_OR_PATH = /^(?:https?:\/\/|\/|\.{0,2}\/|\\|[A-Za-z]:\\)/;
const PLACEHOLDER = /^[[<{(][^\]>})]*[\])}]$/;

/** 语言归一化。返回 family，未知语言返回 null。 */
export function normalizeLanguage(lang) {
  const raw = String(lang ?? '')
    .trim()
    .toLowerCase()
    .split(/\s+/)[0];
  if (!raw) return 'plain';
  if (['js', 'javascript', 'jsx', 'ts', 'typescript', 'tsx'].includes(raw)) return 'javascript';
  if (['java', 'kotlin', 'kotiln', 'csharp', 'cs', 'c', 'cpp', 'c++', 'go', 'rust', 'php', 'swift', 'scala'].includes(raw)) {
    return 'clike';
  }
  if (['py', 'python'].includes(raw)) return 'python';
  if (['bash', 'sh', 'shell', 'zsh', 'console', 'terminal'].includes(raw)) return 'shell';
  if (raw === 'sql') return 'sql';
  if (['yaml', 'yml'].includes(raw)) return 'yaml';
  if (raw === 'json') return 'json';
  if (['xml', 'html', 'svg', 'xhtml'].includes(raw)) return 'markup';
  if (['ini', 'properties', 'conf', 'env'].includes(raw)) return 'ini';
  if (['dockerfile', 'docker'].includes(raw)) return 'dockerfile';
  if (raw === 'mermaid') return 'mermaid';
  if (['text', 'txt', 'plain', 'output', 'http', 'none'].includes(raw)) return 'plain';
  return null;
}

export function hasCJK(text) {
  return CJK.test(String(text ?? ''));
}

function isWhitespace(ch) {
  return ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n';
}

function lineEnd(code, start) {
  const index = code.indexOf('\n', start);
  return index === -1 ? code.length : index;
}

function pushUnit(units, code, { kind, start, end, multiline = false, skip = false, syntaxSensitive = false }) {
  if (start < 0 || end <= start || end > code.length) return;
  const text = code.slice(start, end);
  if (!text.trim()) return;
  // 去掉右侧空白，把空白留在代码骨架里
  let contentEnd = end;
  while (contentEnd > start && /[ \t\r]/.test(code[contentEnd - 1])) contentEnd -= 1;
  if (contentEnd <= start) return;
  units.push({
    kind,
    start,
    end: contentEnd,
    text: code.slice(start, contentEnd),
    multiline: multiline || code.slice(start, contentEnd).includes('\n'),
    skip,
    syntaxSensitive,
  });
}

/** 有转义的引号扫描，返回结束引号后的位置 */
function findQuotedEnd(code, start, quote, { escape = '\\', allowNewline = true } = {}) {
  let i = start;
  while (i < code.length) {
    const ch = code[i];
    if (escape && ch === escape) {
      i += 2;
      continue;
    }
    if (code.startsWith(quote, i)) return i;
    if (!allowNewline && ch === '\n') return -1;
    i += 1;
  }
  return -1;
}

function scanCBlockComment(code, start, end, units) {
  const inner = code.slice(start + 2, end - 2);
  let base = start + 2;
  for (const rawLine of inner.split('\n')) {
    const lineStart = base;
    const lineEndPos = base + rawLine.length;
    let contentStart = lineStart;
    while (contentStart < lineEndPos && /[ \t]/.test(code[contentStart])) contentStart += 1;
    if (code[contentStart] === '*') {
      contentStart += 1;
      if (code[contentStart] === ' ') contentStart += 1;
    }
    let contentEnd = lineEndPos;
    while (contentEnd > contentStart && /[ \t\r]/.test(code[contentEnd - 1])) contentEnd -= 1;
    pushUnit(units, code, { kind: 'comment', start: contentStart, end: contentEnd });
    base = lineEndPos + 1;
  }
}

function scanCLike(code, lang, units) {
  const singleQuoteIsString = lang === 'javascript';
  let i = 0;
  while (i < code.length) {
    if (code.startsWith('//', i)) {
      const end = lineEnd(code, i + 2);
      let start = i + 2;
      if (code[start] === ' ') start += 1;
      pushUnit(units, code, { kind: 'comment', start, end });
      i = end;
      continue;
    }
    if (code.startsWith('/*', i)) {
      const close = code.indexOf('*/', i + 2);
      if (close === -1) break;
      scanCBlockComment(code, i, close + 2, units);
      i = close + 2;
      continue;
    }
    if (code.startsWith('"""', i)) {
      const close = findQuotedEnd(code, i + 3, '"""');
      if (close === -1) break;
      const text = code.slice(i + 3, close);
      pushUnit(units, code, { kind: 'string', start: i + 3, end: close, multiline: true, skip: text.includes('${') });
      i = close + 3;
      continue;
    }
    const quote = code[i];
    if (quote === '"' || quote === '`' || (singleQuoteIsString && quote === "'")) {
      const close = findQuotedEnd(code, i + 1, quote);
      if (close === -1) break;
      const text = code.slice(i + 1, close);
      pushUnit(units, code, {
        kind: 'string',
        start: i + 1,
        end: close,
        skip: quote === '`' && text.includes('${'),
      });
      i = close + 1;
      continue;
    }
    i += 1;
  }
}

function scanPython(code, units) {
  let i = 0;
  while (i < code.length) {
    if (code[i] === '#') {
      const end = lineEnd(code, i + 1);
      let start = i + 1;
      if (code[start] === ' ') start += 1;
      pushUnit(units, code, { kind: 'comment', start, end });
      i = end;
      continue;
    }
    // 前缀 r/b/f/u 后面的引号
    const rest = code.slice(i);
    const prefixed = /^[rRbBuUfF]{0,2}("""|'''|"|')/.exec(rest);
    if (prefixed) {
      const quote = prefixed[1];
      const quoteStart = i + prefixed[0].length - quote.length;
      const close = findQuotedEnd(code, quoteStart + quote.length, quote);
      if (close === -1) break;
      pushUnit(units, code, {
        kind: 'string',
        start: quoteStart + quote.length,
        end: close,
        multiline: quote.length === 3,
        // f-string 的花括号表达式由提示词保护，不再整串跳过
        skip: false,
      });
      i = close + quote.length;
      continue;
    }
    i += 1;
  }
}

function scanShell(code, units) {
  let i = 0;
  while (i < code.length) {
    const ch = code[i];
    if (ch === '#') {
      const isShebang = i === 0 && code.startsWith('#!');
      const beforeOk = i === 0 || isWhitespace(code[i - 1]);
      if (!isShebang && beforeOk) {
        const end = lineEnd(code, i + 1);
        let start = i + 1;
        if (code[start] === ' ') start += 1;
        pushUnit(units, code, { kind: 'comment', start, end });
        i = end;
        continue;
      }
    }
    if (ch === "'") {
      const close = code.indexOf("'", i + 1);
      if (close === -1) break;
      pushUnit(units, code, { kind: 'string', start: i + 1, end: close });
      i = close + 1;
      continue;
    }
    if (ch === '"') {
      const close = findQuotedEnd(code, i + 1, '"');
      if (close === -1) break;
      pushUnit(units, code, { kind: 'string', start: i + 1, end: close });
      i = close + 1;
      continue;
    }
    i += 1;
  }

  const covered = (index) => units.some((unit) => index >= unit.start && index < unit.end);
  const words = /[A-Za-z_\u4e00-\u9fff][A-Za-z0-9_.\/\u4e00-\u9fff-]*/g;
  let word;
  while ((word = words.exec(code))) {
    if (covered(word.index)) continue;
    pushUnit(units, code, { kind: 'text', start: word.index, end: word.index + word[0].length });
  }
}

function scanSql(code, units) {
  let i = 0;
  while (i < code.length) {
    if (code.startsWith('--', i)) {
      const end = lineEnd(code, i + 2);
      let start = i + 2;
      if (code[start] === ' ') start += 1;
      pushUnit(units, code, { kind: 'comment', start, end });
      i = end;
      continue;
    }
    if (code.startsWith('/*', i)) {
      const close = code.indexOf('*/', i + 2);
      if (close === -1) break;
      scanCBlockComment(code, i, close + 2, units);
      i = close + 2;
      continue;
    }
    if (code[i] === "'" || code[i] === '"') {
      const quote = code[i];
      let close = i + 1;
      while (close < code.length) {
        if (code[close] === quote) {
          if (code[close + 1] === quote) {
            close += 2;
            continue;
          }
          break;
        }
        close += 1;
      }
      if (close >= code.length) break;
      pushUnit(units, code, { kind: 'string', start: i + 1, end: close });
      i = close + 1;
      continue;
    }
    if (code[i] === '#' && (i === 0 || /\s/.test(code[i - 1]))) {
      const end = lineEnd(code, i + 1);
      let start = i + 1;
      if (code[start] === ' ') start += 1;
      pushUnit(units, code, { kind: 'comment', start, end });
      i = end;
      continue;
    }
    i += 1;
  }

  const covered = (index) => units.some((unit) => index >= unit.start && index < unit.end);
  const words = /[A-Za-z_\u4e00-\u9fff][A-Za-z0-9_\u4e00-\u9fff]*/g;
  let word;
  while ((word = words.exec(code))) {
    if (covered(word.index)) continue;
    pushUnit(units, code, { kind: 'identifier', start: word.index, end: word.index + word[0].length });
  }
}

function scanQuotedStringAt(code, quoteStart, quote, units, skip = false) {
  const close = findQuotedEnd(code, quoteStart + quote.length, quote, { allowNewline: false });
  if (close === -1) return quoteStart + quote.length;
  pushUnit(units, code, {
    kind: 'string',
    start: quoteStart + quote.length,
    end: close,
    skip,
  });
  return close + quote.length;
}

function scanYaml(code, units) {
  const lines = code.split('\n');
  let offset = 0;
  let blockIndent = -1;
  for (const line of lines) {
    const lineStart = offset;
    offset += line.length + 1;

    if (blockIndent >= 0) {
      const indent = line.match(/^\s*/)?.[0].length ?? 0;
      if (line.trim() === '' || indent > blockIndent) {
        const contentStart = lineStart + indent;
        if (line.trim()) pushUnit(units, code, { kind: 'text', start: contentStart, end: lineStart + line.length });
        continue;
      }
      blockIndent = -1;
    }

    let commentStart = -1;
    let quote = null;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (quote) {
        if (ch === '\\') i += 1;
        else if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        continue;
      }
      if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) {
        commentStart = i;
        break;
      }
    }

    if (commentStart >= 0) {
      let start = lineStart + commentStart + 1;
      if (code[start] === ' ') start += 1;
      pushUnit(units, code, { kind: 'comment', start, end: lineStart + line.length });
    }

    const contentLine = commentStart >= 0 ? line.slice(0, commentStart) : line;
    const block = /^(\s*)([^#\s][^:]*):\s*([|>])[-+]?\s*$/.exec(contentLine);
    if (block) {
      blockIndent = block[1].length;
      continue;
    }

    const keyValue = /^(\s*(?:-\s+)?[^:#][^:]*:\s*)(.*)$/.exec(contentLine);
    if (keyValue && keyValue[2].trim()) {
      const value = keyValue[2];
      const valueStart = lineStart + contentLine.length - value.length;
      const trimmedStart = valueStart + (value.length - value.trimStart().length);
      const trimmed = value.trim();
      if ((trimmed.startsWith('"') || trimmed.startsWith("'"))) {
        const q = trimmed[0];
        const quoteStart = valueStart + value.indexOf(q);
        scanQuotedStringAt(code, quoteStart, q, units);
      } else {
        pushUnit(units, code, {
          kind: 'text',
          start: trimmedStart,
          end: trimmedStart + trimmed.length,
        });
      }
      continue;
    }

    const listItem = /^(\s*-\s+)(.*)$/.exec(contentLine);
    if (listItem && listItem[2].trim()) {
      const start = lineStart + listItem[1].length;
      pushUnit(units, code, { kind: 'text', start, end: lineStart + contentLine.length });
      continue;
    }

    const plain = contentLine.trim();
    if (plain && plain !== '---' && plain !== '...') {
      const start = lineStart + (contentLine.length - contentLine.trimStart().length);
      pushUnit(units, code, { kind: 'text', start, end: start + plain.length });
    }
  }
}

function scanJson(code, units) {
  let i = 0;
  while (i < code.length) {
    if (code.startsWith('//', i)) {
      const end = lineEnd(code, i + 2);
      let start = i + 2;
      if (code[start] === ' ') start += 1;
      pushUnit(units, code, { kind: 'comment', start, end });
      i = end;
      continue;
    }
    if (code.startsWith('/*', i)) {
      const close = code.indexOf('*/', i + 2);
      if (close === -1) break;
      scanCBlockComment(code, i, close + 2, units);
      i = close + 2;
      continue;
    }
    if (code[i] === '"') {
      const close = findQuotedEnd(code, i + 1, '"');
      if (close === -1) break;
      let j = close + 1;
      while (j < code.length && /\s/.test(code[j])) j += 1;
      if (code[j] !== ':') {
        pushUnit(units, code, { kind: 'string', start: i + 1, end: close });
      }
      i = close + 1;
      continue;
    }
    i += 1;
  }
}

function scanIni(code, units) {
  const lines = code.split('\n');
  let offset = 0;
  for (const line of lines) {
    const lineStart = offset;
    offset += line.length + 1;
    let commentStart = -1;
    for (let i = 0; i < line.length; i += 1) {
      if ((line[i] === '#' || line[i] === ';') && (i === 0 || /\s/.test(line[i - 1]))) {
        commentStart = i;
        break;
      }
    }
    if (commentStart >= 0) {
      let start = lineStart + commentStart + 1;
      if (code[start] === ' ') start += 1;
      pushUnit(units, code, { kind: 'comment', start, end: lineStart + line.length });
    }
    const content = commentStart >= 0 ? line.slice(0, commentStart) : line;
    const eq = content.indexOf('=');
    if (eq === -1) continue;
    const value = content.slice(eq + 1);
    const trimmed = value.trim();
    if (!trimmed) continue;
    const valueStart = lineStart + eq + 1 + (value.length - value.trimStart().length);
    if (trimmed.startsWith('"') || trimmed.startsWith("'")) {
      scanQuotedStringAt(code, valueStart, trimmed[0], units);
    } else if (hasCJK(trimmed)) {
      pushUnit(units, code, { kind: 'text', start: valueStart, end: valueStart + trimmed.length });
    }
  }
}

function scanMarkup(code, units) {
  const addText = (from) => {
    const nextTag = code.indexOf('<', from);
    const end = nextTag === -1 ? code.length : nextTag;
    const text = code.slice(from, end);
    const trimmed = text.trim();
    if (trimmed) {
      const start = from + (text.length - text.trimStart().length);
      pushUnit(units, code, {
        kind: 'text',
        start,
        end: start + trimmed.length,
        multiline: trimmed.includes('\n'),
      });
    }
    return end;
  };

  let i = 0;
  while (i < code.length) {
    if (code.startsWith('<!--', i)) {
      const close = code.indexOf('-->', i + 4);
      if (close === -1) break;
      pushUnit(units, code, { kind: 'comment', start: i + 4, end: close, multiline: true });
      i = addText(close + 3);
      continue;
    }
    if (code[i] === '<') {
      let j = i + 1;
      let quote = null;
      while (j < code.length) {
        const ch = code[j];
        if (quote) {
          if (ch === '\\') j += 1;
          else if (ch === quote) quote = null;
        } else if (ch === '"' || ch === "'") {
          quote = ch;
        } else if (ch === '>') {
          break;
        }
        j += 1;
      }
      const tag = code.slice(i, j + 1);
      if (!/^<\/?(?:script|style)\b/i.test(tag)) {
        const attr = /\b(alt|title|aria-label)\s*=\s*("([^"]*)"|'([^']*)')/gi;
        let match;
        while ((match = attr.exec(tag))) {
          const value = match[3] ?? match[4] ?? '';
          if (!value.trim()) continue;
          const quoted = match[2];
          const start = i + match.index + match[0].indexOf(quoted) + 1;
          pushUnit(units, code, { kind: 'string', start, end: start + value.length });
        }
      }
      i = addText(j + 1);
      continue;
    }
    i = addText(i);
  }
}

function addMermaidUnit(units, code, start, end, options = {}) {
  if (start < 0 || end <= start) return;
  if (units.some((u) => start < u.end && end > u.start)) return;
  pushUnit(units, code, {
    kind: 'label',
    start,
    end,
    multiline: code.slice(start, end).includes('\n'),
    ...options,
  });
}

function scanMermaid(code, units) {
  const lines = code.split('\n');
  let offset = 0;
  for (const line of lines) {
    const lineStart = offset;
    offset += line.length + 1;

    if (/^\s*%%/.test(line)) {
      let start = lineStart + line.indexOf('%%') + 2;
      if (code[start] === ' ') start += 1;
      pushUnit(units, code, { kind: 'comment', start, end: lineStart + line.length });
      continue;
    }
    if (/^\s*(classDef|style|linkStyle|click|direction)\b/.test(line)) continue;

    let labelLine = line;
    const arrow = line.search(/(?:-->>|->>|->)/);
    let messageColon = -1;
    if (arrow >= 0) messageColon = line.indexOf(':', arrow);
    if (messageColon === -1) {
      const note = /^\s*note\s+(?:left|right|over)\b[^:]*:/i.exec(line);
      if (note) messageColon = note.index + note[0].lastIndexOf(':');
    }
    if (messageColon >= 0) {
      const message = line.slice(messageColon + 1);
      const trimmed = message.trim();
      if (trimmed) {
        const start = lineStart + messageColon + 1 + (message.length - message.trimStart().length);
        addMermaidUnit(units, code, start, start + trimmed.length, { syntaxSensitive: true });
      }
      labelLine = line.slice(0, messageColon);
    }

    const quoted = /"(?:\\.|[^"\\])*"/g;
    let match;
    while ((match = quoted.exec(labelLine))) {
      addMermaidUnit(units, code, lineStart + match.index + 1, lineStart + match.index + match[0].length - 1);
    }

    const brackets = /([\[\(\{])([^"\]\)\}]*)([\]\)\}])/g;
    while ((match = brackets.exec(labelLine))) {
      addMermaidUnit(units, code, lineStart + match.index + 1, lineStart + match.index + match[0].length - 1);
    }

    const edge = /\|([^|]*)\|/g;
    while ((match = edge.exec(labelLine))) {
      addMermaidUnit(units, code, lineStart + match.index + 1, lineStart + match.index + match[0].length - 1);
    }

    const blockLabel = /^\s*(?:loop|alt|opt|par|critical|break|rect)\s+([^\n]+)$/.exec(labelLine);
    if (blockLabel) {
      const title = blockLabel[1].trim();
      if (title) {
        const start = lineStart + labelLine.indexOf(title);
        addMermaidUnit(units, code, start, start + title.length);
      }
    }

    const subgraph = /^\s*subgraph\s+([^\n]+)$/.exec(labelLine);
    if (subgraph && !/[\[\]"]/.test(subgraph[1])) {
      const title = subgraph[1].trim();
      if (title) {
        const start = lineStart + labelLine.indexOf(title);
        addMermaidUnit(units, code, start, start + title.length);
      }
    }
  }
}

function scanPlain(code, units) {
  const lines = code.split('\n');
  let offset = 0;
  for (const line of lines) {
    const lineStart = offset;
    offset += line.length + 1;

    let commentStart = -1;
    for (let i = 0; i < line.length; i += 1) {
      const isHash = line[i] === '#' && (i === 0 || /\s/.test(line[i - 1]));
      const isSlash = line[i] === '/' && line[i + 1] === '/' && (i === 0 || /\s/.test(line[i - 1]));
      if (isHash || isSlash) {
        commentStart = i;
        break;
      }
    }
    if (commentStart >= 0) {
      const markerLength = line.slice(commentStart, commentStart + 2) === '//' ? 2 : 1;
      let start = lineStart + commentStart + markerLength;
      if (code[start] === ' ') start += 1;
      pushUnit(units, code, { kind: 'comment', start, end: lineStart + line.length });
      const before = line.slice(0, commentStart);
      if (before.trim()) {
        const trimmed = before.trim();
        const startBefore = lineStart + (before.length - before.trimStart().length);
        pushUnit(units, code, { kind: 'text', start: startBefore, end: startBefore + trimmed.length });
      }
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed) continue;
    const start = lineStart + (line.length - line.trimStart().length);
    pushUnit(units, code, {
      kind: 'text',
      start,
      end: start + trimmed.length,
      multiline: false,
    });
  }
}

function unitsFor(code, family) {
  const units = [];
  if (family === 'clike') scanCLike(code, 'clike', units);
  else if (family === 'javascript') scanCLike(code, 'javascript', units);
  else if (family === 'python') scanPython(code, units);
  else if (family === 'shell') scanShell(code, units);
  else if (family === 'sql') scanSql(code, units);
  else if (family === 'yaml') scanYaml(code, units);
  else if (family === 'json') scanJson(code, units);
  else if (family === 'ini') scanIni(code, units);
  else if (family === 'markup') scanMarkup(code, units);
  else if (family === 'mermaid') scanMermaid(code, units);
  else if (family === 'plain') scanPlain(code, units);
  else if (family === 'dockerfile') scanShell(code, units);
  units.sort((a, b) => a.start - b.start);
  return units;
}

export function extractUnits(lang, code) {
  const family = normalizeLanguage(lang);
  if (!family) return { family: null, units: [] };
  return { family, units: unitsFor(code, family) };
}


/** 替换 fenced code block 内容，保留 blockquote 的 "> " 前缀 */
export function replaceCodeFenceBody(raw, code, prefix = '') {
  const match = /^([ \t]*(?:>[ \t]*)*```[^\n]*\n)([\s\S]*?)(\n[ \t]*(?:>[ \t]*)*```[ \t]*)$/.exec(raw);
  if (!match) return null;
  const bodyLines = match[2].split('\n');
  let linePrefix = /^[ \t>]*$/.test(prefix) ? prefix : '';
  if (!linePrefix) {
    linePrefix = match[1].match(/^([ \t]*(?:>[ \t]*)+)```/)?.[1] ?? '';
  }
  if (!linePrefix) {
    const first = bodyLines.find((line) => line.trim());
    if (first?.startsWith('>')) linePrefix = first.match(/^([ \t]*(?:>[ \t]*)+)/)?.[1] ?? '';
  }
  const lines = bodyLines.map((line) => (linePrefix && line.startsWith(linePrefix) ? line.slice(linePrefix.length) : line));
  if (lines.join('\n').trim() && !code.trim()) return null;
  const nextLines = code.split('\n').map((line) => `${linePrefix}${line}`);
  return `${match[1]}${nextLines.join('\n')}${match[3]}`;
}

export function codeSkeleton(lang, code) {
  const { family, units } = extractUnits(lang, code);
  if (!family) return code;
  let out = '';
  let pos = 0;
  for (const unit of units) {
    out += code.slice(pos, unit.start);
    out += `\u0000${unit.kind}\u0000`;
    pos = unit.end;
  }
  return out + code.slice(pos);
}

function looksHumanString(text) {
  const trimmed = text.trim();
  if (!trimmed || !hasCJK(trimmed)) return false;
  if (URL_OR_PATH.test(trimmed)) return false;
  if (PLACEHOLDER.test(trimmed)) return false;
  if (/^[\w./:\\-]+$/.test(trimmed)) return false;
  return true;
}

export function shouldTranslateUnit(unit, family, mode) {
  if (!hasCJK(unit.text) || unit.skip) return false;
  if (mode === 'none') return false;
  if (mode === 'comments') return unit.kind === 'comment';
  if (unit.kind === 'comment') return true;
  if (unit.kind === 'identifier') return family === 'sql' && mode === 'all';
  if (unit.kind === 'label' || unit.kind === 'text') {
    if (family === 'sql' && mode !== 'all') return false;
    return true;
  }
  if (unit.kind === 'string') {
    if (family === 'sql' && mode !== 'all') return false;
    return looksHumanString(unit.text);
  }
  return false;
}

export function applyUnits(code, units, translations) {
  const byId = translations instanceof Map ? translations : new Map(translations.map((text, i) => [i, text]));
  let out = code;
  const ordered = units
    .map((unit, index) => ({ unit, index }))
    .sort((a, b) => b.unit.start - a.unit.start);
  for (const { unit, index } of ordered) {
    const text = byId.get(index);
    if (text === undefined) continue;
    if (!unit.multiline && /\n/.test(text)) {
      throw new Error(`单元 ${index} 是单行内容，译文不能包含换行`);
    }
    out = out.slice(0, unit.start) + text + out.slice(unit.end);
  }
  return out;
}

function structuralChars(text) {
  return (text.match(/["'\[\]{}()|:]/g) ?? []).join('');
}

export function validateCodeBlock(lang, source, translated) {
  const family = normalizeLanguage(lang);
  if (!family) {
    if (source !== translated) return { ok: false, reason: '未知语言的代码块被修改' };
    return { ok: true };
  }
  if (family === 'plain') {
    if (source.split('\n').length !== translated.split('\n').length) {
      return { ok: false, reason: '纯文本代码块行数变化' };
    }
  }
  const before = extractUnits(lang, source);
  const after = extractUnits(lang, translated);
  if (before.units.length !== after.units.length) {
    return { ok: false, reason: `可译单元数量 ${before.units.length} vs ${after.units.length}` };
  }
  for (let i = 0; i < before.units.length; i += 1) {
    if (before.units[i].kind !== after.units[i].kind) {
      return { ok: false, reason: `第 ${i + 1} 个可译单元类型变化` };
    }
    if (!before.units[i].multiline && after.units[i].text.includes('\n')) {
      return { ok: false, reason: `第 ${i + 1} 个单行单元出现换行` };
    }
    if (before.units[i].syntaxSensitive && structuralChars(before.units[i].text) !== structuralChars(after.units[i].text)) {
      return { ok: false, reason: `图示标签第 ${i + 1} 个单元的引号/括号/冒号结构变化` };
    }
  }
  if (codeSkeleton(lang, source) !== codeSkeleton(lang, translated)) {
    return { ok: false, reason: '代码骨架与原文不一致' };
  }
  return { ok: true };
}

export function codeBlockStats(lang, code, mode = 'human') {
  const { family, units } = extractUnits(lang, code);
  const translatable = units.filter((unit) => shouldTranslateUnit(unit, family, mode));
  return {
    family,
    units: units.length,
    translatable: translatable.length,
    comments: translatable.filter((u) => u.kind === 'comment').length,
    strings: translatable.filter((u) => u.kind === 'string').length,
    labels: translatable.filter((u) => u.kind === 'label').length,
    text: translatable.filter((u) => u.kind === 'text').length,
  };
}
