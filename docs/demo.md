# Run locally

Open the extracted index.html in a browser. No service or API key is needed.

For the optional interface test use Node 22, Chrome and Playwright. From the repository root run:

```sh
npm install --no-save --no-package-lock playwright@1.56.1
node tests/browser.cjs
```

The workflow installs Chromium and sets USE_CHROMIUM=1 instead of using system Chrome. It checks boundary changes, both downloads, keyboard editing, input warnings and mobile page width. The matrix itself scrolls on small screens.

To publish later, enable GitHub Pages with GitHub Actions as the source and run the manual Publish static demo workflow. Only the eleven static files listed in the workflow are staged. Pushes run verification without deployment.
