# Content guide (provisional)

ChatGPT authors and designs educational content; Hunter approves it. Claude Code implements the approved handoff (see LESSON_HANDOFF_TEMPLATE.md) and flags suspected educational inaccuracies instead of silently changing substance. Keep teaching choices and verified sources with each approved lesson.

Do not finalize one rigid lesson template until we can review actual pilot pages in the website. Keep explanations short, approachable and accurate. Use technical vocabulary with clear concrete meanings. Teach a small concept in the context of useful robot behavior; never assume experience in another programming language. Avoid references to Blocks in this C++ track.

Possible teaching sequence: robot problem → predict behavior → explain the relevant concept → small working example → explain important lines → modify or create something → test and troubleshoot → check understanding → links. Not every page needs each component. Use diagrams/interactive widgets when they help, not decoration. Keep examples original, small, safe and game-agnostic. Don't publish ready-to-copy competition programs. Students can use abstractions before understanding internals, then revisit internals as needed.

Core priorities: safe testing, meaningful names, motor control, decisions/loops/functions, reading generated code and constructors, driver and mechanism control, competition lifecycle, measured distance, early inertial sensor turns, reliable autonomous. PID is not a prerequisite for first autonomous. Before third-party motion libraries, implement own PID and learn tuning; custom odometry implementation is not required before library-assisted odometry. Teach geometry and math just-in-time; references available separately. Advanced topics remain visible but optional.

Keep self-directed activities and troubleshooting inside lessons, but formal coach verification, projects for stamps, competency stickers and physical Skill Passport separate. No student data, online assessment gates or account requirements. Notebook prompts must not write student notebook entries for them.

When making factual claims, confirm official device APIs against the current VEX docs and the student's actual generated VEXcode version. Verify GRSF rules and clearly label hardware or software compatibility limits. Explain real versus simulated behavior. Use educational examples with clear permissions/credit and record reliable sources.

Pilot P1 First Robot Program, A3 Inertial Sensor, M3 PID Control after the site is running. Review the student experience before expanding or imposing a fixed format.

P1 pilot notes (provisional, see D28 to D30; test on the real page before standardizing anything):

- **Opening:** title only, then one short authored "What you'll learn". No repeated roadmap metadata, and mention a prerequisite only when it is essential.
- **Order:** predict, see it run, then explain the details. Students do not need all the syntax before exploring a working example.
- **Code blocks:** only code and real code comments. Put labels, callouts and explanations in the text around the block. Reviewed examples must be valid as shown.
- **Terms:** a bold full-sentence definition at first use, then a few purposeful click/tap reminders from the single alphabetical glossary. Repeat an idea only when the repetition does new work.
- **Questions:** optional sets of about 2 to 4 short questions where they help, with specific feedback for every option, no score and no gate. Do not reuse a question word for word. Use think-then-compare for explanations instead of matching typed prose.
- **Coding practice:** increase independence in steps (modify, write, optional challenge), keep the needed commands next to the editor, offer hints and an example at any time. Do not require memorization.
- **Hardware:** optional, collapsed, with safety steps kept in full. Everything conceptual works in the browser.
- **Generated code:** show the real, complete file once for recognition, say it does not need to be understood yet, then narrow to the part students use. Do not abbreviate it or explain it early.
- **Speeds:** the shared example uses 20%. Higher speeds are for the simulation; keep physical activities slow.
- **Simulations and drawings:** label them as simplified and separate what was commanded from what a real motor measures, and program time from animation time.
