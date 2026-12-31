/**
 * 文档图渲染小工具：同一份结构定义同时生成 draw.io 源（.drawio）与内联 SVG（.svg）。
 *
 * 约定（见 docs/RFM.md「图」）：
 * - SVG 根元素带 viewBox、aria-hidden="true"、focusable="false"、class="rfm-diagram"；
 *   颜色输出带浅色 fallback 的 CSS 变量（--rd-diag-*，定义在 rfm-docs.css），
 *   内联到文档后随 html.is-dark-mode 自动切换；draw.io 源仍写具体浅色值。
 *   字体为站点字体栈；纯 SVG 元素（无 foreignObject），不依赖外部样式。
 * - 箭头用显式多边形绘制，不定义 marker / id，正文多处内联与灯箱副本都不会撞 id。
 * - 文字规格：{ zh, en } 或字符串；中英各生成一份文件，布局共用。
 */

export const FONT =
  "'Geist','Segoe UI','Microsoft YaHei UI','Microsoft YaHei','PingFang SC',sans-serif";

export const INK = '#1b1f24';
export const MUTED = '#5a626e';
export const EDGE = '#8a94a6';
export const EDGE_LABEL = '#3a4350';

export const KINDS = {
  blue: { fill: '#eef4ff', stroke: '#9db8f2' },
  purple: { fill: '#f3eeff', stroke: '#b9a6f0' },
  grey: { fill: '#f2f4f7', stroke: '#cfd6df' },
  red: { fill: '#fdecec', stroke: '#e6a9a9' },
  plain: { fill: '#ffffff', stroke: '#c9d1dc' },
  note: { fill: '#f7f8fa', stroke: '#dfe4ea' },
  container: { fill: '#fbfcfd', stroke: '#d5dae1', header: '#f4f6f9' },
  frame: { fill: '#f8f9fb', stroke: '#e1e6ec' },
};

const diagVar = (name, fallback) => `var(--rd-diag-${name}, ${fallback})`;

const KIND_SVG = {
  blue: { fill: diagVar('blue-fill', KINDS.blue.fill), stroke: diagVar('blue-stroke', KINDS.blue.stroke) },
  purple: { fill: diagVar('purple-fill', KINDS.purple.fill), stroke: diagVar('purple-stroke', KINDS.purple.stroke) },
  grey: { fill: diagVar('grey-fill', KINDS.grey.fill), stroke: diagVar('grey-stroke', KINDS.grey.stroke) },
  red: { fill: diagVar('red-fill', KINDS.red.fill), stroke: diagVar('red-stroke', KINDS.red.stroke) },
  plain: { fill: diagVar('plain-fill', KINDS.plain.fill), stroke: diagVar('plain-stroke', KINDS.plain.stroke) },
  note: { fill: diagVar('note-fill', KINDS.note.fill), stroke: diagVar('note-stroke', KINDS.note.stroke) },
  container: {
    fill: diagVar('container-fill', KINDS.container.fill),
    stroke: diagVar('container-stroke', KINDS.container.stroke),
    header: diagVar('container-header', KINDS.container.header),
  },
  frame: { fill: diagVar('frame-fill', KINDS.frame.fill), stroke: diagVar('frame-stroke', KINDS.frame.stroke) },
};

const PAINT_VARS = new Map(
  [
    [INK, diagVar('ink', INK)],
    [MUTED, diagVar('muted', MUTED)],
    [EDGE, diagVar('edge', EDGE)],
    [EDGE_LABEL, diagVar('edge-label', EDGE_LABEL)],
    ['#c5ccd6', diagVar('lifeline', '#c5ccd6')],
  ].map(([hex, value]) => [hex.toLowerCase(), value])
);

/** 把浅色 hex 换成带 fallback 的暗色主题变量；未登记的色值原样输出 */
function svgPaint(color) {
  if (!color) return color;
  return PAINT_VARS.get(String(color).toLowerCase()) ?? color;
}

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const L = (v, locale) => {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  return v[locale] ?? '';
};

const lines = (v, locale) => {
  const s = L(v, locale);
  return s ? String(s).split('\n') : [];
};

