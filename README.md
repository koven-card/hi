# Food Price Pulse

A static, data-loaded dashboard for the annual U.S. food inflation dataset (1988–2024), with findings transcribed from the accompanying Colab notebook and SEMwise session exports.

## Open

Open `index.html` in a browser. `data.js` contains the 37 × 26 master dataset, `analysis-results.js` contains the saved statistical outputs, and `app.js` renders the charts and results. Keep all files in the same folder. Use **Download CSV** to export the dataset.

## Dashboard views

- Latest national food-at-home and food-away-from-home inflation, plus their difference in percentage points.
- Annual national inflation trends for 1988–2024.
- National and four-region restaurant-minus-grocery inflation gaps.
- Colab paired t-test, year-gap correlation, and year-blocked regional ANOVA, with effect sizes and diagnostics.
- SEMwise regression estimates for grocery and restaurant inflation, spending outcomes, and selected Pearson correlations.
- A variable explorer and searchable data dictionary with definitions, units, and FRED series IDs.

## Statistical interpretation notes

- Colab's regional ANOVA did not find a significant region effect (p = .371). Its year effect was significant (p < .001). Lag-1 residual autocorrelation within regions ranged from .266 to .348, so independence should be treated cautiously.
- In the Colab paired comparison, the mean restaurant-minus-grocery inflation difference was 0.371 percentage points (95% CI: −0.181 to 0.924; p = .182). In the year-gap correlation, r = .386 (p = .018), indicating the signed difference tended to be higher in later years, not that it rose every year.
- The SEMwise inflation regressions use 37 annual records. Their covariance structures are saturated (df = 0), so global fit indices such as CFI and RMSEA are not informative. The saved SEMwise MLR path standard errors use HC1 sandwich covariance.
- The SEMwise food-spending regressions use 17 complete years (2008–2024). They are just-identified (df = 0), and their global fit indices are not diagnostic.
- These are observational annual associations; they do not establish causal effects. The conventional hypothesis-test p-values and model results should be interpreted with care for time-series data.

## Definitions

Inflation values are annual percentage changes in annual-average CPI, not December-to-December changes. The difference is food-away-from-home inflation minus food-at-home inflation; a positive value means restaurant prices rose faster. The CPI index base is 1982–1984 = 100. Real PCE per-capita growth observations are available from 2008 through 2024; earlier cells are blank.

Source: User-provided dataset, data dictionary, Colab notebook, and SEMwise Objective 4 and Objective 5 session exports. CPI and other input series are sourced from FRED/BLS as detailed in the dictionary.
