# Repository instructions for coding assistants

Start a substantial task by reading `PROJECT_HANDOFF.md`, `project/STATUS.md`, `project/DECISIONS.md` and the relevant architecture. `project/WORKFLOW.md` defines the handoff and approval process. The current repository revision is authoritative; historical briefs and chats may be stale.

## Responsibilities and approval

- Hunter is the coach/project owner and final reviewer. ChatGPT is the curriculum developer and educational author. Claude Code is the website implementation and maintenance agent.
- Implement the approved lesson/roadmap/visualization specification, not a newly invented curriculum. Preserve approved learning objectives, explanations, examples, activities, technical details and assessment boundaries. You may make formatting/accessibility improvements and fix implementation errors. Flag suspected educational or technical inaccuracies and propose a correction for review; do not silently rewrite the educational substance or expand scope.
- For a requested lesson, use the approved handoff (see `project/LESSON_HANDOFF_TEMPLATE.md`). For ambiguous requirements ask a focused question; report unresolved educational decisions back to Hunter/ChatGPT. Do not write full lessons in the initial infrastructure task.
- Default workflow uses Claude Code on the web (cloud) connected to GitHub. No owner-side Python, Zensical or local web server setup is a prerequisite.
- Work in a small task branch. When the user asks you to implement work and submit a PR, you may commit, push that task branch, and open/update the PR. Do not push to `main`, merge, publish independently, change repo visibility, alter deployment settings, or perform destructive Git actions without separate owner approval. Passing PR checks are not evidence of an updated public site.
- Run checks in the cloud development environment and/or CI. If dependency/network/browser access is blocked, report that accurately and use an authorized alternative rather than claiming a check passed or bypassing restrictions. The owner reviews and merges; GitHub Actions deploys main once Pages is enabled.

## Curriculum and technical invariants

- Audience: grades 6–8, VEX V5, zero programming experience; programming specialization is C++ only. Shared hardware/VEXcode basics are already introduced. Game-agnostic; verify GRSF rules rather than applying VEXU or another organization's rules.
- Zensical, Markdown, static hosting, neutral SIGBots-inspired wiki layout. All skills visible; highlight beginner route; no locks, student accounts, coach assessments, or passport inside the site. Show brief node preview before opening article; direct anchor fallback.
- Single metadata source: `docs/assets/data/roadmap.json`. Stable IDs/URLs; prerequisites are recommendations, related links are not prerequisites. Grouped independent skills have no false sequence. Change roadmap data only when approved; research can reveal improvements as lessons develop.
- Run `python scripts/sync.py` after approved metadata edits; run `python scripts/sync.py --check` before review. Write lesson prose outside generated markers. Never automatically delete retired article files; review links and archival strategy first.
- Keep assets locally served, paths portable, interfaces keyboard-accessible, layouts vertical/responsive. Avoid third-party runtime dependencies, remote fonts, hardcoded hosting paths, backend, tracking, or an LMS. Support future browser calculators/animations via reusable widgets. Explain simplified simulations.
- Educational examples original, small, safe, student-authored and non-turnkey. Teach built-in drivetrain/inertial movement early; implement and tune a PID controller before third-party motion libraries. Teach generated VEXcode objects, constructors and project structure early; writing custom classes later. Math just-in-time plus references. Check authoritative VEX docs and current GRSF rules for claims.
- Before finishing: run sync check, unit tests, JavaScript syntax checks as relevant, `zensical build --clean` if available, `python scripts/check_site.py site`, plus browser checks for changed functionality. Verify relative URLs at the Pages repository prefix. Preserve actual results and explicitly disclose untested items.
- Record approved major decisions in `project/DECISIONS.md`, update `project/STATUS.md` with work, validation, blockers and next action, and summarize changes for the owner. Keep source documentation clear and compact. Do not store student identifying details or secrets.
