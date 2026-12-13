# Balance pilot — observed results and candidate experiment
Baseline workflow 49119059453, 250 seeds per policy, zero reported errors, two wins total. Cleared counts per round:
- baseline 246,237,190,107,53,13,2,0
- speed 250,250,229,136,55,15,3,2
- precision 250,250,233,142,59,13,1,0
- score 250,246,223,147,82,33,3,0
- mixed 249,248,230,157,80,36,5,0
No pooled independence assumption: policies share seeds. Original win rates 0–0.8%. First round 98.4–100%.
Candidate gradual: 600,950,1550,2500,4000,6500,10500,18000. Moderate: 550,900,1650,2800,4800,8500,15000,28000. Both are experimental, not released thresholds. The harness changes only targets at round entry; boss R18 remains +25%. Same seeds, shop, policies and RNG, so comparisons isolate the curve intervention, though subsequent shop/turn choices adapt to thresholds. Six stratified tuples are an approximate outcome sample (not exhaustive); common shop does not sell or reroll, limited talismans, no Soffio use. Do not equate heuristic win rate with human success. Select only after observing results; full validation and human tests still needed.
