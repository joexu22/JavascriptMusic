# Chrome Music Lab landing-page clone

This is a plain HTML/CSS/JS recreation of the Chrome Music Lab hub. It includes all 14 experiments in the order from the supplied `landing.json`, a responsive card grid, an FAQ-style About section, and a Google-like utility footer.

## Open it

From this directory, either double-click `index.html` or run:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

Each experiment card opens its corresponding live Music Lab URL in a new tab. The thumbnail art is intentionally made with CSS shapes and gradients, so the clone stays self-contained and does not depend on hotlinked Google assets. The only optional remote dependency is the Google Fonts import; the system font fallback keeps the page usable offline.

## Intentional differences

This is a visual and structural lookalike, not a pixel-perfect copy. It uses a text-and-bars brand mark instead of Google's logo assets, original CSS thumbnail illustrations instead of the site's artwork, and a compact accordion interaction for the About content. The footer links are placeholders.
