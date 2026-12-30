# Moving the tips to WordPress

The plugin and theme live in the separate `nekaslinasebe-wordpress` repository. This folder only
prepares the old content for the import.

```
npm run wordpress:library
```

Reads `tips/` and writes `tools/data/library.json`. New tips are reported as unnamed or missing
English; add those to `tools/data/english-extra.js`. `tools/data/english.json` holds the
translations made on the `dev` branch, `tools/data/pages.json` the texts of the other pages.

Then copy `tools/data/library.json` (and `pages.json`, if changed) into
`plugins/nekaslinasebe-tips/import` of the `nekaslinasebe-wordpress` repository and push it. The
import itself is started in WordPress under Tools > Import tips.
