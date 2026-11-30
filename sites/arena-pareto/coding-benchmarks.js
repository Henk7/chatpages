(() => {
  "use strict";
  const host = document.getElementById("coding-benchmark-grid");
  if (!host) return;

  const NS = "http://www.w3.org/2000/svg";
  const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  }[char]));
  const svg = (name, attrs, parent, text) => {
    const node = document.createElementNS(NS, name);
    Object.entries(attrs || {}).forEach(([key, value]) => node.setAttribute(key, String(value)));
    if (text !== undefined) node.textContent = text;
    if (parent) parent.appendChild(node);
    return node;
  };
  const money = (value) => {
    if (value >= 1000) return "$" + Math.round(value).toLocaleString("en-US");
    if (value >= 100) return "$" + Math.round(value);
    if (value >= 10) return "$" + value.toFixed(1);
    if (value >= 1) return "$" + value.toFixed(2);
    return "$" + value.toPrecision(2);
  };
  const scoreText = (value) => Number(value).toFixed(value % 1 === 0 ? 0 : 2) + "%";

  function frontierOf(rows) {
    const ordered = rows.slice().sort((a, b) => a.cost - b.cost || b.score - a.score);
    let best = -Infinity;
    const result = [];
    for (const row of ordered) {
      if (row.score > best) {
        result.push(row);
        best = row.score;
      }
    }
    return result;
  }

  function placeLabels(rows, xOf, yOf, plot, svgRoot) {
    const labels = rows.slice().sort((a, b) => b.score - a.score).slice(0, 8);
    const occupied = [];
    const offsets = [
      [12, -12], [12, 13], [-12, -12], [-12, 13],
      [12, -29], [-12, -29], [12, 30], [-12, 30],
      [16, -45], [-16, -45], [16, 46], [-16, 46]
    ];
    for (const row of labels) {
      const x = xOf(row.cost);
      const y = yOf(row.score);
      const width = Math.max(54, row.model.length * 6.5 + 12);
      let chosen = null;
      for (const [dx, dy] of offsets) {
        const anchor = dx > 0 ? "start" : "end";
        const left = anchor === "start" ? x + dx : x + dx - width;
        const top = y + dy - 10;
        const box = { left, right: left + width, top, bottom: top + 20 };
        if (box.left < plot.left + 2 || box.right > plot.right - 2 || box.top < plot.top || box.bottom > plot.bottom) continue;
        const collides = occupied.some((other) =>
          !(box.right + 3 < other.left || box.left - 3 > other.right || box.bottom + 3 < other.top || box.top - 3 > other.bottom)
        );
        if (!collides) { chosen = { ...box, anchor, tx: anchor === "start" ? left + 6 : left + width - 6, ty: y + dy }; break; }
      }
      if (!chosen) continue;
      occupied.push(chosen);
      svg("rect", { x: chosen.left, y: chosen.top, width, height: 20, rx: 6, fill: "#26363e", stroke: "#52636b", "stroke-width": 0.8 }, svgRoot);
      svg("text", { x: chosen.tx, y: chosen.ty, "text-anchor": chosen.anchor, "dominant-baseline": "middle", class: "bench-model-label" }, svgRoot, row.model);
    }
  }

  function draw(card, spec) {
    const plotSvg = card.querySelector("svg");
    const tip = card.querySelector(".benchmark-tooltip");
    const wrap = card.querySelector(".benchmark-plot-scroll");
    const rows = spec.records.filter((row) => Number.isFinite(row.score) && Number.isFinite(row.cost) && row.cost > 0);
    const frontier = frontierOf(rows);
    const frontierSet = new Set(frontier);
    const W = 1120, H = 480;
    const plot = { left: 92, top: 27, right: 1090, bottom: 390 };
    const minCost = Math.min(...rows.map((row) => row.cost));
    const maxCost = Math.max(...rows.map((row) => row.cost));
    const xLo = Math.log10(Math.max(0.0000001, minCost / 1.7));
    const xHi = Math.log10(maxCost * 1.7);
    const scoreLo = Math.max(0, Math.min(...rows.map((row) => row.score)) - Math.max(2, (Math.max(...rows.map((row) => row.score)) - Math.min(...rows.map((row) => row.score))) * 0.14));
    const scoreHi = Math.min(100, Math.max(...rows.map((row) => row.score)) + Math.max(2, (Math.max(...rows.map((row) => row.score)) - Math.min(...rows.map((row) => row.score))) * 0.14));
    const x = (value) => plot.left + (Math.log10(value) - xLo) / (xHi - xLo) * (plot.right - plot.left);
    const y = (value) => plot.bottom - (value - scoreLo) / (scoreHi - scoreLo) * (plot.bottom - plot.top);

    plotSvg.setAttribute("viewBox", "0 0 " + W + " " + H);
    plotSvg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    plotSvg.innerHTML = "";

    const ticks = [];
    const startExp = Math.floor(xLo);
    const endExp = Math.ceil(xHi);
    for (let exp = startExp; exp <= endExp; exp++) {
      for (const multiplier of [1, 2, 5]) {
        const value = multiplier * Math.pow(10, exp);
        if (Math.log10(value) >= xLo && Math.log10(value) <= xHi) ticks.push(value);
      }
    }
    if (ticks.length > 11) {
      ticks.splice(0, ticks.length, ...Array.from({ length: 7 }, (_, i) => Math.pow(10, xLo + (xHi - xLo) * i / 6)));
    }
    ticks.forEach((value) => {
      const px = x(value);
      svg("line", { x1: px, y1: plot.top, x2: px, y2: plot.bottom, class: "bench-grid-line" }, plotSvg);
      svg("text", { x: px, y: plot.bottom + 22, "text-anchor": "middle", class: "bench-axis-tick" }, plotSvg, money(value));
    });
    for (let i = 0; i <= 5; i++) {
      const value = scoreLo + (scoreHi - scoreLo) * i / 5;
      const py = y(value);
      svg("line", { x1: plot.left, y1: py, x2: plot.right, y2: py, class: "bench-grid-line" }, plotSvg);
      svg("text", { x: plot.left - 12, y: py + 4, "text-anchor": "end", class: "bench-axis-tick" }, plotSvg, scoreText(value));
    }
    svg("line", { x1: plot.left, y1: plot.bottom, x2: plot.right, y2: plot.bottom, class: "bench-axis-line" }, plotSvg);
    svg("line", { x1: plot.left, y1: plot.top, x2: plot.left, y2: plot.bottom, class: "bench-axis-line" }, plotSvg);
    svg("text", { x: (plot.left + plot.right) / 2, y: 458, "text-anchor": "middle", class: "bench-axis-title" }, plotSvg, spec.costLabel);
    svg("text", {
      x: 20, y: (plot.top + plot.bottom) / 2, transform: "rotate(-90 20 " + ((plot.top + plot.bottom) / 2) + ")",
      "text-anchor": "middle", class: "bench-axis-title"
    }, plotSvg, spec.scoreLabel + " (%)");

    const path = frontier.map((row, index) => (index ? "L" : "M") + x(row.cost).toFixed(1) + "," + y(row.score).toFixed(1)).join(" ");
    if (frontier.length > 1) svg("path", { d: path, class: "bench-frontier-line" }, plotSvg);
    placeLabels(frontier, x, y, plot, plotSvg);

    rows.forEach((row) => {
      const group = svg("g", {
        class: "bench-point" + (frontierSet.has(row) ? " is-frontier" : ""),
        tabindex: "0",
        role: "button",
        "aria-label": row.model + ", " + spec.scoreLabel + " " + scoreText(row.score) + ", " + spec.costLabel + " " + money(row.cost)
      }, plotSvg);
      svg("circle", { cx: x(row.cost), cy: y(row.score), r: frontierSet.has(row) ? 7 : 5.5 }, group);
      svg("title", {}, group, row.model + " · " + scoreText(row.score) + " · " + money(row.cost));
      const show = () => { tip.textContent = row.model + " — " + scoreText(row.score) + " " + spec.scoreLabel.toLowerCase() + " · " + money(row.cost) + " " + spec.costUnit; };
      group.addEventListener("mouseenter", show);
      group.addEventListener("focus", show);
      group.addEventListener("click", show);
      group.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); show(); }
      });
      if (frontierSet.has(row)) group.setAttribute("aria-description", "Pareto frontier point");
    });

    tip.textContent = rows.length + " model results shown. Hover, focus, or tap a dot for exact values.";
    const sorted = rows.slice().sort((a, b) => b.score - a.score);
    const tbody = card.querySelector("tbody");
    tbody.innerHTML = sorted.map((row, index) => {
      const frontierTag = frontierSet.has(row) ? '<span class="frontier-pill">Frontier</span>' : "";
      return "<tr><td class=\"rank-cell\">" + (index + 1) + "</td><td class=\"model-cell\">" + esc(row.model) + frontierTag + "</td>" +
        "<td class=\"number-cell\" data-label=\"" + esc(spec.scoreLabel) + "\">" + scoreText(row.score) + "</td>" +
        "<td class=\"number-cell\" data-label=\"" + esc(spec.costLabel) + "\">" + money(row.cost) + "</td></tr>";
    }).join("");
    card.querySelector(".benchmark-count").textContent = rows.length + " plotted models · " + frontier.length + " frontier points";
    const rect = wrap.getBoundingClientRect();
    if (rect.width < 760) wrap.scrollLeft = 0;
  }

  function makeCard(spec, index) {
    const id = "coding-benchmark-" + spec.id;
    const card = document.createElement("section");
    card.className = "section card chart-card coding-benchmark-card";
    card.id = id;
    card.setAttribute("data-benchmark-card", "");
    card.setAttribute("aria-labelledby", id + "-title");
    card.innerHTML =
      '<div class="card-head"><div><h2 id="' + id + '-title">' + esc(spec.title) + ' Pareto chart</h2>' +
      '<p>' + esc(spec.snapshot) + '</p><p class="benchmark-count"></p></div>' +
      '<div class="legend" aria-label="Chart legend"><span class="legend-item"><i class="legend-dot" aria-hidden="true"></i>Model result</span>' +
      '<span class="legend-item"><i class="legend-line" aria-hidden="true"></i>Observed Pareto frontier</span></div></div>' +
      '<div class="benchmark-source"><a class="button" href="' + esc(spec.sourceUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(spec.sourceLabel) + ' ↗</a>' +
      (spec.extraSourceUrl ? ' <a class="button" href="' + esc(spec.extraSourceUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(spec.extraSourceLabel) + ' ↗</a>' : '') + '</div>' +
      '<div class="chart-wrap benchmark-chart-wrap"><div class="chart-tools" aria-label="Chart controls">' +
      '<button class="icon-button fullscreen-toggle" type="button" aria-label="Open ' + esc(spec.title) + ' chart in full screen" aria-pressed="false" title="Open chart in full screen">⛶ Full screen</button></div>' +
      '<div class="benchmark-plot-scroll"><svg class="benchmark-plot" role="img" aria-label="' + esc(spec.title + " score against " + spec.costLabel + ". The lime line marks the observed Pareto frontier among plotted models.") + '"></svg></div></div>' +
      '<div class="chart-help"><span class="hint"><span class="key">Hover or focus</span> any point for exact values</span>' +
      '<span class="hint">The frontier marks the best score observed at each lower cost.</span></div>' +
      '<div class="benchmark-tooltip tooltip" role="status" aria-live="polite"></div>' +
      '<div class="coding-details"><p>' + esc(spec.costBasis) + ' Scores from different charts use different scales and must not be compared across benchmarks.</p>' +
      '<details class="coding-list"><summary>Browse all ' + spec.records.length + ' plotted results</summary>' +
      '<div class="table-scroll"><table><thead><tr><th scope="col">Rank</th><th scope="col">Model</th><th scope="col" class="number-cell">' + esc(spec.scoreLabel) + '</th>' +
      '<th scope="col" class="number-cell">' + esc(spec.costLabel) + '</th></tr></thead><tbody></tbody></table></div></details></div>';
    host.appendChild(card);
    draw(card, spec);
  }

  fetch("./coding-benchmarks.json?v=20261130a", { cache: "no-store" })
    .then((response) => { if (!response.ok) throw new Error("Could not load the coding benchmark snapshots."); return response.json(); })
    .then((data) => {
      data.benchmarks.forEach(makeCard);
      document.dispatchEvent(new Event("codingbenchmarksready"));
      const note = document.getElementById("coding-benchmark-note");
      if (note) note.textContent = data.benchmarks.length + " independent coding benchmark charts. Each chart uses its own score scale and shows its cost basis.";
    })
    .catch((error) => {
      host.innerHTML = '<div class="note-card"><h2>Coding benchmark charts could not load</h2><p>' + esc(error.message) + '</p></div>';
    });
})();
