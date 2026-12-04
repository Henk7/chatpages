# AI Pareto Explorer

A mobile-friendly explorer of dated snapshots from the overall and coding-only Arena Agent leaderboards, AgentDuel, Arena WebDev, Terminal-Bench and LiveBench 2.0. Each chart uses its own score scale and cost measure.

## Amazon Ergo status · December 3, 2026

Arena’s homepage listed Ergo at #41 in WebDev when checked December 3. An Arena WebDev listing labels Ergo as AutoEval, so treat its placement as provisional. The WebDev chart is an older snapshot and the numeric score and cost could not be verified for plotting. Arena's Agent leaderboard listed Ergo at #32, index 1,108 (95% interval 1,075–1,142), and $0.28 median cost per task on December 3. It is plotted in the Agent chart. Other Agent scores and ranks are from the November 22 snapshot; the published frontier remains older and is not recalculated with Ergo. Arena's Coding Index lists Ergo at 1,187 and $0.55 median per coding task, rank #23 as of December 3; this point is added separately to the older coding snapshot. Source: https://arena.ai/leaderboard/agent/code/models/ergo-wjmq.

Artificial Analysis independently reports 49.0% on Terminal-Bench 4.1 and 28.8 on FrontierCode-AA 2.0. These are not Arena ratings. LiveBench 2.0 lists Ergo at 63.1 overall and $0.676 per successful task; it is included in that chart. The tbench.ai snapshot does not contain an Ergo run.

