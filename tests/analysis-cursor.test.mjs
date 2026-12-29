import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('measurement tool is inactive when the app loads', () => {
  assert.match(html, /mapComponent\('arcgis-distance-measurement-2d',view\)/);
  assert.match(html, /mapComponent\('arcgis-area-measurement-2d',view\)/);
  assert.match(html, /let activeTool=null;/);
});

test('map tools use components instead of deprecated widgets', () => {
  assert.doesNotMatch(html, /@arcgis\/core\/widgets\//);
  assert.doesNotMatch(html, /https:\/\/js\.arcgis\.com\/5\.0\/@arcgis\/core/);
  for (const tag of ['arcgis-home', 'arcgis-search', 'arcgis-layer-list', 'arcgis-basemap-gallery', 'arcgis-bookmarks', 'arcgis-expand'])
    assert.ok(html.includes(`mapComponent('${tag}'`), tag);
});

test('closing web map analysis restores the standard arrow cursor', () => {
  assert.match(html, /reactiveUtils\.watch\(\(\)=>webMapAnalysisExpand\.expanded,expanded=>\{if\(!expanded\)/);
  assert.match(html, /view\.container\.style\.cursor='default'/);
  assert.match(html, /surface\.style\.cursor='default'/);
});