/** 粗略估算文本宽度（px）：CJK / 全角按 1em，拉丁字母按 0.56em，粗体略宽。用于 draw.io 标签框与背景遮罩。 */
export function estWidth(text, size, bold = false) {
  let w = 0;
  for (const ch of String(text)) {
    const code = ch.codePointAt(0);
    if (
      (code >= 0x2e80 && code <= 0xa4cf) ||
      (code >= 0xac00 && code <= 0xd7a3) ||
      (code >= 0xf900 && code <= 0xfaff) ||
      (code >= 0xfe30 && code <= 0xfe6f) ||
      (code >= 0xff00 && code <= 0xff60)
    ) {
      w += size * 1.0;
    } else if (ch === ' ') {
      w += size * 0.26;
    } else if ('iljtfrI.,:;!|\'`·'.includes(ch)) {
      w += size * 0.32;
    } else if ('mwMW@'.includes(ch)) {
      w += size * 0.82;
    } else if (code < 0x80) {
      w += size * 0.56;
    } else {
      w += size * 0.9;
    }
  }
  return w * (bold ? 1.05 : 1);
}

function anchorPoint(node, side, opt = {}) {
  const { x, y, w, h } = node;
  const atY = opt.y ?? (opt.at != null ? y + h * opt.at : y + h / 2);
  const atX = opt.x ?? (opt.at != null ? x + w * opt.at : x + w / 2);
  switch (side) {
    case 'left':
      return [x, atY];
    case 'right':
      return [x + w, atY];
    case 'top':
      return [atX, y];
    case 'bottom':
      return [atX, y + h];
    default:
      throw new Error(`bad side ${side}`);
  }
}

function sideFraction(node, side, opt = {}) {
  const vertical = side === 'left' || side === 'right';
  if (vertical) {
    const yy = opt.y ?? (opt.at != null ? node.y + node.h * opt.at : node.y + node.h / 2);
    return (yy - node.y) / node.h;
  }
  const xx = opt.x ?? (opt.at != null ? node.x + node.w * opt.at : node.x + node.w / 2);
  return (xx - node.x) / node.w;
}

/** 折线路径：拐角用二次曲线倒圆 */
function pathD(pts, r = 8) {
  if (pts.length < 2) return '';
  if (pts.length === 2) return `M ${pts[0][0]} ${pts[0][1]} L ${pts[1][0]} ${pts[1][1]}`;
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1];
    const [cx, cy] = pts[i];
    const [nx, ny] = pts[i + 1];
    const len1 = Math.hypot(cx - px, cy - py);
    const len2 = Math.hypot(nx - cx, ny - cy);
    const rr = Math.min(r, len1 / 2, len2 / 2);
    const a = [cx - ((cx - px) / len1) * rr, cy - ((cy - py) / len1) * rr];
    const b = [cx + ((nx - cx) / len2) * rr, cy + ((ny - cy) / len2) * rr];
    d += ` L ${a[0]} ${a[1]} Q ${cx} ${cy} ${b[0]} ${b[1]}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last[0]} ${last[1]}`;
  return d;
}

function arrowHead(tip, from, len = 9, width = 7.5) {
  const dx = tip[0] - from[0];
  const dy = tip[1] - from[1];
  const d = Math.hypot(dx, dy) || 1;
  const ux = dx / d;
  const uy = dy / d;
  const bx = tip[0] - ux * len;
  const by = tip[1] - uy * len;
  const px = -uy * (width / 2);
  const py = ux * (width / 2);
  return `${tip[0]},${tip[1]} ${bx + px},${by + py} ${bx - px},${by - py}`;
}

/** 计算一条边的折点列表（SVG 坐标） */
export function edgePoints(spec, nodes) {
  const get = (id) => {
    const n = nodes.get(id);
    if (!n) throw new Error(`unknown node ${id}`);
    return n;
  };
  const fOpt = { ...(spec.y != null ? { y: spec.y } : {}), ...(spec.x != null ? { x: spec.x } : {}), ...(spec.fromOpt || {}) };
  const tOpt = { ...(spec.y != null ? { y: spec.y } : {}), ...(spec.x != null ? { x: spec.x } : {}), ...(spec.toOpt || {}) };
  const p0 = spec.fromPoint || anchorPoint(get(spec.from), spec.fromSide, fOpt);
  const p1 = spec.toPoint || anchorPoint(get(spec.to), spec.toSide, tOpt);
  const via = spec.via || [];
  return [p0, ...via, p1];
}

