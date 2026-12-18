# First Claude Code task — copy into a cloud session

Read PROJECT_HANDOFF.md, CLAUDE.md, AGENTS.md, project/STATUS.md and the relevant project decisions, architecture and workflow. This repository is an educational VEX V5 wiki. ChatGPT designs/writes the educational content with Hunter's review; your role is implementation and technical maintenance.

Get the existing Zensical starter working in your Claude Code cloud environment or CI, not on Hunter's computer. Work on a new task branch based on the current default branch. Do not recreate the repository or scaffold over existing content.

1. Confirm actual repo/file structure, workflow, Python and dependencies. Install Zensical from an authorized package source, resolve genuine build/configuration issues, verify a supported version, then pin the version actually tested in requirements.txt.
2. Run python scripts/sync.py --check; python -m unittest discover -s tests; JavaScript syntax checks; zensical build --clean. Fix actual issues, preserving existing approved curriculum and design. If network/dependency access is blocked, explain the specific blocker and use authorized GitHub Actions build checks as appropriate.
3. Check the real output for all 64 nodes and 15-step core sequence, responsive vertical layout, sidebar/search, node previews and real article links, mobile, light/dark mode and the reference calculator. Verify generated Markdown/HTML and links with the repository URL prefix. Compare the approved prototype in project/prototypes/roadmap-preview-v2.html. If browser capability is unavailable, state which visual/functional checks need owner review.
4. Verify the GitHub Pages Actions configuration against official Zensical/GitHub docs. Set site_url to the repository's real Pages URL if known; do not invent an address or change host/visibility. Confirm PR checks build without deployment and approved main changes deploy once Pages is enabled. Tell Hunter if he needs to enable Pages via Settings → Pages → GitHub Actions. Do not assume a successful PR build is a published website.
5. Submit a pull request (commit and push the task branch only); list what changed, actual test results, limitations and next steps in project/STATUS.md. Do not merge the PR, push to main, or deploy independently.

Do not author complete lessons, change roadmap topics, change educational content, or redesign the website unless you discover a specific issue that needs approval. This task is infrastructure and verification. The owner will merge approved changes and open the live development site after the build succeeds.
