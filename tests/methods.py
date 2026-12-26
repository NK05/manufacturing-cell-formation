"""Cross-check method outputs with independent set and adjacency calculations."""
from itertools import product, combinations
from pathlib import Path
import subprocess
import json
from random import Random

def order(vectors, method):
    groups = [[i] for i in range(len(vectors))]
    def edge(a,b):
        return len(vectors[a] & vectors[b])
    if method == 2:
        ids = [0]
        for i in range(1,len(vectors)):
            candidates = [ids[:k]+[i]+ids[k:] for k in range(len(ids)+1)]
            ids = max(candidates,key=lambda x:sum(edge(a,b) for a,b in zip(x,x[1:])))
        return ids
    def similarity(pair):
        x,y = (groups[k] for k in pair)
        return round(sum(edge(a,b)/max(1,len(vectors[a]|vectors[b]))
                         for a in x for b in y)/(len(x)*len(y)),12)
    while len(groups)>1:
        a,b=max(combinations(range(len(groups)),2),key=similarity)
        groups[a]+=groups.pop(b)
    return groups[0]

def reference(matrix):
    m,n=len(matrix),len(matrix[0])
    r,c=list(range(m)),list(range(n))
    required={(i,j) for i in r for j in c if matrix[i][j]=='1'}
    vr=[{j for j in c if (i,j) in required} for i in r]
    vc=[{i for i in r if (i,j) in required} for j in c]
    def score(x,y):
        area=len(x)*len(y)+(m-len(x))*(n-len(y))
        inside=sum((a in x)==(b in y) for a,b in required)
        return inside/(len(required)+area-inside)
    def best(x,y):
        return max(score(x[:i],y[:j]) for i in range(1,m) for j in range(1,n))
    x=sorted(r,key=lambda i:len(vr[i]))
    y=sorted(c,key=lambda j:-len(vc[j]))
    for _ in range(100):
        prev=x[:]
        x.sort(key=lambda i:min([y.index(j) for j in vr[i]]+[n]))
        if x==prev: break
        prev=y[:]
        y.sort(key=lambda j:min([x.index(i) for i in vc[j]]+[m]))
        if y==prev: break
    else: raise AssertionError(matrix)
    yield 1,x,y,best(x,y)
    for method in [2,3]:
        x,y=order(vr,method),order(vc,method)
        if best(x,y[::-1])>best(x,y): y.reverse()
        yield method,x,y,best(x,y)
    yield 4,r,c,best(r,c)

rng=Random(211)
cases=[['0010010','1011010','0011000','0011000','0100111'],
       ['001','010','111'],['11001000','00100001','01100110','00010001','00110110','11001000'],
       ['10101010','01010101','10100010','01010110','00101010','00010101']]
for m,n in [(2,2),(2,3),(3,2),(3,3)]:
    for bits in product('01',repeat=m*n):
        if '1' in bits: cases.append([''.join(bits[i:i+n]) for i in range(0,m*n,n)])
for m,n in [(5,6),(9,8),(26,32)]:
    cases.extend([[''.join(rng.choices('01',k=n)) for _ in range(m)] for _ in range(3)])
js="""
const {compareOrders,measures}=require('./methods')
const inputs=JSON.parse(require('fs').readFileSync(0,'utf8'))
console.log(JSON.stringify(inputs.map(d=>compareOrders(d,require('./roc')(d),require('./cells')).map(
  x=>[x.order,x.plans[0],measures(x.plans[0],d.length*d[0].length)]))))
"""
results=json.loads(subprocess.check_output(['node','-e',js],input=json.dumps(cases).encode(),
    cwd=Path(__file__).resolve().parents[1],timeout=60))
assert len(results)==len(cases)
for d,methods in zip(cases,results):
    m,n=len(d),len(d[0])
    assert len(methods)==(6 if m+n<=16 else 5)
    for k,x,y,score in reference(d):
        assert methods[k][0]==dict(rows=x,cols=y) and methods[k][1]['score']==score,(k,d)
    for axes,plan,stats in methods:
        assert sorted(axes['rows'])==list(range(m)) and sorted(axes['cols'])==list(range(n))
        a,b=axes['rows'][:plan['i']],axes['cols'][:plan['j']]
        cells={(i,j) for i in range(m) for j in range(n) if (i in a)==(j in b)}
        req={(i,j) for i in range(m) for j in range(n) if d[i][j]=='1'}
        assert len(cells&req)/len(cells|req)==plan['score']
        assert len(req-cells)==plan['outside'] and len(cells-req)==plan['holes']
        assert stats['coverage']==len(cells&req)/len(req)
        density=len(cells&req)/len(cells)
        assert stats['density']==density
        efficiency=(density+(m*n-len(cells|req))/(m*n-len(cells)))/2
        assert abs(stats['efficiency']-efficiency)<1e-12
    if len(methods)==6:
        from exhaustive import benchmark
        assert float(benchmark(d)[1])==methods[5][1]['score']
print(len(cases),'matrices and',sum(map(len,results)),'method results checked')
