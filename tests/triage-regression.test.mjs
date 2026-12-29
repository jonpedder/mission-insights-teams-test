import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const approvalHtml = await readFile(new URL('../approval.html', import.meta.url), 'utf8');
const manifest = await readFile(new URL('../manifest.json', import.meta.url), 'utf8');
const popupReport = await readFile(new URL('../popup-incident-report.mjs', import.meta.url), 'utf8');

test('application branding uses configurable app name, subtitle, and logo', () => {
  assert.match(html, /<title>Mission Insights<\/title>/);
  assert.match(html, /data-branding="appName">Mission Insights<\/h1><p data-branding="subtitle">A Watch Center Integration<\/p>/);
  assert.match(html, /data-branding-logo/);
  assert.match(html, /applyBranding\(document,appSettings\.branding\)/);
});

test('dashboard panes expose persistent vertical and horizontal resize grips', () => {
  assert.match(html, /id="leftResizeGrip"/);
  assert.match(html, /id="rightResizeGrip"/);
  assert.match(html, /id="trendResizeGrip"/);
  assert.match(html, /function setupDashboardResizers\(\)/);
  assert.match(html, /raw===null\?NaN:Number\(raw\)/);
  assert.match(html, /left=stored\('missionInsightsTest\.leftWidth',320,220\)/);
  assert.match(html, /right=stored\('missionInsightsTest\.rightWidth',340,250\)/);
  assert.match(html, /trend=stored\('missionInsightsTest\.trendHeight',164,110\)/);
  assert.match(approvalHtml, /id="approvalResizeGrip"/);
  assert.match(approvalHtml, /function setupApprovalResizer\(\)/);
});

test('OAuth launches from canonical HTTPS URLs instead of an unsupported custom protocol', () => {
  assert.match(html, /CANONICAL_APP_URL='https:\/\/jonpedder\.github\.io\/mission-insights-teams-test\/index\.html'/);
  assert.match(approvalHtml, /CANONICAL_APP_URL='https:\/\/jonpedder\.github\.io\/mission-insights-teams-test\/approval\.html'/);
  assert.match(html, /!\['http:','https:'\]\.includes\(location\.protocol\)/);
  assert.match(approvalHtml, /!\['http:','https:'\]\.includes\(location\.protocol\)/);
});

test('version 2 interface keeps filters compact and map popups operator-controlled', () => {
  assert.match(html, /id="filterSummary">None active/);
  assert.match(html, /filterCount=state\.severity\.length\+state\.category\.length\+state\.source\.length/);
  assert.match(html, /id="popupBtn">Map popup/);
  assert.match(html, /function openIncidentPopup\(d\)/);
  assert.doesNotMatch(html, /if\(zoom\)await zoomTo\(d\);const r=await layer\.queryFeatures/);
});

test('ArcGIS platform attribution is prominent and obsolete disclaimer is removed', () => {
  assert.match(html, /class="powered-by">Powered by ArcGIS Velocity and Workflow Manager<\/p>/);
  assert.match(approvalHtml, /class="powered-by">Powered by ArcGIS Velocity and Workflow Manager<\/p>/);
  assert.match(html, /\.brand \.powered-by\{[^}]*font-size:11px[^}]*font-weight:700/);
  assert.doesNotMatch(html, /not an official Cal OES system/i);
  assert.doesNotMatch(approvalHtml, /not an official Cal OES system/i);
  assert.doesNotMatch(manifest, /not an official Cal OES system/i);
});

test('header shows the authenticated ArcGIS username and full name', () => {
  assert.match(html, /id="authFullName"/);
  assert.match(html, /id="authUsername"/);
  assert.match(html, /\[WebMap,Portal,[^\]]*\]=await \$arcgis\.import\(/);
  assert.match(html, /user\?\.fullName\|\|username/);
  assert.match(html, /user\?\.username\|\|username/);
  assert.match(html, /await loadAuthenticatedUser\(\)/);
});

