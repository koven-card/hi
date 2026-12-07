# Food Price Pulse

A static, data-loaded dashboard for the annual U.S. food inflation dataset (1988–2024), with findings transcribed from the accompanying Colab notebook and SEMwise session exports.

## Open

Open `index.html` in a browser. `data.js` contains the 37 × 26 master dataset, `analysis-results.js` contains the saved statistical outputs, and `app.js` renders the charts and results. Keep all files in the same folder. Use **Download data file** to export the dataset.

## Dashboard views

- A spending calculator for monthly grocery and restaurant amounts, comparing the same average price level across historical years and clearly labeled scenarios after 2024.
- Latest national food-at-home and food-away-from-home inflation, plus their difference in percentage points, and annual trends for 1988–2024.
- National and four-region restaurant-minus-grocery inflation gaps. Click the regional names to show or hide lines; use **Show all** to restore them.
- Colab paired t-test, year-gap correlation, and year-blocked analysis of variance, with effect sizes and diagnostics.
- SEMwise regression estimates for grocery and restaurant inflation, spending outcomes, and selected Pearson correlations.
- A variable explorer and searchable data dictionary with definitions, units, and source series identifiers.

## Abbreviations

The Consumer Price Index (CPI) tracks average price changes paid by urban consumers. The calculator rescales a monthly amount by the ratio of annual-average index levels; it does not model an individual basket. The Producer Price Index (PPI) tracks prices received by producers. Personal consumption expenditures (PCE) measure consumer spending. FRED means Federal Reserve Economic Data; BLS means the U.S. Bureau of Labor Statistics. A percentage-point gap is the difference between two inflation rates.

## Statistical interpretation notes

- The Colab regional analysis of variance found no statistically significant region effect (p = .371). Its year effect was significant (p < .001). Lag-1 residual autocorrelation within regions ranged from .266 to .348, so independence should be treated cautiously.
- In the Colab paired comparison, the mean restaurant-minus-grocery inflation difference was 0.371 percentage points (95% confidence interval: −0.181 to 0.924; p = .182). In the year-gap correlation, r = .386 (p = .018), indicating the signed difference tended to be higher in later years, not that it rose every year.
- The SEMwise inflation regressions use 37 annual records. Their covariance structures are saturated (zero degrees of freedom), so global fit measures, such as the comparative fit index and root mean square error of approximation, are not informative. The saved SEMwise robust maximum-likelihood path standard errors use HC1 sandwich covariance.
- The SEMwise food-spending regressions use 17 complete years (2008–2024). They are just-identified (zero degrees of freedom), and their global fit measures are not diagnostic.
- These are observational annual associations; they do not establish causal effects. Conventional hypothesis-test p-values and model results should be interpreted with care for time-series data.

## Definitions

Inflation values are annual percentage changes in the annual-average Consumer Price Index, not December-to-December changes. The difference is food-away-from-home inflation minus food-at-home inflation; a positive value means restaurant prices rose faster. The consumer price index base is 1982–1984 = 100. Real per-person food spending growth observations are available from 2008 through 2024; earlier cells are blank.

Source: User-provided dataset, data dictionary, Colab notebook, and SEMwise Objective 4 and Objective 5 session exports. Consumer price and other input series are sourced from Federal Reserve Economic Data and the U.S. Bureau of Labor Statistics as detailed in the data dictionary.


Calculator projections are available through 2034. The chosen historical-average or custom inflation rates are scenario assumptions, not forecasts or observed prices.
