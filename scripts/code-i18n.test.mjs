import assert from 'node:assert/strict';
import test from 'node:test';

import {
  applyUnits,
  codeSkeleton,
  codeBlockStats,
  extractUnits,
  normalizeLanguage,
  replaceCodeFenceBody,
  shouldTranslateUnit,
  validateCodeBlock,
} from './lib/code-i18n.mjs';

function unitsFor(lang, code, mode = 'human') {
  const { family, units } = extractUnits(lang, code);
  return { family, units, translatable: units.filter((u) => shouldTranslateUnit(u, family, mode)) };
}

function translate(lang, code, replacements) {
  const { units } = extractUnits(lang, code);
  return applyUnits(code, units, new Map(Object.entries(replacements).map(([k, v]) => [Number(k), v])));
}

function translateTexts(lang, code, replacements) {
  const { units } = extractUnits(lang, code);
  const map = new Map();
  for (const [source, target] of Object.entries(replacements)) {
    const index = units.findIndex((unit) => unit.text === source);
    assert.notEqual(index, -1, `找不到单元：${source}`);
    map.set(index, target);
  }
  return applyUnits(code, units, map);
}

test('language normalization', () => {
  assert.equal(normalizeLanguage('Java'), 'clike');
  assert.equal(normalizeLanguage('kotiln'), 'clike');
  assert.equal(normalizeLanguage('JavaScript'), 'javascript');
  assert.equal(normalizeLanguage('yml'), 'yaml');
  assert.equal(normalizeLanguage('plain'), 'plain');
  assert.equal(normalizeLanguage('brainfuck'), null);
});

test('java: line comments, strings and javadoc', () => {
  const code = `public class Foo {
  // 创建实例
  String msg = "用户不存在";
  /**
   * 查询用户
   */
  void find() {}
}`;
  const { units, translatable } = unitsFor('java', code);
  assert.equal(units.length, 3);
  assert.deepEqual(units.map((u) => u.kind), ['comment', 'string', 'comment']);
  assert.deepEqual(translatable.map((u) => u.text), ['创建实例', '用户不存在', '查询用户']);

  const out = translate('java', code, { 0: 'Create instance', 1: 'User not found', 2: 'Find user' });
  assert.ok(out.includes('// Create instance'));
  assert.ok(out.includes('"User not found"'));
  assert.ok(out.includes(' * Find user'));
  assert.equal(validateCodeBlock('java', code, out).ok, true);
});

test('java: code tokens outside units stay untouched', () => {
  const code = `class A {\n  // 中文\n  int x = 1;\n}`;
  const out = translate('java', code, { 0: 'English' });
  assert.equal(out, `class A {\n  // English\n  int x = 1;\n}`);
  assert.equal(validateCodeBlock('java', code, out).ok, true);
  assert.equal(validateCodeBlock('java', code, out.replace('x = 1', 'x = 2')).ok, false);
});

test('python: comments and docstrings', () => {
  const code = `# 创建 Server 实例\ndef f():\n    """获取天气"""\n    return "中文"`;
  const { units } = unitsFor('python', code);
  assert.deepEqual(units.map((u) => u.kind), ['comment', 'string', 'string']);
  const out = translate('python', code, { 0: 'Create server instance', 1: 'Get weather', 2: 'Chinese' });
  assert.ok(out.includes('# Create server instance'));
  assert.ok(out.includes('"""Get weather"""'));
  assert.equal(validateCodeBlock('python', code, out).ok, true);

  const fstring = 'return f"{city} 今天晴天，温度 25°C"';
  const f = unitsFor('python', fstring);
  assert.equal(f.translatable.length, 1);
  const fOut = translate('python', fstring, { 0: '{city} sunny today, 25°C' });
  assert.equal(fOut, 'return f"{city} sunny today, 25°C"');
  assert.equal(validateCodeBlock('python', fstring, fOut).ok, true);
});

