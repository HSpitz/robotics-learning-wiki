# Robotics Learning Wiki

**Starter v0.2 — cloud-first development.** An independent, game-agnostic VEX V5 learning wiki for grades 6–8. The current C++ roadmap contains 64 topics, 8 of them on the recommended path to a first competition. P1 First Robot Program is the first published lesson; the other article pages are outlines; other disciplines are placeholders.

Read [PROJECT_HANDOFF.md](PROJECT_HANDOFF.md) for the project context and [project/STATUS.md](project/STATUS.md) for current progress.

## 1. How we work

- **Hunter (project owner/coach):** approves educational content, reviews the live website and merges changes.
- **ChatGPT:** curriculum, technical research, lesson writing, examples, challenges, interactive educational concepts and educational review.
- **Claude Code on the web:** implements approved content and design, edits repository files, builds and tests the site, and proposes changes through pull requests.
- **GitHub:** authoritative project files, decisions, approved content and version history.
- **GitHub Actions / GitHub Pages:** build and publish the development website when approved changes reach `main`.

No Python installation, Zensical installation or local web server is required on the owner's computer. Cloud build/test environments and GitHub Actions run Zensical. Local development is an optional fallback, not a required step.

## 2. First-time setup: GitHub

If you have already created or published this repository, do not create another one. Apply the updated files to your existing checkout/branch, review the changes, commit and push. Do not replace its `.git` directory or overwrite newer work.