function renderNodeSvg(n, locale) {
  const out = [];
  const kind = n.type === 'container' ? KIND_SVG.container : n.type === 'frame' ? KIND_SVG.frame : n.type === 'note' ? KIND_SVG.note : KIND_SVG[n.kind || 'blue'];
  const rx = n.rx ?? (n.type === 'container' ? 10 : 8);
  if (n.type === 'container') {
    const hh = n.headerH ?? 34;
    const dash = n.dashed ? ' stroke-dasharray="7 5"' : '';
    out.push(
      `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="${rx}" fill="${kind.fill}" stroke="${kind.stroke}" stroke-width="1.2"${dash}/>`
    );
    const r = rx;
    const p = `M ${n.x + r} ${n.y} H ${n.x + n.w - r} Q ${n.x + n.w} ${n.y} ${n.x + n.w} ${n.y + r} V ${n.y + hh} H ${n.x} V ${n.y + r} Q ${n.x} ${n.y} ${n.x + r} ${n.y} Z`;
    out.push(`<path d="${p}" fill="${kind.header}"${dash ? ' stroke="' + kind.stroke + '" stroke-width="1.2"' + dash : ''}/>`);
    out.push(`<line x1="${n.x}" y1="${n.y + hh}" x2="${n.x + n.w}" y2="${n.y + hh}" stroke="${kind.stroke}" stroke-width="1"/>`);
    const ts = n.titleSize ?? 15.5;
    out.push(
      `<text x="${n.x + 12}" y="${n.y + hh / 2 + ts * 0.35}" font-size="${ts}" font-weight="600" fill="${svgPaint(INK)}">${esc(L(n.title, locale))}</text>`
    );
    if (n.headerNote) {
      const ns = n.noteSize ?? 14.5;
      out.push(
        `<text x="${n.x + n.w - 12}" y="${n.y + hh / 2 + ns * 0.35}" font-size="${ns}" font-weight="400" fill="${svgPaint(MUTED)}" text-anchor="end">${esc(L(n.headerNote, locale))}</text>`
      );
    }
    return out.join('');
  }
  if (n.type === 'frame') {
    const dash = n.dashed ? ' stroke-dasharray="7 5"' : '';
    out.push(
      `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="${rx}" fill="${kind.fill}" stroke="${kind.stroke}" stroke-width="1.2"${dash}/>`
    );
    if (n.title) {
      const ts = n.titleSize ?? 14.5;
      const anchor = n.titleAlign === 'middle' ? 'middle' : 'start';
      const tx = n.titleAlign === 'middle' ? n.x + n.w / 2 : n.x + (n.titlePad ?? 12);
      out.push(
        `<text x="${tx}" y="${n.y + (n.titleY ?? 24)}" font-size="${ts}" font-weight="${n.titleWeight ?? 600}" fill="${svgPaint(n.titleFill ?? INK)}" text-anchor="${anchor}">${esc(L(n.title, locale))}</text>`
      );
    }
    return out.join('');
  }
  // box / note
  const dash = n.dashed ? ' stroke-dasharray="7 5"' : '';
  out.push(
    `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="${rx}" fill="${kind.fill}" stroke="${kind.stroke}" stroke-width="1.2"${dash}/>`
  );
  const cx = n.x + n.w / 2;
  const entries = [];
  if (n.title) {
    const ts = n.titleSize ?? 15.5;
    entries.push({ lines: lines(n.title, locale), size: ts, bold: 600, fill: svgPaint(INK), lh: ts * 1.3 });
  }
  if (n.sub) {
    const ss = n.subSize ?? 14.5;
    for (const ln of lines(n.sub, locale)) {
      entries.push({ lines: [ln], size: ss, bold: 400, fill: svgPaint(n.subFill ?? MUTED), lh: ss * 1.32 });
    }
  }
  if (n.type === 'note') {
    // note: 左对齐的多行文字
    const rows = entries;
    const total = rows.reduce((a, e) => a + e.lh, 0);
    let top = n.y + (n.h - total) / 2;
    for (const e of rows) {
      const ln = e.lines[0];
      out.push(
        `<text x="${n.x + 12}" y="${top + e.lh / 2 + e.size * 0.35}" font-size="${e.size}" font-weight="${e.bold}" fill="${e.fill}">${esc(ln)}</text>`
      );
      top += e.lh;
    }
    return out.join('');
  }
  const total = entries.reduce((a, e) => a + e.lh, 0);
  let top = n.y + (n.h - total) / 2;
  const leftAlign = n.align === 'left';
  for (const e of entries) {
    const ln = e.lines[0];
    out.push(
      `<text x="${leftAlign ? n.x + 12 : cx}" y="${top + e.lh / 2 + e.size * 0.35}" font-size="${e.size}" font-weight="${e.bold}" fill="${e.fill}" text-anchor="${leftAlign ? 'start' : 'middle'}">${esc(ln)}</text>`
    );
    top += e.lh;
  }
  return out.join('');
}

