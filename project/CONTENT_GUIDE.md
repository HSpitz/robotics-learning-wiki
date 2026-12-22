# Content guide (provisional)

ChatGPT authors and designs educational content; Hunter approves it. Claude Code implements the approved handoff (see LESSON_HANDOFF_TEMPLATE.md) and flags suspected educational inaccuracies instead of silently changing substance. Keep teaching choices and verified sources with each approved lesson.

Do not finalize one rigid lesson template until we can review actual pilot pages in the website. Keep explanations short, approachable and accurate. Use technical vocabulary with clear concrete meanings. Teach a small concept in the context of useful robot behavior; never assume experience in another programming language. Avoid references to Blocks in this C++ track.

Possible teaching sequence: robot problem → predict behavior → explain the relevant concept → small working example → explain important lines → modify or create something → test and troubleshoot → check understanding → links. Not every page needs each component. Use diagrams/interactive widgets when they help, not decoration. Keep examples original, small, safe and game-agnostic. Don't publish ready-to-copy competition programs. Students can use abstractions before understanding internals, then revisit internals as needed.

Core priorities: safe testing, meaningful names, motor control, decisions/loops/functions, reading generated code and constructors, driver and mechanism control, competition lifecycle, measured distance, early inertial sensor turns, reliable autonomous. PID is not a prerequisite for first autonomous. Before third-party motion libraries, implement own PID and learn tuning; custom odometry implementation is not required before library-assisted odometry. Teach geometry and math just-in-time; references available separately. Advanced topics remain visible but optional.

Keep self-directed activities and troubleshooting inside lessons, but formal coach verification, projects for stamps, competency stickers and physical Skill Passport separate. No student data, online assessment gates or account requirements. Notebook prompts must not write student notebook entries for them.

When making factual claims, confirm official device APIs against the current VEX docs and the student's actual generated VEXcode version. Verify GRSF rules and clearly label hardware or software compatibility limits. Explain real versus simulated behavior. Use educational examples with clear permissions/credit and record reliable sources.

Pilot P1 First Robot Program, A3 Inertial Sensor, M3 PID Control after the site is running. Review the student experience before expanding or imposing a fixed format.

P1 pilot notes (provisional, see D28): the first draft tests read, predict, run, investigate, modify, make with typed practice at the end; first use of a term is a bold full-sentence definition and a few later uses are click/tap reminders backed by one glossary; conceptual activities need only a browser and hardware steps are optional, collapsed and safety-first; label simplified simulations and stylized drawings. Review density, repetition, popup frequency and activity difficulty on the real page before standardizing anything.
