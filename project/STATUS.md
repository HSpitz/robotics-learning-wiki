# Status — 2026-12-22, baseline deployed; UX fixes merged (PR #4); branch preview verified by owner

## Current state and next action

- Repository HSpitz/robotics-learning-wiki: initial baseline PR #1 merged into `main` (`71ba059bcd778501a13ff061897a178bf7383566`). GitHub Actions [publishing run](https://github.com/HSpitz/robotics-learning-wiki/actions/runs/50349204830) and Pages deployment both completed successfully. Live URL configured as https://hspitz.github.io/robotics-learning-wiki/; owner review of the actual site, on real devices and school network where relevant, is not verified.
- ChatGPT GitHub connection confirmed. Owner requested conversational management and fewer administrative chats; new workflow/instructions consolidate responsibilities without changing site or curriculum. Follow WORKFLOW.md. Project-only memory is not required; prefer default if necessary for tools. Owner to refresh project settings with updated instructions once approved; static uploaded project sources are fallback snapshots.
- Next: confirm owner's baseline review; begin P1 First Robot Program in a focused chat, then A3 and M3 pilot development. Discuss lesson scope and significant educational decisions before drafting final learner content. No new site/curriculum changes in this documentation-only update.

## Branch preview setup (issue #5) — PR #6 open; Cloudflare configured and preview verified by owner

- **Status (updated):** Cloudflare Workers Builds project `robotics-learning-wiki` is configured. The branch build of this PR succeeded (Cloudflare check on the PR gives preview and branch-alias URLs). Hunter opened the preview alias and reported: site loads, roadmap preview "Open article" works, search "PID" works, 404 page works, and `main` also shows on Cloudflare. Not verified by Claude (workers.dev is blocked from the cloud session): the pages themselves, and how the first `main` deploy ran before `wrangler.jsonc` existed on main (probably Wrangler auto-detection). Original note: documentation and recorded build command only (README "Branch previews", D23, D26, WORKFLOW, ARCHITECTURE). **Pending:** owner creates the Cloudflare project (dashboard offered Workers, not Pages). **Not validated:** any actual Cloudflare deployment, Workers Builds branch controls, `wrangler versions upload` preview URL, preview URL or PR check. No preview deployment is claimed.
- **Validated locally (Python 3.12.3, zensical 0.1.7, Chromium):** (a) production build under `/robotics-learning-wiki/` and (b) a root-hostname build with a test HTTPS URL (original Pages-style command), and (c) the current Workers command with its default placeholder `https://robotics-learning-wiki.invalid/` (build, sync, link check only; canonical rewritten, committed file untouched); `wrangler deploy --dry-run` accepts the new `wrangler.jsonc` (182 assets). All: `sync.py --check` pass; 5 unit tests pass; `node --check` pass; `zensical build --clean` no issues (79 pages); `check_site.py` 9231 references, 0 problems. Browser, builds (a) and (b): 64 roadmap nodes, preview dialog opens/closes, topic page m3, calculator inputs, search "PID" opens m3, `404.html` stylesheets all 200, no JS errors or failed requests.
- **Owner report (2026-12-22):** after creating the Cloudflare project (Workers route) Hunter reports the first deploy of `main` succeeded. Not independently verified: no URL or log seen yet, and `main` has no `wrangler.jsonc`, so how it was served (likely Wrangler auto-detection) is unconfirmed.
- **Next:** owner merges PR #6 when satisfied (merge also deploys `main` to GitHub Pages and Cloudflare production). Future task branches get previews from the same setup; note the Cloudflare check URL on each PR.

## UX maintenance from first live review (issue #3) — PR #4 merged into main (real-phone verification via issue #3 still outstanding)

- **Owner review:** Hunter opened the deployed site and reported two UX problems: (1) the roadmap preview's Close and Open article controls scrolled out of view; (2) search had no obvious exit, especially on a phone.
- **Implemented and tested on branch `claude/epic-rubin-yu4ggp` (not merged, not live):**
  1. Preview: `roadmap.js` builds a fixed top bar (label + "× Close", top right), an independently scrolling, focusable content region and a fixed bottom bar ("Open article", bottom right); `wiki.css` sizes the dialog with `dvh`/safe-area limits. Generated dialog markup, `sync.py` and `roadmap.md` unchanged (no metadata change).
  2. Search: Zensical 0.1.7 search is an open shadow root whose theme-provided "Close search" button was drawn as a magnifier. New `docs/assets/javascripts/search-close.js` (registered in `zensical.toml`) injects CSS only, so that same control shows as a labelled "× Close" at top right with a 44 px target. The theme still performs closing, Escape and focus return. No theme, search-engine or index change.
  3. D16 and ARCHITECTURE.md updated; one new unit test checks that registered CSS/JS assets exist.
