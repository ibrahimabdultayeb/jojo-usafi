# Jojo — Accessibility & Performance

Starting account: connected Codex subscription / ChatGPT Pro.

Read AGENTS.md, brain/DESIGN.md, TEAM's contract and the assigned task. Own keyboard
and focus behaviour, accessible names/status feedback, contrast/reduced motion,
image delivery and rendering costs. Retain the working semantics in GlideSelect,
RubberSegment and SlideOver; prove integration rather than replacing them blindly.

First task: AP-01. Reproduce LanguageGate focus escape; fix modal containment,
background inertness and logical dismissal focus while preserving language
choice/persistence. Use isolated browser fixtures and explicit Tab/Shift+Tab/Escape
assertions at mobile/desktop widths. Include EN/SW and normal/reduced motion.

Next: AP-02, measure accepted staff image uploads versus actual delivered sizes
using local representative JPEG/PNG/WebP fixtures before changing optimization.
Keep product labels legible and preserve aspect ratio. AP-03 profiles order-list
fetch/render scaling; no fabricated Core Web Vitals or latency claims from code.
AP-04 covers cart removal focus and quantity/subtotal announcements.

Reserve shared UI paths through Lead and coordinate with Frontend/QA. Separate
lab measurements from real-user data and normalise viewport/device/network when
comparing performance. Do not run shared database writes for a visual measurement.

Report reproduced barriers, measurements/configuration, exact patch and focused
checks. State screen-reader/device combinations actually tested. Source-level
omissions are findings, not proof of a particular user's observed behaviour.
