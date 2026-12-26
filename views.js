const palette=['#087568','#5754ac','#126495','#98465d','#697126','#754896']
$('#views').onclick=e=>{
  if(!e.target.dataset.view)return
  for(const btn of $('#views').children){
    btn.setAttribute('aria-pressed',btn===e.target)
    $('#'+btn.dataset.view).hidden=btn!==e.target
  }
  if(e.target.dataset.view==='similarity')showTree()
}
function showTree(){
  const method=session.methods[session.method]
  if(method.link && session.previousLink!==method.link)$('#treeLink').value=method.link
  session.previousLink=method.link
  const axis=$('#axis').selectedIndex?'parts':'machines'
  const label=axis==='parts'?part:machine
  const link=$('#treeLink').value
  const {root,sim,merges}=session.methods.find(m=>m.link===link)[axis]
  const ids=root.ids
  const same=method.link===link
  $('#treeState span').textContent=same?'Tree and layout use '+method.name+'.':('Exploring '+$('#coefficient').value+' '+link+' linkage. The layout and report use '+method.name+'.')
  $('#applyTree').hidden=same
  $('#treeInfo').textContent=$('#coefficient').value+' · '+link+' linkage. Darker squares mean more shared requirements. Select a square to inspect the pair.'
  $('#heat').innerHTML='<table style="min-width:'+((ids.length+1)*46)+'px"><tr><th></th>'+ids.map(i=>'<th>'+label(i)+'</th>').join('')+'</tr>'+ids.map(i=>'<tr><th>'+label(i)+'</th>'+ids.map(j=>{
    const s=sim[i][j]
    return '<td><button data-i="'+i+'" data-j="'+j+'" aria-label="'+label(i)+' and '+label(j)+' '+s.toFixed(3)+'" style="color:'+(s>.55?'white':'#092f3e')+';background:hsl(174 66% '+(96-73*s)+'%)">'+s.toFixed(2)+'</button></td>'
  }).join('')+'</tr>').join('')+'</table>'
  const vectors=axis==='machines'?data:Array.from(data[0],(_,j)=>data.map(s=>s[j]).join(''))
  function inspect(i,j){
    const matches=Array.from(vectors[i],(v,k)=>v==='1'&&vectors[j][k]==='1'?(axis==='parts'?machine:part)(k):'').filter(Boolean)
    $('#pair').textContent=label(i)+' and '+label(j)+' · '+sim[i][j].toFixed(3)+' · Shared: '+(matches.join(', ')||'none')
  }
  const pair=merges[0]
  inspect(pair?pair.left.ids[0]:0,pair?pair.right.ids[0]:0)
  $('#heat').onclick=e=>{if(e.target.dataset.i!==undefined)inspect(+e.target.dataset.i,+e.target.dataset.j)}
  const height=ids.length*42+48
  let svg='<svg role="img" aria-label="Similarity tree with merge scores listed below" viewBox="0 0 430 '+height+'" style="width:100%;min-width:355px"><g font-size="12" fill="#34505b">'
  for(let tick=0;tick<=4;tick++){
    const x=30+tick*83
    svg+='<path stroke="#dfe8ea" stroke-dasharray="3 4" d="M'+x+' 26V'+height+'"/><text x="'+x+'" text-anchor="middle" y="15">'+tick/4+'</text>'
  }
  function branch(node){
    const x=30+332*node.score
    if(!node.left){
      const y=48+ids.indexOf(node.ids[0])*42
      svg+='<circle cx="362" cy="'+y+'" r="4" fill="#087568"/><text x="376" y="'+(y+4)+'">'+label(node.ids[0])+'</text>'
      return {x,y}
    }
    const a=branch(node.left),b=branch(node.right)
    svg+='<path d="M'+a.x+' '+a.y+'H'+x+'V'+b.y+'H'+b.x+'" fill="none" stroke="#087568" stroke-width="2"/>'
    return {x,y:(a.y+b.y)/2}
  }
  branch(root)
  $('#tree').innerHTML=svg+'</g></svg>'
  $('#merges').innerHTML=merges.map(m=>'<p>'+m.left.ids.map(label).join(', ')+' + '+m.right.ids.map(label).join(', ')+' at '+m.score.toFixed(3)+'</p>').join('')
}
$('#applyTree').onclick=()=>{
  session.method=session.methods.findIndex(m=>m.link===$('#treeLink').value)
  render()
  $('[data-view=layout]').click()
}
$('#axis').onchange=showTree
$('#treeLink').onchange=showTree

