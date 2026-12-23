# Decision log

Accepted decisions are changeable through review. Current choices override the historical original brief.

| ID | Decision | Reason / implication |
|---|---|---|
| D01 | C++ only for programming specialization; assume zero coding experience | Blocks curriculum may be added separately later; shared phase teaches basic device operation, not general programming. |
| D02 | Two season phases, not three | Foundational practices then specialization alongside competition build. |
| D03 | All roadmap nodes visible; recommended beginner route | Motivation and direction without locked content. |
| D04 | Hybrid node titles (technical name + understandable purpose) | Learn real terminology without confusing beginners. |
| D05 | Relevant sensors have individual nodes; most legacy sensors move to reference | Common devices remain visible; avoid clutter. A2/A3 cover encoders/inertial. |
| D06 | Built-in motor/drivetrain commands early, alongside custom motor commands | Early success and eventual understanding. Inertial turns core, no PID prerequisite. |
| D07 | P6 Objects & Project Structure early | Understand generated VEXcode devices, constructors, member functions, namespaces and initialization. Write own classes later. |
| D08 | Feedback → P → PID → tuning; own PID implementation before third-party motion libraries | Transferable control knowledge. PROS itself is an alternative API, not a PID library. EZ-Template and LemLib alternatives. |
| D09 | Math integrated into robotics and separate reference | No mandatory mathematics course. |
| D10 | Debugging integrated plus dedicated D1–D3 nodes | Deliberate troubleshooting practice. |
| D11 | Keep advanced scope, moderate granularity | Long-term multi-season opportunities; not required for first competition. |
| D12 | 64 nodes and 15 recommended beginner steps as current snapshot | Editable roadmap, not permanent curriculum specification. IDs remain stable. |
| D13 | Physical passport and separate mastery handout | No online coach approval, locked pages, accounts or mastery overlays. |
| D14 | Zensical replaces MkDocs Material | Modern static documentation architecture; no custom LMS. |
| D15 | Neutral SIGBots Wiki style, vertically stacked roadmap, no sideways page scrolling | Smaller dependency-based paths and independent sensor choices, not misleading group sequences. |
| D16 | Click roadmap node → brief preview → dedicated article | Direct link fallback, useful context before opening lesson. Preview keeps compact Close (top right) and Open article (bottom right) always visible while only its content scrolls. Search must have an obvious, labeled Close control (owner review 2026-12-18). |
| D17 | Temporary title Robotics Learning Wiki; all disciplines placeholder, programming first | Build early with public development notice. |
| D18 | GitHub Pages initially; decide student access later | Portable static output, self-hosted assets, relative links; school filtering unknown. |
| D19 | Reusable browser widgets | Animations/calculators/simulations without server or logins; build when lessons need them. |
| D20 | Build initial site before final lesson format | Pilot P1, A3, M3 in real site and refine. |
| D21 | Repository is authoritative and agent-agnostic | Current division: ChatGPT develops curriculum/educational content; Hunter reviews and approves; Claude Code implements and maintains the site. |
| D22 | Claude Code on the web is preferred | GitHub connection, cloud build/test, task branch and PR. Owner-side Python/Zensical/local hosting not required. |
| D23 | Owner reviews and merges; GitHub Actions publishes main | PR builds only. Live GitHub Pages (main) is the development site. Pre-merge branch previews (owner-approved 2026-12-22) use a separate free Cloudflare project (Workers static assets); they never replace or alter the GitHub Pages deployment. |
| D24 | One ChatGPT Project; one general management chat and focused lesson chats when useful | ChatGPT routes substantive work, supplies context and actively manages records. GitHub is connected; prioritize current repository files over duplicate uploads and old chats. Default memory is acceptable. |
| D25 | Preserve approved learner-facing content in implementation | Claude may implement presentation/accessibility and technical fixes, flags educational issues for owner/ChatGPT review, does not independently rewrite the curriculum. |
| D26 | Pin Zensical exactly (`zensical==0.1.7`); `site_url` = default project-Pages URL | Reproducible builds; 404 page and canonical URLs need the repository subpath. Owner confirms the URL after enabling Pages; upgrades are deliberate. The committed value never changes for previews: the Cloudflare build rewrites `site_url` in its own ephemeral checkout (root-path placeholder, optional `PREVIEW_SITE_URL`). |

| D27 | Low-friction conversational project management | Hunter makes decisions and approves educational substance. ChatGPT identifies downstream implications, reconciles current instructions/records, prepares documentation-only PRs or complete Claude handoffs for site changes, and tells Hunter the exact next step. Proposed implementation is not current until merged; pending handoffs remain traceable. |
| D28 | P1 pilot teaching decisions (owner-approved 2026-12-22 as a review draft, not a final format) | Everything can be learned in the browser; hardware (one Brain + one securely mounted unloaded motor) is optional and collapsed. Real VEXcode single-motor context. Sequence predict, run, investigate, modify, make with help reduced, then typed practice feedback. Terms get a full bold first definition, then a few click/tap/hover/keyboard reminders from one glossary on the page. Generated-device mapping shown as a diagram; the generated declaration, constructors and `int` are deferred to P6. Visuals must teach, simplified simulations are labeled, phone controls sit next to the animation, program/motor two-track timeline. Practice checkers are forgiving, data-only parsers (never eval or a compiler). Refines D04, D19, D20, D25; guides stay provisional. |
| D29 | P1 pilot revision after the first preview review (owner-approved 2026-12-22 for another review, issue #9; not a final format) | **Themes:** Light plus two provisional dark themes, Refined original (A) and Graphite (B), selectable on the site; Hunter picks one later. **Lesson header:** breadcrumb, title only, small draft status, View on roadmap (`#roadmap-p1`), one authored "What you'll learn"; roadmap scaffolding stays on outline pages. **Order:** prediction, then explorer, then code anatomy. **Code blocks** hold only code. **Practice:** short optional question sets and three supported coding stages (modify, write, optional challenge) with the command reference beside the editor. Supersedes D28's ordering, activity and presentation details; D28's other teaching decisions stand. Target WCAG 2.2 AA, no conformance claim. |
| D30 | P1 final refinements and dark theme (owner-approved 2026-12-23, issue #10; P1 stays a draft until Hunter approves the preview) | **Graphite is the only dark theme**, with a simple Light/Dark toggle; replaces D29's two provisional themes, and earlier saved A or B choices become dark. **Default speed is 20%** in the canonical program; the explorer offers 10 to 100% in tens for simulation only, while hardware activities keep low speeds. **Step** keeps the wheel turning between steps because Motor1 still follows its last command; program time advances only inside `wait`. **The full generated project is shown for recognition only** (display, then focus on `main()`, then add instructions), which replaces D28's rule not to show the generated declaration; explaining it stays in P6. |

## Open decisions

Final name/domain, school access and hosting, exact hardware inventory/testbeds, precise VEXcode project template/version, topic refinements, pilot lesson structure, mastery criteria/handouts/passports, and scope of other disciplines. No new gate before site development. Validate GRSF device legality and student-centered rules before teaching competition-specific guidance.
