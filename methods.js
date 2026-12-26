// All methods permute identifiers. The input matrix is never rewritten.
const methodNames=['Binary ordering (ROC)','Direct clustering (DCA)','Bond energy (BEA)','Jaccard average linkage','Original order','Exact two-cell search']
function compareOrders(matrix,steps,scoreCuts,allowExact=true) {
  const rows=matrix.map((_,i)=>i), cols=Array.from(matrix[0],(_,i)=>i)
  const transpose=cols.map(j=>matrix.map(r=>r[j]).join(''))
  const results=[]
  function add(r,c,description,trace=[]) {
    const order={rows:r,cols:c}
    const plans=scoreCuts(matrix,order)
    results.push({order,plans,description,trace,name:methodNames[results.length]})
  }
  const roc=steps.at(-1)
  add(roc.rows,roc.cols,'Rank binary rows, then columns, until both orders settle.')
  // Direct clustering: stable transfer, taking each unassigned ID once per sweep.
  const count=s=>s.split('1').length-1
  let r=rows.slice().sort((a,b)=>count(matrix[a])-count(matrix[b]))
  let c=cols.slice().sort((a,b)=>count(transpose[b])-count(transpose[a]))
  const trace=[]
  function transfer(ids,opposite,vectors) {
    const unseen=new Set(ids), output=[]
    for(const k of opposite) for(const id of unseen){
      if(vectors[id][k]==='1'){output.push(id);unseen.delete(id)}
    }
    return output.concat([...unseen])
  }
  const record=()=>trace.push('Rows '+r.map(i=>String.fromCharCode(65+i)).join(' ')+' / Columns '+c.map(j=>'P'+(j+1)).join(' '))
  record()
  const seen=new Set()
  while(!seen.has(r.join()+'|'+c.join())) {
    seen.add(r.join()+'|'+c.join())
    const next=transfer(r,c,matrix)
    if(next.join()===r.join()) break
    r=next
    record()
    const nextCols=transfer(c,r,transpose)
    if(nextCols.join()===c.join()) break
    c=nextCols
    record()
  }
  add(r,c,'Stable DCA variant. Start with sparse rows and busy columns first. Move each remaining item at its first match. Stop on an unchanged sweep or repeated order.',trace)
  function both(fn,description) {
    const log=[]
    const a=fn(matrix,i=>String.fromCharCode(65+i),log)
    const b=fn(transpose,i=>'P'+(i+1),log)
    // A reversed axis preserves adjacency. Align the two axes by efficacy.
    const normal=scoreCuts(matrix,{rows:a,cols:b})[0]
    const reversed=b.slice().reverse()
    const flipped=scoreCuts(matrix,{rows:a,cols:reversed})[0]
    const flip=normal && flipped.score>normal.score
    log.push(flip?'Reversed the part axis for higher efficacy.':'Kept the part axis in its initial orientation.')
    add(a,flip?reversed:b,description+' Compare both directions of the part axis and keep the higher efficacy.',log)
  }
  both(bondOrder,'Insert each machine or part where it adds the most shared requirements between neighbours.')
  both(linkageOrder,'Join the two groups with the highest mean pairwise Jaccard similarity. Shared requirements count, shared zeros do not.')
  add(rows,cols,'Leave machines and parts in input order. This isolates the effect of reordering.')
  if(allowExact && rows.length+cols.length<=16 && results[0].plans.length){
    const exact=enumerateCells(matrix,rows,cols)
    add(exact.r,exact.c,'Check every two-cell assignment with nonempty machine and part groups. Only the efficacy objective is optimised.',[exact.tried+' distinct assignments. Fix the final machine in Cell 2 to remove symmetric duplicates.'])
  }
  return results
}
function overlap(a,b) {
  let common=0
  for(let i=0;i<a.length;i++) if(a[i]==='1' && b[i]==='1') common++
  return common
}
function bondOrder(vectors,label,log) {
  const order=[0]
  const bond=(a,b)=>a===undefined||b===undefined?0:overlap(vectors[a],vectors[b])
  for(let id=1;id<vectors.length;id++) {
    let pos=0,best=-Infinity
    for(let k=0;k<=order.length;k++){
      const a=order[k-1],b=order[k]
      const gain=bond(a,id)+bond(id,b)-bond(a,b)
      if(gain>best){best=gain;pos=k}
    }
    order.splice(pos,0,id)
    log.push(label(id)+' added at position '+(pos+1)+' (change '+best+'): '+order.map(label).join(' '))
  }
  return order
}
function linkageOrder(vectors,label,log) {
  const weights=vectors.map(a=>a.split('1').length-1)
  const sim=vectors.map((a,i)=>vectors.map((b,j)=>{
    const same=overlap(a,b), union=weights[i]+weights[j]-same
    return union?same/union:0
  }))
  const clusters=vectors.map((_,i)=>[i])
  while(clusters.length>1){
    let first,second,best=-1
    for(let i=0;i<clusters.length;i++) for(let j=i+1;j<clusters.length;j++){
      let sum=0
      for(const a of clusters[i]) for(const b of clusters[j]) sum+=sim[a][b]
      const mean=sum/(clusters[i].length*clusters[j].length)
      if(mean>best+1e-12){best=mean;first=i;second=j}
    }
    const group=clusters[first].concat(clusters[second])
    log.push(clusters[first].map(label).join(' ')+' + '+clusters[second].map(label).join(' ')+' at '+best.toFixed(3))
    clusters[first]=group
    clusters.splice(second,1)
  }
  return clusters[0]
}
function enumerateCells(matrix,rows,cols) {
  let best=-1,r,c,tried=0
  const group=(ids,mask)=>ids.filter(i=>mask&(1<<i)).concat(ids.filter(i=>!(mask&(1<<i))))
  const total=matrix.join('').split('1').length-1
  for(let a=1;a<2**(rows.length-1);a++) for(let b=1;b<2**cols.length-1;b++){
    let inside=0,holes=0
    for(const i of rows) for(const j of cols) if(((a>>i)&1)===((b>>j)&1)){
      if(matrix[i][j]==='1') inside++
      else holes++
    }
    tried++
    const score=inside/(total+holes)
    if(score>best){best=score;r=group(rows,a);c=group(cols,b)}
  }
  return {r,c,tried}
}
function measures(plan,positions,weight=0.5) {
  const density=plan.inside/plan.area
  const efficiency=weight*density+(1-weight)*(1-plan.outside/(positions-plan.area))
  return {density,efficiency,coverage:plan.inside/plan.total}
}
if(typeof module!=='undefined') module.exports={compareOrders,measures}
