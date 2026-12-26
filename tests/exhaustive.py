"""Enumerate all two-cell partitions, independently of the ROC ordering."""
from fractions import Fraction

def benchmark(matrix):
    m, n = len(matrix), len(matrix[0])
    required = {(i,j) for i,row in enumerate(matrix) for j,x in enumerate(row) if x=='1'}
    best = Fraction(0)
    count = 0
    # Fix the final machine in cell 2 to eliminate equivalent cell swaps.
    for machines in range(1, 1 << (m-1)):
        for parts in range(1, (1 << n)-1):
            positions = {(i,j) for i in range(m) for j in range(n)
                         if ((machines >> i)&1) == ((parts >> j)&1)}
            count += 1
            best = max(best,Fraction(len(positions & required),len(positions | required)))
    return count,best

for name,example,expected in [
    ('Machine shop',['10101010','01010101','10100010','01010110','00101010','00010101'],Fraction(4,5)),
    ('2022',['11001000','00100001','01100110','00010001','00110110','11001000'],Fraction(17,27))
]:
    count,score=benchmark(example)
    assert (count,score)==(7874,expected)
    print(name,count,score)

assert benchmark(['001','010','111']) == (18,Fraction(2,3))
print('Counterexample: 18 assignments, unrestricted maximum 2/3')
