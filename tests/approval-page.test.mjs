import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const approval = await readFile(new URL('../approval.html', import.meta.url), 'utf8');
const operations = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const workflowSpec = JSON.parse(await readFile(new URL('../workflow/incident-triage.spec.json', import.meta.url), 'utf8'));

test('operations page links to the incident approval page', () => {
  assert.match(operations, /href="\.\/approval\.html"/);
});

test('refresh and triage PDF actions are right-aligned in the workflow queue header', () => {
  const headerActions=approval.match(/<div class="header-actions">(.*?)<\/div><\/header>/)?.[1]||'';
  assert.doesNotMatch(headerActions, /id="(?:refresh|allPdf)"/);
  assert.match(approval, /class="panel-head-row"[^]*?class="queue-actions"><button id="refresh"[^]*?<button id="allPdf"/);
  assert.match(approval, /\.panel-head-row\{[^}]*justify-content:space-between/);
  assert.match(approval, /\.queue-actions\{[^}]*display:flex[^}]*gap:8px/);
});

test('approval queue refreshes and selects jobs saved from the Operations Map', () => {
  assert.match(approval,/WORKFLOW_CHANGE_KEY='missionInsightsTest\.workflowChanged'/);
  assert.match(approval,/new BroadcastChannel\('mission-insights-test-workflow'\)/);
  assert.match(approval,/async function receiveWorkflowChange\(change\)/);
  assert.match(approval,/requestedJobId=change\.jobId;await loadJobs\(\)/);
  assert.match(approval,/addEventListener\('storage'/);
});

test('approval page lists ALERT workflow jobs and exposes persona filters', () => {
  assert.match(approval, /jobName LIKE 'ALERT_%'/);
  assert.match(approval, /id="persona"/);
  assert.match(approval, /Triage Analyst/);
  assert.match(approval, /Approver/);
  assert.match(approval, /Watch Commander/);
});

test('triage queue shows watch area and location followed by description', () => {
  assert.match(approval, /function queueInfo\(j\)/);
  assert.match(approval, /incident_audit\.watch_area/);
  assert.match(approval, /incident_audit\.alert_location/);
  assert.match(approval, /class="job-title">'\+esc\(i\.area\)\+' · '\+esc\(i\.location\)/);
  assert.match(approval, /class="job-description">'\+esc\(i\.description\)/);
  assert.match(approval, /\.job-description\{[^}]*-webkit-line-clamp:2[^}]*line-clamp:2/);
  assert.match(approval, /id="watchArea"[^>]*type="search"[^>]*list="watchAreaOptions"[^>]*aria-label="Search or filter by watch area"/);
  assert.match(approval, /id="location"[^>]*type="search"[^>]*list="locationOptions"[^>]*aria-label="Search or filter by location"/);
  assert.match(approval, /id="watchAreaOptions"/);
  assert.match(approval, /id="locationOptions"/);
  assert.match(approval, /\.filters \.control\{[^}]*font-size:11px/);
  assert.match(approval, /id="dateRange"[^>]*aria-label="Filter by date"/);
  assert.match(approval, /id="activeDateRange"[^>]*>All dates</);
  assert.match(approval, /activeDateRange'\)\.textContent=dateLabel\+' · '\+list\.length\+' '\+\(list\.length===1\?'incident':'incidents'\)/);
  assert.match(approval, /Last 24 hours/);
  assert.match(approval, /Last 7 days/);
  assert.match(approval, /Last 30 days/);
  assert.match(approval, /Last 90 days/);
  assert.match(approval, /<option value="custom">Specific date…<\/option>/);
  assert.match(approval, /id="specificDate"[^>]*type="date"[^>]*hidden/);
  assert.match(approval, /function localDateKey\(time\)/);
  assert.match(approval, /dateMode==='custom'/);
  assert.match(approval, /localDateKey\(created\)===specificDate/);
  assert.match(approval, /specificDate\.hidden=!custom/);
  assert.match(approval, /specificDate'\)\.onchange=renderList/);
  assert.match(approval, /function jobCreatedTime\(value\)/);
  assert.match(approval, /created=jobCreatedTime\(j\.createdDate\)/);
  assert.match(approval, /sort\(\(a,b\)=>jobCreatedTime\(b\.createdDate\)-jobCreatedTime\(a\.createdDate\)\)/);
  assert.doesNotMatch(approval, /Number\(b\.createdDate\|\|0\)-Number\(a\.createdDate\|\|0\)/);
  assert.match(approval, /!cutoff\|\|created>=cutoff/);
  assert.match(approval, /dateRange'\)\.onchange=renderList/);
  assert.match(approval, /id="clearFilters"[^>]*>Clear all filters</);
  assert.match(approval, /clearFilters'\)\.onclick=\(\)=>\{/);
  for(const id of ['search','watchArea','location','dateRange','specificDate']) assert.match(approval,new RegExp("\\$\\('"+id+"'\\)\\.value=''"));
  assert.match(approval,/\$\('status'\)\.value='__not_closed__'/);
  assert.match(approval,/\$\('persona'\)\.value='all'/);
  assert.match(approval, /function updateQueueFilters\(\)/);
  assert.match(approval, /!watchArea\|\|i\.area\.toLowerCase\(\)\.includes\(watchArea\.toLowerCase\(\)\)/);
  assert.match(approval, /!location\|\|i\.location\.toLowerCase\(\)\.includes\(location\.toLowerCase\(\)\)/);
  assert.match(approval, /watchArea'\)\.oninput=renderList/);
  assert.match(approval, /location'\)\.oninput=renderList/);
  assert.doesNotMatch(approval, /class="job-title">'\+esc\(String\(j\.jobName\)/);
});

test('triage list color-codes each workflow status icon', () => {
  assert.match(approval, /appSettings\.statusColors\[s\]/);
  assert.match(approval, /class="status-icon"/);
  assert.match(approval, /\.status-icon\{[^}]*background:var\(--status-color\)/);
  assert.match(approval, /\.pill\{[^}]*color:var\(--status-color\)/);
});

test('loading triaged incidents status is red only while loading', () => {
  assert.match(approval, /#updated\.loading\{color:#ff4d5f;font-weight:700\}/);
  assert.match(approval, /classList\.add\('loading'\)/);
  assert.match(approval, /classList\.remove\('loading'\)/);
});

test('approval status filter defaults to all incidents except Closed', () => {
  assert.match(approval, /statusInitialized:false/);
  assert.match(approval, /current=state\.statusInitialized\?sel\.value:'__not_closed__'/);
  assert.match(approval, /<option value="__not_closed__">All except Closed<\/option>/);
  assert.match(approval, /status==='__not_closed__'\?j\.jobStatus!=='Closed'/);
  assert.match(approval, /hydrateQueueDetails\(jobs=filteredJobs\(\)\)/);
  assert.match(approval, /\$\('status'\)\.value='__not_closed__';renderList\(\)/);
  assert.match(approval, /requestedJob\?\.jobStatus==='Closed'\)\$\('status'\)\.value='Closed'/);
  assert.match(approval, /state\.statusInitialized=true/);
});

test('approval submission updates Workflow Manager and writes an audit comment', () => {
  assert.match(approval, /jobs\/'\+job\.jobId\+'\/update/);
  assert.match(approval, /Approval Decision/);
  assert.match(approval, /AUDIT_JSON:/);
  assert.match(approval, /An approval note is required/);
});

test('approval claims the current step before updating the job', () => {
  assert.match(approval, /async function claimCurrentSteps\(job\)/);
  assert.match(approval, /await claimCurrentSteps\(current\)/);
});

test('demo approval lists every job created from the current triage template', () => {
  assert.match(approval, /jobTemplateId==='FkGUEznHSqWukSFzDxeC4w'/);
  assert.match(approval, /function triageStatusWasModified\(j\)/);
  assert.match(approval, /c\.audit\?\.eventType==='Status Changed'&&c\.audit\?\.field==='Status'/);
  assert.doesNotMatch(approval, /if\(!triageStatusWasModified\(j\)\)return false/);
  assert.match(approval, /state\.details\.clear\(\);state\.queueAttempted\.clear\(\)/);
});

test('operations reports retain the full incident description', () => {
  assert.match(operations, /description:d\.description\|\|''/);
  assert.match(operations, /p\.callout\(a\.incident\.description\|\|'No incident description provided\.'\)/);
});

test('approval page provides incident and active-triage PDF reports', () => {
  assert.match(approval, /src="\.\/vendor\/jspdf\.umd\.min\.js"/);
  assert.doesNotMatch(approval, /jspdf\/2\.5\.2/);
  assert.match(approval, /id="incidentPdf"/);
  assert.match(approval, /id="allPdf"/);
  assert.match(approval, /function exportIncidentPdf/);
  assert.match(approval, /function exportAllTriagePdf/);
  assert.match(approval, /!j\.closed&&!\['Completed','Closed','Resolved'\]\.includes\(j\.jobStatus\)/);
  assert.match(approval, /Triage Workflow and Accountability/);
  assert.match(approval, /const severityLine=\(label,value\)=>/);
  assert.match(approval, /const color=severityColor\(value\)/);
  assert.match(approval, /p\.severityLine\('Priority',j\.priority\|\|'Unknown'\)/);
  assert.match(approval, /async function pdfLogoData\(\)/);
  assert.match(approval, /function drawPdfBrand\(doc,logo\)/);
  assert.match(approval, /drawPdfBrand\(doc,logo\)/);
});


test('incident type matching exposes authenticated SOP links in approval', () => {
  assert.match(approval, /SOP_CATALOG=\[/);
  assert.match(approval, /function matchedSopsForDetail\(detail\)/);
  assert.match(approval, /Applicable SOP guidance/);
  assert.match(approval, /View the complete SOP index/);
  assert.match(approval, /02a57d06f2c24eb18f1b26e40884da9a/);
  assert.match(approval, /f0a6a4b39e774a87afb82cd8e5ea0bff/);
  assert.match(approval, /cf5db869b95f41cb8b365376bae5d3f7/);
  assert.match(approval, /e537109dc2da422ba6137648dab113e7/);
  assert.match(approval, /dc2f15bea6684d1c83bbc930717a6fa0/);
  assert.match(approval, /68ca8e122d4846e6be76d47d03e4d3ae/);
  assert.match(approval, /50478bdcd0994c01b72ff156d14b00b6/);
  assert.match(approval, /311307db5ad54480b9aff0ff90121d1c/);
  assert.match(approval, /9bcc04e02d5d4367b831c33d7b4af59d/);
  assert.match(approval, /d0a95db1d5e04abcb8b3910e0b750601/);
  assert.match(approval, /async function openSopPdf\(itemId,target,fallback\)/);
  assert.match(approval, /function sopItemUrl\(itemId\)\{return PORTAL\+'\/sharing\/rest\/content\/items\/'\+itemId\+'\/data'\}/);
  assert.doesNotMatch(approval, /home\/item\.html\?id='\+itemId/);
  assert.match(approval, /data-sop-item/);
  assert.match(approval, /wireSopLinks\(\$\('approval'\)\)/);
});

test('incident PDF is a decision brief with impact, demographics, and workflow accountability', () => {
  assert.match(approval, /Mission Insights Decision Brief/);
  assert.match(approval, /async function incidentMapGraphic\(job,location\)/);
  assert.match(approval, /World_Dark_Gray_Base\/MapServer/);
  assert.match(approval, /World_Dark_Gray_Reference\/MapServer/);
  assert.match(approval, /size:width\+'\,'\+height,dpi:'144'/);
  assert.match(approval, /p\.section\('Incident map',240\)/);
  assert.match(approval, /const fieldGrid=\(entries,columns=2\)=>/);
  assert.match(approval, /const auditEvent=e=>/);
  assert.match(approval, /p\.fieldGrid\(\[\['Alert ID'/);
  assert.match(approval, /p\.auditEvent\(e\)/);
  assert.match(approval, /p\.section\('Approval workspace decision'\)/);
  assert.match(approval, /p\.section\('Audit workflow and accountability'\)/);
  assert.match(approval, /function normalizedAlertId\(value\)/);
  assert.match(approval, /Mission Insights Impact Assessment/);
  assert.match(approval, /ArcGIS Demographics and Business Analyst Context/);
  assert.match(approval, /Applicable Standard Operating Procedures/);
  assert.match(approval, /Triage Workflow and Accountability/);
  assert.match(approval, /DEMOGRAPHICS_JSON:/);
  assert.match(approval, /function latestDemographics\(detail\)/);
  assert.match(approval, /decision-brief\.pdf/);
});

test('approval optionally records a transparent demo impact assessment', () => {
  assert.match(approval, /Incident impact assessment/);
  assert.match(approval, /id="impactAssets"/);
  assert.match(approval, /id="impactPopulation"/);
  assert.match(approval, /id="impactGeography"/);
  assert.match(approval, /id="impactDisruption"/);
  assert.match(approval, /id="impactTrend"/);
  assert.match(approval, /id="impactConfidence"/);
  assert.match(approval, /id="impactOptionsToggle"[^>]*aria-expanded="false"[^>]*aria-controls="impactOptionsBody"/);
  assert.match(approval, /id="impactOptionsBody" hidden/);
  assert.match(approval, /Six optional scoring inputs/);
  assert.match(approval, /function setImpactOptionsExpanded\(expanded\)/);
  assert.match(approval, /expanded\?'Collapse optional inputs':'Expand optional inputs'/);
  assert.match(approval, /setImpactOptionsExpanded\(false\)/);
  assert.match(approval, /function impactAssessment\(\)/);
  assert.match(approval, /score>=75\?'Critical':score>=50\?'High':score>=25\?'Moderate':'Low'/);
  assert.match(approval, /Optional demo inputs left blank contribute 0 points/);
  assert.doesNotMatch(approval, /if\(!assessment\.complete\)/);
  assert.doesNotMatch(approval, /id="impactAssets" class="control" required/);
  assert.match(approval, /'IMPACT_JSON:'\+JSON\.stringify\(impactRecord\)/);
  assert.match(approval, /'EXECUTIVE_JSON:'\+JSON\.stringify\(executive\)/);
  assert.match(approval, /function latestExecutive\(detail\)/);
  assert.match(approval, /previousExecutive=latestExecutive\(detail\)\|\|previousImpact\?\.executive\|\|null/);
  assert.match(approval, /note:cardText\(note,600\)/);
  assert.match(approval, /for\(const comment of comments\)await wf\('jobs\/'\+job\.jobId\+'\/comments'/);
  assert.doesNotMatch(approval, /Promise\.all\(comments\.map/);
  assert.match(approval, /function impactHistoryNote\(p=\{\}\)/);
  assert.match(approval, /Mission asset relevance/);
  assert.match(approval, /Demographics:/);
  assert.match(approval, /Decision:.*Priority:.*Teams:/);
  assert.match(approval, /history-detail/);
  assert.match(approval, /Impact score:/);
});

test('Mission Insights uses distinct impact language while preserving scoring values', () => {
  for(const phrase of ['Mission asset relevance','People potentially affected','Operational footprint','Mission continuity implications','Incident direction','Evidence strength'])assert.match(approval,new RegExp(phrase));
  for(const v of ['value="25"','value="20"','value="10"','value="5"'])assert.match(approval,new RegExp(v));
  assert.doesNotMatch(approval,/Critical-asset exposure|Population or personnel exposure|Trend and expected evolution|Confidence and corroboration/);
  assert.match(approval,/Priority baseline:/);
});

test('approval page ends cleanly without rendered script remnants', () => {
  assert.match(approval, /<\/script>\s*<\/body>\s*<\/html>\s*$/);
  assert.equal((approval.match(/<\/html>/g)||[]).length,1);
});

test('impact assessment provides manageable ArcGIS demographics and Business Analyst infographics', () => {
  assert.match(approval, /ArcGIS Demographics &amp; Business Analyst infographics/);
  assert.match(approval, /<option value="emergency" selected>Emergency Information<\/option>/);
  assert.match(approval, /Executive Summary/);
  assert.match(approval, /Community Profile/);
  assert.match(approval, /ACS Key Population &amp; Household Facts/);
  assert.match(approval, /id="demographicRadius"/);
  assert.match(approval, /Distance ring around incident/);
  assert.match(approval, /<option value="1" selected>1-mile incident ring<\/option>/);
  assert.match(approval, /<option value="25">25-mile incident ring<\/option>/);
  assert.match(approval, /<option value="zip">Matched ZIP Code<\/option>/);
  assert.match(approval, /areaType:'RingBuffer'/);
  assert.match(approval, /layer:'US\.ZIP5'/);
  assert.match(approval, /function applyDemographicSnapshot\(d\)/);
  assert.match(approval, /wireDemographics\(previousDemographics\)/);
  assert.match(approval, /class="not-loaded">Emergency Information · 1-mile incident ring · not loaded/);
  assert.match(approval, /function loadDemographics\(\)/);
  assert.match(approval, /Geoenrichment\/enrich/);
  assert.match(approval, /KeyUSFacts\.TOTPOP_CY/);
  assert.match(approval, /AtRisk\.ACSHHBPOV/);
  assert.match(approval, /id="downloadInfographic"[^>]*disabled>Download selected infographic PDF<\/button>/);
  assert.match(approval, /function createSelectedInfographicPdf\(\)/);
  assert.match(approval, /state\.demographicSnapshot=d/);
  assert.match(approval, /ARCGIS GEOENRICHMENT · DECISION SUPPORT INFOGRAPHIC/);
  assert.match(approval, /Household access and vulnerability/);
  assert.match(approval, /mission-insights-'\+safeFile\(d\.infographic/);
  assert.doesNotMatch(approval, /https:\/\/bao\.arcgis\.com\/esriBAO\//);
  assert.match(approval, /may consume organizational credits/);
});

test('approval decision includes Alert in Teams Channel with a No default', () => {
  assert.match(approval, /Alert in Teams Channel<select id="alertstatus"/);
  assert.match(approval, /<option value="No" selected>No<\/option><option value="Yes">Yes<\/option>/);
  assert.match(approval, /extendedProperty\(j,'request_details','alertstatus','No'\)/);
  assert.match(approval, /WFM_TEAMS_TEMPLATE='AMMib4vPRyysTXeIvlJlqQ'/);
  assert.match(approval, /async function queueTeamsNotification\(job,detail,decision,priority,note,assessment,demographics,executive\)/);
  assert.match(approval, /if\(alertstatus==='Yes'\)/);
  assert.match(approval, /jobTemplates\/'\+WFM_TEAMS_TEMPLATE\+'\/job/);
  assert.match(approval, /Teams Notification Queued/);
  assert.match(approval, /sop=matchedSopsForDetail\(detail\)\[0\]\|\|null/);
  assert.match(approval, /missionInsightsUrl=window\.location\.origin\+window\.location\.pathname\+'\?job='\+encodeURIComponent\(job\.jobId\)/);
  assert.match(approval, /incidentSourceUrl=i\.incidentSourceUrl\|\|''/);
  assert.match(approval, /completionNotes=JSON\.stringify\(\{version:1,links:\{missionInsightsUrl,incidentSourceUrl\},sop:/);
  assert.match(approval, /demographics:demographics\?/);
  assert.match(approval, /impact:assessment\?/);
  assert.match(approval, /executive:executive\|\|null/);
  assert.match(approval, /id="executiveEngagement"/);
  assert.match(approval, /Executive Awareness · Awareness Only/);
  assert.match(approval, /Executive Advisory · Monitor/);
  assert.match(approval, /Executive Action Required · Action Required/);
  assert.match(approval, /id="situationSummary"/);
  assert.match(approval, /id="operationalImpactLevel"/);
  assert.match(approval, /id="watchActions"/);
  assert.match(approval, /id="executiveActions"/);
  assert.match(approval, /'request_details\.completion_notes':completionNotes/);
  assert.match(approval, /queueTeamsNotification\(job,state\.details\.get\(job\.jobId\),decision,priority,note,assessment,demographics,executive\)/);
  assert.match(approval, /SOP link '\+sop\.id/);
  assert.match(approval, /Decision saved and Teams notification queued in Workflow Manager/);
  assert.match(approval, /'request_details.alertstatus':alertstatus\|\|'No'/);
  assert.match(approval, /Teams Channel Status/);
  const requestDetails=workflowSpec.extendedPropertyTables.find(table=>table.tableName==='request_details');
  const field=requestDetails.fields.find(item=>item.propertyName==='alertstatus');
  assert.equal(field.propertyAlias,'Alert in Teams Channel');
  assert.deepEqual(field.domain,['No','Yes']);
});
