import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const [tour,operations,approval,settings]=await Promise.all([
  readFile(new URL('../guided-tour.mjs',import.meta.url),'utf8'),
  readFile(new URL('../index.html',import.meta.url),'utf8'),
  readFile(new URL('../approval.html',import.meta.url),'utf8'),
  readFile(new URL('../settings.html',import.meta.url),'utf8')
]);
test('Settings Demo & Tour launches the complete cross-page walkthrough without header clutter',()=>{
  for(const page of [operations,approval,settings])assert.doesNotMatch(page,/id="guidedTourBtn"/);
  assert.match(settings,/id="videoTab"[^>]*>Demo &amp; Tour</);
  assert.match(settings,/id="startInteractiveDemo"[^>]*>Start interactive guided demo</);
  assert.match(settings,/location\.href='\.\/index\.html\?tour=1'/);
  assert.match(operations,/createOperationsTour/);
  assert.match(approval,/createApprovalTour/);
  assert.match(settings,/createSettingsTour/);
});
test('guided tour follows the fixed-panel spotlight pattern with global cross-page progress',()=>{
  assert.match(tour,/right:20px;bottom:20px;width:min\(440px/);
  assert.match(tour,/outline:4px solid #fff/);
  assert.match(tour,/Gold and white outline = current control/);
  assert.match(tour,/Guided tour · Step/);
  assert.match(tour,/total:30/);
  assert.match(tour,/data-tour-back/);
  assert.match(tour,/data-tour-next/);
  assert.match(tour,/event\.key==='Escape'/);
  assert.match(tour,/event\.altKey&&event\.key==='ArrowRight'/);
  assert.match(tour,/nextPage:'\.\/approval\.html'/);
  assert.match(tour,/nextPage:'\.\/settings\.html'/);
  assert.match(tour,/previousPage:'\.\/index\.html'/);
  assert.match(tour,/previousPage:'\.\/approval\.html'/);
  assert.match(tour,/title:'Walkthrough complete'/);
});
test('tour card remains interactive above large spotlight targets such as the ticker graph',()=>{
  assert.match(tour,/\.mi-tour-layer\{pointer-events:none/);
  assert.match(tour,/\.mi-tour-shade\{position:fixed;inset:0;z-index:2147483000/);
  assert.match(tour,/\.mi-tour-target\{position:relative!important;z-index:2147483001!important/);
  assert.match(tour,/\.mi-tour-card\{position:fixed;z-index:2147483002/);
  assert.match(tour,/\.mi-tour-card[^}]*pointer-events:auto/);
  assert.doesNotMatch(tour,/\.mi-tour-layer\{[^}]*z-index/);
});
test('operations tour covers filters, incidents, map, ticker, graph, triage, audit, and reports',()=>{
  assert.doesNotMatch(operations,/id="briefBtn"|id="briefDialog"/);
  assert.doesNotMatch(tour,/Start with the Operational Brief/);
  for(const phrase of ['Filter the incident feed','Incident list','Map and map tools','Live incident ticker','Interactive incident graph','Select an incident','Initial triage workflow','Audit and incident reports'])assert.match(tour,new RegExp(phrase));
  assert.match(tour,/selectFirst\('\.card'\)/);
});
test('approval tour covers demographics, Teams, reports, and audit history',()=>{
  for(const phrase of ['ArcGIS demographics','Post to Microsoft Teams','Decision and PDF reports','Authoritative audit history'])assert.match(tour,new RegExp(phrase));
  assert.match(tour,/#alertstatus/);
});
test('settings tour covers templates, branding, operational appearance, timing, and safe save actions',()=>{
  for(const id of ['settingsTemplates','appBrandingSettings','workflowAppearanceSettings','timingSettings','settingsActions'])assert.match(settings,new RegExp('id="'+id+'"'));
  for(const phrase of ['Configuration templates','App branding and basemap','Operational appearance','Ticker and refresh timing','Review before saving'])assert.match(tour,new RegExp(phrase));
});
