# Technical architecture

## Static site

`zensical.toml` configures the Zensical theme and navigation. `docs/` contains all published Markdown and local assets. `project/` contains internal planning docs outside the generated website (note: a public GitHub repository still exposes these source files). No backend or student tracking. Use a public development notice; do not commit student details or secrets.

## Canonical data and generator

`docs/assets/data/roadmap.json` is the approved v2 prototype data extended with stable `page` paths and `status` fields. Each node has `id`, `name`, `description`, `group`, `level`, `prerequisites`, `topics`, `related`, `page`, `status`. `core` orders the 15 beginner steps. `sections` controls vertical optional group placement, with one or two nodes per row. Prerequisites are recommended, not access locks. Related links do not imply order. The reverse prerequisite relation generates possible next skills.

`python scripts/sync.py` validates unique IDs/paths, references, core order, exactly-one placement and acyclic prerequisites; generates `docs/programming/roadmap.md`, marked metadata on 64 article pages and marked nav in `zensical.toml`. `--check` validates without writing and fails on drift. Content below generated markers is preserved. No automated deletion. Edit roadmap data to change titles, lesson outlines, order and dependencies. When deleting or renaming a node, check old pages and links manually; preserve URLs when possible.

Article status: `outline`, `draft`, `published`. Change only after review. The generator owns the outline/links block, not lesson prose. The first pilot may reveal a better ordering of sections or metadata blocks; revise the generator deliberately if so.

## Roadmap UI

Roadmap is generated HTML embedded in Markdown with standard anchor links. Zensical rewrites raw-HTML `href`s like Markdown links (relative to the *source* file), so generated node links use source-relative paths such as `topics/p1.md`; the preview JSON (`data-rlw-preview`, deliberately not `data-preview`, which the theme styles with an icon) is not rewritten and holds output-relative URLs such as `../topics/p1/`. `scripts/check_site.py` verifies both against the built site. The local JS draws actual local forward prerequisite lines; the highlighted core line represents recommended sequence, not an additional requirement. Cross-section prerequisites are text links. No lines between independent sensors. On narrow displays optional groups stack and optional lines hide (links retain semantics). A native modal dialog shows topics, recommendations, next links, and Open article; `roadmap.js` builds it as a fixed top bar (label + Close, top right), an independently scrolling content region (focusable, labelled by the title) and a fixed bottom bar (Open article, bottom right), sized with `dvh`/safe-area limits so both actions stay visible on short phones; without JS each node directly links to its article. Navigation instant-loading is deliberately not enabled until the baseline works. Zensical default sidebar, search and TOC should be retained; verify rendering and paths in the cloud development environment/CI; owner reviews the published development preview.

## Search

Zensical 0.1.7 renders search as an open shadow root (a `dialog`, attached to a `<div>` appended to `body`). The theme's close control (`aria-label="Close search"`) is drawn as a magnifier, so it was not recognisable. `docs/assets/javascripts/search-close.js` only injects CSS into that shadow root (adopted stylesheet; no DOM changes) to show it as a labelled "× Close" at top right with a 44 px target. The theme still handles closing, Escape, focus return and results. It depends on the theme's `aria-label`, not on minified class names; re-check after any Zensical upgrade.

## Widgets

`docs/assets/javascripts/widgets.js` initializes named widgets in `<div data-widget="wheel-travel"></div>` containers. First calculator example is in mathematics reference. Future interactive SVG, CSS and Canvas widgets should use locally hosted assets and clear keyboard-accessible controls; honor reduced-motion preferences and provide pause/reset where appropriate. All simulations must distinguish simplified behavior from physical VEX dynamics. No arbitrary browser C++ execution needed.

## Deployment

Claude Code on the web is the primary development environment. Python 3.12 recommended for cloud development/CI; no installation of Python or Zensical on the owner’s computer is required. Use `zensical build --clean`; output `site/`. `.github/workflows/docs.yml` validates and builds on PRs; main publishes GitHub Pages when repository settings enable GitHub Actions. Set the actual `site_url` when known, keep content relative, and test the project-subpath URL. Other hosts can build the same repository and serve `site/`. `requirements.txt` pins the tested Zensical release (0.1.7, Python 3.12 in CI); upgrade deliberately. CI order: sync check, unit tests, JavaScript syntax, `zensical build --clean`, `scripts/check_site.py site`. `site_url` is set to the default project-Pages URL; confirm it in Settings → Pages. PRs do not deploy; an owner-approved merge to main triggers publishing after Settings → Pages → GitHub Actions is configured. The first push can run the workflow before Pages is enabled; rerun after configuration if deployment failed. A PR build is not proof of a live site. No hosting credentials in source. Optional Cloudflare Pages Free branch previews (README "Branch previews") run the same checks with `site_url` rewritten by `sed` from `CF_PAGES_URL` in the ephemeral build checkout only; the committed production `site_url` is not changed and the GitHub Pages workflow is untouched. Verified locally with a root-hostname build and the subpath build; verify any Zensical upgrade against both.

Official docs: https://zensical.org/docs/create-your-site/ ; https://zensical.org/docs/customization/ ; https://zensical.org/docs/setup/navigation/ ; https://zensical.org/docs/publish-your-site/ . Design reference: https://wiki.purduesigbots.com/ .
