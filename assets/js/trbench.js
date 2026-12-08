// TR benchmark dashboard: draws everything from the report JSON embedded in the page (no computation of results here).
window.addEventListener('DOMContentLoaded', () => {
  const report = JSON.parse(document.getElementById('trb-report').textContent);
  const tools = new Map(report.tools.map(t => [t.key, t]));
  const defs = new Map(report.metric_defs.map(d => [d.id, d]));
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent') || '#018472';
  const state = { cls: 'all', analysis: 'all_loci', mode: 'default', pmode: 'default', versions: 'latest' };   // mode: HG002 (default only); pmode: pathogenic panel
  const pct = v => (100 * v).toFixed(1) + '%';
  const show = (metric, v) => defs.get(metric).unit === 'bp' ? v.toFixed(2) + ' bp' : pct(v);
  const name = t => `${t.label} ${t.version}` + (t.legacy ? ' (legacy)' : '');
  const el = id => document.getElementById(id);
  // the tip boxes of Plot are white by default and the text inherits the (light) page text colour: give them the page background
  const pageBg = (() => { for (let e = document.querySelector('.trb'); e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c; } return '#1f2430'; })();
  const mount = (id, plot) => { plot.style.setProperty('--plot-background', pageBg); el(id).replaceChildren(plot); };
  const plotStyle = { background: 'transparent', color: 'inherit' };
  // one colour scale for every cell: dark grey (worst) to teal (best); the same colours in the legends
  const LOW = '#3b4252', HIGH = '#12a68d';
  const colour = z => d3.interpolateRgb(LOW, HIGH)(Math.max(0, Math.min(1, z)));
  const legend = (id, left, right) => { const e = el(id); if (e) e.innerHTML = `<span>${left}</span><i style="background:linear-gradient(to right,${LOW},${HIGH})"></i><span>${right}</span>`; };
  // centre a legend under the cells of a figure (not under the whole figure, which includes the row labels on the left)
  const centerLegend = (legendId, chartId) => {
    const lg = el(legendId), rects = [...el(chartId).querySelectorAll('svg rect')].map(r => r.getBoundingClientRect());
    if (!lg || !rects.length) return;
    lg.style.paddingLeft = lg.style.paddingRight = '0';
    const box = lg.getBoundingClientRect(), cx = (Math.min(...rects.map(r => r.left)) + Math.max(...rects.map(r => r.right))) / 2, off = 2 * (cx - (box.left + box.right) / 2);
    lg.style.paddingLeft = off > 0 ? off + 'px' : '0'; lg.style.paddingRight = off < 0 ? -off + 'px' : '0';
  };
  const chartWidth = id => Math.max(520, Math.min(900, (el(id).clientWidth || 780)));     // never wider than the column: a wider SVG is scaled down and its text shrinks

  // ---- controls
  const controls = el('trb-controls');
  const group = (title, key, options, target = controls) => {
    const d = document.createElement('div');
    d.innerHTML = `<b>${title}</b> ` + options.map(([v, l]) =>
      `<label><input type="radio" name="${key}" value="${v}" ${String(state[key]) === String(v) ? 'checked' : ''}> ${l}</label>`).join('');
    d.addEventListener('change', e => { state[key] = e.target.value; draw(); });
    target.appendChild(d);
  };
  group('Loci', 'cls', [['all', 'all'], ['str', 'STR (motif 1–6 bp)'], ['long', 'VNTR (motif > 6 bp)']]);
  group('Analysis', 'analysis', [['all_loci', 'all loci'], ['no_homopolymers', 'without homopolymers']]);
  group('Versions', 'versions', [['latest', 'current releases'], ['paper', 'versions of Aliyev et al. 2026'], ['all', 'every version run']]);


  const shown = t => state.versions === 'all' || (state.versions === 'paper' ? t.paper_version : (t.latest && !t.legacy));
  const rows = () => report.metrics.filter(m => m.class === state.cls && m.analysis === state.analysis && m.mode === state.mode
    && shown(tools.get(m.tool)));

  function heatmap() {
    const data = rows();
    const order = [...new Set(data.map(m => m.tool))].sort((a, b) => name(tools.get(a)).localeCompare(name(tools.get(b))));
    const cols = report.metric_defs.map(d => d.id);
    if (!order.length) { el('trb-heatmap').textContent = 'No results for this selection.'; return; }
    const range = {};
    cols.forEach(c => { const v = data.filter(m => m.metric === c).map(m => m.value); range[c] = [Math.min(...v), Math.max(...v)]; });
    const cells = data.map(m => {
      const [lo, hi] = range[m.metric];
      let z = hi > lo ? (m.value - lo) / (hi - lo) : 0.5;
      if (!defs.get(m.metric).higher_is_better) z = 1 - z;
      return { ...m, z, label: name(tools.get(m.tool)), col: defs.get(m.metric).label };
    });
    const colLabels = cols.map(c => defs.get(c).label);
    const SEQ_METRICS = new Set(['seq_exact_of_truth_loci', 'seq_close_of_truth_loci', 'mean_edit_distance']);
    const have = new Set(data.map(m => m.tool + '|' + m.metric));
    const missing = order.flatMap(k => cols.filter(c => !have.has(k + '|' + c)).map(c => ({ metric: c, label: name(tools.get(k)), col: defs.get(c).label })));
    mount('trb-heatmap', Plot.plot({
      marginLeft: 170, marginTop: 110, marginRight: 90, width: chartWidth('trb-heatmap'), height: 28 * order.length + 130, style: plotStyle,
      x: { domain: colLabels, axis: 'top', tickRotate: -25, label: null },
      y: { domain: order.map(k => name(tools.get(k))), label: null },
      marks: [
        Plot.cell(cells, { x: 'col', y: 'label', fill: d => colour(d.z), inset: 1,
          title: d => `${d.label}\n${defs.get(d.metric).label}: ${show(d.metric, d.value)}\nn = ${d.n.toLocaleString()}\n${defs.get(d.metric).description}` }),
        Plot.text(cells, { x: 'col', y: 'label', text: d => show(d.metric, d.value), fill: 'currentColor', pointerEvents: 'none' }),
        // cells without a value: a faint dash, never a zero
        Plot.text(missing, { x: 'col', y: 'label', text: () => '–', fill: 'currentColor', fillOpacity: 0.35,
          title: d => `${d.label}\n${defs.get(d.metric).label}: not applicable${SEQ_METRICS.has(d.metric) ? ' (this tool writes allele lengths only, no sequences)' : ''}` })
      ]
    }));
    legend('trb-heat-legend', 'worst tool in the column', 'best tool in the column');
    centerLegend('trb-heat-legend', 'trb-heatmap');
    el('trb-glossary').innerHTML = '<dl>' + report.metric_defs.map(d => `<dt>${d.label}${d.higher_is_better ? '' : ' (lower is better)'}</dt><dd>${d.description}</dd>`).join('') + '</dl>';
  }

  function timingMedian() {
    const m = new Map();
    (report.timing ? report.timing.runs : []).forEach(r => m.set(r.tool, r));
    return m;
  }

  const niceTicks = (lo, hi, step) => { const r = []; for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9; v += step) r.push(+v.toFixed(4)); return r; };

  function scatter(id, metric, ylabel, noSeqNote) {
    const t = timingMedian();
    // the timing has no mode: it belongs to the default-mode runs, so the scatter always uses default-mode accuracy
    const acc = report.metrics.filter(m => m.class === state.cls && m.analysis === state.analysis && m.mode === 'default' && shown(tools.get(m.tool)) && m.metric === metric && m.value != null);
    const data = acc.filter(m => t.has(m.tool)).map(m => ({ x: t.get(m.tool).median_s, y: m.value, label: tools.get(m.tool).label, full: name(tools.get(m.tool)) }));
    const untimed = acc.filter(m => !t.has(m.tool)).map(m => name(tools.get(m.tool)));
    const noSeq = noSeqNote ? [...tools.values()].filter(x => shown(x) && !acc.some(m => m.tool === x.key)).map(x => x.label) : [];
    el(id + '-note').textContent = [untimed.length ? `Not shown, because the shown version has no timing: ${untimed.join(', ')}.` : '', noSeq.length ? `Not shown, because they write allele lengths only: ${noSeq.join(', ')}.` : ''].filter(Boolean).join(' ');
    if (!data.length) { el(id).textContent = 'No timing for this selection.'; return; }
    const ys = data.map(d => d.y), xs = data.map(d => d.x);
    const ymin = Math.min(...ys), ymax = Math.max(...ys), pad = Math.max(0.006, (ymax - ymin) * 0.12);
    const yDomain = [Math.max(0, ymin - pad), Math.min(1, ymax + pad)];     // never above 100 %
    // labels: greedy placement in pixel space (right, left, above, below, then further out) so that no label covers another label or a dot
    const W = chartWidth(id), H = 440, ML = 80, MR = 30, MT = 20, MB = 50;
    const xd = [Math.min(...xs) / 1.5, Math.max(...xs) * 3];
    const px = d => ML + (Math.log(d.x) - Math.log(xd[0])) / (Math.log(xd[1]) - Math.log(xd[0])) * (W - ML - MR);
    const py = d => MT + (1 - (d.y - yDomain[0]) / (yDomain[1] - yDomain[0])) * (H - MT - MB);
    const dots = data.map(d => ({ x: px(d), y: py(d) }));
    const boxes = [];
    const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
    [...data].sort((a, b) => a.x - b.x).forEach(d => {
      const w = d.label.length * 6.2, h = 13, cx = px(d), cy = py(d);
      const opts = [];
      for (const r of [9, 22, 36]) {
        opts.push({ dx: r, dy: 0, anchor: 'start', x0: cx + r, x1: cx + r + w, y0: cy - h / 2, y1: cy + h / 2 });
        opts.push({ dx: 0, dy: -r - 6, anchor: 'middle', x0: cx - w / 2, x1: cx + w / 2, y0: cy - r - 6 - h / 2, y1: cy - r - 6 + h / 2 });
        opts.push({ dx: 0, dy: r + 6, anchor: 'middle', x0: cx - w / 2, x1: cx + w / 2, y0: cy + r + 6 - h / 2, y1: cy + r + 6 + h / 2 });
        opts.push({ dx: -r, dy: 0, anchor: 'end', x0: cx - r - w, x1: cx - r, y0: cy - h / 2, y1: cy + h / 2 });
      }
      const free = o => o.x0 >= (o.anchor === 'end' ? ML + 25 : ML - 20) && o.x1 <= W - 4 && o.y0 >= 2 && !boxes.some(b => hit(o, b)) && !dots.some(q => hit(o, { x0: q.x - 6, x1: q.x + 6, y0: q.y - 6, y1: q.y + 6 }));
      const pick = opts.find(free) || opts[0];
      boxes.push(pick); d.dx = pick.dx; d.dy = pick.dy; d.anchor = pick.anchor;
    });
    mount(id, Plot.plot({
      width: W, height: H, marginRight: MR, marginLeft: ML, marginTop: MT, marginBottom: MB, style: plotStyle,
      color: { type: 'categorical', scheme: 'tableau10', domain: [...new Set([...tools.values()].map(x => x.label))].sort() },
      x: { type: 'log', domain: xd, label: 'median wall time on chr20, one thread (seconds, log scale) →', grid: true },
      y: { domain: yDomain, ticks: niceTicks(yDomain[0], yDomain[1], (ymax - ymin) > 0.1 ? 0.02 : 0.01), tickFormat: d => (100 * d).toFixed(0) + '%',
           label: ylabel, labelAnchor: 'center', grid: true },
      marks: [Plot.dot(data, { x: 'x', y: 'y', r: 5, fill: 'label', tip: true, title: d => `${d.full}\n${d.x.toFixed(0)} s, ${pct(d.y)}` }),
              ...[...new Set(data.map(d => `${d.dx}|${d.dy}|${d.anchor}`))].map(k => { const [dx, dy, anchor] = k.split('|');
                return Plot.text(data.filter(d => `${d.dx}|${d.dy}|${d.anchor}` === k), { x: 'x', y: 'y', text: 'label', dx: +dx, dy: +dy, textAnchor: anchor, fontSize: 11, fill: 'label', fontWeight: 600 }); })]
    }));
  }

  function timing() {
    if (!report.timing) return;
    const pts = [];
    report.timing.runs.filter(r => !tools.get(r.tool) || shown(tools.get(r.tool))).forEach(r => r.wall_s.forEach((w, i) => pts.push({ label: name(tools.get(r.tool) || { label: r.tool, version: '' }), w, rep: i + 1 })));
    mount('trb-timing', Plot.plot({
      width: chartWidth('trb-timing'), marginLeft: 190, marginRight: 30, height: 30 * new Set(pts.map(p => p.label)).size + 70, style: plotStyle,
      x: { type: 'log', domain: [Math.min(...pts.map(p => p.w)) / 1.4, Math.max(...pts.map(p => p.w)) * 1.4], label: 'wall time of each of the three repetitions on chr20, one thread (seconds, log scale) →', grid: true }, y: { label: null },
      // the three repetitions are drawn on three slightly different heights and half transparent, so that equal times stay visible
      marks: [1, 2, 3].map(rep => Plot.dot(pts.filter(p => p.rep === rep), { x: 'w', y: 'label', dy: (rep - 2) * 6, r: 3.5, fill: '#018472', fillOpacity: 0.55, stroke: '#018472', tip: true,
        title: d => `${d.label}\nrepetition ${d.rep}: ${d.w.toFixed(1)} s` }))
    }));
  }

  function pathogenic() {
    const p = report.pathogenic; const box = el('trb-pathogenic');
    if (!p || !box) return;
    const keep = r => state.versions === 'all' || (state.versions === 'paper' ? r.paper_version : (r.latest && !r.legacy));
    const rows = p.rows.filter(r => keep(r));
    if (!rows.length) { box.textContent = 'No results for this selection.'; return; }
    const n0 = rows[0].n_loci, n1 = rows[0].n_alleles, modes = ['default', 'sensitive'];
    const kinds = [['Genotype', `of ${n0}`], ['Size within 10 %', `of ${n1}`], ['Size within 25 %', `of ${n1}`]];
    const colName = (mode, i) => `${kinds[i][0]}, ${mode}`;
    const cols = modes.flatMap(m => kinds.map((_, i) => colName(m, i)));
    const labelOf = r => `${r.label} ${r.version}${r.legacy ? ' (legacy)' : ''}${r.paper_version && !r.latest ? ' (paper version)' : ''}`;
    const labels = [...new Set(rows.map(labelOf))];
    const cells = rows.flatMap(r => [[0, r.n_called, r.n_loci], [1, r.within_10, r.n_alleles], [2, r.within_25, r.n_alleles]].map(([i, k, n]) => ({ label: labelOf(r), col: colName(r.mode, i), k, n, f: k / n })));
    const have = new Set(cells.map(c => c.label + '|' + c.col));
    const missing = labels.flatMap(l => cols.filter(c => !have.has(l + '|' + c)).map(c => ({ label: l, col: c })));
    mount('trb-pathogenic', Plot.plot({
      marginLeft: 190, marginTop: 130, marginRight: 130, width: Math.min(chartWidth('trb-pathogenic'), 190 + 130 + 6 * 90), height: 28 * labels.length + 150, style: plotStyle,     // cells as wide as the heatmap's
      x: { domain: cols, axis: 'top', tickRotate: -35, label: null },
      y: { domain: labels, label: null },
      marks: [
        Plot.cell(cells, { x: 'col', y: 'label', fill: d => colour(d.f), inset: 1, title: d => `${d.label}\n${d.col}: ${d.k} of ${d.n}` }),
        Plot.text(cells, { x: 'col', y: 'label', text: d => (100 * d.f).toFixed(0) + '%', fill: 'currentColor', pointerEvents: 'none' }),
        Plot.text(missing, { x: 'col', y: 'label', text: () => '–', fill: 'currentColor', fillOpacity: 0.35, pointerEvents: 'none' })
      ]
    }));
    legend('trb-path-legend', '0 %', '100 %');
    centerLegend('trb-path-legend', 'trb-pathogenic');
    // a tool that wrote nothing in one mode but did in the other one: say so
    const silent = rows.filter(r => r.n_called === 0).map(r => { const o = rows.find(x => x.tool === r.tool && x.version === r.version && x.mode !== r.mode); return o && o.n_called > 0 ? `${labelOf(r)} wrote no genotypes in ${r.mode} mode on this panel; in ${o.mode} mode it genotypes ${o.n_called} of ${o.n_loci} samples.` : `${labelOf(r)} wrote no genotypes in ${r.mode} mode on this panel.`; });
    if (el('trb-path-note')) el('trb-path-note').textContent = silent.join(' ');
  }

  function versions() {
    el('trb-tools').innerHTML = '<table class="trb-table"><tr><th>Tool</th><th>Version</th><th>Output</th></tr>' +
      report.tools.filter(shown).map(t => `<tr><td>${t.label}${t.legacy ? ' (legacy)' : ''}</td><td>${t.version}${t.paper_version && !t.latest ? ' (paper)' : ''}</td><td>${t.output === 'sequence' ? 'repeat allele sequence' : 'repeat allele length'}</td></tr>`).join('') + '</table>';
  }

  if (el('trb-timing-details')) el('trb-timing-details').addEventListener('toggle', () => { if (el('trb-timing-details').open) timing(); });
  function draw() { heatmap(); scatter('trb-scatter', 'exact_of_truth_loci', 'Exact allele length (share of loci)', false); scatter('trb-scatter-seq', 'seq_exact_of_truth_loci', 'Exact allele sequence (share of loci)', true); timing(); pathogenic(); versions(); }
  draw();
});
