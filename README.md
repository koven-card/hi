# Food Price Pulse

A self-contained interactive site for exploring annual U.S. food inflation data from 1988–2024, with results from the accompanying Colab notebook and Semwise sessions.

## Open the site

Keep `index.html`, `styles.css`, `data.js`, `analysis-results.js`, and `app.js` together in one folder, then open `index.html` in a browser. The year menus and calculator are initialized by `app.js`; the data and research results are loaded from the neighboring JavaScript files. Use **Download data file** to export the dataset as a CSV.

## Explore food prices

- The main experience starts with a spending calculator. Enter grocery and restaurant spending and choose the year it applies to, then compare the equivalent price level in another year.
- Observed values cover 1988–2024. Later values through 2034 are scenario estimates using a selected historical average or a custom annual rate.
- The latest observation cards and national chart show food-at-home and food-away-from-home inflation.
- The regional chart begins with the national gap. Use the place buttons to add or remove regions. A positive gap means restaurant inflation outpaced grocery inflation in the same place and year; it is not a comparison against national inflation.
- Economic Context lets visitors explore other measures from the dataset.
- Definitions and the searchable data dictionary are available in a compact disclosure panel.

## Research results

The Research results tab contains the Colab paired comparison, year-gap correlation and regional analysis of variance, followed by the Semwise regression models and Pearson correlations. Regression predictors are sorted from lowest to highest p-value within each selected model. Hover over a correlation row for a plain-language explanation of the pair and the correlation value.

## Interpretation

The calculator rescales monthly amounts by the ratio of annual-average price index levels. It does not model an individual shopping basket. Scenario values are assumptions, not forecasts or observed prices. The data are annual observational measures, so associations do not establish cause and effect.

The Colab regional analysis found no statistically significant region effect (p = .371), while the year effect was significant (p < .001). In the paired comparison, the average restaurant-minus-grocery inflation difference was 0.371 percentage points (95% confidence interval: −0.181 to 0.924; p = .182). The year-gap correlation was r = .386 (p = .018), meaning the signed gap tended to be higher in later years; it did not rise every year. Regional residual autocorrelation and the short annual time series mean conventional test results should be interpreted with care.

Source: user-provided dataset and variable key, Colab notebook, and Semwise Objective 4 and Objective 5 session exports. Consumer price and other input series are sourced from Federal Reserve Economic Data and the U.S. Bureau of Labor Statistics as detailed in the on-page data dictionary.
