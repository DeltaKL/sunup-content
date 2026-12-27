# Sunup content

Words for the Sunup habit app: quotes, suggested intentions and meal ideas. The app reads `sunup-content.json` at most once a day.

There is nothing here about any person. Every entry is checked before it is added: quotes are read in the work itself and are free of copyright, and meals carry labels for common allergens. The labels come from the ingredient names, so always read the packaging yourself.

## Supermarket prices

`sunup-prices.json` holds the price of one everyday product per meal ingredient, at Dutch supermarkets. The prices come from [checkjebon.nl](https://github.com/supermarkt/checkjebon) (MIT licence), which says they may be reused; Aldi's are read once a day from the public product pages of aldi.nl (`prices/aldi.mjs`). They are an indication only: check the shop. `prices/products.json` says which product stands for which ingredient, and `sh prices/update.sh` rebuilds the file, which a daily action does.
