import {createMissionInsightsPdf,captureOperationalMap} from './operational-reports.mjs?v=20261215-2';

const GEOENRICH_URL='https://geoenrich.arcgis.com/arcgis/rest/services/World/geoenrichmentserver/Geoenrichment/enrich';
const GLOBAL_VARIABLES='KeyGlobalFacts.TOTPOP_CY,KeyGlobalFacts.TOTHH_CY,KeyGlobalFacts.AVGHHSZ_CY,KeyGlobalFacts.MEDAGE_CY,KeyGlobalFacts.POPDENS_CY';
const clean=value=>String(value??'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
const present=value=>value!==undefined&&value!==null&&String(value).trim()!=='';
const number=value=>Number.isFinite(Number(value))?Number(value).toLocaleString():'Not available';

async function focusedMap(view,geometry){
  if(!view)return null;
  const previous=view.viewpoint?.clone?.()||view.viewpoint;
  try{
    if(geometry)await view.goTo({target:geometry,scale:75000},{duration:350});
    return await captureOperationalMap(view);
  }catch(error){
    console.warn('Incident-focused map capture was unavailable',error);
    return await captureOperationalMap(view);
  }finally{
    if(previous)try{await view.goTo(previous,{animate:false})}catch{}
  }
}

async function publishedSopDetails(sops,portal,token){
  return Promise.all((sops||[]).map(async sop=>{
    try{
      const response=await fetch(portal+'/sharing/rest/content/items/'+sop.itemId,{method:'POST',body:new URLSearchParams({f:'json',token})});
      const item=await response.json();
      if(item.error)throw new Error(item.error.message||'SOP metadata unavailable');
      return {...sop,summary:clean(item.snippet||item.description||'')};
    }catch(error){
      console.warn('Published SOP metadata was unavailable',sop.id,error);
      return {...sop,summary:''};
    }
  }));
}

async function demographicSnapshot(geometry,token){
  if(!geometry||!token)return{error:'A mapped incident location or authenticated ArcGIS session was not available.'};
  try{
    const json=geometry.toJSON?geometry.toJSON():geometry;
    const studyArea={geometry:json,areaType:'RingBuffer',bufferUnits:'esriKilometers',bufferRadii:[1.6]};
    const response=await fetch(GEOENRICH_URL,{method:'POST',body:new URLSearchParams({studyAreas:JSON.stringify([studyArea]),analysisVariables:GLOBAL_VARIABLES,returnGeometry:'false',f:'json',token})});
    const result=await response.json();
    if(result.error)throw new Error(result.error.message||'ArcGIS GeoEnrichment failed.');
    const feature=result.results?.[0]?.value?.FeatureSet?.[0]?.features?.[0],attributes=feature?.attributes;
    if(!attributes)throw new Error('ArcGIS returned no demographic estimates for the incident area.');
    return{geography:attributes.StdGeographyName||attributes.sourceCountry||'1.6-kilometer incident ring',metrics:{totalPopulation:attributes.TOTPOP_CY,totalHouseholds:attributes.TOTHH_CY,averageHouseholdSize:attributes.AVGHHSZ_CY,medianAge:attributes.MEDAGE_CY,populationDensity:attributes.POPDENS_CY},source:'Current-year global demographic estimates via ArcGIS GeoEnrichment',retrievedAt:new Date()};
  }catch(error){
    console.warn('Popup report demographics were unavailable',error);
    return{error:error.message||'Demographic estimates were unavailable.'};
  }
}

function publishedFields(incident,attributes={}){
  const geometry=incident.geometry;
  const longitude=present(incident.longitude)?incident.longitude:geometry?.longitude;
  const latitude=present(incident.latitude)?incident.latitude:geometry?.latitude;
  return[
    ['Alert name',incident.type],['Incident category',incident.category],['Alert identifier',incident.id],['Published priority',incident.severity],
    ['Source',incident.source],['Source status',incident.status||'Active'],['Watch area',incident.area],['Published location',incident.location||incident.city],
    ['City / state',[attributes.loccity||incident.watchCity,attributes.locstate||incident.watchState].filter(Boolean).join(', ')],['Distance from watch-area center',present(attributes.alertdistance)?attributes.alertdistance+' miles':''],
    ['Watch-area point of contact',attributes.locpoc],['Watch-area phone',attributes.locphone],['Watch-area email',attributes.locemail],
    ['Longitude',longitude],['Latitude',latitude],['Source alert URL',incident.url]
  ].filter(([,value])=>present(value));
}

export async function createPopupIncidentReport(options){
  const incident=options.incident||{},geometry=options.geometry||incident.geometry,mapImage=await focusedMap(options.view,geometry),sops=await publishedSopDetails(options.sops,options.portal,options.token),demographics=options.includeDemographics?await demographicSnapshot(geometry,options.token):null,generated=new Date(),p=await createMissionInsightsPdf({title:'Mission Insights Decision Brief',subtitle:incident.type||'Watch Center incident',reportLabel:'EMAIL-READY INCIDENT BRIEF',branding:options.branding,user:options.user||'Authenticated user',colors:options.colors||{}});
  p.doc.setProperties({title:'Mission Insights Decision Brief',subject:incident.type||'Watch Center incident',author:options.user||'Authenticated user'});
  p.section('Executive incident summary');
  p.fieldGrid([['Alert ID',incident.id||'Unknown'],['Incident type',incident.category||incident.type||'Unknown'],['Source',incident.source||'Unknown'],['Watch area',incident.area||'Unknown'],['Location',incident.location||incident.city||'Unknown'],['Alert time',Number.isFinite(incident.startedAt)?new Date(incident.startedAt).toLocaleString():incident.time||'Unknown'],['Report generated',generated.toLocaleString()],['Prepared by',options.user||'Authenticated user']],3);
  p.severityLine('Published priority',incident.severity||'Unknown');
  p.section('Decision-maker synopsis');
  p.callout(incident.description||'No incident description was published.');
  p.callout('Immediate review: confirm source recency and corroboration; determine whether people, facilities, transportation, or mission continuity are affected; identify the decision owner and next update time; and record material actions in Workflow Manager.');
  p.section('Incident-focused operational map',320);
  if(mapImage)p.image(mapImage,'High-resolution ArcGIS operational map focused on the incident  ·  Current visible operational layers.');
  else p.callout('The incident-focused map image could not be captured. Use the published location and source link below to verify geography.','warning');
  p.section('Published alert and watch-area information');
  p.fieldGrid(publishedFields(incident,options.attributes),3);
  p.field('Published incident narrative',incident.description||'No incident narrative was published.');
  p.section('Initial impact screening');
  const baseline={Critical:25,High:19,Medium:12,Low:5}[incident.severity]??0;
  p.fieldGrid([['Published-priority baseline',baseline+' / 25'],['Mission asset relevance','Not yet assessed'],['People potentially affected','Not yet assessed'],['Operational footprint','Not yet assessed'],['Mission continuity','Not yet assessed'],['Direction and confidence','Not yet assessed']],3);
  p.callout('This is an initial screening from the published alert priority, not a completed Mission Insights impact assessment. Complete and save the scored assessment during triage or approval before treating it as authoritative.','warning');
  p.section('ArcGIS demographic decision-support context');
  if(demographics&&!demographics.error){const m=demographics.metrics||{};p.fieldGrid([['Study area',demographics.geography],['Total population',number(m.totalPopulation)],['Total households',number(m.totalHouseholds)],['Average household size',number(m.averageHouseholdSize)],['Median age',number(m.medianAge)],['Population density',number(m.populationDensity)],['Source',demographics.source],['Retrieved',demographics.retrievedAt.toLocaleString()]],3);p.line('Values are estimates for rapid decision support. Validate against the selected Business Analyst infographic and authoritative local sources before operational use.',7.5,false,5,[80,99,110])}
  else if(demographics?.error)p.callout('A live demographic snapshot was requested but could not be completed: '+demographics.error,'warning');
  else p.callout('Live demographic estimates were not requested. Generate a new report and approve the ArcGIS GeoEnrichment prompt to include a 1.6-kilometer incident-area snapshot.','warning');
  p.section('Applicable published Standard Operating Procedures');
  if(sops.length)for(const sop of sops){p.callout(sop.id+'  ·  '+sop.title+(sop.summary?'\nPublished summary: '+sop.summary:'')+'\nAuthorized document: '+options.sopUrl(sop.itemId));}
  else p.callout('No incident-specific SOP matched automatically. Review the complete Watch Center SOP index:\n'+options.sopUrl(options.sopIndex.itemId),'warning');
  p.line('Automated matching is advisory. Confirm document applicability, currency, approval status, and access before acting.',7.5,false,5,[80,99,110]);
  p.section('Workflow, accountability, and distribution status');
  p.fieldGrid([['Workflow Manager record','Not created'],['Impact assessment','Initial screening only'],['Demographic snapshot',demographics&&!demographics.error?'Included in this report':'Not included'],['Decision status','Not recorded'],['Teams notification','Not recorded'],['Authoritative audit history','Not available until triage']],3);
  p.callout('This email-ready brief contains the published alert and watch-area information available at generation time. It is not an authoritative Workflow Manager record. Triage the incident to retain impact, demographics, decisions, ownership, and append-only history.');
  if(incident.url)p.field('Open original source alert',incident.url);
  p.section('Decision-maker verification checklist');
  p.callout('Confirm the event is current and corroborated.\nConfirm the mapped location and affected watch area.\nConfirm whether personnel, facilities, transportation, utilities, or mission continuity are affected.\nConfirm the applicable SOP and decision owner.\nRecord the decision, next action, and next update time in Workflow Manager.');
  p.finish();
  const filename='incident-'+String(incident.id||'alert').replace(/[^A-Za-z0-9_-]+/g,'-')+'-decision-brief.pdf';
  p.doc.save(filename);
  return{filename,mapIncluded:!!mapImage,demographicsIncluded:!!demographics&&!demographics.error,sopCount:sops.length};
}
