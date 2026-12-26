"""Compare candidate splits with direct counts, independently of prefix sums."""
import json
import subprocess
from itertools import product
from pathlib import Path

def expected(data,rows,cols):
    plans = []
    for i in range(1,len(rows)):
        for j in range(1,len(cols)):
            inside = outside = holes = 0
            for r,m in enumerate(rows):
                for c,p in enumerate(cols):
                    used=int(data[m][p])
                    if (r<i)==(c<j):
                        inside+=used
                        holes+=1-used
                    else:
                        outside+=used
            total=inside+outside
            if total:
                plans.append(dict(i=i,j=j,inside=inside,outside=outside,holes=holes,
                                  total=total,area=inside+holes,score=inside/(total+holes)))
    return sorted(plans,key=lambda plan:-plan['score'])

cases = [['10101010','01010101','10100010','01010110','00101010','00010101'],
         ['11001000','00100001','01100110','00010001','00110110','11001000'],
         ['101010','010101','101000','010100','001010','000101']]
for m,n in product(range(1,4),repeat=2):
    for bits in product('01',repeat=m*n):
        cases.append([''.join(bits[i:i+n]) for i in range(0,m*n,n)])
js = """
const rank=require('./roc'), layouts=require('./cells')
const inputs=JSON.parse(require('fs').readFileSync(0,'utf8'))
console.log(JSON.stringify(inputs.map(d=>{
  const order=rank(d).at(-1)
  return [order,layouts(d,order)]
})))
"""
results=json.loads(subprocess.check_output(['node','-e',js],cwd=Path(__file__).resolve().parents[1],
                     input=json.dumps(cases).encode(),timeout=30))
assert len(results)==len(cases)
for data,(order,options) in zip(cases,results):
    assert expected(data,**order)==options,data
assert [r[1][0]['score'] for r in results[:3]]==[0.8,17/27,14/18]
print(len(results),'matrices,',sum(len(r[1]) for r in results),'scored splits verified')