1. Extract the starter ZIP. Open the inner `robotics-learning-wiki` folder (the folder containing this README and `zensical.toml`).
2. Install [GitHub Desktop](https://desktop.github.com/) and sign in. Choose **File → Add local repository** and select that folder. The ZIP does not contain a Git repository. If Desktop says the folder is not a Git repository, click its **create a repository** link. Use the existing folder; do not accidentally create a nested duplicate. Leave README initialization unchecked and ignore/license options unset because the starter already contains README and .gitignore files. Confirm the top-level files are correct.
3. Commit the starter files if Desktop has not done so automatically. The intended default branch is `main`.
4. Click **Publish repository**, name it `robotics-learning-wiki`, and choose public if you want free public GitHub Pages. **Review the source for private information first:** the historical brief and project planning files are not published as wiki pages but will be visible in a public repository. Don't commit student records, identities, credentials, or private school information.
5. In GitHub check that `docs/`, `project/`, `.github/workflows/docs.yml`, `CLAUDE.md`, and `zensical.toml` are all at the repository root.

## 3. Connect Claude Code

1. Open [Claude Code on the web](https://claude.ai/code) and sign in with an eligible subscription.
2. Connect GitHub and authorize the Claude GitHub app for this repository. Choose the repository and its current default branch in a cloud session.
3. Copy the task in [project/FIRST_CLAUDE_TASK.md](project/FIRST_CLAUDE_TASK.md) into Claude Code, replacing the repository URL if useful.
4. Let Claude verify the real Zensical build, pin a tested release, and fix implementation/configuration problems. If its cloud environment cannot download dependencies, have it identify the blocked access; use the narrow necessary network access or GitHub Actions to test instead. Do not put credentials into the repository.
5. Claude should push its task branch and create a pull request, but not merge or deploy independently. Review the changes and passing build checks before approval.

## 4. Publish and review the site

1. On GitHub open repository **Settings → Pages** and select **GitHub Actions** under Build and deployment → Source.
2. Claude's first task should set `site_url` in `zensical.toml` to the actual Pages address, normally `https://YOUR-USER.github.io/YOUR-REPO/`, with the trailing slash, and verify relative links under the repository URL prefix.
3. Merge the approved initial pull request into `main`. The included `.github/workflows/docs.yml` builds PRs without publishing them; pushes to main build and deploy the site after Pages is configured. If the initial publish ran before Pages was enabled, a deployment failure is expected: configure Pages, then rerun the workflow or merge the verified fix.
4. Check **Actions** for the finished deployment and open the Pages URL. Check the sidebar, search, roadmap preview → full article, mobile layout, dark mode, and reference calculator.
5. The public site is a clearly marked development preview. Hosting can move later if school filtering requires it; no student access test or separate preview host is required to start. A successful PR build alone does **not** update the live site.

For future changes: ChatGPT develops and you approve the content → Claude implements it on a branch → you review/merge the PR → Pages publishes → review the live result and iterate. Before student use, check school access with IT. For substantial changes use the branch previews below.

## Branch previews (Cloudflare Workers Builds, free, optional, owner-configured)

Lets you open a real build of a task branch before merging. GitHub Pages stays the main-branch site and its workflow is unchanged. Previews are public (the repository is public); no tokens in the repo; the free plan has a monthly build limit. Cloudflare's dashboard now creates Git-connected sites as Workers with static assets (the separate Pages form may be hidden); `wrangler.jsonc` in the repo root tells it to serve `site/`.

One-time setup (Cloudflare dashboard → Workers & Pages → Create application → connect `HSpitz/robotics-learning-wiki` only):

- Project name `robotics-learning-wiki`; path `/`; leave the API token as the auto-created one.
- Build command (also valid for preview builds):

```sh
python -m pip install -r requirements.txt && sed -i "s|^site_url = .*|site_url = \"${PREVIEW_SITE_URL:-https://robotics-learning-wiki.invalid/}\"|" zensical.toml && python scripts/sync.py --check && zensical build --clean && python scripts/check_site.py site
```

- Deploy command (production, `main`): `npx wrangler deploy`. Non-production branch deploy command: `npx wrangler versions upload` (gives a preview URL per branch/version).
- Variable `PYTHON_VERSION` = `3.12.3` (build variables).
- Settings → Build → Branch control: enable builds for non-production branches.

`site_url` is rewritten only in Cloudflare's temporary checkout (host-independent root path so 404 assets and paths work on any preview hostname; canonical URLs point at a placeholder unless the optional `PREVIEW_SITE_URL` variable is set). The committed `zensical.toml` and the GitHub Pages build are unchanged. Find the preview URL in the build log, the Cloudflare dashboard (Deployments/Versions) or the Cloudflare PR check/comment; push fixes to the same branch to rebuild. Merge only after review. Real-deployment status is recorded in `project/STATUS.md`.

## 5. Set up ChatGPT for curriculum work

Create one ChatGPT Project named **Robotics Learning Wiki**. Move relevant planning/research conversations into it; keep old conversations as history. Paste the current [project/CHATGPT_PROJECT_INSTRUCTIONS.md](project/CHATGPT_PROJECT_INSTRUCTIONS.md) into project settings and retain relevant research reports. GitHub is connected for reading current files, so static uploads of repository records need not be refreshed routinely. Keep default memory if project-only memory prevents necessary capabilities; use repository state and current instructions to keep project context focused.

Use focused chats for substantial nodes or small related groups, with one general management chat when useful. ChatGPT proactively maintains context, decisions, handoffs and affected file implications; Hunter can ask questions conversationally and receives the exact next action. The repository, not chat memory or duplicated uploads, is authoritative. See [project/WORKFLOW.md](project/WORKFLOW.md) for the full recurring workflow and [project/LESSON_HANDOFF_TEMPLATE.md](project/LESSON_HANDOFF_TEMPLATE.md) for a reusable handoff from ChatGPT to Claude Code.

## 6. Maintainer implementation notes

- Edit `docs/assets/data/roadmap.json` for **approved** node names, topics, order and dependencies. Run `python scripts/sync.py` to validate and regenerate the roadmap, marked article metadata and nav. Preserve stable node IDs and URL paths where possible.
- Edit approved lesson text outside each generated marker block under `docs/programming/topics/`. Set roadmap status to `outline`, `draft`, or `published` as appropriate for content review.
- Edit locally hosted CSS and JS in `docs/assets/` for UI and widgets. Reference → Robotics Mathematics includes an example calculator. Do not require student accounts or a backend.
- Confirm sync, tests, build and browser behavior before proposing a PR. If a check cannot be run, say so explicitly rather than claiming success.
- Keep `project/STATUS.md` current and record approved decisions in `project/DECISIONS.md`. All internal source documentation stays outside `docs/`, but may be public on GitHub.

### Build commands for Claude/CI (not the owner's required setup)

In a supported Python environment:

```bash
python -m pip install -r requirements.txt
python scripts/sync.py --check
python -m unittest discover -s tests
for f in docs/assets/javascripts/*.js; do node --check "$f"; done
zensical build --clean
python scripts/check_site.py site --report-dir link-report   # check built links and write the link index
```

To see which pages link to a page, open the link index: the `wiki-link-index` artifact on any GitHub Actions run, or `link-report/` after the command above. See [project/WORKFLOW.md](project/WORKFLOW.md), "Finding and fixing links".

If needed, use `zensical serve` in the development environment for browser checks. Its loopback URL is not automatically available on the owner's computer. GitHub Actions independently builds `site/`. Zensical is pinned in `requirements.txt` to the release verified by the cloud build; upgrade deliberately (rebuild, run all checks, update the pin).

**Verification status:** The cloud baseline task (2026-12-18) installed Zensical 0.1.7 from PyPI under Python 3.12, built all 79 pages, passed the sync, unit-test, JavaScript and built-link checks, and verified the roadmap, preview dialog, search, mobile layout, dark mode and calculator in Chromium under the repository URL prefix (details in `project/STATUS.md`). Baseline PR #1 has been merged; GitHub Actions reports successful wiki publishing and Pages deployment. The owner should confirm live review if not already done.

Sources for setup: [Claude Code cloud](https://code.claude.com/docs/en/claude-code-on-the-web), [Zensical publishing](https://zensical.org/docs/publish-your-site/), [GitHub Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), [ChatGPT Projects](https://help.openai.com/en/articles/10169521-projects-in-chatgpt), and [GitHub connection in ChatGPT](https://help.openai.com/en/articles/11145903-connecting-github-to-chatgpt).