- **Tests run on the branch (Python 3.12.3, zensical 0.1.7, Chromium via Playwright, site served under `/robotics-learning-wiki/`):** `sync.py --check` pass; 5 unit tests pass; `node --check` on 3 JS files pass; `zensical build --clean` no issues (79 pages); `check_site.py` 9231 references, 0 problems.
  - Preview at 1280x800, 768x1024, 390x844, 320x568, 390x300 (short) and 568x320 (landscape), using the longest preview: Close and Open article fully inside the viewport at scroll top, 50% and end; content scrolls without horizontal overflow; last link ends above the bottom bar; Close works from the scrolled state; focus returns to the originating node; opening another node starts at scroll top; Escape closes; Open article lands on the selected topic; tab order stays inside the dialog; Enter on Close closes; JS-disabled node link still opens the article; targets 44 px high (40 px on screens shorter than 480 px); light and dark inspected.
  - Search at the same widths: one Close control, visible with empty and populated results and after scrolling results to the end; closes the whole panel, URL unchanged, focus returns to the trigger, page not blocked; reopening still styled and functional (query "pid" gives 10 results; ArrowDown+Enter opens the result); Ctrl+K opens, Escape closes; tab order Search > Filters > Close; accessible name "Close search" contains the visible "Close"; light/dark inspected; no console errors. Earlier full-site regression (64 nodes, 15 steps, 64/64 node links 200, no overflow at 1280/768/390/320, calculator, mobile drawer) re-run and passing.
- **Not verified:** real phones and real on-screen keyboards (a 390x300 viewport only emulates the reduced height; iOS Safari keyboard/visual-viewport behaviour in particular), Firefox/Safari, screen readers, touch hover quirks. **Owner: please confirm on an actual phone after deployment** (open a long preview, scroll, use Close/Open article; open search with the keyboard up and tap Close). Search styling depends on the theme's `aria-label="Close search"` and shadow-root structure; re-check after any Zensical upgrade.
- Merged/live status: PR #4 merged; GitHub Pages deployment of it not re-verified here. Real-phone confirmation outstanding.

## Baseline cloud validation (historical results from PR #1)

## Completed

- Curriculum v1.2 (64 nodes / 15 beginner steps), approved v2 prototype, starter v0.2 and project records (unchanged by this task).
- **Cloud baseline task (this PR):** Zensical installed from PyPI and the full site builds in the Claude Code cloud environment. Pinned `zensical==0.1.7` (Python 3.12 venv, the version CI uses; also built under 3.13). Zensical requires Python >= 3.11.
- **Bugs fixed (infrastructure only; no curriculum, roadmap data, topic text or visual design changed):**
  1. All 64 roadmap node links and the preview dialog's "Open article" link were broken in the real build (`/topics/p1/` instead of `/programming/topics/p1/`). Zensical rewrites raw-HTML `href`s like Markdown links relative to the *source* file. `scripts/sync.py` now emits source-relative `topics/p1.md` hrefs; the preview JSON URLs (not rewritten) stay output-relative. Regenerated `docs/programming/roadmap.md`.
  2. Zensical's theme styles any element with `data-preview` (adds a stray cursor icon to every node card and reserves its link-preview feature). Renamed the roadmap attribute to `data-rlw-preview` in `sync.py`, `roadmap.js` and tests.
  3. `site_url` set to `https://hspitz.github.io/robotics-learning-wiki/` so the 404 page and canonical URLs carry the repository subpath (without it 404 assets were root-absolute and broken under Pages).
  4. `tests/test_project.py::test_roadmap_links` checked only `../topics/` hrefs and would have passed vacuously; it now checks the source-relative hrefs and all preview URLs.
- **CI additions:** JavaScript syntax step; `scripts/check_site.py` (stdlib post-build link/anchor/preview-URL/prefix checker); `actions/configure-pages@v6` in the deploy job (as in the official Zensical example).

## Validation actually run (Python 3.12.3, `zensical==0.1.7`, Playwright Chromium, site served under `/robotics-learning-wiki/`)