function renderEdgeSvg(e, nodes, locale) {
  const out = [];
  const pts = edgePoints(e, nodes);
  const dash =
    e.style === 'dashed'
      ? ' stroke-dasharray="7 5"'
      : e.style === 'dotted'
        ? ' stroke-dasharray="1.5 4.5" stroke-linecap="round"'
        : '';
  const sw = e.strokeWidth ?? (e.style === 'dotted' ? 1.8 : 1.3);
  const color = svgPaint(e.color ?? EDGE);
  out.push(
    `<path d="${pathD(pts, e.radius ?? 8)}" fill="none" stroke="${color}" stroke-width="${sw}"${dash}/>`
  );
  const end = pts[pts.length - 1];
  const prev = pts[pts.length - 2];
  if (e.endArrow !== false) {
    out.push(`<polygon points="${arrowHead(end, prev)}" fill="${color}"/>`);
  }
  if (e.startArrow) {
    out.push(`<polygon points="${arrowHead(pts[0], pts[1])}" fill="${color}"/>`);
  }
  if (e.label) {
    const text = L(e.label, locale);
    if (text) {
      const lx = e.lx;
      const ly = e.ly;
      const size = e.labelSize ?? 14.5;
      const anchor = e.lanchor ?? 'middle';
      const w = estWidth(text, size);
      if (e.lbg) {
        const rx = anchor === 'middle' ? lx - w / 2 : anchor === 'end' ? lx - w : lx;
        out.push(
          `<rect x="${rx - 4}" y="${ly - size + 0.5}" width="${w + 8}" height="${size + 5}" rx="4" fill="${diagVar('label-bg', '#ffffff')}" opacity="0.96"/>`
        );
      }
      out.push(
        `<text x="${lx}" y="${ly}" font-size="${size}" fill="${svgPaint(e.labelFill ?? EDGE_LABEL)}" text-anchor="${anchor}">${esc(text)}</text>`
      );
    }
  }
  return out.join('');
}

function renderTextSvg(t, locale) {
  const text = L(t.text, locale);
  if (!text) return '';
  const size = t.size ?? 15;
  const anchor = t.anchor ?? 'start';
  const out = [];
  if (t.bg) {
    const w = estWidth(text, size, (t.weight ?? 400) >= 600);
    const rx = anchor === 'middle' ? t.x - w / 2 : anchor === 'end' ? t.x - w : t.x;
    out.push(`<rect x="${rx - 4}" y="${t.y - size + 0.5}" width="${w + 8}" height="${size + 5}" rx="4" fill="${diagVar('label-bg', '#ffffff')}" opacity="0.96"/>`);
  }
  out.push(
    `<text x="${t.x}" y="${t.y}" font-size="${size}" font-weight="${t.weight ?? 400}" fill="${svgPaint(t.fill ?? INK)}" text-anchor="${anchor}">${esc(text)}</text>`
  );
  return out.join('');
}

