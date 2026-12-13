# Alpha 0.10 — gradual balance
Observed common-seed pilot: 250 runs/policy, 5 policies, per-curve.
| Policy | Legacy | Moderate | Gradual |
|---|---:|---:|---:|
| baseline | 0 | 17 | 33 |
| speed | 2 | 24 | 44 |
| precision | 0 | 23 | 42 |
| score | 0 | 29 | 46 |
| mixed | 0 | 29 | 53 |
Totals 2,122,218 of 1250 respectively. No reported exceptions. Same seeds; pooled percentages descriptive only, not independent samples. Mixed gradual 21.2%, Wilson 95% CI 16.59–26.68%. First round remains 98–99.6%, above target. Decision: gradual curve for new runs, preserve old saves via absent/legacy balanceVersion; preserve all modifiers and use new round 8 as endless base. Challenges scale with new base and need separate validation. Daily ruleset seed updated to 0.10. Existing daily attempt lock unchanged. No gameplay changes beyond targets; human and large-sample validation still required. Workflow now executes 10000 seeds per policy on released configuration, 50000 total. Prior experimental curves still callable locally. Sources: workflow runs 49119059453 and 49119244669.
