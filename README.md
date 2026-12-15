# asymmetry.so

The public website for Asymmetry. Every page is a complete HTML document; `assets/` holds the
stylesheet, scripts and fonts. Pushing to `main` deploys to GitHub Pages at https://asymmetry.so.

Preview locally:

```bash
python3 -m http.server 8000
```

## Homepage and playground

The homepage uses an inline SVG stack. Scroll progress controls the three planes in assets/layers.js. Reduced motion, short viewports and visitors without JS see a static illustration. The public playground at /playground/ filters fictional sample listings in the browser. Generated examples use ASYM_BASE_URL and ASYM_API_KEY in the developer's environment. Never put a private API key in this site.
