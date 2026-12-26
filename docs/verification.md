# Following the original example

The six rows below come from the commented example in [the original Python project](https://github.com/NK05/Python-Project/tree/1f4edba). The interface added a header row and two margins for temporary scores. Only the six data rows and eight part columns belong in the calculation.

| Machine | P1 through P8 | First score |
|---|---|---:|
| A | 11001000 | 200 |
| B | 00100001 | 33 |
| C | 01100110 | 102 |
| D | 00010001 | 17 |
| E | 00110110 | 54 |
| F | 11001000 | 200 |

With rows A, F, C, E, B, D the column weights are 32, 16, 8, 4, 2 and 1. P2 needs A, F and C, so its score is 56. P1 and P5 each score 48.

| Part | P2 | P1 | P5 | P3 | P6 | P7 | P4 | P8 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Score | 56 | 48 | 48 | 14 | 12 | 12 | 5 | 3 |

The next pass gives row scores 224, 224, 156, 30, 17 and 3. Neither order changes. All 18 machine–part requirements remain in place under their original labels.

## What changed since 2022

Running the original NumPy routine with the interface’s padding produced F A C E B D and P2 P5 P1 P3 P7 P6 P4 P8. The differences are tied rows or columns with identical patterns. The new version preserves their incoming order.

The original routine sorted labels along with the data. Try two rows, 0000000000 and 1111111111. The second scores 1023, overtakes the header’s 999 and leaves the program trying to turn P1 into an integer. Keeping identifiers separate removes that failure. The new order is B then A with the part order unchanged.

## Independent checks

[The test](../tests/check.py) computes positional weights in Python and compares every pass with the JavaScript ordering. It also checks that all indices survive and both axes end in descending order.

- 682 exhaustive cases with each dimension between one and three.
- 500 seeded cases across five shapes, including 26 × 32.
- The original example and the ten-column regression.
- Eight additional invalid inputs must be rejected.

These tests check the ordering rule. They cannot establish an optimal factory layout. There is no cost, capacity or travel data in the example. The second example is synthetic.

## Machine shop

The illustrative matrix settles at A C E D B F and P7 P3 P1 P5 P4 P6 P2 P8. Cut after E and P5. Both 3 × 4 cells contain ten required pairs. D with P7 is the sole exception. Density is 20/24 and grouping efficacy is 20/(21+4).

Moving E to the second cell leaves three more required pairs outside. Density falls to 17/24 and efficacy to 17/(21+7). The alternative changes the proposed grouping, never the underlying requirements.

The application computes rectangle totals with cumulative sums. The independent check in tests/cells.py counts positions directly in every candidate, including tied scores. With one row, one column or no requirements, a comparison is unavailable. With identical routings a split can still be scored but offers no evidence of distinct families.

## Independent two-cell benchmark

[Exhaustive test](../tests/exhaustive.py) fixes machine F in the second cell to avoid counting swapped names twice. The other five machines have 31 assignments that leave at least one machine in the first cell. The eight parts have 254 assignments that leave both groups nonempty. That gives 31 × 254 = 7,874 assignments per example.

For each assignment let R contain the required pairs and B contain every position in the two diagonal blocks. The intersection counts required work inside the blocks. The union counts all required pairs plus unused positions inside. Comparing the exact fractions |R ∩ B| / |R ∪ B| gives 4/5 for the machine shop and 17/27 for the 2022 case. These match the independently checked ordered splits.

Only the two named six-by-eight examples have this exhaustive guarantee. The app evaluates consecutive blocks after ordering. Its highest score is relative to those cuts and cannot predict travel, cost or throughput.

## When the order matters

Choose **Custom routing** and paste these three lines.

```text
001
010
111
```

A needs only P3, B needs only P2 and C handles all parts. The rows settle at C, B, A and the columns at P2, P3, P1. The best of the four ordered cuts keeps three of five required pairs inside the blocks, with one gap. The score is 3 / (5 + 1) = 50%.

Now put A with P3 in one cell, leaving B and C with P1 and P2 in the other. Four required pairs fall inside with one gap, giving 4 / (5 + 1) = 66.7%. The ordered cuts cannot isolate A with P3 because P3 is in the middle. The browser test checks the ordered result and the exhaustive test checks all 18 distinct assignments (three machine partitions with C fixed in the second cell, each with six possible part assignments).

The 2022 example and the machine shop happen to reach their unrestricted maxima. This small case shows why the interface limits its claim to the current ordering.
