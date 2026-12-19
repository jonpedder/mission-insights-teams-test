import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const operations=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const reports=fs.readFileSync(new URL('../operational-reports.mjs',import.meta.url),'utf8');
test('operations header exposes compact Watch Officer and Executive reports',()=>{
  assert.match(operations,/class="header-report-group"/);
  assert.match(operations,/id="reportType"/);
  assert.match(operations,/Watch Officer Report/);
  assert.match(operations,/Executive Summary Report/);
  assert.match(operations,/id="exportReportButton"/);
  assert.match(operations,/createOperationalReports/);
});
test('operational reports use current filters and high-resolution ArcGIS map captures',()=>{
  assert.match(reports,/takeScreenshot\(\{width:1800,height:1000,format:'jpg',quality:92\}\)/);
  assert.match(reports,/current map extent and current layer\/filter state/i);
  assert.match(operations,/getIncidents:\(\)=>state\.filtered/);
  assert.match(operations,/Search: /);
  assert.match(operations,/Severity: /);
  assert.match(operations,/Sources: /);
});
test('Watch Officer report includes priority register, distributions, and handoff checklist',()=>{
  for(const phrase of ['Watch Officer Report','Priority Incident Register','Operational Distribution','Handoff Checklist'])assert.match(reports,new RegExp(phrase));
  assert.match(reports,/for\(const incident of context\.incidents\)p\.incident\(incident,context\.reportDefaults\.includeIncidentNarratives!==false\)/);
});
test('Executive summary includes risk profile, priority incidents, and leadership considerations',()=>{
  for(const phrase of ['Executive Summary Report','Executive Assessment','Risk Profile','Priority Incidents','Leadership Considerations'])assert.match(reports,new RegExp(phrase));
  assert.match(reports,/stats\.critical/);
  assert.match(reports,/stats\.high/);
});
test('all operational PDFs use the Decision Brief visual system',()=>{
  assert.match(reports,/export async function createMissionInsightsPdf/);
  assert.match(reports,/doc\.roundedRect\(margin,y,width,64,3,3,'F'\)/);
  assert.match(reports,/doc\.text\(String\(title\)\.toUpperCase\(\)/);
  assert.match(reports,/const fieldGrid=/);
  assert.match(reports,/MISSION INSIGHTS  ·  /);
  assert.match(reports,/Page '\+page/);
  assert.match(operations,/createMissionInsightsPdf/);
  assert.match(operations,/p\.section\('Executive incident summary'\)/i);
  assert.match(operations,/p\.fieldGrid\(/);
});
