"""Verify the multi-cell optimiser by independent exhaustive cut enumeration."""
import json
from itertools import combinations, product
from math import isclose, sqrt
from pathlib import Path
from random import Random
from subprocess import check_output

rng=Random(421)
cases=[]
for m,n in [(3,4),(4,5),(5,6),(6,7),(7,6)]:
    for _ in range(8):
        d=[''.join(rng.choices('01',k=n)) for _ in range(m)]
        for k in range(3,min(m,n,6)+1):
            cases.append([d,k,rng.sample(range(m),m),rng.sample(range(n),n)])
js="""
const {partition,hierarchy,radix,scenario}=require('./formation')
const rank=require('./roc')
const out=JSON.parse(require('fs').readFileSync(0,'utf8')).map(([d,k,rows,cols])=>{
 const {rows:r,cols:c}=radix(d), ref=rank(d).at(-1)
 if(r.join()!=ref.rows.join()||c.join()!=ref.cols.join())throw Error('ROC2')
 const trees=['Jaccard','Dice','Cosine'].flatMap(coef=>['single','average','complete'].map(link=>{
  const t=hierarchy(d,link,coef)
  return [t.sim,t.merges.map(n=>[n.ids,n.score])]
 }))
 return [partition(d,{rows,cols},k)[0],trees]
})
console.log(JSON.stringify(out))
"""
outputs=json.loads(check_output(['node','-e',js],input=json.dumps(cases).encode(),
    cwd=Path(__file__).resolve().parents[1],timeout=60))
assert len(outputs)==len(cases)
count=0
for (d,k,rows,cols),(plan,trees) in zip(cases,outputs):
    req={(i,j) for i in rows for j in cols if d[i][j]=='1'}
    def cuts(ids):
        for split in combinations(range(1,len(ids)),k-1):
            yield [ids[i:j] for i,j in zip((0,)+split,split+(len(ids),))]
    best=-1
    for x,y in product(cuts(rows),cuts(cols)):
        cells=set().union(*(set(product(a,b)) for a,b in zip(x,y)))
        best=max(best,len(cells&req)/len(cells|req))
        count+=1
    assert len(plan['blocks'])==k and best==plan['score']
    assert sum((b['rows'] for b in plan['blocks']),[])==rows
    assert sum((b['cols'] for b in plan['blocks']),[])==cols
    blocks=set().union(*(set(product(g['rows'],g['cols'])) for g in plan['blocks']))
    assert len(blocks&req)==plan['inside'] and len(blocks-req)==plan['holes']
    vectors=[{i for i,x in enumerate(line) if x=='1'} for line in d]
    for idx,(matrix,merges) in enumerate(trees):
        for i,a in enumerate(vectors):
            for j,b in enumerate(vectors):
                expected=0
                if a and b:
                    expected=len(a&b)/[len(a|b),(len(a)+len(b))/2,sqrt(len(a)*len(b))][idx//3]
                assert isclose(expected,matrix[i][j])
        clusters=[[i] for i in range(len(rows))]
        for ids,score in merges:
            def pair_score(pair):
                a,b=pair
                values=[matrix[i][j] for i,j in product(a,b)]
                return [max(values),sum(values)/len(values),min(values)][idx%3]
            pairs=list(combinations(clusters,2))
            maximum=max(map(pair_score,pairs))
            a,b=next(pair for pair in pairs if maximum-pair_score(pair)<1e-12)
            assert a+b==ids and isclose(maximum,score,abs_tol=1e-12)
            clusters[clusters.index(a)]=ids
            clusters.remove(b)
        assert len(clusters)==1
print(len(cases),'partitions,',count,'cut combinations and',len(cases)*9,'trees verified')
