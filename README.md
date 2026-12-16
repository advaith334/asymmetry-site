# Asymmetry public website

GitHub Pages publishes main at https://asymmetry.so. Preview with python3 -m http.server 4380 --bind 127.0.0.1 from this directory.

The homepage layers follow scroll position. Reduced motion and short viewports use a static view. The public playground uses labeled, fictional examples in the browser. No API account is required. Code samples are intended for a developer's own server.

Only on a host with a same-origin POST /playground/search proxy, set data-search="live" on the playground HTML element. Live mode uses Target, waits for a visitor action, and never falls back to examples. Keep credentials, billing and inventory validation on the server. The snapshot mode is reserved for local development.
