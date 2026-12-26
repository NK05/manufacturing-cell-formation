const samples = [
  ['11001000','00100001','01100110','00010001','00110110','11001000'],
  ['101010','010101','101000','010100','001010','000101'],
  ['10101010','01010101','10100010','01010110','00101010','00010101'],
  null,
  ['0010010','1011010','0011000','0011000','0100111'],
  ['100100100','010010110','001001001','100100100','010010010','001001001']
]
const machine = i=>String.fromCharCode(65+i)
const part = j=>'P'+(j+1)
let data, final
// A draft exists only while the text editor owns input. Exports use applied data.
const session = {k:2,weight:0.5,method:0,example:2, original:[], draft:null}
const modified = ()=>data.join()!==session.original.join()
const exampleName = ()=>$('#example').options[session.example].text
function table(target, rows, cols, editable) {
  const cells = rows.map(i=>'<tr><th scope="row">'+machine(i)+(named?'<span class="tool">'+tools[i]+'</span>':'')+'</th>'+cols.map(j=>{
    const active = data[i][j]==='1'
    const style = active?'on':''
    const label = machineName(i)+', '+partName(j)
    return '<td>'+(editable?
      `<button data-row="${i}" data-col="${j}" class="${style}" title="${label}" aria-label="${label}" aria-pressed="${active}">${active?'1':'·'}</button>`:
      `<span class="${style}">${active?'1':'·'}</span>`)+'</td>'
  }).join('')+'</tr>').join('')
  $(target).innerHTML = `<table aria-label="${editable?'Original':'Grouped'} routing" style="min-width:${(cols.length+1)*34}px"><tr><th scope="col" class="${named?'wide':''}">M</th>${cols.map(j=>'<th scope="col" title="'+partName(j)+'">'+part(j)+'</th>').join('')}</tr>${cells}</table>`
}
function render() {
  named = session.example===2
  $('#example').selectedIndex=session.example
  $('#modified').hidden=!modified()
  $('#reset').textContent=session.example===3?'Restore custom input':'Reset matrix'
  const steps = rank(data)
  const limit=Math.min(6,data.length,data[0].length)
  session.k=Math.max(2,Math.min(session.k,limit))
  $('#cellCount').innerHTML=Array.from({length:Math.max(1,limit-1)},(_,i)=>'<option>'+(i+2)+'</option>').join('')
  $('#cellCount').value=session.k
  $('#cellCount').disabled=limit<2
  const old=session.methods?.[session.method]
  session.methods=study(data,steps,session.k,$('#coefficient').value)
  if(old)session.method=Math.max(0,session.methods.findIndex(x=>old.link?x.link===old.link:x.name===old.name))
  if(!session.methods[session.method]) session.method=0
  $('#method').innerHTML=session.methods.map((m,i)=>'<option value="'+i+'">'+m.name+'</option>').join('')
  $('#method').value=session.method
  final=session.methods[session.method].order
  table('#source',data.map((_,i)=>i),Array.from(data[0],(_,i)=>i),true)

  const count = data.join('').split('1').length-1
  $('#stats').textContent = data.length+' machines  ·  '+data[0].length+' parts  ·  '+count+' required pairs'
  $('#active').textContent=exampleName()+' · '+session.methods[session.method].name+' · '+(limit<2?'No split':session.k+' cells')
  classify(steps)
  showTree()
}
function load(i, original=samples[i]) {
  session.k=i===5?3:(i===3?session.k:2)
  session.example=i
  session.production=null
  session.boundary=null
  session.original=original.slice()
  data=original.slice()
  render()
}
$('#source').onclick=e=>{
  if(session.draft || !e.target.matches('button')) return
  const {row,col}=e.target.dataset
  const bits=[...data[row]]
  bits[col]=bits[col]==='1'?'0':'1'
  data[row]=bits.join('')
  render()
  $(`[data-row="${row}"][data-col="${col}"]`).focus()
}
$('#source').onkeydown=e=>{
  const key=e.key
  if(!e.target.matches('button') || !['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(key)) return
  e.preventDefault()
  const r=Number(e.target.dataset.row)+(key==='ArrowDown')-(key==='ArrowUp')
  const c=Number(e.target.dataset.col)+(key==='ArrowRight')-(key==='ArrowLeft')
  $(`[data-row="${r}"][data-col="${c}"]`)?.focus()
}
function openEditor(newCustom=false) {
  if(session.draft) return
  const controls=document.querySelectorAll('nav button, nav select, #applyTree, #resetFlow, #inputs input, #similarity select, #setup select, #views button, .actions button, #source button, #cuts button, #cuts select')
  session.draft={newCustom, enabled:[...controls].filter(el=>!el.disabled)}
  session.draft.enabled.forEach(el=>{el.disabled=true})
  $('#example').selectedIndex=session.example
  $('#editTitle').textContent=newCustom?'New custom routing':'Edit routing'
  $('form').hidden=false
  $('textarea').value=data.join('\n')
  $('[role=alert]').textContent=''
  $('textarea').focus()
}
function closeEditor() {
  if(!session.draft) return
  session.draft.enabled.forEach(el=>{el.disabled=false})
  session.draft=null
  $('form').hidden=true
  $('#edit').focus()
}
$('#edit').onclick=()=>openEditor()
$('#example').onchange=e=>e.target.selectedIndex===3?openEditor(true):load(e.target.selectedIndex)
$('#reset').onclick=()=>{data=session.original.slice();session.boundary=null;render()}
$('#close').onclick=closeEditor
$('textarea').onkeydown=e=>{if(e.key==='Escape') closeEditor()}
$('form').onsubmit=e=>{
  e.preventDefault()
  if(!session.draft) return
  const next=$('textarea').value.trim().split(/\r?\n/).map(s=>s.trim().replace(/\s*,\s*/g,',').replace(/([01]),(?=[01])/g,'$1'))
  try {rank(next)} catch(err){$('[role=alert]').textContent=err.message;return}
  const replace=session.draft.newCustom || next.length!==data.length || next[0].length!==data[0].length
  closeEditor()
  if(replace) return load(3,next)
  if(data.join()===next.join()) return
  data=next
  render()
}
$('#download').onclick=()=>{
  const {rows,cols}=final
  const csv=[['Machine',...cols.map(part)],...rows.map(i=>[machine(i),...cols.map(j=>data[i][j])])]
  saveFile('grouped-routing.csv','text/csv',csv.map(row=>row.join(',')).join('\r\n'))
}
$('#summary').onclick=downloadReport
$('#method').onchange=e=>{session.method=Number(e.target.value);render()}
$('#cellCount').onchange=e=>{session.k=+e.target.value;render()}
$('#coefficient').onchange=()=>render()
$('#weight').onchange=e=>{session.weight=Number(e.target.value);if(current)draw(current)}
load(5)
