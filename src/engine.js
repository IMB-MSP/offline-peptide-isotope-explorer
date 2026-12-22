const {proton:H,spacing:D}=manifest.referenceData[0]
function check(ok,message){if(!ok) throw Error(message)}
function parseXY(text){
  check(text.length<=35000000,'Limit input to 35 MB.')
  const rows=[]
  const decimal=/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i
  let line=0, header=false
  for(const raw of text.split(/\r\n?|\n/)){
    line++
    const s=raw.trim()
    if(!s||s.startsWith('#'))continue
    if(!rows.length&&!header&&/^(?:m\/?z|mass|x)[\s,;]+(?:intensity|abundance|counts|y)(?:\s*\(cps\))?$/i.test(s)){header=true;continue}
    const pair=s.split(/[,;]/.test(s)?/\s*[,;]\s*/:/\t/.test(s)?/ *\t */:/\s+/)
    const [x,y]=pair.map(Number)
    check(pair.length===2&&pair.every(v=>decimal.test(v))&&x>0&&x<=1e6&&y>=0&&y<=1e100,
      'Line '+line+' needs two numbers. Use positive m/z and non-negative intensity with decimal points.')
    rows.push({x,y})
    check(rows.length<=400000,'Limit input to 400,000 points.')
  }
  rows.sort((a,b)=>a.x-b.x)
  const points=[]
  let max=0
  for(const p of rows){
    if(points.at(-1)?.x===p.x)points.at(-1).y=Math.max(points.at(-1).y,p.y)
    else points.push(p)
    max=Math.max(max,p.y)
  }
  check(points.length>=3&&max>0,'Supply at least three distinct m/z values and one positive intensity.')
  return {points,max,duplicates:rows.length-points.length}
}
function lower(a,x){
  let l=0,r=a.length
  while(l<r){const i=(l+r)>>1;if(a[i].x<x)l=i+1;else r=i}
  return l
}
function nearest(a,x,tol){
  const i=lower(a,x),p=a[i-1],q=a[i]
  const best=!q||p&&x-p.x<=q.x-x?p:q
  return best&&Math.abs(best.x-x)<=tol?best:null
}
function pick(data,mode,pct){
  check(['profile','centroid'].includes(mode)&&pct>=.01&&pct<=100,'Select a format and a threshold from 0.01 to 100%.')
  const a=data.points
  check(mode!=='profile'||a.length>=20,'Profile traces need 20 or more distinct points. For a peak list select Centroid.')
  return a.filter(({y},i)=>{
    if(y<data.max*(pct/100))return false
    if(mode==='centroid')return true
    if(!i||i===a.length-1||a[i-1].y>y||a[i+1].y>=y)return false
    let left=y,right=y
    for(let j=1;j<=9;j++){
      left=Math.min(left,a[i-j]?.y??y)
      right=Math.min(right,a[i+j]?.y??y)
    }
    return y-Math.max(left,right)>=Math.max(data.max*.00006,y*.015)
  })
}
function spacing(chain){
  const gaps=chain.slice(1).map((p,i)=>p.x-chain[i].x).sort((a,b)=>a-b)
  const n=gaps.length
  return n?(gaps[n>>1]+gaps[(n-1)>>1])/2:null
}
function calculate(m,z,target){
  check(Number.isInteger(z)&&z>=1&&z<=100,'Charge must be an integer from 1 to 100.')
  check(m>H&&m<=1e6,'Enter M₀ m/z above the proton mass and at most 1,000,000.')
  check(target===null||target>=.000001&&target<=1e8,'Enter a valid neutral mass.')
  const neutral=z*(m-H),pred=target===null?null:target/z+H
  return {neutral,pred,delta:pred===null?null:neutral-target,ppm:pred===null?null:(neutral-target)/target*1e6,
    mzPpm:pred===null?null:(m-pred)/pred*1e6}
}
// Anchor every search to the first apex, preventing cumulative spacing drift.
function series(peaks,start,z){
  const gap=D/z, chain=[start]
  for(let k=1;k<10;k++){
    const p=nearest(peaks,start.x+k*gap,Math.min(.025,.08*gap))
    if(!p)break
    chain.push(p)
  }
  return chain
}
function discover(peaks,limit=Infinity,minZ=2,maxZ=10){
  check(limit===Infinity||Number.isInteger(limit)&&limit>=1,'Invalid cluster limit.')
  check(Number.isInteger(minZ)&&Number.isInteger(maxZ)&&minZ>=1&&maxZ<=20&&minZ<=maxZ,'Choose ascending charges from 1 to 20.')
  check(peaks.length<=20000,'Over 20,000 peaks. Raise the threshold for discovery.')
  const hits=[]
  for(let z=minZ;z<=maxZ;z++){
    for(const p of peaks){
      const chain=series(peaks,p,z)
      if(chain.length<3)continue
      const top=chain.reduce((a,b)=>a.y>b.y?a:b)
      hits.push({z,chain,top,score:top.y*Math.min(7,chain.length)})
    }
  }
  hits.sort((a,b)=>b.score-a.score)
  const used=new Set(),out=[]
  for(const hit of hits){
    if(hit.chain.filter(p=>used.has(p)).length>=2||used.has(hit.top))continue
    hit.chain.forEach(p=>used.add(p))
    out.push({...hit,first:hit.chain[0],center:hit.chain[0].x})
    if(out.length===limit)break
  }
  return out
}
function targeted(peaks,target,from,to){
  check(target>=.000001&&target<=1e8,'Enter a neutral mass from 0.000001 to 100,000,000 Da.')
  check(Number.isInteger(from)&&Number.isInteger(to)&&from>=1&&to<=20&&from<=to,'Use ascending charges from 1 to 20.')
  const out=[]
  for(let z=from;z<=to;z++){
    const center=target/z+H,gap=D/z
    const first=nearest(peaks,center,.35*gap)
    // Keep downstream evidence visible even if the predicted first peak is absent.
    const anchor=first||nearest(peaks,center+gap,.35*gap)
    out.push({z,center,first,chain:anchor?series(peaks,anchor,z):[]})
  }
  return out
}
function example(weak,mode){
  const lines=['m/z,intensity']
  for(let z=weak?10:7;z>=(weak?5:2);z--){
    const gap=D/z,base=(weak?9000.018:4000.008)/z+H
    const heights=weak?[1.7,9,26,60,89,100,88,68,46,28,13,7]:[z===5?0:17,73,100,84,55,27,11,4]
    for(let i=-200;i<=(heights.length+1)*100;i++){
      const k=Math.round(i/100)
      const y=(heights[k]||0)*Math.exp(-(((i-100*k)/6)**2)/2)*(1-Math.abs((weak?7:4)-z)*.18)
      if(mode==="centroid"&&(i%100||!y))continue
      lines.push((base+i*gap/100).toFixed(9)+','+y.toFixed(5))
    }
  }
  return lines.join('\n')
}