Sources: [Arena Agent Arena](https://arena.ai/leaderboard/agent/pareto), [Arena WebDev](https://arena.ai/leaderboard/code/pareto), [Artificial Analysis Ergo results](https://artificialanalysis.ai/models/amazon-ergo).

## Agent Arena snapshot

- Source: <https://arena.ai/leaderboard/agent/pareto>
- Arena board date: November 22, 2026; captured November 24, 2026
- Metric: Agent Arena Index, plotted against median task cost (50th percentile, last 14 days)
- The November 22 snapshot has 69 ranked models; 61 with published costs are plotted and eight remain in the table as N/A. Ergo was added separately on December 3, bringing the plotted count to 62. Cost availability was rechecked November 30, 2026.
- Sessions displayed by Arena: 3,175,883
- The chart uses Arena's published 14-model cost frontier. Frontier prices and cost availability were checked November 30, 2026; non-frontier costs retain the November 24 full-table capture. The CSV includes each cost capture date.

Arena has replaced the earlier net-improvement percentage with the Agent Arena Index; the two metrics are not interchangeable. `data.json` stores the complete ranked table, preliminary status and the source-published cost frontier. Frontier membership is preserved from Arena instead of inferred from values rounded on screen. GPT-6.2 Astra, GPT-6.2 Sol and Inkling 2 Mini are included.

To refresh, capture all rows and the frontier from a single consistent 50th-percentile view. Preserve missing and preliminary values, update dates and sessions, then bump the data cache version in `index.html` and validate the chart and CSV. These are snapshots, not a live feed.

## Chart controls

- Drag to move around the large SVG chart; every plotted model name and provider mark stays in the scene as you zoom.
- Pinch or use the +/- buttons to zoom on touch screens.
- Use Ctrl+scroll on desktop or double-click / Fit to see the full chart.
- Use Full screen to expand each chart to the whole display.
- Highlight developers with the chips above the chart. Select multiple developers to highlight their labels while keeping every model visible; choose “All developers” to clear the highlights.
- Search and sort the model list; filter down to the frontier.
- Download the Agent ranking, including missing costs, as CSV.

Provider artwork is embedded inline: Simple Icons SVGs (CC0) where available, with colored initials for providers without an icon in that set.

The explorer is an independent reproduction of public Arena and AgentDuel data and is not affiliated with either source.

## Coding-only Arena Agent snapshot

- Source: <https://arena.ai/leaderboard/agent/code/pareto>
- Arena board date: November 22, 2026; captured November 24, 2026
- Metric: Coding Index against median task cost (50th percentile, last 14 days)
- The older snapshot has 69 ranked models; 56 have published costs and 13 lack costs. Ergo's December 3 point is added separately, bringing the plotted count to 57; ranks and the source frontier are from different dates. Cost availability was rechecked November 30, 2026.
- The current chart uses Arena’s published 13-model source frontier, checked November 30, 2026. Keep membership exactly as published instead of recomputing it from rounded prices; non-frontier costs retain their November 24 capture date. Coding scores are on a separate scale from the overall Agent Arena Index and WebDev.
- `coding-data.json` holds the full ranked snapshot. `coding.js` draws a separate interactive chart and searchable table for code-only agent tasks.
- To refresh, capture the full coding leaderboard and Pareto view from one generation; retain missing and preliminary values, update the source frontier and capture date, then bump the cache versions in `index.html` and `coding.js`. This is a dated snapshot, not a live feed.

## AgentDuel comparison

The separate AgentDuel chart uses the public <https://agentduel.com/leaderboard> snapshot generated December 4, 2026, at 11:20 UTC (12:20 CET). Its y-axis is AgentDuel's head-to-head Elo, not Arena's net improvement. Cost and time are the source's battle-adjusted medians. The point estimates and 95% Elo intervals are copied as displayed by AgentDuel.

- `agentduel-data.json` contains 12 ranked models and no provisional models in this generation. Gemini 4 Neon is rank 3, Qwen 4 Max rank 5, GPT-6.2 Astra rank 8, GPT-6.2 Sol rank 10, and MiMo-V2.6 Flash rank 11.
- `agentduel.js` draws a second independent, pannable and zoomable SVG and builds its table. The frontier is calculated only from ranked models.
- To refresh it, capture a single current leaderboard generation; update its timestamp and all model values, retaining provisional status and missing values faithfully. Bump the `agentduel-data.json` cache version in `agentduel.js` and the `agentduel.js` cache version in `index.html`. Verify the frontier against the corresponding AgentDuel median-cost view.
- These are dated snapshots, not automatic live feeds. The benchmarks use different tasks and scores and should not be interpreted as a shared scale.

## WebDev comparison

The Arena WebDev chart is a separate overall leaderboard snapshot for November 23, 2026. The full model/cost table was captured November 24; the current 13-model published frontier and its prices were checked November 29. Other non-frontier costs retain the November 24 capture date. WebDev ratings use their own scale.

- `webdev-data.json` contains all 163 ranked models: 114 have published costs and are plotted, while the other 49 remain in the searchable table as N/A. Arena also lists one unranked AutoEval entry, which is not included.
- The current 13-model frontier membership is copied from Arena's WebDev Pareto view and stored in `sourceFrontier`. Do not recompute it from displayed prices: Arena rounds values to cents and unrounded prices can distinguish entries that look equal.
- `webdev.js` draws the labels and source frontier, builds the table, and supports highlighting, pan, pinch, zoom, Fit and full-screen mode.
- To update the snapshot, capture the full overall leaderboard and Pareto view together. Update the board date, capture time, all values, missing costs and source frontier, then bump the data and script cache versions. Check that all plotted labels remain visible and the published frontier agrees.

## Terminal-Bench 4.1 Pareto chart

- Source: <https://www.tbench.ai/?view=pareto>
- The leaderboard snapshot was captured December 4, 2026: 56 configurations, 55 with a published cost.
- Metric: resolution rate, with the published 95% confidence interval, plotted against total cost summed across all trials.
- The x-axis is logarithmic from $0.05k to $20k. Source costs are rounded to $0.1k; entries shown as $0.0k are placed at the $0.05k axis floor, so their horizontal positions are approximate.
- The green frontier is calculated from the rounded source costs and may differ from tbench.ai's frontier, which can use unrounded values.
- This is a dated snapshot and must be refreshed manually. The aggregate cost is not directly comparable with the per-task median cost used by other charts.


## LiveBench 2.0 Pareto chart

- Source: <https://livebench.ai/#/>
- Latest release in this snapshot: November 6, 2026; the source page reports its latest update as November 11, 2026. Captured December 2, 2026.
- Metric: overall score vs. cost per successful task, both as displayed by the official leaderboard; 42 models are included.
- The x-axis is logarithmic from $0.10 to $10. The green frontier is calculated from the displayed cost and score values.
- livebench-data.json stores the snapshot. benchmark-pareto.js uses the same pannable and zoomable SVG chart style and controls as the other benchmark charts.

These are dated snapshots, not automatic live feeds. Refresh the official leaderboard data manually, update its capture date and benchmark release, then bump the corresponding data cache version in benchmark-pareto.js and the script cache version in index.html.
