const $ = key=>document.querySelector(key)
const tools = ['Lathe','Laser cutter','Cylindrical grinder','Drill press','Polishing wheel','Press brake']
const parts = ['Shaft','Shim','Spindle','Bracket','Sleeve','Mount','Cross-drilled pin','Cover']
const percent = x=>(100*x).toFixed(1).replace(/\.0$/,'')+'%'
let choices, current, named
function classify(steps) {
  const method=session.methods[session.method]
  choices=method.plans
  $('#methodTitle').textContent=method.name
  $('#methodInfo').textContent=method.description
  $('#bench').hidden=!choices.length

  const menu=(ids,label)=>ids.slice(0,-1).map((id,i)=>`<option value="${i+1}">${label(id)}</option>`).join('')
  $('#rowCut').innerHTML=menu(final.rows,machine)
  $('#colCut').innerHTML=menu(final.cols,part)
  $('#cuts').hidden=!choices.length||session.k>2
  $('#key').hidden=!choices.length
  let previous={rows:data.map((_,i)=>i),cols:Array.from(data[0],(_,i)=>i)}
  $('#passes').innerHTML=steps.map(({rows,cols},i)=>{
    const scores=(ids,name,bits)=>ids.map(id=>{
      const binary=bits(id)
      return name(id)+' '+binary+' = '+parseInt(binary,2)
    }).join(' &nbsp; · &nbsp; ')
    const left=scores(rows,machine,r=>previous.cols.map(c=>data[r][c]).join(''))
    const right=scores(cols,part,c=>rows.map(r=>data[r][c]).join(''))
    previous={rows,cols}
    return `<h3>Pass ${i+1}${i===steps.length-1?' · unchanged':''}</h3><b>Machines</b><p>${left}</p><b>Parts after sorting machines</b><p>${right}</p>`
  }).join('')
  if(session.method!==0) $('#passes').innerHTML=method.trace.map(line=>'<p>'+line+'</p>').join('')
  const key=JSON.stringify([session.k,final.rows,final.cols])
  if(session.boundary?.key!==key)session.boundary=null
  const saved=session.boundary
  draw((saved&&choices.find(p=>p.i===saved.i&&p.j===saved.j))||choices[0])
}
function draw(plan) {
  current=plan
  table('#result',final.rows,final.cols,false)
  $('#auto').textContent=plan&&session.k>2?session.k+' cells · Automatic boundaries maximise efficacy within this ordering.':''
  explain(plan)
  showProduction()
  if(!plan){
    $('#formula').textContent=''
    $('#metrics').innerHTML=''
    $('#insight').textContent='A two-cell comparison needs at least two machines, two parts and one required operation.'
    return
  }
  showComparison(plan)
  const {i,j,inside,outside,area,total,holes,score}=plan
  $('#rowCut').value=i
  $('#colCut').value=j
  $('#best').disabled=plan===choices[0]
  const exceptions=[]
  const blocks=groups(final,plan)
  $('#key').innerHTML=blocks.map((_,k)=>'<span style="color:'+palette[k]+'">■ Cell '+(k+1)+'</span>').join('')+'<span>1* Outside assigned cell</span>'
  $('#result').querySelectorAll('td').forEach((td,index)=>{
    const a=final.rows[Math.floor(index/final.cols.length)],b=final.cols[index%final.cols.length]
    const k=blocks.findIndex(g=>g.rows.includes(a)&&g.cols.includes(b))
    const item=td.firstElementChild
    let label='Outside'
    if(k>=0){
      const g=blocks[k]
      label='Cell '+(k+1)
      td.style.background=palette[k]+'20'
      td.style.color=palette[k]
      item.style.background=data[a][b]==='1'?palette[k]:'transparent'
      if(a===g.rows[0])td.classList.add('north')
      if(a===g.rows.at(-1))td.classList.add('south')
      if(b===g.cols[0])td.classList.add('west')
      if(b===g.cols.at(-1))td.classList.add('east')
    }else if(data[a][b]==='1'){
      label='Exception'
      td.className='exception'
      item.textContent='1*'
      exceptions.push(part(b)+' on '+machine(a))
    }
    item.title=machineName(a)+' / '+partName(b)+' · '+label
    item.setAttribute('aria-label',item.title+(data[a][b]==='1'?', required':', unused'))
  })
  $('#metrics').innerHTML=[
    [percent(score),'Grouping efficacy','Fit after accounting for gaps'],
    [inside+' / '+total,'Inside the cells','Required pairs within a cell'],
    [outside,'Exceptions','Pairs crossing cell boundaries'],
    [percent(inside/area),'Cell density',inside+' of '+area+' positions filled']
  ].map(([value,label,note])=>`<div><small>${label}</small><strong>${value}</strong><span>${note}</span></div>`).join('')
  let title=outside?'Exceptions · '+exceptions.slice(0,5).join(', ')+(outside>5?' and '+(outside-5)+' more':''):'All required pairs fall inside the two cells'
  let note='The highlighted pairs need machines outside their assigned cell. Check their operation sequences and batch sizes before changing the layout.'
  if(!outside) note='No part needs a machine from the other cell in this routing.'
  if(session.k===2 && session.method===0 && plan===choices[0] && named && data.join()===samples[2].join()){
    title='The pin still needs the drill press'
    note='P7 is turned, ground and polished in Cell 1. Its cross-hole needs the drill press (D) in Cell 2. How many pins travel between the cells each shift?'
  }
  if(session.k===2 && session.method===0 && plan===choices[0] && session.example===0 && data.join()===samples[0].join()){
    title='A and F handle the same three parts'
    note='P1 and P5 stay in Cell 1. P2 also needs C in Cell 2. Before moving C, check what that would mean for P3, P6 and P7.'
  }
  $('#insight').innerHTML='<b>'+title+'</b><p>'+note+'</p>'
  $('#formula').textContent='Current efficacy: '+inside+' ÷ ('+total+' + '+holes+') = '+percent(score)+'. Density: '+inside+' ÷ '+area+' = '+percent(inside/area)+'.'
  $('#comparison').textContent=choices.length+(choices.length===1?' split':' splits')+' evaluated · Highest score in this ordering: '+percent(choices[0].score)

}
$('#cuts').onchange=()=>{
  const i=+$('#rowCut').value,j=+$('#colCut').value
  session.boundary={key:JSON.stringify([session.k,final.rows,final.cols]),i,j}
  draw(choices.find(x=>x.i===i && x.j===j))
}
$('#best').onclick=()=>{session.boundary=null;draw(choices[0])}


function showComparison(plan) {
  const positions=data.length*data[0].length
  const exact=session.methods.find(x=>x.name.startsWith('Exact'))
  $('#benchNote').textContent='Each row shows the highest efficacy for that method. '+(exact?exact.trace[0].split('.')[0]+' checked by exact search.':'Unrestricted search requires two cells and at most 16 machines and parts combined.')
  $('#scores tbody').innerHTML=session.methods.map(({name,plans},i)=>{
    const p=plans[0],m=measures(p,positions,session.weight)
    return `<tr class="${i===session.method?'selected':''}"><th scope="row">${name}</th>
      <td><div style="--value:${percent(p.score)}">${percent(p.score)}</div></td>
      <td>${percent(m.efficiency)}</td><td>${percent(m.coverage)}</td><td>${percent(m.density)}</td>
      <td>${p.holes}</td><td>${p.outside}</td></tr>`
  }).join('')
  const m=measures(plan,positions,session.weight)
  $('#compareHint').textContent=(plan===choices[0]?'Displayed split':'Manual split · '+percent(plan.score)+' efficacy')+' · '+percent(m.efficiency)+' efficiency · '+percent(m.coverage)+' coverage · '+plan.holes+' gaps. Change Method above to inspect another matrix.'
}
