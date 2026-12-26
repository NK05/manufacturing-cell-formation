"""Run with Python 3.9+ and Node 18+. No packages required."""
from itertools import product
from pathlib import Path
from random import Random
import json
import subprocess

def reference(data):
    rows = list(range(len(data)))
    cols = list(range(len(data[0])))
    def weight(bits):
        return sum(int(bit) * 2**i for i, bit in enumerate(reversed(bits)))
    passes = []
    while True:
        old = rows[:], cols[:]
        rows.sort(key=lambda r: weight([data[r][c] for c in cols]), reverse=True)
        cols.sort(key=lambda c: weight([data[r][c] for r in rows]), reverse=True)
        passes.append(dict(rows=rows[:], cols=cols[:]))
        if old == (rows, cols):
            return passes

sample = ['11001000','00100001','01100110','00010001','00110110','11001000']
cases = [sample, ['0000000000','1111111111']]
for m,n in product(range(1,4), repeat=2):
    for bits in product('01', repeat=m*n):
        cases.append([''.join(bits[i:i+n]) for i in range(0,m*n,n)])
rng = Random(2022)
for m,n in [(6,8),(8,6),(26,32),(1,32),(26,1)]:
    for _ in range(100):
        cases.append([''.join(rng.choices('01',k=n)) for i in range(m)])
js = """
const rank=require('./roc'), assert=require('node:assert/strict')
for(const bad of [[],[''],['02'],['1','00'],[1],['1'.repeat(33)],Array(27).fill('1'),null])
  assert.throws(()=>rank(bad))
console.log(JSON.stringify(JSON.parse(require('fs').readFileSync(0,'utf8')).map(rank)))
"""
result = json.loads(subprocess.check_output(['node','-e',js],input=json.dumps(cases).encode(),
                    cwd=Path(__file__).resolve().parents[1],timeout=30))
assert len(result)==len(cases)
for data, steps in zip(cases,result):
    assert steps == reference(data), data
    r,c = steps[-1].values()
    grid = [''.join(data[i][j] for j in c) for i in r]
    assert sorted(r)==list(range(len(data))) and sorted(c)==list(range(len(data[0])))
    assert grid==sorted(grid,reverse=True)
    assert list(zip(*grid))==sorted(zip(*grid),reverse=True)
print(len(cases),'verified, 8 invalid inputs rejected',result[0])
