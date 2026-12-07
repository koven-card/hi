const rows = window.FOOD_INFLATION_DATA || [];
const variables = window.FOOD_VARIABLES || {};
const analysis = window.FOOD_ANALYSIS_RESULTS || {};
const modelSets = [...(analysis.semwise?.objective4?.models || []), ...(analysis.semwise?.objective5?.models || [])];
const $ = (selector) => document.querySelector(selector);

const regionSeries = [
  { key: 'Inflation_Difference', label: 'National', className: 'national' },
  { key: 'Inflation_Difference_Midwest', label: 'Midwest', className: 'midwest' },
  { key: 'Inflation_Difference_Northeast', label: 'Northeast', className: 'northeast' },
  { key: 'Inflation_Difference_South', label: 'South', className: 'south' },
  { key: 'Inflation_Difference_West', label: 'West', className: 'west' }
];

function init() {
  if (!rows.length) {
    $('#dataset-status').textContent = 'Dataset could not be loaded';
    return;
  }
  const latest = rows[rows.length - 1];
  $('#latest-year').textContent = latest.Year;
  $('#home-value').innerHTML = `${fmt(latest.Inflation_FAH)}<small>%</small>`;
  $('#away-value').innerHTML = `${fmt(latest.Inflation_FAFH)}<small>%</small>`;
  $('#gap-value').innerHTML = `${latest.Inflation_Difference > 0 ? '+' : ''}${fmt(latest.Inflation_Difference)}<small>pp</small>`;
  $('#gap-caption').textContent = latest.Inflation_Difference > 0 ? 'Away rose faster' : 'At home rose faster';
  $('#insight-main').textContent = `Away-from-home inflation was ${fmt(Math.abs(latest.Inflation_Difference))} percentage points ${latest.Inflation_Difference > 0 ? 'higher' : 'lower'} than grocery inflation in ${latest.Year}.`;
  const twoYearsPrior = rows.find((r) => r.Year === latest.Year - 2);
  const movedUp = twoYearsPrior && latest.Inflation_Difference > twoYearsPrior.Inflation_Difference;
  $('#recent-direction').textContent = `${movedUp ? 'Gap widened' : 'Gap narrowed'} since ${latest.Year - 2}`;
  drawInflation();
  drawRegions();
  initVariableExplorer();
  renderDictionary();
  initAnalysisResults();
  $('#download-data').addEventListener('click', downloadCsv);
  $('#dictionary-search').addEventListener('input', renderDictionary);
}

function initAnalysisResults() {
  renderNotebookTests();
  initSemwiseModels();
  renderCorrelations();
  $('#corr-set-select').addEventListener('change', renderCorrelations);
}

function renderNotebookTests() {
  const tests = analysis.notebookTests || [];
  $('#test-grid').innerHTML = tests.map(test => {
    const significant = test.p < .05;
    const detail = test.title.includes('regional')
      ? `Partial η² = ${test.estimate.toFixed(4)}. Year effect: F(36, 108) = 31.88, p < .001. ${test.diagnostic}`
      : test.title.includes('gap over time')
        ? `Signed gap summary: mean = 0.371 pp; SD = 1.658 pp. ${test.diagnostic}`
        : `Mean difference = ${test.estimate.toFixed(4)} pp; 95% CI ${formatCI(test.ciLow, test.ciHigh)}. ${test.diagnostic}`;
    return `<article class="test-card"><div class="test-type">${escapeHtml(test.test)} · n = ${test.n}</div><h3 class="test-title">${escapeHtml(test.title)}</h3><div class="test-statrow"><div class="test-stat">${escapeHtml(test.statistic)}</div><span class="p-pill ${significant ? '' : 'nonsig'}">p ${formatP(test.p)}</span></div><p class="test-conclusion">${escapeHtml(test.conclusion)}</p><div class="test-detail">${escapeHtml(detail)}</div></article>`;
  }).join('');
}

function initSemwiseModels() {
  const select = $('#sem-model-select');
  select.innerHTML = modelSets.map((model, index) => `<option value="${index}">${escapeHtml(model.label)}</option>`).join('');
  select.addEventListener('change', renderSemwiseModel);
  renderSemwiseModel();
}

