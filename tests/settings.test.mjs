import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const settingsPage=await readFile(new URL('../settings.html',import.meta.url),'utf8');
const settingsModule=await readFile(new URL('../settings.mjs',import.meta.url),'utf8');
const operations=await readFile(new URL('../index.html',import.meta.url),'utf8');
const approval=await readFile(new URL('../approval.html',import.meta.url),'utf8');
const helpPdf=await readFile(new URL('../help-pdf.mjs',import.meta.url),'utf8');

test('settings page exposes all requested configuration sections and reset',()=>{
  for(const text of ['Status colors','Triage persona names','Incident icons','Button labels','Timing','Apply for review','Save settings','Reset to base defaults']) assert.match(settingsPage,new RegExp(text));
  assert.match(settingsPage,/id="statusColors"/);
  assert.match(settingsPage,/id="personaLabels"/);
  assert.match(settingsPage,/id="incidentIcons"/);
  assert.match(settingsPage,/id="buttonLabels"/);
  assert.match(settingsPage,/Filter defaults/);
  assert.match(settingsPage,/id="defaultIncidentTime"/);
  assert.match(settingsPage,/id="tickerSpeed"[^>]*><option value="300">Slow<\/option><option value="120">Medium<\/option><option value="75">Fast<\/option><option value="40">Faster<\/option><option value="0">Paused<\/option>/);
  assert.match(settingsPage,/id="tickerSize"[^>]*><option value="small">Small<\/option><option value="medium">Medium<\/option><option value="large">Large<\/option>/);
  assert.match(settingsPage,/Medium is one-third larger than Small; Large is one-third larger than Medium/);
});

