# Anggit Putra Kastari — Portfolio

A frontend-only portfolio built with plain HTML, CSS and JavaScript. No build step and no dependencies.

## Run it

1. Open the folder in VS Code.
2. Install the **Live Server** extension, right-click `index.html` and choose **Open with Live Server**.
   (You can also just double-click `index.html`; it works from the file system too.)

The only external request is the JetBrains Mono font from Google Fonts. Offline, it falls back to the system monospace font.

## Structure

```
index.html        all content and sections
css/style.css     design tokens, layout, responsive rules
js/config.js      optional contact links (email, LinkedIn, GitHub, Instagram)
js/orb.js         animated ASCII sphere in the hero
js/wave.js        animated ASCII frequency wave in the Freakuensi card
js/main.js        typewriter, scroll reveal, counters, nav, mobile menu, effects
```

## Customize

- **Text:** edit the sections in `index.html`.
- **Contact links:** fill in the empty strings in `js/config.js`. Empty ones are not shown.
- **Colors:** change the variables at the top of `css/style.css` (`--blue`, `--violet`, `--bg`).
- **Orb colors:** `VIOLET`, `BLUE` and `WHITE` at the top of `js/orb.js`.

## Notes

- Responsive from small phones to wide desktops (mobile menu below 860px).
- Respects `prefers-reduced-motion`: animations are replaced by a static orb and instant reveals.
- The canvas animations pause when scrolled out of view or when the tab is hidden.
