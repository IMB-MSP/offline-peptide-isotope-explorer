const format=(n,d=5)=>n==null?'—':n.toFixed(d)
const signed=(n,d=2)=>(n>0?'+':'')+format(n,d)
let original='',data,peaks,panels=[],settings,source='',synthetic=false,loading=0
$('version').textContent='v'+manifest.appVersion+' · Development'
$('metadata').textContent=JSON.stringify(manifest,null,2)
$('version').onclick=()=>$('about').showModal()
$('close').onclick=()=>$('about').close()
function invalidate(){
  panels=[]
  $('work').hidden=true
  $('plots').replaceChildren()
  $('paper').replaceChildren()
  $('error').textContent=''
  $('sourceLabel').textContent='XY spectrum'
}
$('mode').onchange=()=>{
  $('options').textContent='Settings · '+$('mode').selectedOptions[0].textContent
  if(!synthetic)return
  const weak=source.includes('9 kDa')
  $('xy').value=example(weak,$('mode').value)
  data=null

}
// A practice prediction belongs to its example until the user edits it.
let examplePrediction=false
$('mass').oninput=()=>{examplePrediction=false}
function detachExample(){
  if(examplePrediction)$('mass').value=''
  examplePrediction=false
  synthetic=false
  $('sample').value=''
  invalidate()
}
$('xy').oninput=()=>{
  loading++
  $('run').disabled=false
  $('file').value=''
  original=''
  source='Pasted data'
  detachExample()
  data=null
}
$('file').onchange=async()=>{
  const f=$('file').files[0]
  if(!f)return
  const id=++loading
  detachExample()
  $('xy').value=''
  data=null
  invalidate()
  $('run').disabled=true
  try{
    check(f.size<=35000000,'File exceeds 35 MB.')
    const text=await f.text()
    if(id!==loading)return
    data=parseXY(text)
    original=text
    source=f.name
    $('sourceLabel').textContent=source+' · '+data.points.length+' points'
  }catch(e){if(id===loading)$('error').textContent=e.message}
  finally{if(id===loading)$('run').disabled=false}
}
function clearAll(){
  loading++
  $('settings').reset()
  $('same').checked=false
  $('labels').checked=true
  $('sample').value=''
  $('options').textContent='Settings · Profile XY'
  $('inputBox').open=true
  $('tol').value='5'
  $('run').disabled=false
  data=null
  peaks=null
  original=''
  source=''
  examplePrediction=false
  synthetic=false
  invalidate()
}
$('clear').onclick=()=>{clearAll();$('xy').focus()}
function practice(weak,withMass=true){
  const mode=$('mode').value
  $('advanced').open=weak
  clearAll()
  $('mode').value=mode
  $('mass').value=withMass?(weak?9000:4000):''
  $('options').textContent='Settings · '+$('mode').selectedOptions[0].textContent
  source=weak?'Synthetic · 9 kDa':'Synthetic · 4 kDa'
  synthetic=true
  examplePrediction=withMass
  $('xy').value=example(weak,mode)
  analyse()
}
$('demo').onclick=()=>practice(false)
$('weak').onclick=()=>practice(true)
$('settings').onsubmit=e=>{e.preventDefault();analyse()}
function analyse(){
  try{
    const raw=$('mass').value.trim(),mode=$('mode').value
    const target=raw?Number(raw):null
    check(!raw||/^[+]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw)&&target>=.000001&&target<=1e8,'Enter a positive neutral mass in Da or leave it blank.')
    check(data||$('xy').value.trim(),'Open an XY file or paste m/z and intensity.')
    if(!data){original=$('xy').value;data=parseXY(original)}
    const pct=+$('pct').value,from=+$('from').value,to=+$('to').value,tolerance=+$('tol').value
    check(tolerance>0&&tolerance<=1000,'Choose a tolerance above 0 and at most 1000 ppm.')
    const next=pick(data,mode,pct)
    const hits=discover(next,Infinity,from,to)
    check(hits.length,'No clusters found. Check the data type or lower the threshold.')
    const reuse=panels.length&&settings.mode===mode&&settings.pct===pct&&settings.from===from&&settings.to===to
    const notes=panels.map(p=>p.record()).filter(r=>r.note)
    const carried=new Map()
    if(!reuse)for(const r of notes){
      const matches=hits.filter(h=>h.z===r.originalCharge&&h.chain.filter(pt=>r.originalChain.some(old=>old.x===pt.x)).length>=2)
      check(matches.length===1&&!carried.has(matches[0]),'A note cannot be linked uniquely after this change. Save your current report and clear the affected note before rerunning.')
      carried.set(matches[0],r.note)
    }
    settings={mode,target,pct,from,to,tolerance}
    peaks=next
    $('error').textContent=''
    $('work').hidden=false
    $('inputBox').open=false
    $('sourceLabel').textContent=source+' · '+mode+' · '+data.points.length.toLocaleString()+' points'+(target?' · '+target+' Da':'')+' · Edit input'
    $('best').disabled=$('best').hidden=!target
    $('sort').value=target?'best':'low'
    if(reuse)panels.forEach(p=>p.update(false))
    else{
      $('plots').replaceChildren()
      panels=hits.map(createPanel)
      panels.forEach((p,i)=>{
        const note=p.el.querySelector('textarea')
        note.value=carried.get(hits[i])||''
        note.oninput()
      })
    }
    summarize()
    redraw()
  }catch(e){$('inputBox').open=true;$('advanced').open=true;$('error').textContent=e.message+(panels.length?' Previous results are still displayed.':'')}
}
function redraw(){panels.forEach(p=>p.draw())}
$('sort').onchange=sortPanels
$('same').onchange=$('labels').onchange=redraw
window.addEventListener('resize',redraw)
function createPanel(hit,index){
  const el=document.createElement('article')
  el.innerHTML=`<div class="line"><h3></h3><span class="prediction"></span></div>
  <svg role="img"></svg>
  <div class="line"><span class="value"></span><span class="error"></span><span class="assessment"></span></div>
  <p class="evidence"></p>
  <details><summary>Inspect peaks &amp; calculations <span class="noted"></span></summary>
  <div class="line"><span class="message"></span><div><button aria-label="Zoom in">+</button> <button aria-label="Zoom out">−</button> <button>Fit</button></div></div>
  <label>Candidate M₀ · detected peaks in view<select></select></label>
  <div class="row"><label>Trial M₀ m/z<input type="number" step="any" class="mono"></label><label>Charge<input type="number" class="z"></label></div>
  <p class="math"></p><div class="line"><button class="reset">Reset panel</button><button class="measure" aria-pressed="false">Measure Δm/z</button></div>
  <select class="measurePick" aria-label="Select a peak to measure" hidden></select>
  <p role="status" class="readout"></p>
  <label>Cluster notes<textarea rows="2" maxlength="180" placeholder="Add an observation for the report"></textarea></label></details>`
  const q=s=>el.querySelector(s)
  const [plus,minus,fit,reset]=el.querySelectorAll('button')
  const mono=q('.mono'),charge=q('.z'),select=q('select'),svg=q('svg')
  const measure=q('.measure'),picker=q('.measurePick')
  let measuring=false,anchor=null,pair=null,ownM=false,ownZ=false,observedCount=0
  const {center,first,chain,z}=hit,gap=D/z
  // A centroid list starts at the first retained peak, not the scan boundary.
  const margin=settings.mode==='centroid'?gap*.35:0
  const outside=center<data.points[0].x-margin||center>data.points.at(-1).x+margin
  const start=Math.max(0,center-1.55*gap),width=Math.max(12,chain.length+3)*gap
  let lo=start,span=width,m,trialZ,result,kind,warning
  const height=data.points.slice(lower(data.points,start),lower(data.points,start+width)).reduce((v,p)=>Math.max(v,p.y),0)
  const note=q('textarea')
  note.oninput=()=>{q('.noted').textContent=note.value?'· Note added':''}
  function row(){return {id:index+1,originalCharge:z,m,trialZ,result,observed:observedCount,warning}}
  function showStatus(r){
    q('.assessment').textContent=r.status==='No prediction'?'':r.status
    el.dataset.state=r.offset?'offset':r.agrees?'match':r.agrees===false?'outside':r.status==='No prediction'?'plain':'review'
  }
  const p={el,center,height,draw,row,update,showStatus,record:()=>({
    id:index+1,note:note.value,measurement:pair,ownM,ownZ,ownGap:false,
    center,originalCharge:z,originalChain:chain,kind,m,trialZ,
    trialInput:{mz:mono.value,charge:charge.value,spacing:''},
    spacingTest:null,result,warning,lo,span,
    evidence:q('.evidence').textContent,calculation:q('.math').textContent
  })}
  function restore(){
    lo=start;span=width
    ownM=ownZ=measuring=false
    pair=anchor=null
    measure.setAttribute('aria-pressed','false')
    measure.textContent='Measure Δm/z'
    picker.hidden=true
    q('.readout').textContent=''

    mono.value=first?.x??''
    charge.value=z
    kind=first?'automatic':'unassigned'
    update(false)
    if(el.isConnected)summarize()
  }
  function update(refresh=true){
    m=mono.valueAsNumber
    trialZ=charge.valueAsNumber
    result=null
    warning=''
    let observed=[],med=null
    try{
      check(Number.isInteger(trialZ)&&trialZ>=1&&trialZ<=100,'Check charge (1–100).')
      if(Number.isFinite(m)){
        result=calculate(m,trialZ,settings.target)
        const picked=nearest(peaks,m,0)
        if(picked)observed=series(peaks,picked,trialZ)
        med=spacing(observed)
        if(!picked)warning='Manual value · unverified'
        else if(nearest(peaks,m-D/trialZ,.06*D/trialZ))warning='Check preceding peak'

        else if(observed.length<3)warning='Insufficient spacing evidence'
        else warning='Candidate only'
      }else{
        warning=mono.validity.badInput?'Invalid trial m/z':outside?'Outside input range':'No M₀ selected'
        if(trialZ===z){observed=chain;med=spacing(chain)}
      }
    }catch(e){warning=e.message}
    const validZ=Number.isInteger(trialZ)&&trialZ>0&&trialZ<=100
    const pred=validZ&&settings.target?settings.target/trialZ+H:null
    q('h3').textContent='Cluster '+(index+1)+' · '+(validZ?trialZ+'+':'?')+(trialZ!==z?' trial':'')
    q('.prediction').textContent=pred?'Predicted '+format(pred)+' m/z':'Window '+format(center)+' m/z'
    q('.value').textContent=result?format(result.neutral,4)+' Da':'— Da'
    q('.error').textContent=result?.ppm!=null?signed(result.ppm)+' ppm':''
    q('.message').textContent=warning
    q('.message').className='message'+(warning==='Candidate only'?'':' warn')
    q('.evidence').textContent=(result?'M₀ '+format(m):'M₀ —')+' · '+observed.length+' linked peaks · Δ '+format(med)
    q('.math').textContent=(validZ?'z ≈ 1.003355 / Δ(m/z). Expected Δm/z ≈ '+format(D/trialZ,6)+'. ':'')+
      (result?trialZ+' × ('+m+' − '+H+') = '+format(result.neutral,6)+' Da. ':'')+
      (result?.pred!=null?'Neutral error '+signed(result.delta,6)+' Da. m/z error '+signed(m-result.pred,6)+' ('+signed(result.mzPpm)+' ppm). ':'')+
      (trialZ!==z?'The view stays at the original charge window. ':'')
    observedCount=observed.length
    if(el.isConnected){
      draw()
      if(refresh)summarize()
    }
  }
  function draw(printing=false){
    const plot=printing?svg.cloneNode(false):svg
    const w=printing?356:svg.clientWidth||400,L=32,R=w-12,base=150
    const X=x=>L+(x-lo)/span*(R-L)
    const a=data.points.slice(lower(data.points,lo),lower(data.points,lo+span))
    const visible=peaks.slice(lower(peaks,lo),lower(peaks,lo+span))
    const max=$('same').checked?data.max:a.reduce((v,p)=>Math.max(v,p.y),0)||1
    const Y=y=>base-118*y/max
    const pred=settings.target&&trialZ>=1&&trialZ<=100&&Number.isInteger(trialZ)?settings.target/trialZ+H:null
    let s=''
    for(const v of [0,50,100]){
      const y=base-v*1.18
      s+=`<path stroke="#d8dce5" d="M${L} ${y}H${R}"/><text x="1" y="${y+4}">${v}%</text>`
    }
    const ticks=Math.max(2,Math.floor((R-L)/90))
    for(let i=0;i<ticks;i++){
      const x=lo+span*(i+.5)/ticks
      s+=`<text x="${X(x)}" y="168" text-anchor="middle">${format(x,span<.1?5:3)}</text>`
    }
    s+='<text x="'+(w-22)+'" y="168">m/z</text>'
    if(pred!==null&&pred>=lo&&pred<lo+span)s+=`<path stroke="#a53518" stroke-width="1.6" stroke-dasharray="4 3" d="M${X(pred)} 12V150"/>`
    let path=''
    const sticks=settings.mode==='centroid'
    // Bound plot complexity by retaining the highest point in each subpixel bin.
    let prev=null
    for(let i=0;i<a.length;i++){
      let pt=a[i]
      if(a.length>w*4){
        const bin=Math.floor(X(pt)*2)
        while(i+1<a.length&&Math.floor(X(a[i+1])*2)===bin){i++;if(a[i].y>pt.y)pt=a[i]}
      }
      const x=X(pt.x).toFixed(2),y=Y(pt.y).toFixed(2)
      path+=sticks?'M'+x+' 150V'+y:(!prev||pt.x-prev.x>gap*.6?'M':'L')+x+' '+y
      prev=pt.x
    }
    s+='<path stroke="#384b9b" stroke-width="1.65" fill="none" d="'+path+'"/>'
    const selected=Number.isFinite(m)&&nearest(visible,m,0)
    if(selected)s+=`<circle cx="${X(m)}" cy="${Y(selected.y)}" r="4" fill="#1c2540"/>`
    const labels=[]
    if($('labels').checked)for(const pt of [selected,...visible.slice().sort((a,b)=>b.y-a.y)].filter(Boolean)){
      const x=X(pt.x),y=Y(pt.y)-9
      if(x<39||x>w-34||labels.some(t=>Math.abs(t.x-x)<72&&Math.abs(t.y-y)<17))continue
      labels.push({x,y})
      s+=`<text x="${x}" y="${y}" text-anchor="middle" stroke="#fffef9" stroke-width="3" paint-order="stroke">${format(pt.x,4)}</text>`
      if(labels.length>=7)break
    }
    if(pair&&Math.min(pair.a,pair.b)>=lo&&Math.max(pair.a,pair.b)<lo+span){
      s+='<path stroke="#a53518" fill="none" stroke-width="2" d="M'+X(pair.a)+' 14V5H'+X(pair.b)+'V14"/>'
    }
    if(anchor!==null)s+='<path stroke="#a53518" d="M'+X(anchor)+' 10V150"/>'
    plot.setAttribute('viewBox','0 0 '+w+' 180')
    plot.innerHTML='<g font-size="11" fill="#37435c">'+s+'</g>'
    plot.setAttribute('aria-label',q('h3').textContent+' spectrum. '+q('.evidence').textContent)
    if(printing)return plot
    select.replaceChildren(new Option('Leave unassigned',''))
    const options=visible.slice(0,500)
    if(selected&&!options.includes(selected))options.push(selected)
    for(const pt of options)select.add(new Option(format(pt.x,6)+' · '+format(pt.y/data.max*100,2)+'% of base peak',pt.x))
    if(visible.length>500){
      const extra=new Option('Zoom in for remaining peaks','')
      extra.disabled=true
      select.add(extra)
    }
    if(measuring){
      picker.replaceChildren(new Option(anchor===null?'Choose first peak':'Choose a different peak',''))
      for(const opt of Array.from(select.options).slice(1))picker.add(opt.cloneNode(true))
    }
    if(Number.isFinite(m)&&!selected)select.add(new Option('Trial · '+m,m))
    select.value=Number.isFinite(m)?String(m):''
  }
  measure.onclick=()=>{
    measuring=!measuring
    anchor=pair=null
    picker.hidden=!measuring
    measure.setAttribute('aria-pressed',String(measuring))
    measure.textContent=measuring?'Cancel measure':'Measure Δm/z'
    q('.readout').textContent=measuring?'Select two adjacent peaks from the same isotope cluster.':''
    draw()
  }
  function takePoint(x){
    if(anchor===null){
      anchor=x
      q('.readout').textContent='First peak '+format(x,6)+' · select an adjacent peak in this cluster.'
    }else if(anchor===x){
      q('.readout').textContent='Choose a different peak.'
    }else{
      pair=measurePair(anchor,x)
      anchor=null
      measuring=false
      picker.hidden=true
      measure.setAttribute('aria-pressed','false')
      measure.textContent='Measure again'
      showMeasurement()
    }
    draw()
  }
  function showMeasurement(){
    if(pair)q('.readout').textContent='Δm/z '+format(pair.distance,6)+(pair.charge?' · Estimated charge '+pair.charge+'+ if adjacent':' · Check adjacency')
  }
  picker.onchange=()=>{if(picker.value)takePoint(+picker.value)}
  function choose(x){
    ownM=true
    mono.value=x
    kind=x?'selected':'unassigned'
    update()
  }
  select.onchange=()=>choose(select.value)
  mono.oninput=()=>{ownM=true;kind=mono.value?'manual':'unassigned';update()}
  charge.oninput=()=>{ownZ=true;update()}
  function zoom(f,anchor=.5){
    const next=Math.min(width*5,Math.max(.015,span*f))
    lo=Math.max(0,lo+(span-next)*anchor);span=next;draw()
  }
  plus.onclick=()=>zoom(.65)
  minus.onclick=()=>zoom(1.5)
  fit.onclick=()=>{lo=start;span=width;draw()}
  reset.onclick=restore
  svg.style.userSelect='none'
  svg.onwheel=e=>{
    if(!e.shiftKey)return
    e.preventDefault()
    zoom(e.deltaY<0?.8:1.25,(e.clientX-svg.getBoundingClientRect().left-32)/(svg.clientWidth-44))
  }
  let drag=null
  svg.onpointerdown=e=>{drag={x:e.clientX,lo};svg.setPointerCapture(e.pointerId)}
  svg.onpointermove=e=>{
    if(!drag||Math.abs(e.clientX-drag.x)<4)return
    drag.moved=true
    lo=Math.max(0,drag.lo-(e.clientX-drag.x)*span/(svg.clientWidth-44))
    draw()
  }
  svg.onpointercancel=()=>drag=null
  svg.onpointerup=e=>{
    if(drag&&!drag.moved){
      const x=lo+(e.clientX-svg.getBoundingClientRect().left-32)*span/(svg.clientWidth-44)
      const pt=nearest(peaks,x,Math.min(.45*gap,12*span/(svg.clientWidth-44)))
      if(pt){if(measuring)takePoint(pt.x);else choose(String(pt.x))}
    }
    drag=null
  }
  restore()
  return p
}
$('save').onclick=()=>{
  const record={schemaVersion:3,manifest,source,synthetic,settings,report,sample:$('sample').value,
    displayOrder:ordered.map(p=>p.row().id),
    spacingAssumption:'Two distinct observed peaks assumed adjacent. Charge rounded from reference spacing divided by absolute measured spacing.',
    toleranceUnits:'neutral ppm',
    conventions:'Positive [M+zH]z+, neutral Da, x=m/z, y=input intensity, observed minus predicted, neutral ppm relative to target. Approximate carbon spacing. All candidates provisional.',
    display:{shared:$('same').checked,labels:$('labels').checked,sort:$('sort').value},
    originalXY:original,duplicatesMerged:data.duplicates,panels:panels.map(p=>p.record())}
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(record)],{type:'application/json'}))
  link.download=manifest.toolId+'-'+manifest.appVersion+'.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
invalidate()