test('sql: comments translate, data strings only in all mode', () => {
  const code = `-- 查询用户\nSELECT * FROM t WHERE name = '张三' AND note = '--不是注释';`;
  const human = unitsFor('sql', code, 'human');
  assert.deepEqual(human.translatable.map((u) => u.text), ['查询用户']);
  const all = unitsFor('sql', code, 'all');
  assert.equal(all.translatable.length, 3);

  const out = translateTexts('sql', code, { 查询用户: 'Query users' });
  assert.ok(out.includes('-- Query users'));
  assert.ok(out.includes("'张三'"));
  assert.equal(validateCodeBlock('sql', code, out).ok, true);

  const outAll = translateTexts('sql', code, {
    查询用户: 'Query users',
    张三: 'Zhang San',
    '--不是注释': 'not a comment',
  });
  assert.ok(outAll.includes("'Zhang San'"));
  assert.equal(validateCodeBlock('sql', code, outAll).ok, true);

  const identifier = 'CREATE DATABASE 数据库名;';
  const identifierOut = translateTexts('sql', identifier, { 数据库名: 'database_name' });
  assert.ok(identifierOut.includes('CREATE DATABASE database_name;'));
  assert.equal(validateCodeBlock('sql', identifier, identifierOut).ok, true);

  const quoted = 'update user set name = "李四" where id = 1;';
  const quotedUnits = unitsFor('sql', quoted, 'all');
  assert.equal(quotedUnits.translatable.length, 1);
  const quotedOut = translateTexts('sql', quoted, { 李四: 'Li Si' });
  assert.ok(quotedOut.includes('"Li Si"'));
  assert.equal(validateCodeBlock('sql', quoted, quotedOut).ok, true);

  const hashComment = '# 隐式内连接\nselect * from a, b;';
  const hashUnits = unitsFor('sql', hashComment);
  assert.equal(hashUnits.translatable.length, 1);
  const hashOut = translateTexts('sql', hashComment, { 隐式内连接: 'Implicit inner join' });
  assert.ok(hashOut.includes('# Implicit inner join'));
  assert.equal(validateCodeBlock('sql', hashComment, hashOut).ok, true);
});

test('bash: shebang is not a comment, quotes are units', () => {
  const code = `#!/bin/bash\n# 安装依赖\nclaude -p "解释这段代码"`;
  const { units, translatable } = unitsFor('bash', code);
  assert.deepEqual(translatable.map((u) => u.kind), ['comment', 'string']);
  assert.ok(!translatable.some((u) => u.text.includes('/bin/bash')));
  const out = translateTexts('bash', code, {
    安装依赖: 'Install dependencies',
    解释这段代码: 'Explain this code',
  });
  assert.ok(out.startsWith('#!/bin/bash'));
  assert.ok(out.includes('# Install dependencies'));
  assert.equal(validateCodeBlock('bash', code, out).ok, true);
});

test('yaml: keys stay, values and comments translate', () => {
  const code = `description: 代码审查 Agent\n# 注释\nreason: "含 # 的值"`;
  const { units } = unitsFor('yaml', code);
  assert.deepEqual(units.map((u) => u.kind), ['text', 'comment', 'string']);
  assert.ok(!units.some((u) => u.text.startsWith('description:')));
  const out = translate('yaml', code, { 0: 'Code review agent', 1: 'Comment', 2: 'Value with #' });
  assert.ok(out.includes('description: Code review agent'));
  assert.ok(out.includes('# Comment'));
  assert.equal(validateCodeBlock('yaml', code, out).ok, true);

  const doc = '---\nname: reviewer\n---\n你是一个代码审查专家。';
  const docUnits = unitsFor('yaml', doc);
  assert.equal(docUnits.translatable.length, 1);
  const docOut = translate('yaml', doc, { 0: 'You are a code review expert.' });
  assert.ok(docOut.includes('You are a code review expert.'));
  assert.equal(validateCodeBlock('yaml', doc, docOut).ok, true);
});

test('json: keys stay, values translate', () => {
  const code = `{\n  "name": "中文值",\n  "text": "文件内容..."\n}`;
  const { units } = unitsFor('json', code);
  assert.deepEqual(units.map((u) => u.text), ['中文值', '文件内容...']);
  const out = translate('json', code, { 0: 'Chinese value', 1: 'File contents...' });
  assert.ok(out.includes('"name": "Chinese value"'));
  assert.equal(validateCodeBlock('json', code, out).ok, true);
});

test('markup: comments, text and alt attributes', () => {
  const code = `<p alt="中文说明">正文 <!-- 注释 --> 结束</p>`;
  const { units } = unitsFor('xml', code);
  assert.ok(units.some((u) => u.text.includes('中文说明')));
  assert.ok(units.some((u) => u.text.includes('正文')));
  assert.ok(units.some((u) => u.text.includes('注释')));
  const out = translate('xml', code, { 0: 'Chinese description', 1: 'Body', 2: 'Comment', 3: 'End' });
  assert.equal(validateCodeBlock('xml', code, out).ok, true);
});

