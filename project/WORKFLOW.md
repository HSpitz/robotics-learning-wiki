# Curriculum and website development workflow

## Working agreement

Hunter is the coach, owner, educational reviewer and merge approver. ChatGPT owns curriculum development, research, context management, approved decision records, handoffs and educational review. Claude Code owns website implementation, technical maintenance and build/test work. GitHub main is the authoritative record of **merged** decisions, curriculum and implementation; GitHub Pages is the development review site.

Hunter can work conversationally. He does not need to know which files to edit, keep separate trackers, memorize node IDs, carry context between agents or manually synchronize routine project copies. ChatGPT identifies the relevant node/files, asks focused questions when a significant choice is unclear, reconciles approved changes (including superseded decisions and dependencies), and explicitly explains whether the website, Claude or other files are affected. A new approved preference can override a previous decision; retain useful history without leaving contradictory current instructions.

## One-time setup

- Existing repository: [HSpitz/robotics-learning-wiki](https://github.com/HSpitz/robotics-learning-wiki), default branch `main`; initial cloud baseline and deployment completed. See STATUS.md for remaining verification.
- Use the one Robotics Learning Wiki ChatGPT Project. Default memory is appropriate if project-only memory would disable needed Work/tool capabilities. Current project instructions and live repository files override unrelated memory and outdated project uploads.
- Paste the current CHATGPT_PROJECT_INSTRUCTIONS.md into Project settings once; ChatGPT will identify future revisions when necessary. Retain research reports as reference. GitHub is connected for direct reads; static project copies are fallback snapshots, not a second source of truth.

## Normal lesson cycle

1. Hunter names a lesson, concept, problem or change in ordinary language. ChatGPT reads the current roadmap and relevant files, establishes scope, prerequisites and learning goals, and asks only meaningful educational questions.
2. ChatGPT researches and develops original explanations, examples, learning activities and useful visual/interactive concepts. Discuss significant choices; Hunter reviews and approves the substance. Iteration remains in the same lesson chat.
3. ChatGPT prepares the complete implementation handoff (LESSON_HANDOFF_TEMPLATE.md or equivalent) after explicit approval. Identify affected metadata and documents, exact paths, sources and acceptance tests. Prefer a single public GitHub issue containing the approved handoff when write access is available and the content is suitable for a public repo. Provide its link and a ready-to-paste Claude prompt; if issue creation, access or attachment transfer is unavailable, provide a self-contained handoff and clear alternative. Do not put private/student information in an issue or repository. An issue records a pending approved request; it is not evidence that main or the live site changed.
4. Claude Code on the web reads the handoff and current branch, implements and tests it on a small task branch, reconciles affected records, and opens/updates a PR. Preserve approved educational substance; flag any concerns. Run sync after roadmap changes, plus relevant tests/build/browser checks.
5. Hunter reviews the PR (and, once Cloudflare is configured, its branch preview URL; see README "Branch previews") and merges when satisfied. Fixes go to the same branch; the preview rebuilds. ChatGPT can help check educational fidelity and interpret CI. GitHub Actions publishes main; review the real page and iterate. ChatGPT checks merged state when relevant, distinguishes proposed/approved/pending/merged/deployed work, and identifies the next action.

## Changes outside a lesson

- A clarification or brainstorm does not require a new record. Capture meaningful approved decisions, not every conversation.
- If a change is just an internal project decision or instruction, ChatGPT may prepare a documentation-only branch/PR directly (without needing Claude) when GitHub writes are available. Do not bypass owner review or merge. Batch related documentation changes rather than making a PR for every small thought.
- If an approved change affects a roadmap node, prerequisites, lesson, navigation, widget or site behavior, include the exact change and all documentation implications in the Claude handoff. Preserve stable IDs/URLs where possible; investigate affected lessons and links. Claude updates canonical metadata/records and runs sync/build checks in the same PR. Do not require Hunter to edit JSON, source files or separate copies.
- If an approved change is not yet merged, keep the request traceable in its handoff/PR, and check for pending changes before treating it as applied. If direct GitHub reads/writes fail, say so and use the smallest practical fallback. Never claim auto-sync, cross-agent messaging or implementation that has not actually occurred.

## Chat organization

Use **one** ongoing management/setup chat for project-wide questions when convenient, and focused lesson chats for substantial nodes or closely related topics. Older roadmap/research chats may stay as historical context; no separate active roadmap, research, decisions, or status chat is required. Hunter may ask anything in the current chat. ChatGPT should recommend a new chat only when a topic genuinely warrants sustained independent work or the current chat is unwieldy; give the ready-to-paste opening message (node/scope and any unresolved decisions) and handle necessary record updates. Small cross-cutting questions can be answered where asked. Do not force the owner to relocate ordinary questions or manually maintain transcripts.

Read the relevant latest repository files at the start of substantial work: PROJECT_HANDOFF.md, STATUS.md, DECISIONS.md, CONTENT_GUIDE.md, canonical roadmap JSON and relevant lesson(s), plus WORKFLOW/ARCHITECTURE/RESEARCH as needed. Check outstanding PRs/issues when relevant. Uploaded reference files and old chats are historical/fallback snapshots; identify staleness if GitHub is unavailable. No need to duplicate the codebase or continuously upload new copies. Keep separate historical research reports when useful. No need to monitor exact token counts.

## Finding and fixing links

Every build checks all links. It also writes a link index that shows which pages link to each page, heading and image.

- **Hunter:** open the pull request's **Checks** tab (or **Actions** and the latest run), choose **Build and publish wiki**, and download `wiki-link-index` under **Artifacts**. Start with `SUMMARY.md`. The CSV files open in any spreadsheet. GitHub deletes old artifacts after a while; any new run makes a fresh one.
- **Claude and other agents:** build, then run `python scripts/check_site.py site --report-dir link-report`. To find what links to P2: `grep '^/programming/topics/p2/' link-report/backlinks.csv`. The folder is ignored by Git; do not commit it.
- **Renaming a lesson:** change only the title in `roadmap.json`, run `sync.py`, then fix the hand-written link text that the index marks `authored`. Rows marked `generated` update themselves. Keep the page path and heading IDs.
- **If a URL must move:** list its backlinks first, update them and `roadmap.json` once, keep the old address working with a small page that points to the new one, and test both.
- **Links to other sites:** builds only list them. Now and then, or before publishing a lesson, run `python scripts/audit_external_links.py link-report/external-links.csv` from a machine that can reach those sites. "Inconclusive" means blocked, limited or timed out, not broken; open those links in a browser.

## Assessment and first pilots

Formal coach verification, mastery projects and printed Skill Passport remain separate deliverables. Self-directed mini-activities and learning checks can live in lessons. No logins, student-specific tracking or student records on this public site.

P1 is published (D31) and R1 Motors & Drivetrains is the next lesson (D37). P2 Variables & Values is paused and follows R1. A3 and M3 remain later pilots. Review each actual page and visual interactions before standardizing the format. Changes to roadmap and prerequisites are expected as lesson development reveals better organization; obtain approval before implementation.
