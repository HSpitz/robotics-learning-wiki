# Curriculum and website development workflow

## Roles

Hunter is the owner, coach, reviewer and merge approver. ChatGPT is the curriculum designer and educational writer; Claude Code is the implementation and technical maintenance agent. GitHub holds all approved project records. GitHub Pages is the current development review site. Each tool can examine the work of the other, but educational substance is not delegated to Claude by default.

## One-time setup

1. Import the ZIP into the GitHub repository (GitHub Desktop is useful for first import only). No duplicate repo if already created. Ensure files are at its root. Check public-source privacy.
2. Connect Claude Code on the web to the repository; send the initial setup task. Claude verifies dependencies, real build, layout and behavior in cloud/CI, pins a tested Zensical release and creates a PR.
3. Enable GitHub Pages source = GitHub Actions, review CI, merge approved changes. Review live development preview.
4. Establish one ChatGPT Project for education, not a project for each discipline. Use project-only memory if desired/available for isolation. Move relevant historical conversations, upload current reference files, paste CHATGPT_PROJECT_INSTRUCTIONS.md into Project settings. Connect GitHub to ChatGPT for reading if available and useful; otherwise refresh the explicit reference copies when the canonical files change.

## Per-node development cycle

| Step | Owner | Deliverable |
|---|---|---|
| Choose the next node and scope | Hunter + ChatGPT | Current node ID/path, prior knowledge, expected result |
| Research and design | ChatGPT | Verified facts, original content, examples, illustrations, activities and interactive widget specification |
| Review and approve | Hunter + ChatGPT | Approved content / unresolved questions |
| Prepare handoff | ChatGPT | Completed LESSON_HANDOFF_TEMPLATE.md or equivalent concise package, approved Markdown and assets |
| Implement | Claude Code | Website changes on task branch, only approved educational metadata changes |
| Validate | Claude Code / GitHub Actions | Sync, tests, build, browser checks, working links; disclose gaps |
| Review PR | Hunter, with ChatGPT when needed | Check content fidelity, scope and technical tests |
| Merge and review live | Hunter | GitHub Actions deploys main; review actual student experience |
| Iterate and record | Hunter + ChatGPT + Claude | Approve fixes, submit another PR, record decisions/status |

A PR does not deploy the published website. If a large change needs review before main is updated, use a preview environment only when agreed. Prefer small changes; don't introduce additional hosting or administrative systems until needed.

## Context / token management

Use one ChatGPT Project called Robotics Learning Wiki. Keep a management chat and a historical roadmap chat; start fresh focused conversations for meaningful nodes or closely related lessons (e.g. P1 First Robot Program, A3 Inertial Sensor, M3 PID Control). A long or drifting conversation should end with a short decision/handoff summary; start a new chat with the relevant node and current repository files. No need to create every chat now. No need to monitor exact token counts; a new chat helps keep active context manageable but does not reset subscription limits.

Project reference sources: PROJECT_HANDOFF.md, PROJECT_BRIEF.md, DECISIONS.md, CONTENT_GUIDE.md, STATUS.md, ROADMAP JSON, RESEARCH.md, and relevant completed Deep Research reports. Include the current WORKFLOW.md and optional lesson handoffs. Do not upload the whole codebase or duplicate all approved lessons just to maintain chat context. When GitHub reading is available, retrieve current relevant files; don't assume a live synchronized index or automatically available GitHub access. Otherwise update the small reference files after meaningful approved merges, removing stale duplicates. Use repository state/commit as truth; project memory is a convenience, not unlimited context.

For Claude Code, use a new focused cloud session for a major task or when the conversation grows unwieldy. It reads CLAUDE.md/AGENTS.md and relevant current files from the chosen branch. Supply the approved handoff instead of pasting all past conversations. Record results in STATUS.md and approved decisions in DECISIONS.md. Keep only useful decisions, not repetitive logs.

## What remains separate

Formal coach verification, mastery projects and printed Skill Passport are separate deliverables. Self-directed mini-activities and learning checks can live in lessons. No logins, student-specific tracking or student records on this public site. Internal source documents are public if the repository is public; never commit private classroom/student information.

## First educational pilots

After the live starter has been verified, develop P1, A3 and M3 in separate focused sessions. Review each actual page and visual interactions before standardizing the format. Changes to the roadmap and prerequisites are expected as lesson development reveals better organization; request approval before implementing.
