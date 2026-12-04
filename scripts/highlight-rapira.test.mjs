import test from 'node:test';
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { highlightDocument, readDocument } from './highlight-rapira.mjs';

const code = (language, source, id = '') => ({ t: 'CodeBlock', c: [[id, [language], []], source] });
const document = blocks => ({ 'pandoc-api-version': [1, 23, 1], meta: {}, blocks });

test('both comparison columns use the same grammar inside nested Divs', async () => {
  const input = document([{ t: 'Div', c: [['', ['code-pair'], []], [
    code('rapira', 'функ пример()\n    возврат "<текст>"', 'modern'),
    code('rapira', 'ПРОЦ ПРИМЕР;\nКНЦ;'),
  ]] }]);
  const result = await highlightDocument(input);
  const [modern, historical] = result.blocks[0].c[1];
  assert.equal(modern.t, 'RawBlock');
  assert.equal(historical.t, 'RawBlock');
  assert.match(modern.c[1], /class="shiki/);
  assert.match(historical.c[1], /class="shiki/);
  assert.match(modern.c[1], /<span[^>]+style="color:/);
  assert.match(modern.c[1], /id="modern"/);
  assert.doesNotMatch(modern.c[1], /<текст>/);
  assert.match(modern.c[1], /(?:&lt;|&#x3C;)текст/);
});

test('other languages remain available for Pandoc highlighting', async () => {
  const input = document([code('rust', 'fn main() {}'), code('text', 'да')]);
  assert.deepEqual(await highlightDocument(input), input);
});

test('non-HTML outputs preserve code blocks', async () => {
  const input = document([code('rapira', 'вывод: 1')]);
  assert.deepEqual(await highlightDocument(input, 'latex'), input);
});


test('stdin reader preserves Cyrillic across a split UTF-8 character', async () => {
  const expected = document([code('rapira', 'вывод: "кириллица"')]);
  const bytes = Buffer.from(JSON.stringify(expected));
  const boundary = bytes.indexOf(Buffer.from('кириллица')) + 1;
  const stream = new PassThrough();
  const reading = readDocument(stream);
  stream.write(bytes.subarray(0, boundary));
  await nextTurn();
  stream.end(bytes.subarray(boundary));
  assert.deepEqual(await reading, expected);
});