// Two measured positions, assumed adjacent. Never mutate an assignment.
function measurePair(a,b){
  check([a,b].every(x=>Number.isFinite(x)&&x>0)&&a!==b,'Choose two different peaks.')
  const distance=Math.abs(b-a),z=Math.round(D/distance)
  return {a,b,distance,charge:z>=1&&z<=100?z:null,expected:z>=1&&z<=100?D/z:null}
}
function assess(rows,target,tolerance,discovery){
  check(Number.isFinite(tolerance)&&tolerance>0&&tolerance<=1000,'Use a tolerance above 0 and at most 1000 ppm.')
  const limit=target*tolerance/1e6
  // Allow only roundoff from subtracting nearly equal Da values.
  const within=(error,mass)=>Math.abs(error)<=limit+4*Number.EPSILON*Math.max(target,mass)
  const results=rows.map(row=>{
    const {result:r,observed,excluded,trialZ,originalCharge,range}=row
    const supported=!!r&&observed>=3
    const agrees=supported&&target!==null?within(r.delta,r.neutral):null
    let offset=null
    if(r&&target!==null&&!within(r.delta,r.neutral)){
      const k=Math.round(r.delta/D)
      if([1,2].includes(k)&&within(r.delta-k*D,r.neutral))offset=k
    }
    const status=offset?'Possible M+'+offset:
      !r&&range?'Outside input range':
      !supported?'M₀ unresolved':
      agrees===null?'No prediction':agrees?'Within tolerance':'Outside tolerance'
    const reason=excluded?'Excluded':discovery?'Discovery':trialZ!==originalCharge&&r?'Trial charge':
      !supported?'Insufficient evidence':''
    return {...row,offset,status,agrees,reason,eligible:!reason}
  })
  const eligible=results.filter(r=>r.eligible)
  const sorted=eligible.map(r=>r.result.neutral).sort((a,b)=>a-b)
  const n=sorted.length
  const median=n?(sorted[(n-1)>>1]+sorted[n>>1])/2:null
  return {results,median,medianPpm:n&&target!==null?(median-target)/target*1e6:null,
    count:n,within:eligible.filter(r=>r.agrees).length,total:rows.length,tolerance}
}
