const fs=require('node:fs'),assert=require('node:assert/strict')
const {JSDOM,VirtualConsole}=require('jsdom')
const manifest=require('./src/manifest.json')
const html=fs.readFileSync(manifest.toolId+'.html','utf8')
const errors=[]
async function test(mode,fixture){
 const w=new JSDOM(html,{runScripts:'dangerously',virtualConsole:new VirtualConsole().on('jsdomError',e=>errors.push(e))}).window
 try{
 const d=w.document,$=id=>d.getElementById(id)
 const input=(el,x)=>{el.value=x;el.dispatchEvent(new w.Event('input',{bubbles:true}))}
 const click=id=>$(id).click()
 const select=(el,i)=>{el.selectedIndex=i;el.dispatchEvent(new w.Event('change',{bubbles:true}))}
 const read=()=>w.eval('report')
 const weak=fixture==='weak',mass=weak?9000:4000
 $('mode').value=mode
 assert.equal(d.querySelector('#learn,#research,#task,#reveal'),null)
 click('run')
 assert.match($('error').textContent,/XY file/)
 click(fixture)
 assert.equal($('error').textContent,'')
 assert.equal(read().matches,5)
 assert.equal(read().offsets,1)
 if(weak)assert.equal(read().results.find(r=>r.trialZ===10).result.ppm.toFixed(2),'113.48')
 const raw=$('xy').value
 const identity=()=>JSON.stringify(read().results.map(r=>[r.m,r.trialZ,r.result.neutral]))
 const baseline=identity()
 const panel=$('plots').firstChild,q=s=>panel.querySelector(s)
 const note='Run <test> & check adjacent peaks'
 input(q('textarea'),note)
 input($('sample'),'A & B')
 const z=+q('.z').value
 q('.measure').click()
 assert.match(q('.readout').textContent,/adjacent peaks from the same isotope cluster/ )
 const picker=q('.measurePick')
 select(picker,2);select(picker,3)
 assert.equal(q('.gap'),null)
 assert.doesNotMatch(panel.textContent,/Infer charge|Spacing to test/)
 assert.equal(q('.readout').textContent,'Δm/z '+(1.00335483507/z).toFixed(6)+' · Estimated charge '+z+'+ if adjacent')
 assert.equal(identity(),baseline)
 // A deliberately skipped peak gives a different estimate. Nothing is applied.
 q('.measure').click()
 select(picker,1);select(picker,3)
 assert.ok(!q('.readout').textContent.includes('charge '+z+'+'))
 assert.equal(+q('.z').value,z)
 assert.equal(identity(),baseline)
 input(q('.z'),z+1)
 assert.notEqual(identity(),baseline)
 input(q('.z'),z)
 assert.equal(identity(),baseline)
 for(const order of ['high','low','strong','best']){
   $('sort').value=order
   fireSort()
   assert.equal(identity(),baseline)
   assert.equal(q('textarea').value,note)
 }
 function fireSort(){$('sort').dispatchEvent(new w.Event('change'))}
 assert.equal($('plots').lastChild.dataset.state,'offset')
 select(q('select'),2)
 assert.equal(panel.dataset.state,'offset')
 assert.equal(read().matches,4)
 let printed=0
 w.print=()=>printed++
 click('pdf')
 assert.equal(printed,1)
 assert.equal($('paper').children.length,3)
 assert.equal($('paper').querySelectorAll('svg').length,6)
 for(const plot of $('paper').querySelectorAll('svg'))assert.equal(plot.getAttribute('viewBox'),'0 0 356 180')
 assert.ok(!html.includes('height:264mm'))
 assert.equal($('paper').querySelectorAll('footer').length,3)
 assert.ok($('paper').textContent.includes(note))
 assert.ok($('paper').textContent.includes('Edited'))
 assert.equal($('paper').querySelector('test'),null)
 assert.deepEqual([...$('paper').querySelectorAll('h3')].map(e=>e.textContent.split(' · ')[0]),[...$('plots').querySelectorAll('h3')].map(e=>e.textContent.split(' · ')[0]))
 q('.reset').click()
 assert.equal(identity(),baseline)
 await $('copy').onclick()
 assert.equal($('manualCopy').value.split('\n').length,7)
 let txt
 w.navigator.clipboard={writeText:async t=>{txt=t}}
 await $('copy').onclick()
 assert.match(txt,/Neutral Da/)
 for(const bad of ['-1','0','4,000','NaN','Infinity','1e','0x10']){
   input($('mass'),bad)
   click('run')
   assert.match($('error').textContent,/positive neutral mass/)
 }
 input($('mass'),'')
 click('run')
 assert.equal(identity(),baseline)
 assert.equal($('sort').value,'low')
 assert.ok($('best').disabled)
 assert.equal(d.querySelector('#plots [stroke-dasharray]'),null)
 assert.equal(q('textarea').value,note)
 click('pdf')
 assert.ok(!$('paper').textContent.includes('ppm'))
 input($('mass'),mass+100)
 click('run')
 assert.equal(identity(),baseline)
 assert.equal(read().matches,0)
 input($('mass'),mass)
 input($('pct'),.5)
 click('run')
 assert.equal(read().matches,weak?6:5)
 if(weak)assert.equal(read().results.find(r=>r.trialZ===10).m.toFixed(5),'901.00908')
 assert.equal($('xy').value,raw)
 click(fixture)
 input($('xy'),raw)
 assert.equal($('mass').value,'')
 click('run')
 assert.equal(identity(),baseline)
 click('clear')
 assert.equal($('plots').children.length,0)
 assert.deepEqual(errors,[])
 console.log(mode,fixture,'passed')
 }finally{w.close()}
}
;(async()=>{for(const mode of ['profile','centroid'])for(const example of ['demo','weak'])await test(mode,example)})()

function pointerTest(){
 const w=new JSDOM(html,{runScripts:'dangerously'}).window
 try{
 const d=w.document
 d.getElementById('demo').click()
 const card=[...d.querySelectorAll('article')].find(el=>el.querySelector('.z').value==='2'),svg=card.querySelector('svg')
 Object.defineProperty(svg,'clientWidth',{value:400})
 svg.setPointerCapture=()=>{}
 card.querySelector('.measure').click()
 for(const k of [1,2]){
   const clientX=32+(1.55+k+.008/1.00335483507)*356/12
   svg.onpointerdown({clientX})
   svg.onpointerup({clientX})
 }
 assert.match(card.querySelector('.readout').textContent,/2\+ if adjacent/)
 assert.match(svg.innerHTML,/stroke-width="2" d="M[^"]+ 14V5H/)
 console.log('Simulated pointer measurement passed')
 }finally{w.close()}
}
pointerTest()
