# Project brief

## Vision and audience

Build an independent, game-agnostic VEX V5 robotics learning wiki for grades 6–8, eventually useful publicly. Students learn why things work, develop independent skills and apply them to a competition robot. Scope follows Global Robotics & Science Foundation (GRSF) rules, not VEXU; verify current rules for each season rather than assuming REC Foundation rules apply. A future younger-student version is possible but out of scope.

Approximately 20 students, 4–6 teams of 4–5 and about 16 two-hour practices before competition (sometimes more). Team formation mostly student-chosen after the first week, coach assists balance. Shared foundational phase around 6–8 practices: hardware, safe tools, simple building, design, competition expectations, VEXcode setup, default project, device configuration, download/run/test and sensor capabilities. All participate in initial design. No requirement for universal C++ logic knowledge. Students then specialize and design/build/program in parallel; no extra mandatory programming-school phase. Standardized practice robots may support programmers while competition robots are being built; quantity and hardware TBD.

## Student experience

The programming track assumes zero programming knowledge, C++ only, VEXcode first. All nodes shown, clear recommended beginner route and flexible branching. Teach concepts with practical robot behavior as early as possible. Keep the website simple, searchable, readable and self-directed; no logins or locked lessons. Navigation: homepage, shared Start Here, visual roadmap, conventional sidebar and reference. Brief preview before opening a roadmap article. Use the wiki as learning resource, not assessment portal.

## Recognition and coaching

Physical Skill Passport and a separate printed mastery requirements handout, not part of website navigation. Coach verifies meaningful unit-level projects when available; mini-challenges and knowledge checks are self-directed. Stamps/stickers recognize demonstrated skill, not completion of pages, not a leaderboard. Notebook remains student-authored; prompts encourage thinking, never supply final notebook content. AI use and external code must respect applicable competition rules and student ownership. Avoid turnkey competition solutions.

## Development

Temporary name Robotics Learning Wiki. All major disciplines appear as placeholders; programming first. SIGBots Wiki-inspired neutral documentation layout with a vertical, roadmap.sh-inspired skill map. Static Zensical website, Markdown, GitHub source control, GitHub Pages initially, portable to other static hosts. No student records or identifying information in public repository. Build early, review often, then expand incrementally. User can revisit any roadmap node or dependency as content develops. Current selected workflow: ChatGPT leads curriculum and educational content; Hunter approves; Claude Code on the web implements, tests and maintains the GitHub repository through pull requests. GitHub Actions builds and deploys GitHub Pages after owner-approved merge. No local installation required on the owner’s computer. The repository remains agent-agnostic; all approved decisions and content are stored there.
