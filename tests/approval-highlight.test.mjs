import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../approval.html', import.meta.url), 'utf8');

test('approval decision dropdown is highlighted instead of priority', () => {
  assert.match(html, /id="decision" class="control decision-control"/);
  assert.match(html, /\.decision-control\{border-color:var\(--gold\);background:color-mix/);
  assert.match(html, /id="approvalPriority" class="control"/);
  assert.doesNotMatch(html, /id="approvalPriority" class="control severity-control"/);
  assert.doesNotMatch(html, /paintPriority/);
});

test('approval decision controls use readable type and touch-friendly sizing', () => {
  assert.match(html, /\.form h3\{[^}]*font-size:16px/);
  assert.match(html, /\.form label\{[^}]*font-size:12px[^}]*font-weight:700/);
  assert.match(html, /\.form \.control\{[^}]*min-height:42px[^}]*font-size:14px[^}]*line-height:1\.45/);
  assert.match(html, /\.form textarea\.control\{[^}]*min-height:132px/);
  assert.match(html, /\.message\{[^}]*font-size:13px[^}]*line-height:1\.45/);
});
