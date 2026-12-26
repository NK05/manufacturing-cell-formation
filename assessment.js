function assess(matrix, order, plan) {
  const warnings = []
  const rows = matrix.map((_,i)=>i)
  const cols = Array.from(matrix[0],(_,i)=>i)
  const idle = rows.filter(i=>!matrix[i].includes('1'))
  const unused = cols.filter(j=>matrix.every(row=>row[j]==='0'))
  if(idle.length) warnings.push('Machines without work: '+idle.map(machine).join(', ')+'.')
  if(unused.length) warnings.push('Parts without operations: '+unused.map(part).join(', ')+'.')
  if(matrix.every(row=>!row.includes('0')))
    warnings.push('Every part uses every machine. There are no distinct machine families.')
  else if(matrix.length>1 && new Set(matrix).size===1)
    warnings.push('All machines have identical routing. The score gives no evidence of distinct machine families.')
  else if(cols.length>1 && matrix.every(row=>new Set(row).size===1))
    warnings.push('All parts require the same machines. There are no distinct part families.')
  if(plan) {
    for(const [k,group] of groups(order,plan).entries()) {
      if(!group.rows.some(r=>group.cols.some(c=>matrix[r][c]==='1')))
        warnings.push('Cell '+(k+1)+' has no assigned work inside its boundaries.')
    }
  }
  return warnings
}
function groups({rows,cols},{i,j,blocks}) {
  if(blocks)return blocks
  return [{rows:rows.slice(0,i),cols:cols.slice(0,j)},
          {rows:rows.slice(i),cols:cols.slice(j)}]
}
function describeGroup(group) {
  return group.rows.map(machineName).join(', ')+' / '+group.cols.map(partName).join(', ')
}
function machineName(i) {return machine(i)+(named?' · '+tools[i]:'')}
function partName(j) {return part(j)+(named?' · '+parts[j]:'')}

function explain(plan) {
  const warnings=assess(data,final,plan)
  $('#warning').hidden=!warnings.length
  $('#warning').textContent=warnings.length?'Check this routing. '+warnings.join(' ')+' Treat the split as illustrative only.':''
  $('#insight').hidden=Boolean(warnings.length && plan)
  $('#summary').disabled=!plan
  $('#names').hidden=!plan
  if(!plan) return
  $('#names').innerHTML=groups(final,plan).map((group,k)=>
    '<div style="border-color:'+palette[k]+'"><b style="color:'+palette[k]+'">Cell '+(k+1)+'</b><p>'+group.rows.map(machineName).join(' &nbsp; · &nbsp; ')+'</p><p>'+group.cols.map(partName).join(' &nbsp; · &nbsp; ')+'</p></div>'
  ).join('')
}
function downloadReport() {
  if(!current || !session.flow || session.draft) return
  const {i,j,score,inside,total,holes,area,outside}=current
  const lines=['Machine and part grouping | '+session.k+' cells',
    'Density weight: '+percent(session.weight)+' | Coefficient: '+$('#coefficient').value,
    'Example: '+exampleName()+(modified()?' (edited)':''),
    'Method: '+session.methods[session.method].name,
    session.k>2?'Automatic ordered partition': 'Highest efficacy in this ordering across '+choices.length+' splits: '+percent(choices[0].score),
    session.k>2?'Boundaries listed below': 'Selected boundaries: after '+machine(final.rows[i-1])+' and '+part(final.cols[j-1]),
    'Grouping efficacy: '+percent(score)+' = '+inside+' / ('+total+' + '+holes+')',
    'Efficiency: '+percent(measures(current,data.length*data[0].length,session.weight).efficiency),
    'Coverage: '+percent(inside/total),
    'Density: '+percent(inside/area)+' = '+inside+' / '+area,
    ...groups(final,current).map((group,k)=>'Cell '+(k+1)+': '+describeGroup(group)),
    'Exceptions: '+outside]
  final.rows.forEach((r,a)=>final.cols.forEach((c,b)=>{
    if(!groups(final,current).some(g=>g.rows.includes(r)&&g.cols.includes(c)) && data[r][c]==='1') lines.push(partName(c)+' needs '+machineName(r))
  }))
  lines.push('', 'Comparison at each method’s best ordered split',
    'Method | Efficacy | Efficiency | Coverage | Density | Gaps | Exceptions')
  for(const method of session.methods) {
    const p=method.plans[0],m=measures(p,data.length*data[0].length,session.weight)
    lines.push([method.name,percent(p.score),percent(m.efficiency),percent(m.coverage),percent(m.density),p.holes,p.outside].join(' | '))
  }
  lines.push(...assess(data,final,current).map(s=>'Warning: '+s),
    'Check volumes, sequences and capacity before moving equipment.',
    '', 'Input matrix in original order',...data)
  lines.push('',...productionReport())
  saveFile('cell-analysis.txt','text/plain',lines.join('\r\n'))
}
function saveFile(name,type,content) {
  if(session.draft) return
  const link=document.createElement('a')
  link.download=name
  link.href='data:'+type+';charset=utf-8,'+encodeURIComponent(content)
  link.click()
}