test('mermaid: labels translate, node ids and arrows stay', () => {
  const code = `flowchart TB\n  A["Sampling\\n请求 LLM 推理"] --> B{Tools 工具}\n  U->>H: 提问: "分析仓库"`;
  const { units } = unitsFor('mermaid', code);
  assert.ok(units.length >= 3);
  const out = translate('mermaid', code, {
    0: 'Sampling\\nLLM reasoning',
    1: 'Tools',
    2: 'Ask: "Analyze repo"',
  });
  assert.ok(out.includes('A["Sampling\\nLLM reasoning"]'));
  assert.ok(out.includes('B{Tools}'));
  assert.ok(out.includes('-->'));
  assert.equal(validateCodeBlock('mermaid', code, out).ok, true);

  const sub = `flowchart TB\n  subgraph 中文分组\n    A --> B\n  end`;
  const subUnits = unitsFor('mermaid', sub);
  const subOut = translate('mermaid', sub, { 0: 'English group' });
  assert.ok(subOut.includes('subgraph English group'));
  assert.equal(validateCodeBlock('mermaid', sub, subOut).ok, true);
  assert.equal(subUnits.translatable.length, 1);

  const loop = 'flowchart TB\n    loop 每隔 N 秒\n      A --> B\n    end';
  const loopUnits = unitsFor('mermaid', loop);
  assert.equal(loopUnits.translatable.length, 1);
  const loopOut = translate('mermaid', loop, { 0: 'every N seconds' });
  assert.ok(loopOut.includes('loop every N seconds'));
  assert.equal(validateCodeBlock('mermaid', loop, loopOut).ok, true);

  const seq = 'A->>B: 提问: "中文"';
  const seqOut = translate('mermaid', seq, { 0: 'Ask' });
  assert.equal(validateCodeBlock('mermaid', seq, seqOut).ok, false);
});

test('plain text: line structure preserved', () => {
  const code = `Claude Code 命令\n├── CLI 命令（终端中使用）\n└── 斜杠命令`;
  const { units } = unitsFor('text', code);
  assert.equal(units.length, 3);
  const out = translate('text', code, {
    0: 'Claude Code commands',
    1: '├── CLI commands (used in terminal)',
    2: '└── Slash commands',
  });
  assert.equal(validateCodeBlock('text', code, out).ok, true);
  assert.equal(validateCodeBlock('text', code, `${out}\nextra line`).ok, false);
});

test('unknown language requires exact code', () => {
  assert.equal(validateCodeBlock('brainfuck', '中文', 'English').ok, false);
  assert.equal(validateCodeBlock('brainfuck', 'code', 'code').ok, true);
});

test('skeleton ignores unit text but keeps code', () => {
  const a = `class A { // 中文\n  int x = 1;\n}`;
  const b = `class A { // English\n  int x = 1;\n}`;
  assert.equal(codeSkeleton('java', a), codeSkeleton('java', b));
  assert.notEqual(codeSkeleton('java', a), codeSkeleton('java', b.replace('x = 1', 'x = 2')));
});

test('stats count comments, strings, labels and text', () => {
  const stats = codeBlockStats('java', `// 中文\nString s = "字符串";`, 'human');
  assert.equal(stats.translatable, 2);
  assert.equal(stats.comments, 1);
  assert.equal(stats.strings, 1);
});

test('comments mode skips strings and labels', () => {
  const code = `// 中文注释\nString s = "中文字符串";`;
  const comments = unitsFor('java', code, 'comments');
  assert.deepEqual(comments.translatable.map((u) => u.kind), ['comment']);
  const mermaid = 'flowchart TB\n  A["中文标签"]';
  const labels = unitsFor('mermaid', mermaid, 'comments');
  assert.equal(labels.translatable.length, 0);
});

test('fence replacement preserves ordinary and blockquote fences', () => {
  const normal = '```java\n// 中文\nint x = 1;\n```';
  assert.equal(
    replaceCodeFenceBody(normal, '// English\nint x = 1;'),
    '```java\n// English\nint x = 1;\n```',
  );
  const quoted = '> ```json\n> {\n>   "name": "中文"\n> }\n> ```';
  assert.equal(
    replaceCodeFenceBody(quoted, '{\n  "name": "English"\n}', '> '),
    '> ```json\n> {\n>   "name": "English"\n> }\n> ```',
  );
  const listed = '```text\n  a\n  b\n  ```';
  assert.equal(
    replaceCodeFenceBody(listed, 'c\n  d', '  '),
    '```text\n  c\n    d\n  ```',
  );
  assert.equal(replaceCodeFenceBody('not a fence', 'x'), null);
});
