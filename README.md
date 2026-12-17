# Variance Notes

**Live:** https://ziyuli23.github.io/variance-notes/

Month-end commentary, first draft. Explain the month, not the math.

Load a budget-vs-actual and get:

- **Materiality screen**: $ and % thresholds, "either" or "both"
- **Operating income bridge**: budget OI → each material line → everything else → actual OI. It always ties.
- **A first draft of the commentary**: size, direction, favorable/unfavorable, vs. prior year, and the reason *you* typed. No reason, no guess: the draft says `[driver needed]`.
- **A number check**: every $, %, K and M in the text is matched against the data. Edit the draft by hand or polish it with AI; anything that doesn't trace back gets flagged.
- **Optional polish** with your own Anthropic API key. It's off by default and the key stays in your browser tab.

Everything else runs in the browser. Your numbers never leave the page.

## Input

CSV with a header row: `account,type,budget,actual[,prior][,driver]`, where `type` is `revenue` or `expense`. `$`, thousands separators and `(negatives)` are fine. See [`data/sample-month.csv`](data/sample-month.csv), a synthetic month.

## Tests

```
node --test tests/
```

The tests cover the sign convention, both materiality rules, the bridge tying out, drafts never inventing a driver, figure extraction, the number check catching made-up figures, and CSV parsing.

## Limits

No price/volume split, one period at a time, and the number check checks numbers, not causes. See the page.

---
By [Zoe Li](https://ziyuli23.github.io/) · MIT License
