# Покана (static site)

Static, password-locked page for GitHub Pages. Only `docs/` is deployed; `private/` stays local (git-ignored).

Rebuild the encrypted payload (Node 18+, no dependencies):

    node build.mjs

Preview locally:

    python3 -m http.server 8080 --directory docs   # then open http://localhost:8080

Publish: serve the `docs/` folder (GitHub Pages: branch + /docs). Re-run `node build.mjs` after editing `private/content.html`.
