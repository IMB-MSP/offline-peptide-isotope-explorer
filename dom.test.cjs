const {JSDOM}=require('jsdom'),fs=require('node:fs'),assert=require('node:assert/strict')
const manifest=require('./src/manifest.json')
const html=fs.readFileSync(manifest.toolId+'.html','utf8')
assert.ok(html.includes(fs.readFileSync('LICENSE','utf8')))
assert.ok(!/<(?:script|img|link)[^>]+(?:src|href)=/i.test(html))
const {window:w}=new JSDOM(html,{runScripts:'dangerously'})
const d=w.document,$=id=>d.getElementById(id),fire=(el,type)=>el.dispatchEvent(new w.Event(type,{bubbles:true}))
assert.deepEqual(JSON.parse($('metadata').textContent),manifest)
assert.ok($('inputBox').open)
for(const mode of ['profile','centroid']){
  $('mode').value=mode
  $('demo').click()
  assert.equal($('plots').children.length,6,$('error').textContent)
  assert.equal(d.querySelectorAll('[data-state=match]').length,5)
  const panel=$('plots').children[2],q=s=>panel.querySelector(s)
  assert.equal(q('.error').textContent,'+2.00 ppm')
  const select=q('select')
  select.selectedIndex=2
  fire(select,'change')
  assert.equal(q('.value').textContent,'4001.0114 Da')
  assert.match(q('.message').textContent,/preceding/)
  q('.reset').click()
  assert.equal(q('.value').textContent,'4000.0080 Da')
  $('mass').value=''
  $('run').click()
  assert.equal($('plots').children.length,6)
  $('weak').click()
  $('pct').value=.5;fire($('pct'),'input')
  $('run').click()
  assert.equal(d.querySelectorAll('.value').length,6)
  for(const v of d.querySelectorAll('.value'))assert.equal(v.textContent,'9000.0180 Da')
}
let saved
w.URL.createObjectURL=blob=>{saved=blob;return 'blob:local'}
w.HTMLAnchorElement.prototype.click=()=>{}
$('save').click()
const reader=new w.FileReader()
reader.onload=()=>{
 const record=JSON.parse(reader.result)
 assert.deepEqual(record.manifest,manifest)
 assert.equal(record.panels.length,6)
 assert.equal(record.synthetic,true)
 w.close()
 console.log('DOM and export passed')
}
reader.readAsText(saved)
$('clear').click()
assert.equal($('plots').children.length,0)
assert.ok($('work').hidden)
async function fileTest(){
 const {window:w}=new JSDOM(html,{runScripts:'dangerously'})
 const get=id=>w.document.getElementById(id)
 const fake={name:'<test>.txt',size:50,text:async()=> '501.007276466621 40\n501.509 100\n502.0106 70'}
 Object.defineProperty(get('file'),'files',{value:[fake]})
 await get('file').onchange()
 get('mode').value='centroid'
 get('run').click()
 assert.equal(w.document.querySelector('.value').textContent,'1000.0000 Da')
 assert.equal(get('best').hidden,true)
 get('mass').value=1000
 get('run').click()
 assert.equal(w.document.querySelector('.value').textContent,'1000.0000 Da')
 assert.ok(get('sourceLabel').textContent.includes(fake.name))
 assert.equal(w.document.querySelector('test'),null)
 fake.text=async()=> 'bad'
 await get('file').onchange()
 assert.equal(get('plots').children.length,0)
 assert.match(get('error').textContent,/Line 1/)
 w.close()
 console.log('File handler passed')
}
fileTest()
