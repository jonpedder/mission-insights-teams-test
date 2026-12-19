import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const file=new URL('../workflow/teams-adaptive-card.json',import.meta.url);
const source=fs.readFileSync(file,'utf8');
const card=JSON.parse(source);
const textBlocks=[],actionSets=[],columnSets=[];
const walk=value=>{if(Array.isArray(value))return value.forEach(walk);if(!value||typeof value!=='object')return;if(value.type==='TextBlock')textBlocks.push(value);if(value.type==='ActionSet')actionSets.push(value);if(value.type==='ColumnSet')columnSets.push(value);Object.values(value).forEach(walk)};
walk(card);
test('Teams Adaptive Card uses the Mission Insights amber warning accent for branded headings',()=>{
  const branded=['MISSION INSIGHTS','WATCH CENTER','INCIDENT DECISION NOTIFICATION','OPERATIONAL CONTEXT','INCIDENT DESCRIPTION','WATCH OFFICER ASSESSMENT','MISSION INSIGHTS · OPERATIONAL WORKFLOW RECORD'];
  for(const text of branded)assert.equal(textBlocks.find(block=>block.text===text)?.color,'Warning',text);
  assert.doesNotMatch(source,/"color"\s*:\s*"Accent"/);
});
test('Teams card reads the structured Workflow Manager context directly and stays below the Teams size limit',()=>{
  assert.match(source,/triggerBody\(\)\?\['completionNotes'\]\?\['impact'\]/);
  assert.match(source,/triggerBody\(\)\?\['completionNotes'\]\?\['demographics'\]/);
  assert.match(source,/triggerBody\(\)\?\['completionNotes'\]\?\['executive'\]/);
  assert.doesNotMatch(source,/json\(if\(startsWith\(trim\(string\(coalesce/);
  assert.ok(Buffer.byteLength(source,'utf8')<24000,'Adaptive Card template must leave space below the Teams 28 KB message limit');
});

test('Teams card preserves semantic priority and decision colors',()=>{
  assert.match(source,/'Attention'/);
  assert.match(source,/'Good'/);
  assert.match(source,/triggerBody\(\)\?\['priority'\]/);
  assert.match(source,/triggerBody\(\)\?\['decision'\]/);
});

test('Teams card opens Mission Insights and only shows a valid incident source action',()=>{
  assert.deepEqual(card.actions.map(action=>action.title),['Open in Mission Insights']);
  assert.equal(card.actions[0].type,'Action.OpenUrl');
  assert.match(card.actions[0].url,/missionInsightsUrl/);
  assert.match(card.actions[0].url,/completionNotes/);
  const sourceActions=actionSets.find(set=>set.actions?.some(action=>action.title==='Incident source'));
  assert.ok(sourceActions);
  const sourceColumn=columnSets.flatMap(item=>item.columns||[]).find(column=>column.items?.some(item=>item.actions?.some(action=>action.title==='Incident source')));
  assert.ok(sourceColumn);
  assert.match(sourceColumn.isVisible,/not\(empty/);
  assert.match(sourceColumn.isVisible,/incidentSourceUrl/);
  assert.match(sourceActions.actions[0].url,/completionNotes/);
  assert.match(sourceActions.actions[0].url,/incidentSourceUrl/);
});

test('Teams card includes an SOP link and button only when a URL is supplied',()=>{
  const sopLink=textBlocks.find(block=>String(block.text).includes("?['sop']?['title']"));
  const sopActions=actionSets.find(set=>set.actions?.some(action=>action.title==='Open Applicable SOP'));
  assert.ok(sopLink);
  assert.ok(sopActions);
  assert.match(sopLink.isVisible,/not\(empty/);
  assert.match(sopActions.isVisible,/not\(empty/);
  assert.match(sopActions.actions[0].url,/completionNotes/);
});

test('Teams card shows retained demographics only when a snapshot exists',()=>{
  const heading=textBlocks.find(block=>block.text==='ARCGIS DEMOGRAPHIC SNAPSHOT');
  assert.ok(heading);
  const container=card.body.find(block=>block.items?.includes(heading));
  assert.equal(container.id,'demographicDetails');
  assert.equal(container.isVisible,false);
  const toggle=actionSets.find(set=>set.actions?.some(action=>action.title==='Demographics'));
  assert.ok(toggle);
  const toggleColumn=columnSets.flatMap(item=>item.columns||[]).find(column=>column.items?.includes(toggle));
  assert.match(toggleColumn.isVisible,/demographics/);
  assert.match(source,/Total population/);
  assert.match(source,/Daytime population/);
  assert.match(source,/householdsBelowPoverty/);
  assert.match(source,/householdsWithDisability/);
});

test('Teams card prioritizes reviewed executive engagement, summary, impact, and actions',()=>{
  for(const heading of ['SITUATION SUMMARY','EXECUTIVE ENGAGEMENT','OPERATIONAL IMPACT','RECOMMENDED ACTIONS'])assert.ok(textBlocks.find(block=>block.text===heading),heading);
  for(const value of ['leadershipAction','incidentStatus','reviewedAt','infrastructure','disruption','scope','consequences','watchActions','executiveActions'])assert.match(source,new RegExp(value));
  assert.match(source,/Executive Action Required/);
  assert.match(source,/Executive Advisory/);
  assert.match(source,/Executive Awareness/);
});

test('Teams card collapses supporting details for mobile review',()=>{
  for(const id of ['impactFactorDetails','demographicDetails','operationalContext','incidentDescription','watchAssessment']){
    const block=card.body.find(item=>item.id===id);
    assert.ok(block,'root-level '+id);
    assert.equal(block.isVisible,false,id);
  }
  assert.equal(card.version,'1.5');
  const titles=actionSets.flatMap(set=>set.actions||[]).map(action=>action.title);
  for(const title of ['More controls','Impact factors','Incident record','Demographics','Incident source'])assert.ok(titles.includes(title),title);
  const controlsContainer=card.body.find(item=>item.id==='controlRow');
  assert.ok(controlsContainer);
  assert.equal(controlsContainer.isVisible,false);
  const moreControls=actionSets.flatMap(set=>set.actions||[]).find(action=>action.title==='More controls');
  assert.deepEqual(moreControls.targetElements,['controlRow']);
  assert.match(moreControls.tooltip,/Show or hide/);
  const controlRow=columnSets.find(item=>item.columns?.some(column=>column.items?.some(item=>item.actions?.some(action=>action.title==='Impact factors'))));
  assert.ok(controlRow);
  assert.equal(controlRow.spacing,'Small');
  assert.ok(controlRow.columns.every(column=>column.width==='stretch'));
  assert.ok(controlRow.columns.every(column=>column.items?.every(item=>item.type==='ActionSet'&&item.spacing==='None')));
  const compactActions=actionSets.flatMap(set=>set.actions||[]).filter(action=>['Impact factors','Incident record','Demographics','Incident source'].includes(action.title));
  assert.ok(compactActions.every(action=>action.tooltip));
  const impactColumn=controlRow.columns.find(column=>column.items?.some(item=>item.actions?.some(action=>action.title==='Impact factors')));
  assert.match(impactColumn.isVisible,/not\(equals\(coalesce/);
  assert.doesNotMatch(source,/empty\(coalesce\(triggerBody\(\)\?\['impactScore'\]/);
});

test('Teams card shows the 0 to 100 Mission Impact progress bar and factors',()=>{
  assert.ok(textBlocks.find(block=>block.text==='MISSION IMPACT SCORE'));
  assert.ok(textBlocks.find(block=>block.text==='0'));
  assert.ok(textBlocks.find(block=>block.text==='100'));
  assert.doesNotMatch(source,/repeat\(/);
  assert.match(source,/substring\('■■■■■■■■■■■■■■■■■■■■'/);
  assert.match(source,/substring\('□□□□□□□□□□□□□□□□□□□□'/);
  assert.match(source,/div\(add\(int\(coalesce.*4\), 5\)/);
  assert.match(source,/impactScore/);
  for(const factor of ['hazardSeverity','criticalAssets','populationExposure','geographicExposure','operationalDisruption','trend','confidence'])assert.match(source,new RegExp(factor));
});
