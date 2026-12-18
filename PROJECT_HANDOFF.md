# Robotics Learning Wiki — Project handoff

Snapshot: 2026-12-17. Curriculum v1.2; approved visual prototype v2; Zensical starter v0.2 (cloud-first workflow).

## Start here

This repository is the authoritative record of approved curriculum, implementation and decisions. **Hunter is coach/project owner and final reviewer. ChatGPT develops the educational content; Claude Code implements approved content and maintains the website.** Use Claude Code on the web connected to GitHub; no owner-side local Zensical setup is required.

- [README](README.md) — owner setup: GitHub, Claude Code, GitHub Pages and ChatGPT Project.
- [AGENTS.md](AGENTS.md) — shared coding-agent rules, imported by CLAUDE.md.
- [PROJECT_BRIEF](project/PROJECT_BRIEF.md) — goals and audience.
- [DECISIONS](project/DECISIONS.md) — approved decisions and open issues.
- [WORKFLOW](project/WORKFLOW.md) — recurring curriculum/implementation and context-management process.
- [CONTENT_GUIDE](project/CONTENT_GUIDE.md) — provisional writing standards.
- [ARCHITECTURE](project/ARCHITECTURE.md) — website structure and generator.
- [STATUS](project/STATUS.md) — latest status, blockers and immediate tasks.
- [RESEARCH](project/RESEARCH.md) — research reports and primary documentation.
- [FIRST_CLAUDE_TASK](project/FIRST_CLAUDE_TASK.md) — initial build verification and PR.
- [CHATGPT_PROJECT_INSTRUCTIONS](project/CHATGPT_PROJECT_INSTRUCTIONS.md) — paste into ChatGPT Project settings.
- [LESSON_HANDOFF_TEMPLATE](project/LESSON_HANDOFF_TEMPLATE.md) — approved content handoff to Claude Code.

The original brief is a **historical** snapshot, superseded by the decision log. Prioritize approved decisions and current repository files over old chat context. The full previous Deep Research reports remain in ChatGPT Library; their titles/key conclusions are indexed but the reports are not bundled.

## Current project

The canonical roadmap data is `docs/assets/data/roadmap.json`. It includes 64 unique nodes, 15 beginner steps, and 11 optional visual sections. Run `python scripts/sync.py` after approved metadata changes. It generates the roadmap, navigation, and marked topic metadata; handwritten lesson prose outside markers is preserved. No duplicate curriculum list. The standalone v2 prototype at `project/prototypes/roadmap-preview-v2.html` is a historical visual reference, not the metadata source.

All nodes are visible, prerequisites are recommendations, and articles currently contain outlines. Programming is first; other areas are placeholders. Separate printed mastery requirements and physical Skill Passport remain outside the website.

**Immediate goal:** connect/publish the repository to GitHub and run the initial Claude Code cloud task. Validate the actual Zensical build, pin the tested version, compare with the approved prototype, verify the GitHub Pages workflow, and submit a PR. The owner enables Pages and merges approved changes. First establish a working live development preview; then develop P1 (First Robot Program), A3 (Inertial Sensor), and M3 (PID Control) as educational pilots with ChatGPT. Do not impose a fixed lesson format or author full lessons during baseline setup.

## Verification and context

The existing roadmap data, generated content, standard-library tests and JavaScript syntax have been checked. The earlier Chromium fixture verified browser components independently of Zensical. The actual Zensical build was verified in the cloud baseline task of 2026-12-18 (Zensical 0.1.7 pinned; see STATUS.md). GitHub Actions and Pages deployment remain unverified until the owner enables Pages and merges. GitHub repository and site status are not known to this archive; the coach may already have created the repository. Do not create a duplicate or assume the site is live.

Keep context small: use one ChatGPT Project with separate lesson chats, the current repository revision and a concise approved handoff for each content task. Claude reads the relevant files and handoff for each new cloud session. No need to transfer full conversations. Update source documents after approval; refresh ChatGPT references or read GitHub directly when available. Never place private student data or credentials in a public repository.
