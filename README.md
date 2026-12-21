# Latest AliExpress Promo Codes

[Coupon page](https://aliexpresscodes.github.io/Latest-Aliexpress-Promo-Codes/) · [Pages settings](https://github.com/AliExpressCodes/Latest-Aliexpress-Promo-Codes/settings/pages) · [Build and publish](https://github.com/AliExpressCodes/Latest-Aliexpress-Promo-Codes/actions/workflows/pages.yml)

One English page with a country index, an order calculator, tap-to-copy codes, dates and shopping guidance. The USA has its own table. Other destinations display the Global thresholds in USD with translated labels and local notes. Confirm eligibility at checkout.

## Publish

Choose **GitHub Actions** in **Settings → Pages → Source**. Run **Build and publish coupon tables** once from Actions. The workflow builds on pushes to main and twice daily around 00:07 and 08:07 UTC. GitHub can delay scheduled jobs. Deployment is skipped while Pages is disabled.

## Maintain the offers

1. Edit [campaigns.csv](campaigns.csv). Use a unique campaign ID, scope `global` or `en-US`, inclusive YYYY-MM-DD dates and an IANA time zone.
2. Edit [coupons.csv](coupons.csv). Match the campaign ID. Enter USD amounts without currency symbols. Use `gt` for strictly above the minimum or `gte` for at least that amount. Use `new`, `returning` or `any`. Set the last field to 0 to disable a row, 1 to enable it. Keep the headers and use comma-free field values.
3. Update the editorial date in [settings.json](settings.json) when the content changes. Check the Actions run after committing.

## Build locally

Run `node build.cjs` with Node 22. The script checks navigation, table rows and discount boundaries and writes the page and sitemap to `public/`. The root index.html is an initial downloadable snapshot. GitHub Actions serves the fresh build from public/. Edit build.cjs, style.css and app.js for layout and behaviour. Flags load from the original AliExpressCodes project and the December calendar from AliExpress.

## Search and sharing

The canonical URL, Google verification tag and editorial date come from settings.json. Keep the public verification value in place. The title, description, social metadata, examples and CollectionPage / ItemList JSON-LD use active campaign data. Country anchors share a single canonical URL. The sitemap lists that URL once. Update the editorial date after significant changes. The publishing job tests the deployed HTML and XML.