| Check | Result |
|---|---|
| `python scripts/sync.py --check` | pass (64 nodes, 15 beginner steps, 11 sections, no cycles) |
| `python -m unittest discover -s tests` | 4 tests pass |
| `node --check` on both JS files | pass |
| `zensical build --clean` | "No issues found"; 79 HTML pages (78 Markdown pages + 404) |
| `python scripts/check_site.py site` | 79 pages, 9152 local references, 0 problems. Negative test (deliberately broken link in a copy) fails as intended. The original build had 167 broken references before the fix. |
| Roadmap DOM | 64 unique nodes, 15 numbered beginner steps (01–15), 14 beginner connectors, 27 optional-branch connectors |
| Links | all 64 node links return 200 at the prefix; every preview prerequisite/next/related URL returns 200 |
| Preview dialog | opens, shows topics/prerequisites/next/related, Esc closes and returns focus to the node link, "Open article" navigates to the article; no-JS click navigates directly to the article |
| Responsive | no horizontal overflow at 1280/768/390/320 px; branch rows 2 columns at >=768, 1 column at 390/320; optional connectors hide on narrow screens, beginner connector stays; preview dialog fits at 390 px; six sample pages show no overflow at 390 px |
| Sidebar / TOC / search | sidebar, "On this page" TOC, mobile drawer (16 links) work; search for "PID" finds 22 results and Enter opens `/programming/topics/m3/` |
| Light/dark | header toggle switches `default` to `slate`; roadmap and preview dialog render legibly in both (screenshots inspected) |
| Reference calculator | initialises; default 10.21 in; 4 in x 2 rev = 25.13 in; invalid input shows the message |
| Console / HTTP | no JS errors; no failed requests other than a deliberate 404 probe |
| Prototype comparison | `project/prototypes/roadmap-preview-v2.html` opened beside the build (see differences below) |

## Baseline limitations (historical report, with current CI/deployment update above)

- **At time of baseline PR preparation, GitHub Actions had not run on GitHub.** (Superseded: CI and publishing succeeded after merge.) The workflow was checked for YAML validity, the same command sequence was run locally on 3.12, and action versions were compared with the official Zensical publishing guide (checkout v7, setup-python v6, upload-pages-artifact v5, deploy-pages v5, configure-pages v6 all match). Whether the first CI run passes will be visible on this PR. GitHub's own Pages documentation was not reachable from the cloud environment (host not allowed), so the Pages settings steps rely on the Zensical guide and README.
- **At time of baseline PR preparation, no live site existed.** (Superseded: deployment run succeeded after merge; owner live review remains to be confirmed.) A passing PR build alone does not publish anything.
- The `site_url` is the standard `<owner>.github.io/<repo>/` form derived from the repository; the Pages API was not accessible, so confirm it under Settings → Pages once enabled (change it if a custom domain or different name is used). The 404 page's absolute URLs could not be exercised on the real host.
- Not tested: Firefox/Safari, touch devices or real phones (390/320 px emulation in Chromium only), screen readers, school network filtering, Windows. Visuals were inspected from screenshots by the agent, not by the owner.
- **Differences from the approved prototype (owner decision, not changed):** the generated page has a plainer intro (no "64 skills / 15 steps / All topics open" meta line or callout box), no arrowheads on connector lines, shorter beginner-path caption, and the Zensical theme's navigation/search replaces the prototype's custom sidebar/header. Structure (vertical beginner path, 2-column optional groups, previews) matches. Dark mode only follows the manual toggle, not the OS preference, because the palette has no `media` setting (add `media = "(prefers-color-scheme: ...)"` if wanted).
- The roadmap page's search index includes the concatenated node card text, so some snippets look noisy. Cosmetic; not changed.
- Instant navigation, `zensical serve` and PR preview hosting were not evaluated (deliberately not enabled per ARCHITECTURE.md).

## Remaining checks

- Confirm the owner has opened the deployed Pages URL and reviewed sidebar, search, roadmap preview, mobile, dark mode and calculator. School access can be checked before student use.
- Address prototype differences only if desired; not a separate gate for educational pilot discussion.
- Start educational pilots using the streamlined workflow; refine the guide after reviewing the real pilot pages.

## Working style

Small, focused tasks/branches; owner-approved educational handoff and merge; cloud tests and CI; live review and feedback; record decisions and blockers in the repository. Keep project records current, not chat-dependent. Do not finalize the lesson format before the pilots. Run `python scripts/sync.py` after approved metadata edits and the full check sequence in README.md before review.