test('mobile header keeps authenticated identity and app navigation visible', () => {
  assert.match(html, /\.header \.status-row\{display:flex;order:3;width:100%;margin:0;gap:6px/);
  assert.match(html, /\.header \.status-row>a\{display:inline-flex\}/);
  assert.match(html, /\.header \.health,\.header \.clocks,\.header \.badge\{display:none\}/);
  assert.match(html, /\.header \.user-identity\{flex:0 0 105px\}/);
});

test('incident list uses the configured default time filter', () => {
  assert.match(html, /state=\{search:'',severity:\[\],category:\[\],source:\[\],hours:appSettings\.filterDefaults\.incidentTimeHours,/);
  assert.match(html, /<option value="0\.5">Last 30 minutes<\/option><option value="1">Last 1 hour<\/option>/);
  assert.match(html, /\$\('timeFilter'\)\.value=String\(state\.hours\)/);
});

test('Operations applies the incident time range before the map starts drawing', () => {
  const init = html.slice(html.indexOf('async function init()'), html.indexOf('async function loadAlerts('));
  assert.ok(init.indexOf('layer.definitionExpression=where') < init.indexOf('view=new MapView'));
  assert.match(init, /baseAlertDefinitionExpression=layer\.definitionExpression\|\|''/);
  assert.match(html, /function alertWhere\(hours\).*baseAlertDefinitionExpression/);
  assert.doesNotMatch(init, /map\.loadAll\(\)/);
  assert.ok(init.indexOf('await layer.load()') < init.indexOf('layer.definitionExpression=where'));
  assert.ok(init.indexOf('loadAlerts(false,where)') < init.indexOf('view=new MapView'));
  assert.match(init, /view=new MapView\(\{container:'viewDiv',map,viewpoint:new Viewpoint\(\{targetGeometry:californiaExtent\}\)/);
  assert.doesNotMatch(init, /view\.goTo\(californiaExtent/);
  assert.match(init, /Promise\.all\(\[alertsLoaded,layerViewReady\]\)/);
  assert.match(html, /queryFeatures\(\{where,outFields:alertFeatureFields,returnGeometry:true/);
  assert.doesNotMatch(html, /const result=await layer\.queryFeatures\(\{where,outFields:\['\*'\]/);
});

test('multi-select filters can collapse to preserve incident list space', () => {
  assert.match(html, /<details class="filter-details" id="advancedFilters"><summary><span>Severity, category, and source filters<\/span><strong id="filterSummary">None active<\/strong><\/summary>/);
  assert.match(html, /<select id="severityFilter"[^>]+multiple/);
  assert.match(html, /<select id="categoryFilter"[^>]+multiple/);
  assert.doesNotMatch(html, /<details class="filter-details" id="advancedFilters" open>/);
});

test('source filter is multi-select, data-driven, and applied to incident filtering', () => {
  assert.match(html, /<select id="sourceFilter"[^>]+multiple/);
  assert.match(html, /sources=\[\.\.\.new Set\(incidents\.map\(d=>d\.source\)\)\]\.sort\(\)/);
  assert.match(html, /state\.source=state\.source\.filter\(s=>sources\.includes\(s\)\)/);
  assert.match(html, /!state\.source\.length\|\|state\.source\.includes\(d\.source\)/);
  assert.match(html, /\$\('sourceFilter'\)\.onchange=e=>\{state\.source=multiValues\(e\.target\)/);
});

test('app uses global rather than statewide monitoring terminology', () => {
  assert.match(html, /Global Situational Awareness/);
  assert.match(html, /Global monitoring active/);
  assert.doesNotMatch(html, /Statewide|statewide/);
});

test('triage, popup, and resize interactions do not clear the selected incident', () => {
  assert.match(
    html,
    /!e\.target\.closest\('#details,\.card,\.right,\.resize-grip,\.esri-popup,\.esri-popup__button'\)/,
    'the document click-away handler must exclude triage, popup, and resize controls'
  );
});

test('expanding Mission Insights impact preserves the selected record and expansion state', () => {
  assert.match(html,/impactExpanded:new globalThis\.Map\(\)/);
  assert.match(html,/function wireTriageImpact\(previous,incidentId\)/);
  assert.match(html,/event\.preventDefault\(\);event\.stopPropagation\(\)/);
  assert.match(html,/state\.impactExpanded\.set\(incidentId,expanded\)/);
  assert.match(html,/state\.impactExpanded\.has\(incidentId\)\?state\.impactExpanded\.get\(incidentId\)/);
  assert.match(html,/wireTriageImpact\(impact,d\.id\)/);
});

test('automatic alert refresh preserves in-progress triage form work', () => {
  assert.match(html, /el\.dataset\.incidentId=d\?\.id\|\|''/);
  assert.match(
    html,
    /if\(\$\('details'\)\.dataset\.incidentId!==\(state\.selectedId\|\|''\)\)renderDetails\(\)/,
    'refresh must not rebuild the selected incident pane when its incident has not changed'
  );
});

test('new triage jobs retain creation state through submission', () => {
  assert.match(
    html,
    /createdNew=!t;/,
    'saveTriage must define createdNew before the new-job branch uses it'
  );
  assert.match(html, /if\(!t\)\{const body=/);
});

test('triage claims group-assigned current steps before updating a job', () => {
  assert.match(html, /async function claimCurrentSteps\(job\)/);
  assert.match(html, /assignedType:'User',assignedTo:state\.credential\.userId/);
  assert.match(html, /if\(before\)await claimCurrentSteps\(before\)/);
});

test('initial triage claims a newly created group-assigned job before updating it', () => {
  assert.match(
    html,
    /const createdJob=await wf\('jobs\/'\+t\.jobId\+'\?extProps=true'\);await claimCurrentSteps\(createdJob\);await Promise\.all\(\[wf\('jobs\/'\+t\.jobId\+'\/update'/,
    'new jobs must be claimed before the first status update'
  );
});

test('new triage records retain the original incident source URL for Teams', () => {
  assert.match(html,/INCIDENT_JSON:'\+JSON\.stringify\(\{\.\.\.mappedProperties\(d\),incidentSourceUrl:d\.url\|\|''\}\)/);
  assert.match(html,/if\(d\.url\)await wf\('jobs\/'\+t\.jobId\+'\/comments'.*incidentSourceUrl:d\.url/);
});

test('saved triage records notify the open Incident Approval queue', () => {
  assert.match(html, /WORKFLOW_CHANGE_KEY='missionInsightsTest\.workflowChanged'/);
  assert.match(html, /new BroadcastChannel\('mission-insights-test-workflow'\)/);
  assert.match(html, /function notifyWorkflowChange\(jobId\)/);
  assert.match(html, /localStorage\.setItem\(WORKFLOW_CHANGE_KEY,JSON\.stringify\(change\)\)/);
  assert.match(html, /notifyWorkflowChange\(t\.jobId\)/);
  assert.match(html, /refreshed the Incident Approval queue/);
});

test('triage only reuses jobs created from the current audited template', () => {
  assert.match(html, /fields:\['jobId','jobName','jobStatus','priority','closed','createdDate','jobTemplateId'\]/);
  assert.match(html, /x\.jobTemplateId===WFM_TEMPLATE/);
});

test('alerts enter the triage queue only through explicit operations-map triage', () => {
  assert.doesNotMatch(html, /createSubmittedTriage|queueSubmittedIncidents/);
  assert.doesNotMatch(html, /newIncidents=state\.seenAlertIds/);
  assert.match(html, /\$\('saveTriage'\)\.onclick=\(\)=>coordinateIncidentMutation\(d\.id,\(\)=>saveTriage\(d\)\)/);
  assert.match(html, /if\(!t\)\{const body=\{numberOfJobs:1/);
  assert.doesNotMatch(html, /createSubmittedTriage|queueSubmittedIncidents/);
});

test('only the manual saveTriage path can create a workflow job', () => {
  assert.equal((html.match(/jobTemplates\/'\+WFM_TEMPLATE\+'\/job/g) || []).length, 1);
  assert.match(html, /async function saveTriage\(d\)/);
});

test('Open Approval appears only for an existing workflow incident and deep-links to it', () => {
  assert.match(html, /\+\(t\?'<button class="zoom-btn" id="openApprovalBtn">Open Approval<\/button>':''\)\+/);
  assert.match(html, /if\(t\)\$\('openApprovalBtn'\)\.onclick=\(\)=>location\.assign\('approval\.html\?job='\+encodeURIComponent\(t\.jobId\)\)/);
  assert.match(approvalHtml, /requestedJobId=new URLSearchParams\(location\.search\)\.get\('job'\)\|\|''/);
  assert.match(approvalHtml, /state\.jobs\.find\(job=>job\.jobId===requestedJobId\)/);
  assert.match(approvalHtml, /requestedJobId='';await selectJob\(jobId\)/);
});

test('triage optionally persists and restores the Mission Insights demo impact assessment', () => {
  assert.match(html, /id="triageImpact"/);
  assert.match(html, /id="triageImpactToggle"[^>]*aria-expanded="false"[^>]*aria-controls="triageImpactBody"/);
  assert.match(html, /id="triageImpactBody" hidden/);
  assert.match(html, /function setTriageImpactExpanded\(expanded\)/);
  assert.match(html, /button\.innerHTML='<span aria-hidden="true">'\+\(expanded\?'▾':'▸'\)/);
  assert.match(html, /expanded\?'Collapse':'Expand'/);
  assert.match(html, /setTriageImpactExpanded\(state\.impactExpanded\.has\(incidentId\)\?state\.impactExpanded\.get\(incidentId\):appSettings\.triageDefaults\.impactExpanded\)/);
  for(const id of ['triageImpactAssets','triageImpactPopulation','triageImpactGeography','triageImpactDisruption','triageImpactTrend','triageImpactConfidence'])assert.match(html,new RegExp('id="'+id+'"'));
  assert.doesNotMatch(html, /if\(!impact\.complete\)/);
  assert.match(html, /Impact factors are optional in this demonstration/);
  assert.doesNotMatch(html, /id="triageImpactAssets" required/);
  assert.match(html, /comment:'IMPACT_JSON:'\+JSON\.stringify\(impact\)/);
  assert.match(html, /async function loadTriageImpact\(d,t\)/);
  assert.match(html, /state\.impacts\.set\(d\.id,impact\)/);
});

test('triage audits user impact changes alongside priority, status, and notes', () => {
  assert.match(html, /Impact Factor Changed/);
  assert.match(html, /Impact Score Changed/);
  assert.match(html, /Impact Assessed/);
  assert.match(html, /Mission Insights triage reassessment/);
  assert.match(html, /text\.startsWith\('IMPACT_JSON:'\)/);
  assert.match(html, /eventType:'Incident Impact Recorded'/);
});

test('alert refresh never creates Workflow Manager jobs', () => {
  const loadAlerts = html.match(/async function loadAlerts\([\s\S]*?\)\{[\s\S]*?function updateCountdown/)?.[0] || '';
  assert.ok(loadAlerts, 'loadAlerts function should be present');
  assert.doesNotMatch(loadAlerts, /jobTemplates|createSubmittedTriage|queueSubmittedIncidents/);
});

test('map popup exposes the standard dock and undock control', () => {
  assert.match(html, /popup:\{dockEnabled:false,dockOptions:\{position:'bottom-right',buttonEnabled:true\}\}/);
});

test('map popup uses application branding and creates an emailable incident report', () => {
  assert.match(html, /watch-popup__brand-name/);
  assert.match(html, /appSettings\.branding\.appName/);
  assert.match(html, /Download emailable incident report/);
  assert.match(html, /async function downloadPopupIncidentReport\(d,graphic,attributes\)/);
  assert.match(html, /async function exportPopupAlertPdf\(d,graphic,attributes,includeDemographics\)/);
  assert.match(html, /await exportAuditPdf\(\)/);
  assert.match(html, /optional live ArcGIS demographics/);
  assert.match(html, /GeoEnrichment may consume organizational credits/);
  assert.match(html, /createPopupIncidentReport/);
  assert.match(popupReport, /EMAIL-READY INCIDENT BRIEF/);
  assert.match(popupReport, /Incident-focused operational map/);
  assert.match(popupReport, /Published alert and watch-area information/);
  assert.match(popupReport, /Initial impact screening/);
  assert.match(popupReport, /ArcGIS demographic decision-support context/);
  assert.match(popupReport, /Applicable published Standard Operating Procedures/);
  assert.match(popupReport, /Workflow, accountability, and distribution status/);
  assert.match(popupReport, /Decision-maker verification checklist/);
  assert.match(popupReport, /publishedSopDetails/);
  assert.match(popupReport, /focusedMap/);
});

test('Home and bookmark navigation use valid ArcGIS geometries and viewpoints', () => {
  assert.match(html, /"@arcgis\/core\/geometry\/Extent\.js"/);
  assert.match(html, /"@arcgis\/core\/Viewpoint\.js"/);
  assert.match(html, /californiaExtent=extent\(-124\.6,32\.4,-114\.0,42\.1\)/);
  assert.match(html, /home=mapComponent\('arcgis-home',view,\{viewpoint:new Viewpoint\(\{targetGeometry:californiaExtent\}\)\}\)/);
  assert.match(html, /viewpoint:\{targetGeometry:extent\(-124\.6,36\.8,-119\.0,42\.1\)\}/);
  assert.doesNotMatch(html, /viewpoint:\{target:\{/);
});

test('operations map loads its layers and styling from the saved Web Map item', () => {
  assert.match(html, /const WEBMAP_ID='7158f6e6b09d4ff4b3cbae7c9410747f'/);
  assert.match(html, /new WebMap\(\{portalItem:\{id:WEBMAP_ID,portal:\{url:PORTAL\}\}\}\)/);
  assert.match(html, /layer=map\.layers\.find\(x=>x\.title==='Watch Alerts'\)/);
  assert.match(html, /watchAreasLayer=map\.layers\.find\(x=>x\.title==='Watch Areas'\)/);
  assert.doesNotMatch(html, /new FeatureLayer\(/);
  assert.doesNotMatch(html, /new Map\(\{basemap:/);
});

test('watch officers receive incident-type matched organization SOP links', () => {
  assert.match(html, /SOP_CATALOG=\[/);
  assert.match(html, /function matchedSops\(d\)/);
  assert.match(html, /Matched SOP guidance/);
  assert.match(html, /View the complete SOP index/);
  assert.match(html, /0a28b41c778e42e2bfa8481e0939c2e2/);
  assert.match(html, /f0a6a4b39e774a87afb82cd8e5ea0bff/);
  assert.match(html, /wildfire\|wildland fire\|brush fire/);
  assert.match(html, /cf5db869b95f41cb8b365376bae5d3f7/);
  assert.match(html, /e537109dc2da422ba6137648dab113e7/);
  assert.match(html, /dc2f15bea6684d1c83bbc930717a6fa0/);
  assert.match(html, /68ca8e122d4846e6be76d47d03e4d3ae/);
  assert.match(html, /50478bdcd0994c01b72ff156d14b00b6/);
  assert.match(html, /311307db5ad54480b9aff0ff90121d1c/);
  assert.match(html, /9bcc04e02d5d4367b831c33d7b4af59d/);
  assert.match(html, /d0a95db1d5e04abcb8b3910e0b750601/);
  assert.match(html, /Applicable Standard Operating Procedures/);
  assert.match(html, /async function openSopPdf\(itemId,target,fallback\)/);
  assert.match(html, /function sopItemUrl\(itemId\)\{return PORTAL\+'\/sharing\/rest\/content\/items\/'\+itemId\+'\/data'\}/);
  assert.doesNotMatch(html, /home\/item\.html\?id='\+itemId/);
  assert.match(html, /sharing\/rest\/content\/items\/.*\/data/);
  assert.match(html, /data-sop-item/);
  assert.match(html, /wireSopLinks\(el\)/);
});

test('operations-map triage pane provides a single-incident PDF report', () => {
  assert.match(html, /id="triagePdfBtn"/);
  assert.match(html, /function exportIncidentTriagePdf/);
  assert.match(html, /state\.audit=await auditData\(d\);await exportAuditPdf\(\)/);
  assert.match(html, /createMissionInsightsPdf/);
  assert.match(html, /captureOperationalMap/);
  assert.match(html, /p\.severityLine\('Priority',a\.job\.priority/);
  assert.match(html, /async function pdfLogoData\(\)/);
  assert.match(html, /function drawPdfBrand\(doc,logo\)/);
  assert.match(html, /drawPdfBrand\(doc,logo\)/);
  assert.match(html, /p\.section\('Executive incident summary'\)/i);
  assert.match(html, /p\.fieldGrid\(/);
  assert.match(html, /p\.auditEvent\(event\)/);
  assert.match(html, /src="\.\/vendor\/jspdf\.umd\.min\.js"/);
  assert.match(html, /Mission Insights Decision Brief/);
  assert.match(html, /Mission Insights Impact Assessment/);
  assert.match(html, /ArcGIS Demographics and Business Analyst Context/);
  assert.match(html, /Triage Workflow and Accountability/);
  assert.match(html, /impact:latestJson\('IMPACT_JSON:'\)/);
  assert.match(html, /demographics:latestJson\('DEMOGRAPHICS_JSON:'\)/);
  assert.match(html, /decision-brief\.pdf/);
});

test('audit trail converts structured comments to human-readable entries', () => {
  assert.match(html, /text\.startsWith\('AUDIT_JSON:'\)/);
  assert.match(html, /text\.startsWith\('INCIDENT_JSON:'\)/);
  assert.match(html, /eventType:'Incident Registered'/);
  assert.match(html, /text\.startsWith\('DEMOGRAPHICS_JSON:'\)/);
  assert.match(html, /eventType:'Demographics Recorded'/);
  assert.match(html, /function impactAuditSummary\(p=\{\}\)/);
  assert.match(html, /note:impactAuditSummary\(p\)/);
  assert.match(html, /Mission asset relevance/);
  assert.match(html, /People potentially affected/);
  assert.match(html, /audit-table td div\{white-space:pre-line/);
  assert.match(html, /incidentAuditSummary\(p\)/);
  assert.doesNotMatch(
    html,
    /note:p\.note\|\|c\.comment/,
    'structured comments must not fall back to displaying raw JSON'
  );
});