function renderSemwiseModel() {
  const model = modelSets[Number($('#sem-model-select').value)] || modelSets[0];
  if (!model) return;
  const rSquared = Object.values(model.rSquared || {})[0];
  $('#model-summary').innerHTML = `<div class="model-chip"><span>CASES</span><strong>${model.sampleSize}</strong></div><div class="model-chip"><span>R-SQUARED</span><strong>${Number(rSquared).toFixed(3)}</strong></div><div class="model-chip"><span>ESTIMATOR</span><strong>${escapeHtml(model.estimator || 'MLR')}</strong></div><div class="model-chip"><span>SOFTWARE</span><strong>${escapeHtml(model.engine || 'SEMwise')}</strong></div>`;
  $('#model-paths').innerHTML = (model.paths || []).map(path => {
    const significant = path.p < .05;
    const pDisplay = formatP(path.p);
    return `<tr class="${significant ? 'significant' : ''}"><td>${escapeHtml(prettyName(path.predictor))}</td><td>${Number(path.standardized).toFixed(3)}</td><td class="${significant ? 'pvalue-strong' : ''}">${pDisplay}</td><td><span class="result-status ${significant ? 'sig' : 'nonsig'}">${significant ? 'p < .05' : 'not significant'}</span></td></tr>`;
  }).join('');
  const objective5 = model.outcome.includes('PCE');
  const note = objective5
    ? 'Objective 5 uses R/lavaan with MLR and 17 complete years (2008–2024). The model is just-identified (df = 0), so global fit indices such as CFI and RMSEA are not diagnostic. These path estimates are associations, not causal effects.'
    : 'Objective 4 uses SEMwise MLR with 37 annual observations. The model is saturated (df = 0), so CFI/RMSEA do not provide a meaningful fit test. Standard errors use HC1 sandwich covariance. The core-inflation versions add Core Inflation to the base predictors. These paths are associations, not causal effects.';
  $('#model-note').textContent = note;
}

function renderCorrelations() {
  const setName = $('#corr-set-select').value;
  const set = setName === 'objective5' ? analysis.semwise?.objective5 : analysis.semwise?.objective4;
  const corrRows = set?.correlations || [];
  $('#correlation-rows').innerHTML = corrRows.map(corr => `<tr><td>${escapeHtml(prettyName(corr.a))}</td><td>${escapeHtml(prettyName(corr.b))}</td><td>${Number(corr.r).toFixed(3)}</td><td class="${corr.p < .05 ? 'pvalue-strong' : ''}">${formatP(corr.p)}</td><td>${corr.n}</td></tr>`).join('') || '<tr><td colspan="5">No saved correlations found.</td></tr>';
}

function formatP(value) {
  if (value < .001) return '&lt; .001';
  return `= ${Number(value).toFixed(3)}`;
}
function formatCI(low, high) { return `(${Number(low).toFixed(3)}, ${Number(high).toFixed(3)})`; }

function drawInflation() {
  drawLineChart($('#inflation-chart'), [
    { label: 'Food at home', className: 'trend-home', values: rows.map(r => ({ year: r.Year, value: r.Inflation_FAH })) },
    { label: 'Food away from home', className: 'trend-away', values: rows.map(r => ({ year: r.Year, value: r.Inflation_FAFH })) }
  ], { suffix: '%', aria: 'Annual food-at-home and food-away-from-home inflation from 1988 through 2024' });
}

function drawRegions() {
  const series = regionSeries.map(s => ({
    label: s.label,
    className: `region-line ${s.className}`,
    values: rows.map(r => ({ year: r.Year, value: r[s.key] }))
  }));
  drawLineChart($('#region-chart'), series, { suffix: ' pp', aria: 'Annual restaurant minus grocery inflation gap, national and by U.S. region' });
  const latest = rows[rows.length - 1];
  $('#regional-latest').textContent = `2024 regional gaps: Midwest ${fmt(latest.Inflation_Difference_Midwest)}, Northeast ${fmt(latest.Inflation_Difference_Northeast)}, South ${fmt(latest.Inflation_Difference_South)}, West ${fmt(latest.Inflation_Difference_West)} pp`;
}