export function renderSvg(spec, locale) {
  const nodes = new Map(spec.nodes.map((n) => [n.id, n]));
  const parts = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" class="rfm-diagram" viewBox="0 0 ${spec.width} ${spec.height}" width="${spec.width}" height="${spec.height}" aria-hidden="true" focusable="false" font-family="${FONT}">`
  );
  parts.push(`<rect x="0" y="0" width="${spec.width}" height="${spec.height}" fill="${diagVar('bg', '#ffffff')}"/>`);
  // 背景层：容器 / 框架
  for (const n of spec.nodes) {
    if (n.type === 'container' || n.type === 'frame') parts.push(renderNodeSvg(n, locale));
  }
  // 独立线条（生命线等）
  for (const e of spec.edges || []) {
    if (e.bareLine) {
      const pts = edgePoints(e, nodes);
      const dash = e.style === 'dashed' ? ' stroke-dasharray="7 5"' : e.style === 'dotted' ? ' stroke-dasharray="1.5 4.5"' : '';
      parts.push(`<line x1="${pts[0][0]}" y1="${pts[0][1]}" x2="${pts[1][0]}" y2="${pts[1][1]}" stroke="${svgPaint(e.color ?? '#c5ccd6')}" stroke-width="${e.strokeWidth ?? 1.2}"${dash}/>`);
    }
  }
  for (const n of spec.nodes) {
    if (n.type !== 'container' && n.type !== 'frame') parts.push(renderNodeSvg(n, locale));
  }
  for (const e of spec.edges || []) {
    if (!e.bareLine) parts.push(renderEdgeSvg(e, nodes, locale));
  }
  for (const t of spec.texts || []) parts.push(renderTextSvg(t, locale));
  parts.push('</svg>');
  return parts.join('\n') + '\n';
}

/* ---------------- draw.io ---------------- */

function htmlValue(n, locale) {
  const parts = [];
  if (n.title) {
    const ts = n.titleSize ?? 15.5;
    parts.push(`<b style="font-size:${ts}px">${esc(L(n.title, locale))}</b>`);
  }
  const subs = lines(n.sub, locale);
  for (const s of subs) {
    const ss = n.subSize ?? 14.5;
    parts.push(`<font style="font-size:${ss}px" color="${n.subFill ?? MUTED}">${esc(s)}</font>`);
  }
  return parts.join('<br>');
}

function drawioGeometry(x, y, w, h) {
  return `<mxGeometry x="${x}" y="${y}" width="${w}" height="${h}" as="geometry"/>`;
}

