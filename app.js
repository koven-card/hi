const rows = window.FOOD_INFLATION_DATA || [];
const variables = window.FOOD_VARIABLES || {};
const analysis = window.FOOD_ANALYSIS_RESULTS || {};
const modelSets = [...(analysis.semwise?.objective4?.models || []), ...(analysis.semwise?.objective5?.models || [])];
const $ = (selector) => document.querySelector(selector);
const enabledRegions = new Set(['national']);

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
  initViewTabs();
  initSpendingCalculator();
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
  initRegionControls();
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

function initViewTabs() {
  const setView = (view) => {
    const research = view === 'research';
    $('#explore-view').hidden = research;
    $('#research-view').hidden = !research;
    document.querySelectorAll('.view-tab').forEach(tab => {
      const active = tab.dataset.view === view;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    document.querySelectorAll('.rail-link').forEach(link => link.classList.remove('active'));
    const activeLink = research
      ? document.querySelector('.rail-link[data-view="research"]')
      : document.querySelector('.rail-link[href="#spending-calculator"]');
    activeLink?.classList.add('active');
    const target = research ? $('#research-results') : $('#spending-calculator');
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  document.querySelectorAll('.view-tab').forEach(tab => tab.addEventListener('click', () => setView(tab.dataset.view)));
  document.querySelectorAll('.rail-link').forEach(link => link.addEventListener('click', event => {
    const view = link.dataset.view || 'explore';
    setView(view);
    document.querySelectorAll('.rail-link').forEach(item => item.classList.remove('active'));
    link.classList.add('active');
    if (link.hash === '#definitions') $('#definitions').open = true;
    if (view === 'research') event.preventDefault();
  }));
  document.querySelectorAll('a[href="#definitions"]').forEach(link => link.addEventListener('click', () => {
    $('#definitions').open = true;
  }));
  document.querySelector('.view-tabs').addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    const current = event.target.closest('.view-tab');
    if (!current) return;
    event.preventDefault();
    const next = current.dataset.view === 'explore' ? 'research' : 'explore';
    document.querySelector(`[data-view="${next}"].view-tab`).focus();
    setView(next);
  });
}

function renderNotebookTests() {
  const tests = analysis.notebookTests || [];
  $('#test-grid').innerHTML = tests.map(test => {
    const significant = test.p < .05;
    const detail = test.title.includes('regional')
      ? `Partial η² = ${test.estimate.toFixed(4)}. Year effect: F(36, 108) = 31.88, p < .001. ${test.diagnostic}`
      : test.title.includes('gap over time')
        ? `Signed gap summary: mean = 0.371 percentage points; standard deviation = 1.658 percentage points. ${test.diagnostic}`
        : `Mean difference = ${test.estimate.toFixed(4)} pp; 95% confidence interval ${formatCI(test.ciLow, test.ciHigh)}. ${test.diagnostic}`;
    return `<article class="test-card"><div class="test-type">${escapeHtml(test.test)} · ${test.n} observations</div><h3 class="test-title">${escapeHtml(test.title)}</h3><div class="test-statrow"><div class="test-stat">${escapeHtml(test.statistic)}</div><span class="p-pill ${significant ? '' : 'nonsig'}">p ${formatP(test.p)}</span></div><p class="test-conclusion">${escapeHtml(test.conclusion)}</p><div class="test-detail">${escapeHtml(detail)}</div></article>`;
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
  $('#model-summary').innerHTML = `<div class="model-chip"><span>OBSERVATIONS</span><strong>${model.sampleSize}</strong></div><div class="model-chip"><span>VARIANCE EXPLAINED</span><strong>${Number(rSquared).toFixed(3)}</strong></div><div class="model-chip" title="The estimation method the model uses to calculate its effects."><span>ESTIMATION METHOD</span><strong>${escapeHtml(model.estimator === 'MLR' ? 'Robust maximum likelihood' : (model.estimator || 'Robust maximum likelihood'))}</strong><small>How the model calculates its effects</small></div><div class="model-chip"><span>SOFTWARE</span><strong>${escapeHtml(model.engine || 'SEMwise')}</strong></div>`;
  $('#model-paths').innerHTML = [...(model.paths || [])].sort((a, b) => a.p - b.p).map(path => {
    const significant = path.p < .05;
    const pDisplay = formatP(path.p);
    return `<tr class="${significant ? 'significant' : ''}"><td>${escapeHtml(prettyName(path.predictor))}</td><td>${Number(path.standardized).toFixed(3)}</td><td class="${significant ? 'pvalue-strong' : ''}">${pDisplay}</td><td><span class="result-status ${significant ? 'sig' : 'nonsig'}">${significant ? 'p < .05' : 'not significant'}</span></td></tr>`;
  }).join('');
  const objective5 = model.outcome.includes('PCE');
  const note = objective5
    ? 'Objective 5 uses the lavaan package in R with robust maximum likelihood and 17 complete years (2008–2024). The model has zero degrees of freedom, so global fit measures cannot evaluate model fit. These estimates show associations, not cause and effect.'
    : 'Objective 4 uses SEMwise robust maximum likelihood with 37 annual observations. The model is saturated (zero degrees of freedom), so global fit measures cannot evaluate model fit. Standard errors use the HC1 heteroskedasticity-consistent method. The extended versions add core consumer inflation to the base predictors. These estimates show associations, not cause and effect.';
  $('#model-note').textContent = note;
}

function renderCorrelations() {
  const setName = $('#corr-set-select').value;
  const set = setName === 'objective5' ? analysis.semwise?.objective5 : analysis.semwise?.objective4;
  const corrRows = set?.correlations || [];
  $('#correlation-rows').innerHTML = corrRows.map(corr => {
    const explanation = `${prettyName(corr.a)} and ${prettyName(corr.b)}: Pearson correlation checks whether the two measures tend to move together in a straight-line pattern. r = ${Number(corr.r).toFixed(3)}; values closer to +1 move together, values closer to −1 move in opposite directions, and values near 0 show little linear relationship.`;
    return `<tr title="${escapeHtml(explanation)}"><td>${escapeHtml(prettyName(corr.a))}</td><td>${escapeHtml(prettyName(corr.b))}</td><td>${Number(corr.r).toFixed(3)}</td><td class="${corr.p < .05 ? 'pvalue-strong' : ''}">${formatP(corr.p)}</td><td>${corr.n}</td></tr>`;
  }).join('') || '<tr><td colspan="5">No saved correlations found.</td></tr>';
}

function formatP(value) {
  if (value < .001) return '&lt; .001';
  return `= ${Number(value).toFixed(3)}`;
}
function formatCI(low, high) { return `(${Number(low).toFixed(3)}, ${Number(high).toFixed(3)})`; }

function initSpendingCalculator() {
  const firstYear = rows[0].Year;
  const lastActualYear = rows[rows.length - 1].Year;
  const lastScenarioYear = lastActualYear + 10;
  const baseSelect = $('#base-year-select');
  const targetSelect = $('#target-year-select');
  const yearOptions = Array.from({ length: lastScenarioYear - firstYear + 1 }, (_, i) => firstYear + i)
    .map(year => `<option value="${year}">${year}${year > lastActualYear ? ' (estimate)' : year === lastActualYear ? ' (latest actual)' : ''}</option>`).join('');
  baseSelect.innerHTML = yearOptions;
  targetSelect.innerHTML = yearOptions;
  baseSelect.value = String(lastActualYear);
  targetSelect.value = String(Math.max(firstYear, lastActualYear - 24));
  ['grocery-spend','restaurant-spend','base-year-select','target-year-select','forecast-select','custom-home-rate','custom-away-rate'].forEach(id => {
    $(`#${id}`).addEventListener('input', updateSpendingComparison);
    $(`#${id}`).addEventListener('change', updateSpendingComparison);
  });
  $('#forecast-select').addEventListener('change', () => {
    $('#custom-rates').hidden = $('#forecast-select').value !== 'custom';
    updateSpendingComparison();
  });
  updateSpendingComparison();
}

function selectedForecastRates() {
  const option = $('#forecast-select').value;
  if (option === 'custom') {
    return {
      home: numericInput('custom-home-rate', 2.5) / 100,
      away: numericInput('custom-away-rate', 3) / 100,
      label: 'custom annual rates'
    };
  }
  const periods = { recent5: 5, recent10: 10, full: rows.length };
  const count = periods[option] || 5;
  const sample = rows.slice(-count);
  const mean = key => sample.reduce((sum, row) => sum + row[key], 0) / sample.length / 100;
  const names = { recent5: 'recent 5-year average', recent10: 'recent 10-year average', full: '1988–2024 average' };
  return { home: mean('Inflation_FAH'), away: mean('Inflation_FAFH'), label: names[option] || names.recent5 };
}

function priceIndexAt(variable, year, forecastRates) {
  if (year <= rows[rows.length - 1].Year) {
    const row = rows.find(item => item.Year === year);
    return row ? row[variable] : null;
  }
  const rateKey = variable === 'Annual_CPI_FAH' ? 'home' : 'away';
  let index = rows[rows.length - 1][variable];
  for (let y = rows[rows.length - 1].Year + 1; y <= year; y++) index *= 1 + forecastRates[rateKey];
  return index;
}

function equivalentSpend(amount, variable, fromYear, toYear, forecastRates) {
  const fromIndex = priceIndexAt(variable, fromYear, forecastRates);
  const toIndex = priceIndexAt(variable, toYear, forecastRates);
  if (!Number.isFinite(amount) || !Number.isFinite(fromIndex) || !Number.isFinite(toIndex) || fromIndex === 0) return null;
  return amount * toIndex / fromIndex;
}

function updateSpendingComparison() {
  if (!$('#base-year-select').value) return;
  const groceryAmount = numericInput('grocery-spend', 0);
  const restaurantAmount = numericInput('restaurant-spend', 0);
  const baseYear = Number($('#base-year-select').value);
  const targetYear = Number($('#target-year-select').value);
  const rates = selectedForecastRates();
  const groceryResult = equivalentSpend(groceryAmount, 'Annual_CPI_FAH', baseYear, targetYear, rates);
  const restaurantResult = equivalentSpend(restaurantAmount, 'Annual_CPI_FAFH', baseYear, targetYear, rates);
  $('#result-year-home').textContent = targetYear > rows[rows.length - 1].Year ? `${targetYear} estimate` : targetYear;
  $('#result-year-away').textContent = targetYear > rows[rows.length - 1].Year ? `${targetYear} estimate` : targetYear;
  $('#grocery-result').textContent = groceryResult == null ? 'Enter an amount' : `${money(groceryResult)} / month`;
  $('#restaurant-result').textContent = restaurantResult == null ? 'Enter an amount' : `${money(restaurantResult)} / month`;
  $('#grocery-change').textContent = groceryResult == null ? '' : changeText(groceryAmount, groceryResult, baseYear);
  $('#restaurant-change').textContent = restaurantResult == null ? '' : changeText(restaurantAmount, restaurantResult, baseYear);
  const avgLabel = rates.label[0].toUpperCase() + rates.label.slice(1);
  if (targetYear > rows[rows.length - 1].Year || baseYear > rows[rows.length - 1].Year) {
    $('#spending-summary').textContent = `Scenario basis: ${avgLabel} for grocery and restaurant prices after 2024. These are estimates, not observed prices.`;
  } else {
    $('#spending-summary').textContent = `Compared with ${baseYear}, the same average food price level is shown for ${targetYear}. Historical values use observed annual data.`;
  }
  drawSpendingChart(groceryAmount, restaurantAmount, baseYear, rates);
}

function drawSpendingChart(groceryAmount, restaurantAmount, baseYear, rates) {
  const node = $('#spending-chart');
  const years = Array.from({ length: rows[rows.length - 1].Year + 11 - rows[0].Year }, (_, i) => rows[0].Year + i);
  const home = years.map(year => ({ year, value: equivalentSpend(groceryAmount, 'Annual_CPI_FAH', baseYear, year, rates) }));
  const away = years.map(year => ({ year, value: equivalentSpend(restaurantAmount, 'Annual_CPI_FAFH', baseYear, year, rates) }));
  const all = [...home, ...away].filter(point => Number.isFinite(point.value));
  if (!all.length) { node.innerHTML = '<div class="empty-chart">Enter a spending amount to see the comparison.</div>'; return; }
  const width = 840, height = 226, pad = { left: 62, right: 16, top: 14, bottom: 29 };
  const max = Math.max(1, ...all.map(point => point.value)) * 1.08;
  const x = year => pad.left + (year - years[0]) * (width - pad.left - pad.right) / (years[years.length - 1] - years[0]);
  const y = value => pad.top + (max - value) * (height - pad.top - pad.bottom) / max;
  let grid = '';
  for (let i = 0; i <= 4; i++) {
    const value = max * i / 4;
    const yy = y(value);
    grid += `<line class="grid-line" x1="${pad.left}" x2="${width-pad.right}" y1="${yy}" y2="${yy}"/><text class="axis-label" x="${pad.left-9}" y="${yy+3}" text-anchor="end">${money(value)}</text>`;
  }
  const marks = [...new Set([years[0], 2000, 2010, 2020, rows[rows.length-1].Year, years[years.length-1]])].filter(year => year >= years[0] && year <= years[years.length-1]);
  const labels = marks.map(year => `<text class="axis-label" x="${x(year)}" y="${height-5}" text-anchor="${year === years[0] ? 'start' : year === years[years.length-1] ? 'end' : 'middle'}">${year}</text>`).join('');
  const path = points => points.map((point,i) => `${i?'L':'M'}${x(point.year).toFixed(1)},${y(point.value).toFixed(1)}`).join(' ');
  const lastActual = rows[rows.length-1].Year;
  const drawSeries = (points, className) => {
    const observed = points.filter(point => point.year <= lastActual);
    const projected = points.filter(point => point.year >= lastActual);
    return `<path class="spend-line ${className}" d="${path(observed)}"/><path class="spend-line projected ${className}" d="${path(projected)}"/>`;
  };
  const cutX = x(lastActual);
  node.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Equivalent monthly grocery and restaurant spending from 1988 through ${years[years.length-1]}">${grid}<line class="projection-divider" x1="${cutX}" x2="${cutX}" y1="${pad.top}" y2="${height-pad.bottom}"/><text class="projection-label" x="${cutX+5}" y="${pad.top+9}">observed through ${lastActual}</text>${drawSeries(home,'spend-home')}${drawSeries(away,'spend-away')}${labels}</svg>`;
}

function numericInput(id, fallback) {
  const value = Number($(`#${id}`).value);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}
function money(value) {
  return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:0}).format(value);
}
function changeText(base, result, baseYear) {
  const delta = result - base;
  const pct = base ? delta / base * 100 : 0;
  return `${delta >= 0 ? '+' : '−'}${money(Math.abs(delta))} vs. ${baseYear} (${pct >= 0 ? '+' : '−'}${Math.abs(pct).toFixed(1)}%)`;
}

function drawInflation() {
  drawLineChart($('#inflation-chart'), [
    { label: 'Food at home', className: 'trend-home', values: rows.map(r => ({ year: r.Year, value: r.Inflation_FAH })) },
    { label: 'Food away from home', className: 'trend-away', values: rows.map(r => ({ year: r.Year, value: r.Inflation_FAFH })) }
  ], { suffix: '%', aria: 'Annual food-at-home and food-away-from-home inflation from 1988 through 2024' });
}

function initRegionControls() {
  $('#region-controls').addEventListener('click', (event) => {
    const button = event.target.closest('.region-toggle');
    if (!button) return;
    const key = button.dataset.series;
    if (enabledRegions.has(key)) enabledRegions.delete(key);
    else enabledRegions.add(key);
    updateRegionControls();
    drawRegions();
  });
  $('#region-show-all').addEventListener('click', () => {
    regionSeries.forEach(series => enabledRegions.add(series.className));
    updateRegionControls();
    drawRegions();
  });
  updateRegionControls();
}

function updateRegionControls() {
  document.querySelectorAll('.region-toggle').forEach(button => {
    const active = enabledRegions.has(button.dataset.series);
    button.setAttribute('aria-pressed', String(active));
    button.classList.toggle('muted', !active);
  });
}

function drawRegions() {
  const series = regionSeries.filter(s => enabledRegions.has(s.className)).map(s => ({
    label: s.label,
    className: `region-line ${s.className}`,
    values: rows.map(r => ({ year: r.Year, value: r[s.key] }))
  }));
  if (series.length) {
    drawLineChart($('#region-chart'), series, { aria: 'Annual restaurant minus grocery inflation gap, national and by U.S. region' });
  } else {
    $('#region-chart').innerHTML = '<div class="empty-chart">No lines are selected. Choose a region or select “Show all.”</div>';
  }
  const latest = rows[rows.length - 1];
  $('#regional-latest').textContent = `2024 gap: Midwest ${fmt(latest.Inflation_Difference_Midwest)}, Northeast ${fmt(latest.Inflation_Difference_Northeast)}, South ${fmt(latest.Inflation_Difference_South)}, West ${fmt(latest.Inflation_Difference_West)} percentage points`;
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
  body.innerHTML = entries.map(([name, item]) => `<tr><td><span>${escapeHtml(prettyName(name))}</span><small class="dictionary-field">${escapeHtml(name)}</small></td><td>${escapeHtml(expandTerms(item.definition))}</td><td>${escapeHtml(item.unit)}</td><td>${escapeHtml(item.source)}</td></tr>`).join('') || '<tr><td colspan="4">No variables match that search.</td></tr>';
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
  const names = {
    Annual_CPI_Food: 'Annual average consumer price index — all food',
    Annual_CPI_FAH: 'Annual average consumer price index — food at home',
    Annual_CPI_FAFH: 'Annual average consumer price index — food away from home',
    Inflation_Food: 'All-food inflation',
    Inflation_FAH: 'Food-at-home inflation',
    Inflation_FAFH: 'Food-away-from-home inflation',
    Inflation_Difference: 'National restaurant-minus-grocery inflation gap',
    Inflation_Difference_Midwest: 'Midwest restaurant-minus-grocery inflation gap',
    Inflation_Difference_Northeast: 'Northeast restaurant-minus-grocery inflation gap',
    Inflation_Difference_South: 'South restaurant-minus-grocery inflation gap',
    Inflation_Difference_West: 'West restaurant-minus-grocery inflation gap',
    Restaurant_Compensation_Growth: 'Restaurant worker compensation growth',
    Grocery_Compensation_Growth: 'Grocery worker compensation growth',
    Restaurant_Unit_Labor_Cost_Growth: 'Restaurant unit labor cost growth',
    Grocery_Unit_Labor_Cost_Growth: 'Grocery unit labor cost growth',
    Processed_Food_PPI_Inflation: 'Processed food producer price inflation',
    Farm_Processed_Food_PPI_Inflation: 'Farm and processed food producer price inflation',
    Energy_Inflation: 'Consumer energy price inflation',
    Producer_Energy_Inflation: 'Producer energy price inflation',
    Core_Inflation: 'Core consumer price inflation (food and energy excluded)',
    Unemployment_Rate: 'Unemployment rate',
    Real_Income_Growth: 'Real household income growth',
    Real_Disposable_Income_Growth: 'Real disposable income growth',
    Real_PCE_FAH_Per_Capita_Growth: 'Real food-at-home spending per person growth',
    Real_PCE_FAFH_Per_Capita_Growth: 'Real food-away-from-home spending per person growth'
  };
  return names[key] || key.replaceAll('_', ' ');
}
function expandTerms(text) {
  return String(text)
    .replace(/CPI-U/g, 'Consumer Price Index for All Urban Consumers')
    .replace(/CPI/g, 'Consumer Price Index')
    .replace(/PPI/g, 'Producer Price Index')
    .replace(/PCE/g, 'personal consumption expenditures');
}
function fmt(value) { return Number(value).toFixed(1); }
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

init();
