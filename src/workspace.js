const $=id=>document.getElementById(id)
let report,ordered=[]
function sortPanels(){
  const order=$('sort').value
  const error=p=>Math.abs(p.row().result?.ppm??Infinity)
  ordered=panels.slice().sort((a,b)=>(order==='best'?error(a)-error(b):order==='strong'?b.height-a.height:order==='high'?b.center-a.center:0)||a.center-b.center)
  const list=$('plots')
  if(ordered.some((p,i)=>list.children[i]!==p.el)){
    const focus=document.activeElement
    const scroll=window.scrollY
    for(const p of ordered)list.append(p.el)
    if(list.contains(focus)){
      focus.focus({preventScroll:true})
      if(window.scrollY!==scroll)window.scrollTo(0,scroll)
    }
  }
}
function summarize(){
  $('manualCopy').hidden=true
  $('copied').textContent=''
  const {target,tolerance}=settings
  const {results}=assess(panels.map(p=>p.row()),target,tolerance,true)
  const matches=results.filter(r=>r.agrees).length
  const offsets=results.filter(r=>r.offset).length
  report={results:results.map(({reason,eligible,excluded,...r})=>r),matches,offsets}
  panels.forEach((p,i)=>p.showStatus(results[i]))
  $('stats').textContent=panels.length+' clusters'+(target?' · '+matches+' within ±'+tolerance+' ppm'+(offsets?' · '+offsets+' possible isotope offset'+(offsets===1?'':'s'):''):' · Provisional M₀ assignments')
  sortPanels()
}
function fields(p){
  const r=p.row(),a=report.results[r.id-1]
  return [r.id,Number.isInteger(r.trialZ)&&r.trialZ>0&&r.trialZ<=100?r.trialZ+'+':'—',
    format(r.m,6),format(r.result?.neutral,5),...(settings.target?[format(r.result?.ppm,2)]:[]),
    a.status==='No prediction'?'Provisional':a.status]
}
function headings(){return ['Cluster','z','M₀ m/z','Neutral Da',...(settings.target?['ppm']:[]),'Assessment']}
$('copy').onclick=async()=>{
  const lines=[[...headings(),'Assignment','Warning','Expected Da','Tolerance ppm']]
  for(const p of ordered){
    const r=p.record()
    lines.push([...fields(p),r.ownM||r.ownZ?'Edited':'Suggested',r.warning,settings.target??'',settings.target?settings.tolerance:''])
  }
  const text=lines.map(row=>row.join('\t')).join('\n')
  try{
    await navigator.clipboard.writeText(text)
    $('copied').textContent='Copied all clusters.'
  }catch{
    $('manualCopy').value=text
    $('manualCopy').hidden=false
    $('manualCopy').select()
    $('copied').textContent='Press Ctrl+C or ⌘C to copy.'
  }
}
function preparePrint(){
  const paper=$('paper')
  paper.replaceChildren()
  if(!panels.length)return
  const add=(parent,tag,text)=>{
    const el=document.createElement(tag)
    if(text!=null)el.textContent=text
    parent.append(el)
    return el
  }
  const sheets=[]
  function sheet(title){
    const page=add(paper,'section')
    sheets.push(page)
    add(page,'small','IMB-MSP   /   Peptide Isotope Explorer')
    add(page,'h2',title)
    return page
  }
  for(let i=0;i<ordered.length;i+=14){
    const page=sheet('Spectrum assessment')
    add(page,'p',source+' · '+settings.mode+' · '+data.points.length+' XY points')
    add(page,'p',settings.from+'+ to '+settings.to+'+ · '+settings.pct+'% threshold · '+(settings.target?settings.target+' Da expected':'No prediction')+' · '+$('stats').textContent)
    if(!i&&$('sample').value)add(page,'p',$('sample').value)
    const table=add(page,'table'),head=table.insertRow()
    headings().forEach(v=>add(head,'th',v))
    for(const p of ordered.slice(i,i+14)){
      const tr=table.insertRow()
      fields(p).forEach(v=>add(tr,'td',v))
    }
    add(page,'p','Positive protonated ions. M = z × (M₀ m/z − '+H+'). '+(settings.target?'Neutral ppm uses observed minus expected mass.':'')+' Estimated spacing ≈ 1.003355 / z. Check weak leading peaks and overlapping ions.')
  }
  for(let i=0;i<ordered.length;i+=4){
    const page=sheet('Isotope clusters')
    const grid=add(page,'div')
    grid.className='printGrid'
    for(const p of ordered.slice(i,i+4)){
      const r=p.record(),card=add(grid,'article')
      add(card,'h3',p.el.querySelector('h3').textContent+' · '+(r.ownM||r.ownZ?'Edited':'Suggested'))
      add(card,'p',p.el.querySelector('.prediction').textContent)
      card.append(p.draw(true))
      add(card,'p',r.evidence)
      add(card,'b',format(r.result?.neutral,5)+' Da'+(settings.target?' · '+format(r.result?.ppm,2)+' ppm':''))
      add(card,'p',fields(p).at(-1)+' · '+r.warning)
      if(r.measurement)add(card,'p','Measured Δm/z '+format(r.measurement.distance,6))
      if(r.note)add(card,'p',r.note)
    }
  }
  sheets.forEach((page,i)=>add(page,'footer','Provisional assignments   ·   App '+manifest.appVersion+'   ·   Engine '+manifest.engine.version+'   ·   '+manifest.referenceData[0].snapshot+'   ·   '+(i+1)+' / '+sheets.length))
}
window.addEventListener('beforeprint',preparePrint)
window.addEventListener('afterprint',()=>$('paper').replaceChildren())
$('pdf').onclick=()=>{preparePrint();window.print()}
