const calcLayouts=typeof module==='undefined'?layouts:require('./cells')
const calcOrders=typeof module==='undefined'?compareOrders:require('./methods').compareOrders
const shared=(a,b)=>Array.from(a).reduce((s,x,i)=>s+(x==='1'&&b[i]==='1'),0)
// Maximise I/(T+G) over k paired, contiguous, nonempty blocks.
// At a trial ratio a/b the DP maximises b*I-a*G. Stop at zero residual.
function partition(d,{rows,cols},k){
  if(k===2) return calcLayouts(d,{rows,cols})
  const m=rows.length,n=cols.length
  if(k>Math.min(m,n)) return []
  const prefix=Array.from({length:m+1},()=>new Int32Array(n+1))
  rows.forEach((r,i)=>cols.forEach((c,j)=>{
    prefix[i+1][j+1]=prefix[i][j+1]+prefix[i+1][j]-prefix[i][j]+Number(d[r][c])
  }))
  const total=prefix[m][n]
  if(!total)return []
  let a=0,b=1
  for(;;){
    let prev=[{x:0,y:0,inside:0,area:0,value:0}]
    for(let t=1;t<=k;t++){
      const next=[]
      for(let x=t===k?m:t;x<=m-k+t;x++) for(let y=t===k?n:t;y<=n-k+t;y++){
        let best=-Infinity,selected
        for(const p of prev){
          if(p.x>=x||p.y>=y)continue
          const inside=p.inside+prefix[x][y]-prefix[p.x][y]-prefix[x][p.y]+prefix[p.x][p.y]
          const area=p.area+(x-p.x)*(y-p.y)
          const value=(b+a)*inside-a*area
          if(value>best){best=value;selected={x,y,inside,area,value,prev:p}}
        }
        next.push(selected)
      }
      prev=next
    }
    const end=prev[0],{inside,area}=end,holes=area-inside
    if(end.value===a*total){
      const blocks=[]
      for(let p=end;p.prev;p=p.prev) blocks.unshift({rows:rows.slice(p.prev.x,p.x),cols:cols.slice(p.prev.y,p.y)})
      return [{inside,area,total,holes,outside:total-inside,score:inside/(total+holes),blocks}]
    }
    a=inside;b=total+holes
  }
}
function radix(d){
  let rows=d.map((_,i)=>i),cols=Array.from(d[0],(_,j)=>j)
  const move=(ids,bit)=>ids.filter(i=>bit(i)==='1').concat(ids.filter(i=>bit(i)==='0'))
  const trace=[]
  for(;;){
    const before=rows.join()+'|'+cols.join()
    for(const j of cols.slice().reverse())rows=move(rows,i=>d[i][j])
    for(const i of rows.slice().reverse())cols=move(cols,j=>d[i][j])
    const after=rows.join()+'|'+cols.join()
    trace.push('Machines '+rows.map(i=>String.fromCharCode(65+i)).join(' ')+' / Parts '+cols.map(j=>'P'+(j+1)).join(' '))
    if(before===after)return {rows,cols,trace}
  }
}
function hierarchy(v,link='average',coefficient='Jaccard'){
  const sizes=v.map(s=>s.split('1').length-1)
  const sim=v.map((a,i)=>v.map((b,j)=>{
    const common=shared(a,b),sum=sizes[i]+sizes[j]
    if(!sizes[i]||!sizes[j])return 0
    if(coefficient==='Dice')return 2*common/sum
    if(coefficient==='Cosine')return common/Math.sqrt(sizes[i]*sizes[j])
    return common/(sum-common)
  }))
  const nodes=v.map((_,i)=>({ids:[i],score:1})),merges=[]
  while(nodes.length>1){
    let best=-1,x,y
    for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
      const pairs=nodes[i].ids.flatMap(a=>nodes[j].ids.map(b=>sim[a][b]))
      const score=link==='single'?Math.max(...pairs):link==='complete'?Math.min(...pairs):pairs.reduce((a,b)=>a+b,0)/pairs.length
      if(score>best+1e-12){best=score;x=i;y=j}
    }
    const left=nodes[x],right=nodes[y]
    const node={ids:left.ids.concat(right.ids),left,right,score:best}
    merges.push(node)
    nodes[x]=node
    nodes.splice(y,1)
  }
  return {sim,merges,root:nodes[0]}
}
function study(d,steps,k,coef){
  const score=(matrix,order)=>partition(matrix,order,k)
  const methods=calcOrders(d,steps,score,k===2)
  const columns=Array.from(d[0],(_,j)=>d.map(s=>s[j]).join(''))
  for(const link of ['average','single','complete']){
    const machines=hierarchy(d,link,coef),parts=hierarchy(columns,link,coef)
    const rows=machines.root.ids,cols=parts.root.ids
    const forward={rows,cols},reverse={rows,cols:cols.slice().reverse()}
    const first=score(d,forward),second=score(d,reverse)
    const flip=first.length&&second[0].score>first[0].score
    const method={name:coef+' '+link+' linkage',order:flip?reverse:forward,plans:flip?second:first,
      description:'Merge groups by '+(link==='single'?'highest':link==='complete'?'lowest':'mean')+' cross-group similarity. Use the leaf order, then optimise the cell boundaries.',
      trace:[flip?'Part axis reversed for higher efficacy.':'Part axis kept.'],machines,parts,link}
    if(link==='average')methods[3]=method
    else methods.push(method)
  }
  const order=radix(d)
  methods.push({name:'Modified rank order (ROC2)',order,plans:score(d,order),description:'Move matching machines to the front from the last column to the first. Repeat for parts from the last row up. Stable transfers reproduce binary ranking without numeric weights.',trace:order.trace})
  return methods
}
function scenario(blocks,orders,minutes,hours,cost){
  const cell=minutes.map((_,i)=>blocks.findIndex(g=>g.rows.includes(i)))
  const loads=minutes.map(()=>0)
  let moves=0,weighted=0,covered=0
  const flows=blocks.map(()=>blocks.map(()=>0))
  orders.forEach(({route,units},j)=>{
    const home=blocks.findIndex(g=>g.cols.includes(j))
    route.forEach((i,t)=>{
      loads[i]+=units*minutes[i]
      const from=cell[route[t-1]],to=cell[i]
      weighted+=units
      if(home===to)covered+=units
      if(t && from!==to){moves+=units;flows[from][to]+=units}
    })
  })
  return {moves,expense:moves*cost,coverage:weighted?covered/weighted:null,loads,util:loads.map((m,i)=>m/(60*hours[i])),flows}
}
if(typeof module!=='undefined')module.exports={partition,radix,hierarchy,study,scenario}

