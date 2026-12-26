"""Independent checks of per-unit transfer counts, loads, cost and coverage."""
import json
import math
import random
import subprocess
from pathlib import Path

rng = random.Random(139)
cases = []
for k in range(2, 7):
    for _ in range(50):
        ids = list(range(2*k))
        rng.shuffle(ids)
        blocks = [dict(rows=[ids[i],ids[i+k]],cols=[i,i+k]) for i in range(k)]
        jobs = [dict(units=rng.randrange(101),route=rng.choices(ids,k=rng.randint(1,8))) for i in ids]
        cases.append([blocks,jobs,[rng.randrange(1,50) for i in ids],
                      [rng.randrange(1,10) for i in ids],rng.choice([0,2.5,10])])
cases.append([[dict(rows=[0],cols=[0]),dict(rows=[1],cols=[1])],
              [dict(units=0,route=[1,0]),dict(units=0,route=[])],[1,1],[8,8],2])
js = """const f=require('./formation').scenario
console.log(JSON.stringify(JSON.parse(require('fs').readFileSync(0,'utf8')).map(a=>f(...a))))"""
results = json.loads(subprocess.check_output(
    ['node','-e',js],cwd=Path(__file__).resolve().parents[1],
    input=json.dumps(cases).encode(),timeout=60))
assert len(cases)==len(results)
for (blocks,jobs,minutes,hours,cost),out in zip(cases,results):
    cell = {machine:i for i,b in enumerate(blocks) for machine in b['rows']}
    flow = [[0 for _ in blocks] for _ in blocks]
    visits = [0]*len(minutes)
    inside = 0
    for p,job in enumerate(jobs):
        route,units=job['route'],job['units']
        for a,b in zip(route,route[1:]):
            if cell[a]!=cell[b]:
                flow[cell[a]][cell[b]]+=units
        for machine in route:
            visits[machine]+=units
            if p in blocks[cell[machine]]['cols']:
                inside+=units
    moves=sum(map(sum,flow))
    assert flow==out['flows'] and moves==out['moves']
    assert moves*cost==out['expense']
    assert out['loads']==[v*t for v,t in zip(visits,minutes)]
    assert all(math.isclose(v*t/h/60,z) for v,t,h,z in zip(visits,minutes,hours,out['util']))
    assert out['coverage']==(inside/sum(visits) if sum(visits) else None)
print(len(cases),'production scenarios verified')
