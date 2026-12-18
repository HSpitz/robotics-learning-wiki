# Status — 2026-12-18, baseline deployed; preparing educational pilots

## Current state and next action

- Repository HSpitz/robotics-learning-wiki: initial baseline PR #1 merged into `main` (`71ba059bcd778501a13ff061897a178bf7383566`). GitHub Actions [publishing run](https://github.com/HSpitz/robotics-learning-wiki/actions/runs/50349204830) and Pages deployment both completed successfully. Live URL configured as https://hspitz.github.io/robotics-learning-wiki/; owner review of the actual site, on real devices and school network where relevant, is not verified.
- ChatGPT GitHub connection confirmed. Owner requested conversational management and fewer administrative chats; new workflow/instructions consolidate responsibilities without changing site or curriculum. Follow WORKFLOW.md. Project-only memory is not required; prefer default if necessary for tools. Owner to refresh project settings with updated instructions once approved; static uploaded project sources are fallback snapshots.
- Next: confirm owner's baseline review; begin P1 First Robot Program in a focused chat, then A3 and M3 pilot development. Discuss lesson scope and significant educational decisions before drafting final learner content. No new site/curriculum changes in this documentation-only update.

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