export function renderDrawio(spec, locale) {
  const nodes = new Map(spec.nodes.map((n) => [n.id, n]));
  const cells = [];
  const cellId = (id) => `d-${id}`;
  let labelSeq = 0;
  for (const n of spec.nodes) {
    const val = htmlValue(n, locale);
    if (n.type === 'container') {
      const kind = KINDS[n.kind || 'blue'];
      const hh = n.headerH ?? 34;
      const ts = n.titleSize ?? 15.5;
      const style = [
        'swimlane',
        'html=1',
        'horizontal=1',
        `startSize=${hh}`,
        'rounded=1',
        'arcSize=6',
        `fillColor=${kind.header}`,
        `swimlaneFillColor=${kind.fill}`,
        `strokeColor=${kind.stroke}`,
        'fontColor=#1B1F24',
        `fontSize=${ts}`,
        'fontStyle=1',
        'align=left',
        'spacingLeft=10',
        n.dashed ? 'dashed=1;dashPattern=7 5' : '',
      ]
        .filter(Boolean)
        .join(';');
      cells.push(
        `<mxCell id="${cellId(n.id)}" value="${esc(val)}" style="${style};" vertex="1" parent="1">${drawioGeometry(n.x, n.y, n.w, n.h)}</mxCell>`
      );
      continue;
    }
    if (n.type === 'frame') {
      const kind = KINDS.frame;
      const style = `rounded=1;arcSize=4;whiteSpace=wrap;html=1;fillColor=${kind.fill};strokeColor=${kind.stroke};${n.dashed ? 'dashed=1;dashPattern=7 5;' : ''}`;
      cells.push(
        `<mxCell id="${cellId(n.id)}" value="" style="${style}" vertex="1" parent="1">${drawioGeometry(n.x, n.y, n.w, n.h)}</mxCell>`
      );
      if (n.title) {
        const ts = n.titleSize ?? 14.5;
        const ly = n.y + (n.titleY ?? 24);
        const lw = Math.max(40, estWidth(L(n.title, locale), ts, true) + 12);
        const lx = n.titleAlign === 'middle' ? n.x + n.w / 2 - lw / 2 : n.x + (n.titlePad ?? 12) - 6;
        cells.push(
          `<mxCell id="${cellId(n.id)}-title" value="${esc(L(n.title, locale))}" style="text;html=1;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=${ts};fontStyle=1;fontColor=#1B1F24;" vertex="1" parent="1">${drawioGeometry(Math.round(lx), Math.round(ly - ts), Math.round(lw), Math.round(ts + 8))}</mxCell>`
        );
      }
      continue;
    }
    const kind = n.type === 'note' ? KINDS.note : KINDS[n.kind || 'blue'];
    const isNote = n.type === 'note';
    const style = [
      'rounded=1',
      'arcSize=12',
      'whiteSpace=wrap',
      'html=1',
      `fillColor=${kind.fill}`,
      `strokeColor=${kind.stroke}`,
      'fontColor=#1B1F24',
      `fontSize=${n.titleSize ?? 15.5}`,
      n.align === 'left' ? 'align=left;spacingLeft=12;' : '',
      n.dashed ? 'dashed=1;dashPattern=7 5' : '',
    ]
      .filter(Boolean)
      .join(';');
    cells.push(
      `<mxCell id="${cellId(n.id)}" value="${esc(val)}" style="${style};" vertex="1" parent="1">${drawioGeometry(n.x, n.y, n.w, n.h)}</mxCell>`
    );
    void isNote;
  }
  for (const e of spec.edges || []) {
    const pts = edgePoints(e, nodes);
    if (e.bareLine) {
      const style = `endArrow=none;startArrow=none;html=1;strokeColor=${e.color ?? '#c5ccd6'};strokeWidth=${e.strokeWidth ?? 1.2};${e.style === 'dashed' ? 'dashed=1;dashPattern=7 5;' : ''}`;
      cells.push(
        `<mxCell id="${cellId(e.id)}" value="" style="${style}" edge="1" parent="1"><mxGeometry relative="1" as="geometry"><mxPoint x="${pts[0][0]}" y="${pts[0][1]}" as="sourcePoint"/><mxPoint x="${pts[1][0]}" y="${pts[1][1]}" as="targetPoint"/></mxGeometry></mxCell>`
      );
      continue;
    }
    if (!e.from || !e.to) {
      const style = [
        e.endArrow === false ? 'endArrow=none' : 'endArrow=block;endFill=1',
        e.startArrow ? 'startArrow=block;startFill=1' : 'startArrow=none',
        'html=1',
        `strokeColor=${e.color ?? EDGE}`,
        `strokeWidth=${e.strokeWidth ?? (e.style === 'dotted' ? 1.8 : 1.3)}`,
        e.style === 'dashed' ? 'dashed=1;dashPattern=7 5' : '',
        e.style === 'dotted' ? 'dashed=1;dashPattern=2 4' : '',
      ]
        .filter(Boolean)
        .join(';');
      cells.push(
        `<mxCell id="${cellId(e.id)}" value="" style="${style};" edge="1" parent="1"><mxGeometry relative="1" as="geometry"><mxPoint x="${pts[0][0]}" y="${pts[0][1]}" as="sourcePoint"/><mxPoint x="${pts[1][0]}" y="${pts[1][1]}" as="targetPoint"/></mxGeometry></mxCell>`
      );
      if (e.label) {
        const text = L(e.label, locale);
        if (text) {
          const size = e.labelSize ?? 14.5;
          const w = estWidth(text, size) + 10;
          const anchor = e.lanchor ?? 'middle';
          const x = anchor === 'middle' ? e.lx - w / 2 : anchor === 'end' ? e.lx - w + 5 : e.lx - 5;
          const y = e.ly - size + 0.5;
          cells.push(
            `<mxCell id="${cellId(e.id)}-label" value="${esc(text)}" style="text;html=1;strokeColor=none;fillColor=none;align=center;verticalAlign=middle;fontSize=${size};fontColor=${e.labelFill ?? EDGE_LABEL};" vertex="1" parent="1">${drawioGeometry(Math.round(x), Math.round(y), Math.round(w), Math.round(size + 6))}</mxCell>`
          );
        }
      }
      continue;
    }
    const f = nodes.get(e.from);
    const t = nodes.get(e.to);
    const style = [
      e.endArrow === false ? 'endArrow=none' : 'endArrow=block;endFill=1',
      e.startArrow ? 'startArrow=block;startFill=1' : 'startArrow=none',
      'html=1',
      'rounded=1',
      `strokeColor=${e.color ?? EDGE}`,
      `strokeWidth=${e.strokeWidth ?? (e.style === 'dotted' ? 1.8 : 1.3)}`,
      e.style === 'dashed' ? 'dashed=1;dashPattern=7 5' : '',
      e.style === 'dotted' ? 'dashed=1;dashPattern=2 4' : '',
      'exitDx=0;exitDy=0;entryDx=0;entryDy=0',
    ]
      .filter(Boolean)
      .join(';');
    const fOpt = { ...(e.y != null ? { y: e.y } : {}), ...(e.x != null ? { x: e.x } : {}), ...(e.fromOpt || {}) };
    const tOpt = { ...(e.y != null ? { y: e.y } : {}), ...(e.x != null ? { x: e.x } : {}), ...(e.toOpt || {}) };
    const fFrac = sideFraction(f, e.fromSide, fOpt);
    const tFrac = sideFraction(t, e.toSide, tOpt);
    const exit = { left: [0, fFrac], right: [1, fFrac], top: [fFrac, 0], bottom: [fFrac, 1] }[e.fromSide];
    const entry = { left: [0, tFrac], right: [1, tFrac], top: [tFrac, 0], bottom: [tFrac, 1] }[e.toSide];
    const via = e.via || [];
    const ptsXml = via.length
      ? `<Array as="points">${via.map(([x, y]) => `<mxPoint x="${x}" y="${y}"/>`).join('')}</Array>`
      : '';
    cells.push(
      `<mxCell id="${cellId(e.id)}" value="" style="${style};exitX=${exit[0]};exitY=${exit[1].toFixed(4)};entryX=${entry[0]};entryY=${entry[1].toFixed(4)};" edge="1" parent="1" source="${cellId(e.from)}" target="${cellId(e.to)}"><mxGeometry relative="1" as="geometry">${ptsXml}</mxGeometry></mxCell>`
    );
    if (e.label) {
      const text = L(e.label, locale);
      if (text) {
        const size = e.labelSize ?? 14.5;
        const w = estWidth(text, size) + 10;
        const anchor = e.lanchor ?? 'middle';
        const x = anchor === 'middle' ? e.lx - w / 2 : anchor === 'end' ? e.lx - w + 5 : e.lx - 5;
        const y = e.ly - size + 0.5;
        cells.push(
          `<mxCell id="${cellId(e.id)}-label" value="${esc(text)}" style="text;html=1;strokeColor=none;fillColor=none;align=center;verticalAlign=middle;fontSize=${size};fontColor=${e.labelFill ?? EDGE_LABEL};" vertex="1" parent="1">${drawioGeometry(Math.round(x), Math.round(y), Math.round(w), Math.round(size + 6))}</mxCell>`
        );
      }
    }
  }
  for (const t of spec.texts || []) {
    const text = L(t.text, locale);
    if (!text) continue;
    const size = t.size ?? 15;
    const w = estWidth(text, size, (t.weight ?? 400) >= 600) + 10;
    const anchor = t.anchor ?? 'start';
    const x = anchor === 'middle' ? t.x - w / 2 : anchor === 'end' ? t.x - w + 5 : t.x - 5;
    const y = t.y - size * 0.98;
    cells.push(
      `<mxCell id="t-${++labelSeq}" value="${esc(text)}" style="text;html=1;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;fontSize=${size};fontStyle=${(t.weight ?? 400) >= 600 ? 1 : 0};fontColor=${t.fill ?? INK};" vertex="1" parent="1">${drawioGeometry(Math.round(x), Math.round(y), Math.round(w), Math.round(size + 6))}</mxCell>`
    );
  }
  return `<mxGraphModel adaptiveColors="auto"><root><mxCell id="0"/><mxCell id="1" parent="0"/>${cells.join('')}</root></mxGraphModel>\n`;
}
