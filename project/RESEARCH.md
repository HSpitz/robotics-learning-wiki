# Research index

Previous reports in ChatGPT Library (not full copies in this starter):

- **Evidence-Based Architecture for a Game-Agnostic VEX V5 Middle-School Learning Roadmap** (2026-12-10): overall curriculum, pedagogy, mastery, website architecture and phase plan.
- **Research Report: Architecture for an Original VEX V5 C++ Programming Skill Roadmap** (2026-12-10): VEX ecosystem, practice robot options, staged learning, control theory, libraries, testing and rules.
- **Deep Research Review: Simplifying the VEX V5 C++ Programming Roadmap** (2026-12-14): consolidation of early units, early inertial/encoder movements, VEXcode as default, integrated debugging, optional advanced branches.

Key adopted conclusions: practical C++ learning instead of an isolated CS course; low-friction VEXcode first; beginner route embedded inside specialization; early useful built-in distance and inertial turns; reliability/testing from the beginning; learn advanced topics as relevant; existing curricula for inspiration only. User overrides: all nodes remain visible, individual relevant sensor nodes, early generated-code literacy (now recognition first, with depth optional: D32, D33), own PID implementation before motion libraries, formal mastery handout separate, Zensical rather than MkDocs.

Technical primary source starting points (verify exact current versions before authoring):
- VEX V5 C++ API: https://api.vex.com/v5/home/cpp/
- PROS: https://pros.cs.purdue.edu/v5/
- EZ-Template: https://ez-robotics.github.io/EZ-Template/
- LemLib: https://github.com/LemLib/LemLib
- Purdue SIGBots Wiki: https://wiki.purduesigbots.com/
- Zensical: https://zensical.org/docs/
- Claude Code: https://code.claude.com/docs/en/overview

Reopen/export the original reports from the Library for detailed claims and citations. Do not treat this summary as independent validation of current library compatibility, student-centered rules, or sensor legality. Confirm the current official GRSF manual and policy at lesson-authoring time.

## P1 First Robot Program sources (checked 2026-12-22, issue #7)

- VEX V5 C++ Motor and Motor Group (`spin(directionType, double, velocityUnits)`, `forward`/`reverse`, `percent`/`pct`, `spin` does not wait, `stop`): https://api.vex.com/v5/home/cpp/Motors_and_MotorControllers/motor_and_motor_group.html
- VEX V5 C++ Control (`wait(double, timeUnits)`, `seconds`): https://api.vex.com/v5/home/cpp/Logic/Control.html
- VEX KB: connecting Web VEXcode V5 (Windows) https://kb.vex.com/hc/en-us/articles/5144030303892-Connecting-with-Web-based-VEXcode-V5-Windows ; configuring Smart Motors https://kb.vex.com/hc/en-us/articles/360035954091-Configuring-V5-Smart-Motors-in-VEXcode-V5 ; V5 safety https://kb.vex.com/hc/en-us/articles/360052788671-Precautions-and-Safety-Guidelines-When-Working-with-VEX-V5-Robots ; appearance references (original schematic drawn, nothing copied) https://kb.vex.com/hc/en-us/articles/360035591332-V5-Motor-Overview and https://kb.vex.com/hc/en-us/articles/38888566734612-Understanding-VEX-V5-Wheels
- Owner-provided browser VEXcode V5 exports (app 4.68.1, SDK 20240802.15.00.00) showed `motor Motor1 = motor(PORT1, ratio18_1, false);` and the standard `main` skeleton. Since D30 the lesson shows this complete file for recognition; the explanation stays in P6.
- Teaching rationale: Sentance, Waite and Kallia (2019), PRIMM, https://doi.org/10.1080/08993408.2019.1608781 (guided read/predict/run/investigate/modify, then independent making; not a rigid universal format).
- GRSF Student-Centered Policy: https://library.globalrobotics.org/hc/en-us/articles/51372675292820-Student-Centered-Policy . P1 is a standalone first-motor lesson with no rule-specific routine.

## P1 revision references (issue #9, reviewed by ChatGPT; links not re-read during implementation)

- **Standard to test against:** WCAG 2.2 https://www.w3.org/TR/WCAG22/ ; contrast https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html ; evaluation (tools alone cannot establish conformance) https://www.w3.org/WAI/test-evaluate/
- **Design guidance:** W3C breadcrumb pattern https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/ ; USWDS typography https://designsystem.digital.gov/components/typography/ ; Nielsen Norman Group on dark mode https://www.nngroup.com/articles/dark-mode-users-issues/
- **Teaching evidence:** PRIMM https://computingeducationresearch.org/projects/primm/ ; IES practice guide on worked examples, practice and graphics https://ies.ed.gov/ncee/wwc/PracticeGuide/1
- **Preference, not evidence:** the dark palettes compared (Graphite chosen by Hunter, D30), exact type sizes, question set size and the three practice stages are owner and design choices for this pilot. No source shows that one of these dark themes is better for these students.

## P1 generated project example (issue #10)

- Source: the owner's file `VEXcode Project C++ with one motor from devices menu configured.v5cpp`, Web VEXcode V5 app 4.68.1, SDK 20240802.15.00.00, Motor1 on Smart Port 1, `ratio18_1`, not reversed. Only its program text is published, and the lesson calls it one real example, not what every version produces. A unit test keeps the source text identical to issue #10. The Markdown renderer drops the spaces on two otherwise blank lines.
- `spin` accepts 0 to 100 percent, does not wait, and the motor keeps following it until another movement or stop command: VEX motor reference above. API landing page linked for students: https://api.vex.com/v5/home/cpp/

## Motor groups and VEX movement helpers (issue #11, D34)

Reviewed by ChatGPT for the approved handoff. On 2026-12-23 the api.vex.com pages could not be read from the cloud environment (the site asks automated visitors to pass a browser check), and nothing has been compiled or run on a robot. Check them again when R1, A1, A3 and R2 are written.

- `drivetrain`, built from motor groups, with built-in movements: https://api.vex.com/v5/home/cpp/Drivetrain/index.html
- `smartdrive`, which extends `drivetrain` with inertial turns; robot measurements, gearing and the generated calibration helper: https://api.vex.com/v5/home/cpp/Drivetrain/smartdrive.html
- Motors and motor groups: https://api.vex.com/v5/home/cpp/Motors_and_MotorControllers/motor_and_motor_group.html
- Controller: https://api.vex.com/v5/home/cpp/Controller/index.html ; custom controller code: https://kb.vex.com/hc/en-us/articles/17776059505684-Custom-Controller-Code-in-VEXcode-V5
- **To verify in browser VEXcode with a small test project from Hunter:** names and visibility of generated group and drivetrain objects, whether a student-owned `smartdrive` can use the configured groups, motor directions, when calibration finishes, and behavior inside the competition callbacks.