test('configuration is organized into task-focused category tabs',()=>{
  for(const category of ['essentials','workflow','appearance','system']) assert.match(settingsPage,new RegExp('data-config-category="'+category+'"'));
  for(const group of ['essentials','workflow','appearance','system']) assert.match(settingsPage,new RegExp('data-config-group="'+group+'"'));
  assert.match(settingsPage,/function selectConfigCategory\(name,/);
  assert.match(settingsPage,/section\.hidden=section\.dataset\.configGroup!==category/);
  assert.match(settingsPage,/event\.key==='ArrowRight'/);
  assert.match(settingsPage,/#settingsActions\{position:sticky;bottom:0/);
  assert.match(settingsPage,/Choose a category to show only the settings needed for that task/);
});

test('settings includes a routed Mission Insights demo and interactive tour',()=>{
  assert.match(settingsPage,/id="videoTab"[^>]*aria-controls="videoPanel"[^>]*>Demo &amp; Tour</);
  assert.match(settingsPage,/id="demo-video-guide"/);
  assert.match(settingsPage,/id="startInteractiveDemo"[^>]*>Start interactive guided demo</);
  assert.match(settingsPage,/location\.href='\.\/index\.html\?tour=1'/);
  assert.match(settingsPage,/Mission Insights\.mp4/);
  assert.match(settingsPage,/id="demoVideoLink"[^>]*href="https:\/\/esriis-my\.sharepoint\.com\/[^\"]*IQC7L3b8QKFPTqnlHY03JyY0AerYl2OEOUsfiePfZ1XtRxI[^\"]*"[^>]*target="_blank"[^>]*rel="noopener"/);
  assert.match(settingsPage,/Open Demo Video - Esri Access ↗/);
  assert.match(settingsPage,/#demo-video-guide/);
});

test('settings page has one clean document ending without rendered code remnants',()=>{
  assert.equal((settingsPage.match(/<\/script><\/body><\/html>/g)||[]).length,1);
  assert.ok(settingsPage.trimEnd().endsWith('</script></body></html>'));
});

test('settings includes printable operator help, live screenshots, and approval guidance',()=>{
  for(const text of ['Help &amp; How-to','How to initially triage an incident','How to use Incident Approval','Rejecting or returning incidents','Troubleshooting common approval errors','Quick reference checklist']) assert.match(settingsPage,new RegExp(text));
  assert.match(settingsPage,/id="helpPanel"/);
  assert.doesNotMatch(settingsPage,/id="printHelp"/);
  assert.match(settingsPage,/id="downloadHelpPdf"/);
  assert.match(settingsPage,/id="expandAllHelp"[^>]*>Expand All</);
  assert.match(settingsPage,/id="collapseAllHelp"[^>]*>Collapse All</);
  assert.match(settingsPage,/expandAllHelp'\)\.onclick=.*section\.open=true/);
  assert.match(settingsPage,/collapseAllHelp'\)\.onclick=.*section\.open=false/);
  assert.match(settingsPage,/Download PDF/);
  assert.match(settingsPage,/class="button download-pdf"/);
  assert.match(settingsPage,/const downloadIcon='<svg/);
  assert.match(settingsPage,/section-print download-pdf/);
  assert.match(settingsPage,/createHelpPdfGenerator/);
  assert.match(settingsPage,/helpPdf\.downloadSection\(details\.id,printButton\)/);
  assert.match(settingsPage,/details\.open=false/);
  assert.match(settingsPage,/summary\.append\(printButton\)/);
  assert.match(settingsPage,/event\.preventDefault\(\);event\.stopPropagation\(\)/);
  assert.match(settingsPage,/settings\.mjs\?v=20261215-1/);
  assert.match(settingsPage,/help-pdf\.mjs\?v=20261215-3/);
  assert.match(helpPdf,/PDF download is unavailable\. Please reload the app and try again/);
  assert.match(helpPdf,/Unable to download this help PDF:/);
  assert.doesNotMatch(settingsPage,/Open the browser print dialog/);
  assert.match(helpPdf,/title\.replace\(\/\[\^a-z0-9\]\+\/gi,'-'\)/);
  assert.match(settingsPage,/id="pdfDownloadStatus"/);
  assert.match(settingsPage,/function savePdfDownload\(doc,filename\)/);
  assert.match(settingsPage,/link\.download=filename/);
  assert.match(settingsPage,/save:savePdfDownload/);
  assert.match(helpPdf,/Table of contents/);
  assert.match(helpPdf,/Page '\+page\+' of '\+total/);
  assert.match(helpPdf,/\.decision-grid/);
  assert.match(helpPdf,/\.teams-example/);
  assert.match(helpPdf,/querySelectorAll\('\.teams-example__action'\)/);
  assert.match(helpPdf,/figure\.screenshot/);
  assert.doesNotMatch(settingsPage,/\.onclick=\(\)=>\{preparePrint\(\);setTimeout\(\(\)=>window\.print\(\),50\)\}/);
  assert.match(settingsPage,/class="print-brand"/);
  assert.match(settingsPage,/async function pdfLogoData\(\)/);
  assert.match(settingsPage,/function drawPdfBrand\(doc,logo\)/);
  assert.match(settingsPage,/drawPdfBrand\(doc,logo\)/);
  assert.match(settingsPage,/help\/operations-map\.svg/);
  assert.match(settingsPage,/help\/incident-approval\.svg/);
});

test('main application tab labels are configurable and sections collapse by default',()=>{
  assert.match(settingsModule,/tabLabels:\{operationsMap:'Operations Map',incidentApproval:'Incident Approval'\}/);
  assert.match(settingsModule,/export function applyTabLabels/);
  assert.match(settingsPage,/Main app tab labels/);
  assert.match(settingsPage,/id="tabLabels"/);
  assert.match(settingsPage,/data-tab-label/);
  assert.match(operations,/data-main-tab-key="incidentApproval"/);
  assert.match(approval,/data-main-tab-key="operationsMap"/);
  assert.match(operations,/applyTabLabels\(document,appSettings\.tabLabels\)/);
  assert.match(approval,/applyTabLabels\(document,appSettings\.tabLabels\)/);
  assert.match(settingsPage,/<details class="card config-section" data-config-group="appearance"><summary>Status colors<\/summary>/);
  assert.doesNotMatch(settingsPage,/<details[^>]*data-config-group="appearance"[^>]* open>/);
});

test('app branding is configurable below settings templates',async()=>{
  assert.match(settingsModule,/branding:\{appName:'Mission Insights',subtitle:'A Watch Center Integration',logoUrl:'',basemap:'webmap',colors:/);
  assert.match(settingsModule,/export function applyBranding/);
  assert.match(settingsPage,/Settings templates[\s\S]*App branding[\s\S]*Main app tab labels/);
  for(const id of ['brandingAppName','brandingSubtitle','brandingLogoUrl','brandingLogoUpload','brandingLogoPreview']) assert.match(settingsPage,new RegExp('id="'+id+'"'));
  assert.match(settingsPage,/Uploaded logos must be 300 KB or smaller/);
  assert.match(settingsPage,/Recommended: 88 × 100 px or larger at the same 22:25 aspect ratio/);
  assert.match(settingsPage,/accept="image\/png,image\/jpeg,image\/gif,image\/webp"/);
  assert.match(settingsPage,/Live header previews/);
  for(const label of ['Operations Map','Incident Approval','Settings']) assert.match(settingsPage,new RegExp('branding-preview-label">'+label));
  assert.match(settingsPage,/function updateBrandingDraftPreview\(\)/);
  assert.match(settingsPage,/id="brandingColors"/);
  assert.match(settingsPage,/id="brandingBasemap"/);
  assert.match(settingsPage,/id="basemapThumbnail"/);
  assert.match(settingsPage,/id="basemapThumbnailCaption"/);
  assert.match(settingsPage,/function updateBasemapThumbnail\(\)/);
  assert.match(settingsPage,/const basemapPreviewImages=\{webmap:'webmap\.svg'/);
  for(const image of ['webmap.svg','streets-vector.svg','topo-vector.svg','satellite.svg','hybrid.svg','gray-vector.svg','dark-gray-vector.svg','oceans.svg','osm.svg']){
    assert.match(settingsPage,new RegExp("'"+image.replace('.','\\.')+"'"));
    assert.ok((await readFile(new URL('../assets/basemaps/'+image,import.meta.url),'utf8')).includes('<svg'));
  }
  assert.match(settingsPage,/Illustrative saved Web Map style icon/);
  assert.match(settingsPage,/\.\/assets\/basemaps\//);
  assert.match(settingsPage,/img\.onload=\(\)=>/);
  assert.match(settingsPage,/img\.onerror=\(\)=>/);
  assert.match(settingsPage,/preview unavailable/);
  assert.match(settingsPage,/\.basemap-thumb \[hidden\]\{display:none!important\}/);
  assert.match(settingsPage,/Illustrative '\+label\+' basemap example/);
  assert.match(settingsPage,/illustrative style example, not a live map/);
  assert.match(settingsPage,/brandingBasemap'\)\.onchange=updateBasemapThumbnail/);
  assert.doesNotMatch(settingsPage,/services\.arcgisonline\.com\/ArcGIS\/rest\/services/);
  assert.doesNotMatch(settingsPage,/tile\.openstreetmap\.org/);
  assert.match(settingsPage,/Web map default/);
  assert.match(settingsPage,/Imagery with labels/);
  assert.match(settingsModule,/basemap:'webmap'/);
  assert.match(operations,/function applyConfiguredBasemap\(\)/);
  assert.match(operations,/originalBasemap=map\.basemap\?\.clone\(\)/);
  assert.match(operations,/applyConfiguredBasemap\(\);[\s\S]*state\.tickerSpeed/);
  assert.match(operations,/state\.tickerSize=appSettings\.tickerSize/);
  assert.match(settingsPage,/Theme colors/);
  assert.match(settingsPage,/data-branding-color/);
  for(const color of ['Header','Page background','Panel','Panel alternate','Accent and buttons','Primary text','Muted text','Borders']) assert.match(settingsPage,new RegExp(color));
  assert.match(settingsModule,/style\.setProperty\(cssVar,colors\[key\]\)/);
  assert.match(settingsPage,/brandingAppName'\)\.oninput=updateBrandingDraftPreview/);
  assert.match(settingsPage,/brandingSubtitle'\)\.oninput=updateBrandingDraftPreview/);
  assert.match(operations,/applyBranding\(document,appSettings\.branding\)/);
  assert.match(approval,/applyBranding\(document,appSettings\.branding\)/);
});

test('severity colors are configurable and applied across operations and approval',()=>{
  assert.match(settingsModule,/severityColors:\{Critical:'#d9364f',High:'#f28c28',Medium:'#f2c94c',Low:'#36b37e',Unknown:'#8796a0'\}/);
  assert.match(settingsModule,/Object\.entries\(input\.severityColors\|\|\{\}\)/);
  assert.match(settingsPage,/Status colors[\s\S]*Severity Colors[\s\S]*Triage persona names/);
  assert.match(settingsPage,/id="severityColors"/);
  assert.match(settingsPage,/data-severity-color/);
  assert.match(settingsPage,/next\.severityColors\[e\.dataset\.severity\]=e\.value/);
  assert.match(operations,/let colors=appSettings\.severityColors/);
  assert.match(operations,/Object\.assign\(colors,appSettings\.severityColors\)/);
  assert.match(operations,/--c:'\+colors\[x\]/);
  assert.match(operations,/--sev:'\+colors\[d\.severity\]/);
  assert.match(approval,/severityColor=s=>appSettings\.severityColors\[s\]/);
  assert.match(approval,/class="severity-value"/);
});

test('incident time filter default is configurable below main app tab labels',()=>{
  assert.match(settingsModule,/filterDefaults:\{incidentTimeHours:0\.5\}/);
  assert.match(settingsModule,/\[0\.5,1,2,4,12,24,168\]\.includes\(incidentTimeHours\)/);
  assert.match(settingsPage,/Main app tab labels[\s\S]*Filter defaults[\s\S]*Status colors/);
  assert.match(settingsPage,/next\.filterDefaults\.incidentTimeHours=Number\(\$\('defaultIncidentTime'\)\.value\)/);
  assert.match(operations,/hours:appSettings\.filterDefaults\.incidentTimeHours/);
});

test('triage starting values are configurable and applied only when no workflow record exists',()=>{
  assert.match(settingsModule,/triageDefaults:\{priorityMode:'incident-severity',priority:'Medium',status:'Ready',impactExpanded:false,noteTemplate:/);
  assert.match(settingsModule,/\['incident-severity','fixed'\]\.includes\(priorityMode\)/);
  assert.match(settingsModule,/\['New','Ready','In Progress','Pending','On Hold'\]\.includes\(triageStatus\)/);
  for(const id of ['triageDefaultsSettings','defaultTriagePriorityMode','defaultTriagePriority','defaultTriageStatus','defaultImpactExpanded','defaultTriageNote'])assert.match(settingsPage,new RegExp('id="'+id+'"'));
  assert.match(settingsPage,/next\.triageDefaults=\{/);
  assert.match(operations,/appSettings\.triageDefaults\.priorityMode==='incident-severity'/);
  assert.match(operations,/status=t\?\.jobStatus\|\|appSettings\.triageDefaults\.status/);
  assert.match(operations,/!t&&appSettings\.triageDefaults\.noteTemplate/);
  assert.match(operations,/appSettings\.triageDefaults\.impactExpanded/);
});

test('report labels and content defaults are configurable',()=>{
  assert.match(settingsModule,/reportDefaults:\{defaultReport:'watch-officer',includeMap:true,includeIncidentNarratives:true\}/);
  for(const key of ['reports','selectReport','watchOfficerReport','executiveSummaryReport','pdf'])assert.match(settingsModule,new RegExp(key+":'"));
  for(const id of ['reportDefaultsSettings','defaultHeaderReport','defaultReportMap','defaultReportNarratives'])assert.match(settingsPage,new RegExp('id="'+id+'"'));
  assert.match(settingsPage,/next\.reportDefaults=\{/);
  assert.match(operations,/getReportDefaults:\(\)=>appSettings\.reportDefaults/);
  assert.match(operations,/appSettings\.reportDefaults\.defaultReport/);
  assert.match(operations,/data-label-key="watchOfficerReport"/);
  assert.match(operations,/data-label-key="executiveSummaryReport"/);
});

test('Help and How-to includes a branded Microsoft Teams Adaptive Card example',()=>{
  assert.match(settingsPage,/href="#teams-card">Teams card example/);
  assert.match(settingsPage,/id="teams-card" class="card help-card"/);
  for(const className of ['teams-example','teams-example__header','teams-example__status','teams-example__context','teams-example__footer','teams-example__action'])assert.match(settingsPage,new RegExp('class="[^"]*'+className));
  for(const phrase of ['Incident decision notification','Transportation - Traffic and Roadways','Operational context','Watch officer assessment','MISSION INSIGHTS · OPERATIONAL WORKFLOW RECORD','Open in Mission Insights','Open Incident Source'])assert.match(settingsPage,new RegExp(phrase));
  assert.match(settingsPage,/signed callback remains server-side/);
  assert.match(settingsPage,/A queued dispatch is not the same as confirmed delivery/);
  assert.match(settingsPage,/Priority and decision colors remain semantic/);
});

test('Help and How-to documents triage defaults and every operational report',()=>{
  for(const phrase of ['Configured defaults are starting values, not decisions','Watch Officer Report','Executive Summary Report','Active Triage PDF','Report scope:','Triage defaults:','Report defaults:'])assert.match(settingsPage,new RegExp(phrase));
  assert.match(settingsPage,/does not run a credit-consuming analysis/);
});

test('shared settings preserve immutable base defaults and versioned storage',()=>{
  assert.match(settingsModule,/export const BASE_DEFAULTS=deepFreeze/);
  assert.match(settingsModule,/version:2/);
  assert.match(settingsModule,/sourceVersion=Number\(input\.version\)\|\|1/);
  assert.match(settingsModule,/sourceVersion>=2&&typeof input\.triageDefaults\?\.impactExpanded==='boolean'/);
  assert.match(settingsModule,/localStorage\.removeItem\(STORAGE_KEY\)/);
  assert.match(settingsModule,/PREVIEW_KEY='mission-insights-test-settings-preview-v1'/);
  assert.match(settingsModule,/export function applySettingsPreview/);
  assert.match(settingsModule,/sessionStorage\.setItem\(PREVIEW_KEY/);
  assert.match(settingsModule,/export function hasActiveSettingsPreview/);
  assert.match(settingsModule,/sessionStorage\.getItem\(PREVIEW_KEY\)!==null/);
  assert.match(settingsModule,/export function clearSettingsPreview/);
  assert.match(settingsPage,/const active=hasActiveSettingsPreview\(\)/);
  assert.match(settingsPage,/active&&!confirm\('Discard the active review draft/);
  assert.match(settingsPage,/id="apply"/);
  assert.match(settingsPage,/current=applySettingsPreview\(collect\(\)\)/);
  assert.match(settingsPage,/Only <strong>Save settings<\/strong> commits/);
  assert.match(settingsModule,/function validate/);
});

test('settings support direct symbol upload with a live preview before save',()=>{
  assert.match(settingsPage,/data-icon-upload/);
  assert.match(settingsPage,/accept="'\+ICON_UPLOAD_TYPES/);
  assert.match(settingsPage,/function updatePreview\(kind\)/);
  assert.match(settingsPage,/symbol loaded for preview\. Save settings to apply it/);
  assert.match(settingsModule,/MAX_ICON_UPLOAD_BYTES/);
  assert.match(settingsModule,/data:image\\\/\(\?:png\|jpeg\|gif\|webp\)/);
});

test('settings templates can be exported and imported for preview before saving',()=>{
  assert.match(settingsPage,/id="exportTemplate"/);
  assert.match(settingsPage,/id="importTemplate"/);
  assert.match(settingsPage,/mission-insights-settings-template\.json/);
  assert.match(settingsPage,/Template imported for preview\. Click Save settings to apply it/);
  assert.match(settingsPage,/validateSettings\(parsed\)/);
});

test('ticker size scales the ticker, text, and symbols and persists a default',()=>{
  assert.match(settingsModule,/tickerSize:'small'/);
  assert.match(settingsModule,/\['small','medium','large'\]\.includes\(tickerSize\)/);
  assert.match(settingsPage,/next\.tickerSize=\$\('tickerSize'\)\.value/);
  assert.match(settingsPage,/Text, incident symbols, spacing, and ticker height scale together/);
  assert.doesNotMatch(operations,/<span class="ticker-label">/);
  assert.doesNotMatch(operations,/Inbound incidents/);
  assert.match(operations,/id="tickerSpeed" class="ticker-speed"[^>]*><option value="" selected disabled>Ticker Speed<\/option>/);
  assert.match(operations,/id="tickerSize" class="ticker-speed ticker-size"[^>]*><option value="" selected disabled>Ticker Size<\/option>/);
  assert.match(operations,/\.ticker-speed\{[^}]*width:104px[^}]*min-width:104px[^}]*flex:0 0 104px[^}]*height:26px[^}]*font-size:10px[^}]*white-space:nowrap/);
  assert.doesNotMatch(operations,/ticker-control-height/);
  assert.match(operations,/data-ticker-size="medium"/);
  assert.match(operations,/data-ticker-size="large"/);
  assert.match(operations,/--ticker-font-size:14\.667px/);
  assert.match(operations,/--ticker-font-size:19\.556px/);
  assert.match(operations,/function applyTickerSize\(size\)/);
  assert.match(operations,/\$\('tickerSize'\)\.onchange=e=>applyTickerSize/);
});

test('operations and approval pages both link to and consume shared settings',()=>{
  assert.match(operations,/href="\.\/settings\.html"/);
  assert.match(approval,/href="\.\/settings\.html"/);
  assert.match(operations,/loadSettings,subscribeSettings,applyLabels/);
  assert.match(approval,/loadSettings,subscribeSettings,applyLabels/);
  assert.match(operations,/appSettings\.refreshMs/);
  assert.match(operations,/tickerSpeed:appSettings\.tickerSpeed/);
  assert.match(operations,/tickerSize:appSettings\.tickerSize/);
  assert.match(approval,/appSettings\.personaLabels/);
  assert.match(approval,/appSettings\.statusColors/);
});