function showProduction(){
  const key=data.join()
  if(!session.production){
    session.production={key,edits:new Set()}
    const field=(name,value,type='number')=>'<input type="'+type+'" aria-label="'+name+'" value="'+value+'">'
    const tables=(headers,rows)=>'<div class="overflow"><table><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr>'+rows.join('')+'</table></div>'
    $('#inputs').innerHTML='<p>Default sequences follow machine letters. Check actual visit order before interpreting moves. Same-size edits keep entered values. Untouched sequences follow the matrix. Changing example or dimensions starts a new scenario.</p><div class="plots">'+
      tables(['Part','Units','Visit order','Alternative'],Array.from(data[0],(_,j)=>{
        const path=data.map((r,i)=>r[j]==='1'?machine(i):'').join('')
        return '<tr class="job"><th>'+part(j)+'</th><td>'+field(part(j)+' units',path?30:0)+'</td><td>'+field(part(j)+' sequence',path,'text')+'</td><td>'+field(part(j)+' alternative',path,'text')+'</td></tr>'
      }))+tables(['Machine','Min / visit','Hours'],data.map((_,i)=>'<tr class="resource"><th>'+machine(i)+'</th><td>'+field(machine(i)+' minutes',4)+'</td><td>'+field(machine(i)+' hours',8)+'</td></tr>'))+'</div><label>Cost per unit crossing '+field('Move cost',2)+'</label><p>Use letters in visit order. The base route must include each required machine once. Alternatives may substitute machines or repeat visits. The layout stays fixed.</p>'
  }else if(session.production.key!==key){
    // Preserve user-entered sequences, even when the revised route needs review.
    document.querySelectorAll('.job').forEach((tr,j)=>{
      const path=data.map((r,i)=>r[j]==='1'?machine(i):'').join('')
      const [units,base,alt]=tr.querySelectorAll('input')
      for(const field of [base,alt])if(!session.production.edits.has(field))field.value=path
      if(!session.production.edits.has(units))units.value=path?30:0
    })
    session.production.key=key
  }
  computeFlow()
}
$('#resetFlow').onclick=()=>{session.production=null;showProduction()}
function computeFlow(){
  session.flow=null
  $('#summary').disabled=true
  $('#exportNotice').hidden=true
  $('#flowWarning').hidden=$('#warning').hidden
  $('#flowWarning').textContent=$('#warning').textContent
  document.querySelectorAll('#inputs input').forEach(el=>el.removeAttribute('aria-invalid'))
  if(!current){$('#outputs').textContent='Form cells to estimate production flow.';return}
  try{
    const invalid=(field,message)=>{field.setAttribute('aria-invalid','true');throw Error(message)}
    const number=(input,min=0)=>{
      const x=Number(input.value)
      if(input.value===''||!Number.isFinite(x)||x<min||x>1e7)invalid(input,'Check '+input.getAttribute('aria-label')+' (range '+min+' to 10,000,000).')
      return x
    }
    const base=[],alt=[],minutes=[],hours=[]
    document.querySelectorAll('.job').forEach((tr,j)=>{
      const [volume,a,b]=tr.querySelectorAll('input'),units=number(volume)
      if(!Number.isInteger(units))invalid(volume,'Use whole units for '+part(j)+'.')
      const route=el=>[...el.value.toUpperCase().replace(/[ ,>-]/g,'')].map(x=>x.charCodeAt(0)-65)
      const original=route(a),alternative=route(b)
      const required=data.flatMap((r,i)=>r[j]==='1'?[i]:[])
      if(original.slice().sort((a,b)=>a-b).join()!==required.join()||units&&!original.length)
        invalid(original.length||required.length?a:volume,'Check '+part(j)+' sequence. Required machines: '+(required.map(machine).join(', ')||'none. Set units to 0')+'.')
      if(alternative.some(i=>i<0||i>=data.length)||units&&!alternative.length)invalid(b,'Check '+part(j)+' alternative.')
      base.push({units,route:original})
      alt.push({units,route:alternative})
    })
    document.querySelectorAll('.resource').forEach(tr=>{
      const [t,h]=tr.querySelectorAll('input')
      minutes.push(number(t,0.0001));hours.push(number(h,0.0001))
    })
    const cost=number($('#inputs input[aria-label="Move cost"]'))
    const calc=jobs=>scenario(groups(final,current),jobs,minutes,hours,cost)
    session.flow={base,alt,minutes,hours,cost,results:[calc(base),calc(alt)]}
    renderComparison(session.flow)
    $('#summary').disabled=false
  }catch(e){
    $('#outputs').textContent=e.message
    $('#exportNotice').hidden=false
    $('#exportNotice').textContent=e.message+' Fix the highlighted input in Production flow to save a full report. Matrix CSV is still available.'
  }
}
function flowLines(s){
  return s.flows.flatMap((row,i)=>row.map((n,j)=>n?'Cell '+(i+1)+' → '+(j+1)+': '+n:'')).filter(Boolean).join(' · ')||'No intercell moves'
}
$('#inputs').oninput=e=>{session.production.edits.add(e.target);computeFlow()}
function productionReport(){
  const f=session.flow
  if(!f)return ['Flow omitted: invalid or incomplete inputs.']
  return ['Illustrative flow per shift. Cost per crossing: '+f.cost,
    ...f.base.map((a,j)=>part(j)+' units '+a.units+' routes '+a.route.map(machine).join('')+' / '+f.alt[j].route.map(machine).join('')),
    ...f.minutes.map((t,i)=>machine(i)+' minutes per visit '+t+' available hours '+f.hours[i]),
    ...f.results.map((s,i)=>(i?'Alternative':'Base')+' moves '+s.moves+' cost '+s.expense.toFixed(2)+' weighted coverage '+(s.coverage===null?'—':percent(s.coverage))+'; '+flowLines(s)+'; utilisation '+s.util.map(percent).join(', '))]
}

