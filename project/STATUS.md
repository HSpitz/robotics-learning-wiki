# Status — 2026-12-17, starter v0.2

## Completed

- Original curriculum vision and research; roadmap v1.2 (64 nodes / 15 beginner steps).
- Approved overall direction for v2 vertical wiki prototype; exact nodes/dependencies remain open to approved changes as lessons are written.
- Starter v0.1: Zensical config, homepage, other discipline placeholders, 64 generated topic outlines, vertical roadmap and preview modal, reference pages, local widget example, GitHub Pages workflow and planning docs.
- Starter v0.2: reviewed the actual v0.1 archive and revised owner setup, handoff, coding-agent roles/permissions, project decisions, technical notes, and status for the agreed cloud-first workflow. Added separate workflow, ChatGPT Project instructions, first Claude task, and lesson implementation handoff template. No curriculum, roadmap relationships, learner-facing website files, build/test code or deployment workflow changed in this documentation revision.
- Roadmap validation and generated-file consistency checks passed again; four standard-library unit tests and JS syntax checks pass.
- Earlier Chromium component fixture (not a Zensical build): 64 nodes, 15 beginner steps, 14 beginner connections; preview open/close, article link target, calculator updates, no horizontal overflow at 1280/768/390/320px and no JS errors. Website code unchanged in v0.2; those prior fixture results are historical, not a fresh full-site test.
- Approved standalone v2 prototype preserved at project/prototypes/roadmap-preview-v2.html for comparison only.
- Official current Zensical publishing guide checked: workflow's action major-version references match its example (checkout v7, setup-python v6, upload-pages-artifact v5, deploy-pages v5). Actual CI and full Zensical build still need verification.

## Next

1. Check existing GitHub Desktop/repository status; import or update the existing repository (don't duplicate it). Public source privacy review. No owner-side Zensical install required.
2. Connect Claude Code on the web to GitHub, select the current default branch, submit project/FIRST_CLAUDE_TASK.md. Claude verifies installation/configuration, pins a tested version, runs checks, verifies Pages config and creates a PR.
3. Owner sets GitHub Pages source to GitHub Actions and reviews/merges the passing PR. Review the live site; confirm theme, native search/navigation, preview/links, widget and mobile. Verify URL prefix; fix via small PRs if needed. Test school access later.
4. Create one ChatGPT Project (project instructions in CHATGPT_PROJECT_INSTRUCTIONS.md) with current references and relevant research. Focused lesson chats; optional GitHub read access. The repo is authoritative.
5. After the live baseline works, develop P1, A3 and M3 **educational content with ChatGPT** and owner review, then hand approved content to Claude Code for implementation/testing/PR. Review the actual pages; refine CONTENT_GUIDE.md based on pilot experience.
6. Continue beginner and later advanced content; update the roadmap as approved; develop formal mastery handouts/passports separately and expand other disciplines.

## Blockers / unknowns

Zensical package is unavailable from the configured index in the scratch environments used to make both starter versions. Complete Zensical build, native theme/search and GitHub Actions deployment remain unverified. No actual connected remote repository/deployment was inspected in this documentation revision; Hunter may have created it already. Exact hardware, school filtering, GRSF rule applicability and real generated VEXcode examples remain open. Full research reports remain in ChatGPT Library; index in RESEARCH.md.

## Working style

Small, focused tasks/branches; owner-approved educational handoff and merge; cloud tests and CI; live review and feedback; record decisions and blockers in the repository. Keep project records current, not chat-dependent. Do not finalize the lesson format before the pilots.
