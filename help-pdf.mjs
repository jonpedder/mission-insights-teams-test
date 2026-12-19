const clean=value=>String(value??'').replace(/\s+/g,' ').trim();

export function createHelpPdfGenerator(options){
  const margin=44,pageWidth=612,pageHeight=792,contentWidth=pageWidth-margin*2,contentBottom=728;
  const getJsPDF=()=>options.getJsPDF?.();

  function writer(doc,logo,documentTitle){
    let y=104;
    const brand=()=>options.drawBrand(doc,logo);
    const newPage=()=>{doc.addPage();brand();y=104};
    const ensure=height=>{if(y+height>contentBottom)newPage()};
    const space=amount=>{y+=amount};
    const text=(value,{size=9,bold=false,color=[35,35,35],indent=0,leading=4,bullet='',keep=0}={})=>{
      const source=clean(value);if(!source)return;
      doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor(...color);
      const bulletWidth=bullet?12:0,lines=doc.splitTextToSize(source,contentWidth-indent-bulletWidth),lineHeight=size+leading;
      if(keep)ensure(Math.min(keep,lines.length)*lineHeight);
      lines.forEach((line,index)=>{ensure(lineHeight);if(index===0&&bullet)doc.text(bullet,margin+indent,y);doc.text(line,margin+indent+bulletWidth,y);y+=lineHeight});
    };
    const heading=(value,level=2)=>{const size=level<=2?14:11;ensure(size+13);space(level<=2?8:5);text(value,{size,bold:true,color:[0,59,92],leading:5,keep:2});space(2)};
    const callout=(value,warning=false)=>{const source=clean(value);if(!source)return;doc.setFont('helvetica','normal');doc.setFontSize(9);const lines=doc.splitTextToSize(source,contentWidth-26),height=lines.length*13+16;ensure(Math.min(height,70));doc.setFillColor(warning?255:244,warning?247:248,warning?232:250);doc.setDrawColor(warning?242:0,warning?140:59,warning?40:92);doc.setLineWidth(2);doc.rect(margin,y,contentWidth,height,'FD');y+=12;doc.setTextColor(35);for(const line of lines){if(y+13>contentBottom){newPage();doc.setTextColor(35)}doc.text(line,margin+13,y);y+=13}y+=8};
    const facts=dl=>{const rows=[...dl.querySelectorAll(':scope > dt')].map(dt=>[clean(dt.textContent),clean(dt.nextElementSibling?.textContent)]);for(const[label,value]of rows){ensure(29);text(label,{size:8,bold:true,color:[80,80,80],leading:3});text(value||'—',{size:9,indent:12,leading:4});space(3)}};
    const list=(el,ordered=false)=>{let number=0;for(const li of el.querySelectorAll(':scope > li')){number++;text(li.textContent,{size:9,indent:8,bullet:ordered?number+'.':'•',leading:4,keep:2});space(3)}};
    const decisionGrid=el=>{for(const card of el.querySelectorAll(':scope > .decision')){ensure(42);text(card.querySelector('strong')?.textContent,{size:10,bold:true,color:[0,59,92],leading:4});text(card.querySelector('span')?.textContent,{size:9,indent:10,leading:4});space(6)}};
    const teamsCard=el=>{
      heading('Adaptive Card example',3);
      text(el.querySelector('.teams-example__brand strong')?.textContent,{size:11,bold:true,color:[0,59,92]});
      text(el.querySelector('.teams-example__eyebrow')?.textContent,{size:8,bold:true,color:[160,105,0]});
      text(el.querySelector('.teams-example__body h3')?.textContent,{size:13,bold:true,leading:5});
      text(el.querySelector('.teams-example__byline')?.textContent,{size:9,bold:true});space(4);
      for(const block of el.querySelectorAll('.teams-example__status > div')){text(block.querySelector('span')?.textContent,{size:8,bold:true,color:[80,80,80]});text(block.querySelector('strong')?.textContent,{size:11,bold:true,indent:10});space(3)}
      for(const section of el.querySelectorAll('.teams-example__context,.teams-example__section')){heading(section.querySelector('h4')?.textContent,3);const dl=section.querySelector('dl');if(dl)facts(dl);else text(section.querySelector('p')?.textContent,{size:9})}
      text(el.querySelector('.teams-example__footer strong')?.textContent,{size:9,bold:true,color:[0,59,92]});
      for(const span of el.querySelectorAll('.teams-example__footer span'))text(span.textContent,{size:8,color:[90,90,90]});
      text([...el.querySelectorAll('.teams-example__action')].map(action=>action.textContent).join('   |   '),{size:9,bold:true,color:[0,59,92]});space(7);
    };
    const imageData=img=>{if(!img?.complete||!img.naturalWidth)return null;try{const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;canvas.getContext('2d').drawImage(img,0,0);return canvas.toDataURL('image/jpeg',.86)}catch{return null}};
    const figure=el=>{const img=el.querySelector('img'),data=imageData(img);if(data){const height=Math.min(225,contentWidth*img.naturalHeight/img.naturalWidth);ensure(height+28);doc.addImage(data,'JPEG',margin,y,contentWidth,height,undefined,'FAST');y+=height+8}text(el.querySelector('figcaption')?.textContent,{size:8,color:[90,90,90],leading:4});space(5)};
    const render=async el=>{
      if(!el||el.matches?.('summary,.no-print,button'))return;
      if(el.matches?.('h1,h2')){heading(el.textContent,2);return}
      if(el.matches?.('h3,h4,h5,h6')){heading(el.textContent,3);return}
      if(el.matches?.('figure.screenshot')){figure(el);return}
      if(el.matches?.('.teams-example')){teamsCard(el);return}
      if(el.matches?.('.decision-grid')){decisionGrid(el);return}
      if(el.matches?.('.callout')){callout(el.textContent,el.classList.contains('warning'));return}
      if(el.matches?.('ol')){list(el,true);return}
      if(el.matches?.('ul')){list(el,false);return}
      if(el.matches?.('dl')){facts(el);return}
      if(el.matches?.('p')){text(el.textContent,{size:9,leading:4,keep:2});space(6);return}
      const children=[...el.children];if(children.length){for(const child of children)await render(child);return}
      text(el.textContent,{size:9,leading:4});
    };
    const section=async element=>{for(const child of [...element.children])await render(child)};
    const finish=()=>{const total=doc.getNumberOfPages();for(let page=1;page<=total;page++){doc.setPage(page);doc.setDrawColor(180);doc.line(margin,754,pageWidth-margin,754);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(90);doc.text(documentTitle,margin,770);const number='Page '+page+' of '+total;doc.text(number,pageWidth-margin-doc.getTextWidth(number),770)}};
    return{brand,newPage,ensure,space,text,heading,section,finish,setY:value=>{y=value},getY:()=>y};
  }

  async function downloadSection(id,button){
    const JsPDF=getJsPDF(),section=document.getElementById(id);if(!section)return;if(!JsPDF){alert('PDF download is unavailable. Please reload the app and try again.');return}
    const original=button.innerHTML;button.disabled=true;button.textContent='Building PDF…';options.status?.('Building PDF…');
    try{const branding=options.getBranding(),doc=new JsPDF({unit:'pt',format:'letter'}),logo=await options.getLogoData(),title=clean(section.querySelector('.help-section-title')?.textContent||'Help section'),w=writer(doc,logo,title);w.brand();doc.setProperties({title:branding.appName+' — '+title,subject:branding.appName+' operator help',author:branding.appName});w.heading(title,2);w.text('Operator Guide · Generated '+new Date().toLocaleString(),{size:8,color:[90,90,90]});await w.section(section);w.finish();options.save(doc,title.replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').toLowerCase()+'.pdf')}
    catch(error){console.error(error);alert('Unable to download this help PDF: '+error.message)}finally{button.disabled=false;button.innerHTML=original}
  }

  async function downloadGuide(button){
    const JsPDF=getJsPDF();if(!JsPDF){alert('PDF library is unavailable. Use Browser print instead.');return}
    const original=button.innerHTML;button.disabled=true;button.textContent='Building PDF…';options.status?.('Building PDF…');
    try{const branding=options.getBranding(),sections=[...document.querySelectorAll('#helpPanel .help-card')],doc=new JsPDF({unit:'pt',format:'letter'}),logo=await options.getLogoData(),w=writer(doc,logo,branding.appName+' Operator Guide'),toc=[];w.brand();doc.setProperties({title:branding.appName+' Operator Guide',subject:'Operational application help and configuration',author:branding.appName});w.text(branding.appName+' Operator Guide',{size:22,bold:true,color:[0,59,92],leading:7});w.text('Operations, workflow, reports, distribution, and configuration',{size:11,color:[70,70,70],leading:7});w.text('Generated '+new Date().toLocaleString(),{size:9,color:[90,90,90],leading:12});w.heading('Table of contents',2);let firstSection=true;for(const section of sections){if(firstSection){w.newPage();firstSection=false}else{w.ensure(110);w.space(10)}const title=clean(section.querySelector('.help-section-title')?.textContent);toc.push({title,page:doc.getNumberOfPages()});w.heading(title,2);await w.section(section);w.space(10)}doc.setPage(1);let tocY=190;doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(35);for(const row of toc){if(tocY>728){doc.addPage();options.drawBrand(doc,logo);tocY=104}const page=String(row.page),lines=doc.splitTextToSize(row.title,contentWidth-doc.getTextWidth(page)-20);doc.text(lines[0],margin,tocY);doc.text(page,pageWidth-margin-doc.getTextWidth(page),tocY);tocY+=15;for(const extra of lines.slice(1)){doc.text(extra,margin+12,tocY);tocY+=15}}w.finish();options.save(doc,(branding.appName||'application').replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').toLowerCase()+'-operator-guide.pdf')}
    catch(error){console.error(error);alert('Unable to generate the help PDF: '+error.message)}finally{button.disabled=false;button.innerHTML=original}
  }

  return{downloadSection,downloadGuide};
}
