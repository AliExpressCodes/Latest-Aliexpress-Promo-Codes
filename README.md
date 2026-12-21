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

## Coupon sources

The build publishes `coupons.json`, `coupons.md` and a project `llms.txt`. The host directory is maintained in the aliexpresscodes.github.io repository. The HTML and JSON-LD point to the same rows as the feeds. No crawler-specific responses are required.

- Count discount rules separately from unique codes. A code can have multiple customer types.
- Check the ISO dates in the listed IANA time zone before suggesting an offer from a cached feed. Dates include the end day. The generated timestamp records a build, not a test purchase.
- The threshold is in USD. Compare against the eligible subtotal using the exact operator. A null required shipping country means the publisher has not supplied a specific country restriction. Availability still depends on checkout.
- Keep campaign IDs stable and use a fresh ID for a new campaign. Disable a withdrawn row in coupons.csv and commit it promptly. Scheduled builds can be delayed.
- Run `node build.cjs` to check source links, dates and structured data before deploying. The workflow also fetches and validates each public format.

## IndexNow

The publishing job compares HTML from the live canonical page before and after a successful deployment. If it changes (including scheduled campaign expiry), the job verifies the public key file and sends only the coupon guide URL to api.indexnow.org. The host-level verification file lives in AliExpressCodes/aliexpresscodes.github.io. Keep it in place. The feed generation timestamp does not trigger an alert.

Run `node indexnow.test.cjs` for offline tests. The Actions summary shows whether a submission was skipped, accepted (200), or accepted pending validation (202). IndexNow cannot guarantee indexing. A missing previous snapshot skips notification with a warning. If delivery fails after publication, check the job log and use GSC Wizard to submit the changed URL after correcting the problem. The initial submission was made via GSC Wizard. Later direct notifications are recorded in Actions.

## API & MCP

[API v1](https://aliexpresscodes.github.io/Latest-Aliexpress-Promo-Codes/api/v1/coupons.json) · [MCP and checkout reports](service/README.md)
