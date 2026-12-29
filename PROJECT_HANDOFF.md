# Robotics Learning Wiki — Project handoff

Snapshot: 2026-12-28. Curriculum v1.3 (eight-lesson first-competition path, motors before variables); approved visual prototype v2; first lesson (P1) published.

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

The canonical roadmap data is `docs/assets/data/roadmap.json`. It includes 64 unique nodes: 8 recommended first-competition steps and 56 optional skills in 12 sections. Run `python scripts/sync.py` after approved metadata changes. It generates the roadmap, navigation, and marked topic metadata; handwritten lesson prose outside markers is preserved. No duplicate curriculum list. The standalone v2 prototype at `project/prototypes/roadmap-preview-v2.html` is a historical visual reference, not the metadata source.

All nodes are visible, prerequisites are recommendations, and P1 First Robot Program is the first published lesson; the other articles contain outlines. Programming is first; other areas are placeholders. Separate printed mastery requirements and physical Skill Passport remain outside the website.

**Immediate goal:** Develop R1 Motors & Drivetrains after published P1. D37–D39 supersede the earlier P2-first plan. The approved order is P1 → R1 → P2 → A1 → A3 → R2 → R3 → R4. The roadmap data and generated pages use this order (issue #15); check STATUS for merge and deployment status. Review R1 scope with Hunter. D40–D41 cover reminders and manual motor groups. See STATUS for the successful six-motor build and remaining validation. P2 is paused. A3 and M3 remain later pilots.

## Verification and context

The existing roadmap data, generated content, standard-library tests and JavaScript syntax have been checked. The actual Zensical build was verified in the cloud baseline task of 2026-12-18 (Zensical 0.1.7 pinned; see STATUS.md). PR #1 was merged into main; GitHub Actions reports successful publishing and Pages deployment. Owner live review is not verified here.

Keep context small: ChatGPT handles curriculum records, context, chat routing and approved handoffs, reading current GitHub files directly when available. Hunter does not need separate active management chats or regularly refreshed copies. To find every page that links to a lesson, use the generated link index (WORKFLOW.md, "Finding and fixing links"). Claude reads the relevant files and handoff for each new cloud session, updates site source and opens a PR. Hunter reviews and merges. See WORKFLOW.md. Never place private student data or credentials in the public repository.