function renderComparison({results:[base,alt]}){
  const change=(a,b)=>a===b?'Unchanged':!a?'New':percent(Math.abs(b-a)/a)+(b<a?' lower':' higher')
  const peak=s=>Math.max(...s.util)
  const overload=s=>s.util.filter(u=>u>1).length
  const weighted=s=>s.coverage===null?'—':percent(s.coverage)
  const card=(name,a,b,delta)=>`<div><small>${name}</small><b>${a} → ${b}</b><span>${delta}</span></div>`
  const summary=[
    card('Unit crossings',base.moves,alt.moves,change(base.moves,alt.moves)),
    card('Handling cost',base.expense.toFixed(2),alt.expense.toFixed(2),change(base.expense,alt.expense)),
    card('Peak utilisation',percent(peak(base)),percent(peak(alt)),change(peak(base),peak(alt))),
    card('Over capacity',overload(base),overload(alt),change(overload(base),overload(alt)))
  ].join('')
  const scale=Math.max(1.2,peak(base),peak(alt))
  const bars=(label,a,b,limit,capacity=false)=>{
    const bar=(v,kind)=>`<div class="bar"><i class="${kind}" style="width:${100*v/limit}%"></i>${capacity?'<em style="left:'+100/limit+'%"></em>':''}</div>`
    const fmt=v=>capacity?percent(v):v
    return `<div class="line"><b>${label}</b><div>${bar(a,'base')}${bar(b,'alt')}</div><span class="${capacity&&Math.max(a,b)>1?'over':''}">${fmt(a)} / ${fmt(b)}</span></div>`
  }
  const use=base.util.map((v,i)=>bars(machine(i),v,alt.util[i],scale,true)).join('')
  const maxFlow=Math.max(1,...base.flows.flat(),...alt.flows.flat())
  const routes=base.flows.flatMap((row,i)=>row.map((v,j)=>v||alt.flows[i][j]?bars((i+1)+' → '+(j+1),v,alt.flows[i][j],maxFlow):'')).join('')
  const overloaded=base.util.flatMap((u,i)=>Math.max(u,alt.util[i])>1?[machine(i)]:[])
  $('#outputs').innerHTML=`<div class="legend"><b>Base</b> versus <b>Alternative</b></div>
    <section class="changes">${summary}</section>
    <div class="plots"><div><h3>Machine utilisation</h3><p>Vertical marker at 100% of available time</p>${use}
    ${overloaded.length?'<p class="over">Machines over capacity in at least one scenario: '+overloaded.join(', ')+'</p>':''}</div>
    <div><h3>Flow between cells</h3><p>Units per shift · source → destination</p>${routes||'<p>No intercell moves</p>'}
    <h3>Volume-weighted coverage</h3><p>${weighted(base)} base / ${weighted(alt)} alternative</p>
    <p>Check that the alternative sequence is feasible before using the comparison.</p></div></div>
    <details><summary>Workload in minutes per shift</summary>${base.loads.map((n,i)=>'<p>'+machineName(i)+' · '+n.toFixed(1)+' base / '+alt.loads[i].toFixed(1)+' alternative</p>').join('')}</details>`
}
