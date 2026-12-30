# Grade Calculators — grade.devtechlabs.xyz

Static tool website by DevTech Labs (Muhammad Hamza): student grade calculators
with honest already-secured / not-reachable states and a multi-class final
planner saved in the visitor's own browser (localStorage, never uploaded).

## Pages
- `/` — homepage / cluster hub
- `/final-grade-calculator/` — required final score, percent + points modes,
  best/worst finish, letter-grade table, questions-needed, saved planner
- `/weighted-grade-calculator/` — category score + weight rows, current grade,
  contribution table, best/worst finish when weights are incomplete
- `/gpa-calculator/` — credits + letter/percent grades, semester GPA,
  cumulative projection from prior GPA + credits
- `/about/`, `/contact/`, `/privacy-policy/`, `/cookie-policy/`, `/terms/`,
  `404.html`, `robots.txt`, `sitemap.xml` (9 URLs), `og.png` (1200x630)

## Tech
Plain HTML/CSS/JS, no build step, no external fonts/CDNs/images (inline SVG
only). Shared `assets/styles.css`; per-tool JS in `assets/` with `defer`
(pure maths exported for node spot-checks). Language switcher EN/ES/UR/HI in
`assets/i18n.js` (UI labels only, guides stay in English, RTL for Urdu).
Clean URLs via folder/`index.html` + `vercel.json`
(`cleanUrls` + `trailingSlash`, security headers).

## Honesty rules
- Letter cut-offs (90/80/70/60) and percent-to-GPA conversion are labelled
  common scales; the visitor's syllabus always wins.
- Impossible targets are reported as not reachable, with best possible finish.
- No tracking, no uploads; localStorage only for language (`dtl-lang`) and
  the saved planner (`grade-planner-v1`), disclosed in privacy/cookie pages.

## Deploy (parent/coordinator — not done by builder)
Static deploy to Vercel, attach `grade.devtechlabs.xyz`, add Search Console
property, submit `sitemap.xml`, request indexing, run fresh-website SEO
process per GOAL.md standing rule. Last updated 30 December 2026.
