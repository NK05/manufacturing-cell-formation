# Which machines belong in the same cell?

I first built this application in Python in 2022 to explore which machines it made sense to put together on a workshop floor. The original version used the Binary Order Algorithm. I’ve since added other ways of grouping machines and a way to test what each layout means for production.

Take part P7. It needs three machines, two in the first cell and one in the second. **How many times does P7 have to move between them?**

![Three manufacturing cells with one shared requirement at P7 and B](docs/families.png)

## One exception can mean two moves

Download and extract the repository, then open [index.html](index.html). Choose **Three families** and **Production flow**. The example uses 30 units of P7 per shift and assumes each unit travels separately.

- With A → B → D, each unit leaves the first cell and comes back. That makes 60 crossings.
- Enter **ADB** as the alternative for P7. A → D → B uses the same machines and crosses once per unit, giving 30 crossings.

Both arrangements score 94.7% grouping efficacy. Before changing the route, I’d check whether the operation on D can actually happen before B. A routing matrix alone cannot answer that.

Now change P7 to **50 units**. Crossings fall from 100 to 50 with the alternative sequence. But machine B still needs 560 minutes of work in a 480-minute shift. That leaves 80 minutes of work unaccounted for, whichever route we choose.

![Machine B exceeds capacity in both scenarios while the number of crossings halves](docs/capacity.png)

[Compare the original 30-unit shift](docs/flow.png)

## Why group A with D?

Choose **Similarity & tree** and select A and D. They work on the same three parts, giving a Jaccard score of 1. B and E share three parts out of four. Their score is 0.75 because B also works on P7.

![Machine similarity matrix alongside an average linkage dendrogram](docs/similarity.png)

Switch between machines and parts. Under **Advanced settings**, compare Jaccard, Dice and cosine. Changing the tree linkage lets you explore a different grouping without changing the layout. **Apply to cell formation** uses that linkage to recalculate the cells.

## Comparing two to six cells

Choose the number of cells. For three or more the app finds the highest-scoring boundaries within each ordering. With two cells you can adjust the boundaries directly. The separate unrestricted comparison is only available for two cells and at most 16 machines and parts combined.

For a named example, choose **Machine shop**. A pin needs turning, grinding and polishing, but it also needs the drill press in another cell.

## Try a different layout

Download and extract the repository, then open [index.html](index.html) in a browser. Everything runs offline.

1. In **Machine shop**, change the last machine in Cell 1 from E to C. The polishing wheel moves into Cell 2 and the number of exceptions rises from one to four.
2. Choose **Best ordered split** to return to the highest score. Expand **How did the order change?** to follow each calculation.
3. Choose **Edit matrix** to enter your own data. Use one row per machine and one digit per part. A 1 means required and a 0 means unused. **Matrix CSV** saves the reordered matrix.
4. Choose **Save full analysis** to keep the boundaries, cell assignments, scores, exceptions, warnings and original input. Try the same export with another split to compare them.

Editing the current matrix preserves entered shift values. Untouched visit sequences follow the matrix. If a typed sequence is incompatible, correct it in **Production flow** before saving a full report. **Reset shift inputs** restores the example assumptions. Changing examples, starting new custom data or changing matrix dimensions starts a fresh shift.

While the matrix editor is open, the grid and exports are locked. Apply the changes or cancel to keep the previous result. **Restore custom input** returns to the first matrix you submitted for that dataset. Changing its dimensions starts a new dataset.

Use the arrow keys to move between input squares and Space to toggle one. Edits keep the equipment names when the dimensions stay the same. Choose **Custom routing** for unrelated data.

The editor supports 26 machines and 32 parts. The letters and part numbers follow input order. Larger matrices scroll horizontally.

## What changes when I use a different ordering?

To see where the choice matters, select **Mixed routing**, a synthetic example with five machines and seven parts. Change **Method** and watch where the amber squares move.

![Comparison of matrix orders on a five-machine routing](docs/comparison.png)

Direct clustering keeps 11 of 14 required pairs inside the cells with two gaps. Its efficacy of 68.75% matches the best of all 1,890 assignments. Jaccard average linkage keeps 13 pairs inside, but leaves six gaps. Its efficacy drops to 65%. If crossing between cells is expensive, I’d investigate the second arrangement before choosing a layout.

The original order scores 50% here. Binary ordering scores 40.9%. This example was selected to show a disagreement, so it cannot tell us which algorithm usually wins.

[How the methods, tie rules and scores work](docs/methods.md)

## The original example

Choose **Original 2022 example** to see the six machines and eight parts from that program. A and F work on the same three parts, but P2 also needs machine C. The machine-shop story above is a separate, synthetic example.

## How the ordering works

The default method is **rank order clustering**. Read each row from left to right as a binary number. For example, A’s row `11001000` scores 128 + 64 + 8 = 200. Sort rows from highest to lowest and then rank the columns from top to bottom. Repeat until neither order changes.

The app compares equal-length bit strings directly. You can expand **How did the order change?** to see each pass. Different starting orders can lead to different groupings.

With two cells, once the rows and columns settle, the app tries every way to cut the table once horizontally and once vertically. It scores the top-left and bottom-right blocks together. Six machines and eight parts give five possible row cuts and seven column cuts, or 35 combinations. The best score only applies to these two-cell arrangements in this order.

## When the score can mislead

Try giving every machine the same routing. The app can still calculate a score, but the data gives no reason to separate the machines. The warning also flags unassigned parts, idle machines and cells with no work inside them.

## Checking the result

A separate Python check compared 112 multi-cell partitions against 7,936 combinations of row and column cuts. It also checked 1,008 clustering trees. An independent check covers 250 seeded production scenarios plus a zero-demand case. The production figures above are illustrative calculations, with no measured plant data.

For each six-machine, eight-part example I checked all **7,874** distinct two-cell assignments, including arrangements outside the 35 splits shown in the app. Both examples reached the highest efficacy for that objective. The machine shop scored 80% and the original example scored 62.96%. That result depends on the input. In [a three-machine example](docs/verification.md#when-the-order-matters), the best ordered split scores 50%, while another assignment reaches 66.7%.

The browser and a separate Python implementation agreed on every pass across 1,184 matrices. The checks include all binary matrices from 1 × 1 through 3 × 3 and a case that broke the original program.

A second test checks 2,406 split scores across 685 matrices by counting each position directly.

Run `python tests/check.py`, `python tests/cells.py`, `python tests/methods.py`, `python tests/exhaustive.py`, `python tests/formation.py` and `python tests/production.py` from the repository root with Python 3.9+ and Node.js 18+ installed. These calculations use only the standard libraries. See the [browser test instructions](docs/demo.md) for the interface checks.

[Worked calculation and comparison with the original program](docs/verification.md) · [Browser algorithm](roc.js) · [Python verification](tests/check.py)



## Engineering references

- J. R. King (1980), [Machine-component group formation in group technology](https://doi.org/10.1016/0305-0483(80)90023-7), for rank order clustering.
- C. Suresh Kumar and M. P. Chandrasekharan (1990), [Grouping efficacy](https://doi.org/10.1080/00207549008942706), for the measure used to compare arrangements.
