# Comparing matrix orders

Every row represents a machine. Every column represents a part. The same input stays fixed while each method permutes the identifiers. The comparison table evaluates the best contiguous partition for the selected cell count in each resulting order. The metrics above the grid follow the displayed cut, including any manual adjustment.

## How each method works

- **Original order** preserves the input sequence. It still receives the same search over cuts.
- **Binary ordering (ROC)** sorts rows and then columns by descending bit string until stable. Ties preserve the previous order.
- **Direct clustering (DCA)** uses a stable first-match variant. Start with ascending row counts and descending column counts. Scan columns and take each remaining row at its first match. Repeat with the axes exchanged. Leave unmatched items at the end. Stop on an unchanged sweep or a repeated state.
- **Bond energy (BEA)** starts with the first vector on each axis and inserts the rest in input order. Choose the earliest position maximising the sum of adjacent dot products. The displayed gain counts shared ones added between adjacent rows or columns.
- **Jaccard average linkage** starts with singleton groups. Merge the pair with the highest mean cross-group similarity, keeping their existing internal orders and concatenating earlier group first. Compare the intersection and union of required positions. Two empty vectors receive similarity zero since they provide no routing evidence. Ties within 1e-12 use the first pair. The tree supplies a leaf order. Cell boundaries are evaluated separately.
- **Exact two-cell search** checks every nonempty assignment of machines and parts for matrices with at most 16 combined identifiers. Fix the last machine in Cell 2 and take the first maximum in ascending machine and part mask order. Arrange each group in input order, then run the common cut evaluation. The result is exact for efficacy under these assumptions. The limit keeps the browser responsive.

BEA and Jaccard construct the two axes independently. The app tests both orientations of the part axis, keeping the higher efficacy or the original direction on a tie. These are explicit implementation choices. The method traces appear under **How did the order change?**

## Reading the six measures

For the diagonal blocks, let I be the number of required pairs inside, E the exceptions outside, G the unused positions inside and O the total positions outside.

| Measure | Calculation |
|---|---|
| Grouping efficacy | I / (I + E + G) |
| Grouping efficiency | w × I / (I + G) + (1 − w) × (1 − E / O) |
| Coverage | I / (I + E) |
| Cell density | I / (I + G) |
| Gaps | G |
| Exceptions | E |

Only efficacy chooses the split. Density weight w defaults to 50% and changes the efficiency calculation only. For two cells, the first row cut and then the first column cut break efficacy ties. No score estimates travel distance, capacity, cost or production volume. An exception counts a machine–part requirement, not a trip.

## Three to six cells

After ordering, split the axes into k nonempty contiguous groups. For fixed required count T, efficacy is I / (T + G). At a trial fraction a/b, a dynamic program maximises bI − aG over k diagonal rectangles. Prefix sums provide the number of ones in each rectangle. Update the fraction to the winning score until the objective equals aT. At that point no partition of these ordered axes can improve the ratio. Ties keep the first predecessor encountered by ascending row and then column. This cannot guarantee the best permutation.

ROC2 stably transfers rows containing ones to the front, scanning columns from right to left, then works upwards through rows to transfer columns. These radix passes implement the same stable binary ordering as ROC. See [the ROC2 discussion and Figure 8](https://www.novapublishers.com/wp-content/uploads/2018/10/Cellular-Manufacturing-Systems-CH-1.pdf).

## Similarity and linkage

With a and b requirements and c shared ones, Jaccard = c/(a+b−c), Dice = 2c/(a+b), cosine = c/√(ab). If either vector is empty the display uses zero. Merge the most similar groups using the highest pair score for single linkage, lowest for complete or mean for average. Scores at the joins are similarities, so a value near one indicates an early merge. Zero-length branches are possible. The tree view can use a different linkage from the selected ordering.

## Shift assumptions

A visit consumes minutes per machine visit times units. Divide by available minutes per machine to estimate utilisation. The transfer matrix counts consecutive visits in different cells, weighted by units. Cost equals transfers times the flat cost per crossing. Weighted coverage counts visits inside the part’s assigned cell divided by all visits, weighting each by units. Unweighted metrics always describe the input matrix.

Default visits follow alphabetic order, 30 units per routed part, four minutes per visit, eight hours per machine and cost 2 per crossing. Same-size matrix edits retain entered fields and recompute default sequences. Resetting the shift, switching datasets or changing dimensions starts fresh. Alternatives can substitute or repeat machines with the original cells fixed. Validate feasibility independently. No batching, setup, distance, queues or precedence rules are inferred.

## Reproduction

The mixed routing input is 0010010, 1011010, 0011000, 0011000, 0100111 (one row per machine). Run `python tests/methods.py` to compare the JavaScript results with Python using set operations, direct scoring and exhaustive enumeration for small matrices. It covers 665 matrices and 3,984 method results. The input includes all nonempty binary matrices with each dimension between two and three, four worked examples and seeded rectangular cases.

## Method references

- [Cellular manufacturing systems, chapter 1, Figure 3](https://www.novapublishers.com/wp-content/uploads/2018/10/Cellular-Manufacturing-Systems-CH-1.pdf) describes the direct clustering procedure.
- [Bond energy insertion](https://infolab.usc.edu/csci585/Spring2008/Lectures/DDBMS-Design.pdf#page=47) gives background on neighbour contributions.
- [Jaccard distance](https://docs.scipy.org/doc/scipy/reference/generated/scipy.spatial.distance.jaccard.html) and [average linkage](https://docs.scipy.org/doc/scipy/reference/generated/scipy.cluster.hierarchy.linkage.html) define the underlying comparisons. The browser uses its own implementation and the empty-vector convention above.


## Software structure

- `app.js` owns the applied dataset, pending matrix draft and analysis selections. A manual split is keyed to the cell count and the ordered identifiers. A new order invalidates that split.
- `roc.js`, `methods.js`, `cells.js` and `formation.js` calculate orders, cuts, trees and routing scenarios. An exact two-cell search is limited to 16 combined identifiers. The general editor allows 26 machines, 32 parts and up to six cells.
- `display.js` draws the matrix and method comparisons. `views.js` handles tree exploration, shift inputs and the comparison charts. Chart scales are shared across the two scenarios. The orange line marks available capacity.
- `assessment.js` checks the layout and exports the applied results. Reports require a valid shift. CSV contains the reordered binary matrix. No input survives a page reload.
- `tests/production.py` uses a separate visit-count calculation across 250 seeded scenarios and one zero-demand case. It checks each directional flow, processing time, utilisation, cost and coverage. Browser tests check input retention and report contents.