function drawLineChart(node, series, options = {}) {
  const width = 820, height = 218, pad = { left: 50, right: 14, top: 12, bottom: 28 };
  const values = series.flatMap(s => s.values).filter(p => Number.isFinite(p.value));
  if (!values.length) { node.innerHTML = '<div class="empty-chart">No numeric observations are available for this variable.</div>'; return; }
  let min = Math.min(...values.map(p => p.value));
  let max = Math.max(...values.map(p => p.value));
  const span = max - min || Math.max(1, Math.abs(max) * .15);
  min -= span * .08; max += span * .08;
  const x = (year) => pad.left + (year - rows[0].Year) * (width - pad.left - pad.right) / (rows[rows.length - 1].Year - rows[0].Year || 1);
  const y = (value) => pad.top + (max - value) * (height - pad.top - pad.bottom) / (max - min);
  const formatTick = (v) => `${Number(v).toFixed(0)}${options.suffix || ''}`;
  let grid = '';
  for (let i = 0; i <= 4; i++) {
    const value = min + (max - min) * i / 4;
    const yy = y(value);
    grid += `<line class="grid-line" x1="${pad.left}" x2="${width - pad.right}" y1="${yy}" y2="${yy}"/><text class="axis-label" x="${pad.left - 8}" y="${yy + 3}" text-anchor="end">${formatTick(value)}</text>`;
  }
  const yearMarks = [...new Set([rows[0].Year, 1997, 2006, 2015, rows[rows.length - 1].Year])].filter(y => y >= rows[0].Year && y <= rows[rows.length - 1].Year);
  const labels = yearMarks.map(year => `<text class="axis-label" x="${x(year)}" y="${height - 5}" text-anchor="${year === rows[0].Year ? 'start' : year === rows[rows.length - 1].Year ? 'end' : 'middle'}">${year}</text>`).join('');
  const paths = series.map(s => {
    const points = s.values.filter(p => Number.isFinite(p.value));
    const d = points.map((p,i) => `${i ? 'L' : 'M'}${x(p.year).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
    const last = points[points.length - 1];
    const dot = last ? `<circle class="chart-dot ${s.className.replaceAll(' ', '-')}" cx="${x(last.year)}" cy="${y(last.value)}" r="3.6"/>` : '';
    return `<path class="${s.className}" d="${d}"/>${dot}`;
  }).join('');
  node.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${options.aria || 'Annual data trend'}">${grid}${paths}${labels}</svg>`;
}

function initVariableExplorer() {
  const select = $('#variable-select');
  const keys = Object.keys(variables).filter(k => k !== 'Year');
  select.innerHTML = keys.map(key => `<option value="${key}">${prettyName(key)}</option>`).join('');
  select.value = 'Restaurant_Compensation_Growth';
  select.addEventListener('change', drawSelectedVariable);
  drawSelectedVariable();
}

function drawSelectedVariable() {
  const key = $('#variable-select').value;
  const meta = variables[key];
  const values = rows.map(r => ({ year: r.Year, value: r[key] }));
  const last = [...values].reverse().find(p => Number.isFinite(p.value));
  $('#variable-title').textContent = prettyName(key);
  $('#variable-definition').textContent = meta.definition;
  $('#variable-meta').textContent = `${meta.unit} · ${meta.source} · latest available: ${last ? `${fmt(last.value)} (${last.year})` : 'not available'}`;
  drawLineChart($('#variable-chart'), [{ label: prettyName(key), className: 'trend-home', values }], { suffix: meta.unit.includes('index') ? '' : '%', aria: `${prettyName(key)} from 1988 through 2024` });
}

function renderDictionary() {
  const query = $('#dictionary-search').value.trim().toLowerCase();
  const body = $('#dictionary-body');
  const entries = Object.entries(variables).filter(([name, item]) => `${name} ${item.definition} ${item.unit} ${item.source}`.toLowerCase().includes(query));
  body.innerHTML = entries.map(([name, item]) => `<tr><td>${escapeHtml(name)}</td><td>${escapeHtml(item.definition)}</td><td>${escapeHtml(item.unit)}</td><td>${escapeHtml(item.source)}</td></tr>`).join('') || '<tr><td colspan="4">No variables match that search.</td></tr>';
}

function downloadCsv() {
  const headers = ['Year', ...Object.keys(variables).filter(key => key !== 'Year')];
  const csv = [headers.join(','), ...rows.map(row => headers.map(key => row[key] == null ? '' : row[key]).join(','))].join('\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  link.download = 'food_inflation_master.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function prettyName(key) {
  return key.replaceAll('_', ' ').replace(/\bCPI\b/g, 'CPI').replace(/\bPCE\b/g, 'PCE');
}
function fmt(value) { return Number(value).toFixed(1); }
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

init();
