#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { createHighlighter } from 'shiki';

const grammar = JSON.parse(await readFile(new URL('../syntaxes/rapira.tmLanguage.json', import.meta.url), 'utf8'));
let highlighter;

// Only Rapira blocks use TextMate; Pandoc keeps highlighting other languages.
export async function highlightDocument(document, format = 'html') {
  if (!format.startsWith('html')) return document;
  async function visit(node) {
    if (Array.isArray(node)) return Promise.all(node.map(visit));
    if (!node || typeof node !== 'object') return node;
    if (node.t === 'CodeBlock') {
      const [[identifier, classes], source] = node.c;
      if (classes.some(name => ['rapira', 'рапира'].includes(name.toLowerCase()))) {
        highlighter ??= createHighlighter({ langs: [grammar], themes: ['github-dark'] });
        const renderer = await highlighter;
        let html = renderer.codeToHtml(source, { lang: grammar.name, theme: 'github-dark' });
        if (identifier) {
          const escaped = identifier.replace(/[&"<>]/g, c => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' })[c]);
          html = `<div id="${escaped}">${html}</div>`;
        }
        return { t: 'RawBlock', c: ['html', html] };
      }
    }
    const entries = await Promise.all(Object.entries(node).map(async ([key, value]) => [key, await visit(value)]));
    return Object.fromEntries(entries);
  }
  return visit(document);
}

export async function readDocument(stream) {
  // Decode across pipe chunks: a UTF-8 character can span two buffers.
  stream.setEncoding('utf8');
  let input = '';
  for await (const chunk of stream) input += chunk;
  return JSON.parse(input);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const document = await readDocument(process.stdin);
    process.stdout.write(JSON.stringify(await highlightDocument(document, process.argv[2] ?? 'html')));
  } catch (error) {
    console.error(`Rapira highlighting failed: ${error.message}`);
    process.exitCode = 1;
  }
}
