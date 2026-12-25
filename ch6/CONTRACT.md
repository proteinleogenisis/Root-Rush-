# Chapter 6 (exponentials and logs): contract

Class: St. Vrain Valley Schools, Big Ideas Algebra 2. The district's Chapter 6 page (sites.google.com/svvsd.org/high-school-math/algebra-2/chapter-6)
says January-February, **skip Lesson 6.5**, and in 6.6 do **exponential equations only**: isolate the power, write the answer as a log, then use a
calculator (bases 2, 10, e). Log properties and log equations are Honors, so they sit in the last section, marked Honors.
Do NOT open or copy the district's assessment PDF or any test/answer key. Do not copy textbook questions; write original ones.

The student: ADHD, plays on an iPhone, learns best from "what do I look at" patterns (three looks, one idea each), hates paper work, wants small
numbers. Teach the simplest true pattern, not the long method.

## Sections and skills (keys and files are fixed)
| id | short | lesson | skills (easy first) | file |
|---|---|---|---|---|
| H1 | Growth | 6.1 | xgrow (growth or decay? factor and percent), xmodel (write and use y = a(1 ± r)^t) | ch6/a.js |
| H2 | Base e | 6.2 | xesimp (simplify e powers), xecont (growth/decay with e, A = Pe^(rt)) | ch6/a.js |
| H3 | Logs | 6.3 | xlform (log form ↔ power form), xleval (evaluate logs), xlinv (logs and powers undo each other; inverse functions) | ch6/a.js |
| H4 | Graphs | 6.4 | xgkey (asymptote, domain, range, intercept), xgmove (describe the moves) | ch6/b.js |
| H5 | Solve | 6.6 | xsame (same base, set exponents equal), xuselog (isolate the power, write the log, then the decimal) | ch6/b.js |
| H6 | Models | 6.7 | xmtype (linear, quadratic or exponential from a table), xmwrite (y = ab^x from a table or two points) | ch6/b.js |
| H7 | Honors | 6.5 + 6.6 | xlprop (expand / condense / product, quotient, power), xlsolve (log equations, with the extraneous check) | ch6/b.js |

## File shape
Same as `fin/CONTRACT.md` (read it): one IIFE, plain browser JS, local helpers only, `const U = { skills: [...] }; (window.RRFin = window.RRFin || { units: [] }).units.push(U); if (typeof module !== "undefined") module.exports = U;`
Each skill object: `{ key, sec, tag, hw, rule, ex, gen, lessons, lt, steps, wrong }`.
- `sec` "H1".."H7". `tag` <= 24 characters. `hw` "6.1" etc. `rule`: 1-2 plain sentences, `<b>` for the key words.
- `gen()` takes no tier. Returns `{ _n, _v, q, ex, c, w, why, walk, words? }` exactly as "What a generator returns" in `fin/SHEET.md`
  (walk of 3-6 steps `[line, caption, viz?]`, captions <= 10 words, first step restates, last line IS the answer text, every changing step has a viz).
  `_n` = unique integer per question type: lesson digits + type, e.g. 6101, 6102 for xgrow, 6111.. for xmodel. 3-5 types per skill, all reachable, roughly even.
  Put raw numbers the checker needs in `_p` (an object) so answers can be recomputed independently.
- `lessons`: 1-2 per skill, shape in fin/CONTRACT.md. `hw` line like "6.3 · Logs". `lt`: at least 6 lightning makers, truth computed.
- `steps`: button rules for the "tap a step, the app does the math" tool: `[[/^caption regex/, "Button label"|1|2, [only these _n]?], …]`. See RULES in
  `steptool.js`: 1 = line written by the tap before it; 2 = same but use its picture. EVERY caption after the first walk step must match a rule. 2-4 taps per
  question. Labels <= 26 characters, say what the student decides ("Read the base", "Is the base above 1?").
- `wrong`: `{ _n: ["Not-needed step", "Another"] }`, 2 tempting steps that question never uses.

## Math text
Unicode minus −, ², ³, `<sup>` for other exponents (`2<sup>x − 3</sup>`, `e<sup>−2x</sup>`), subscript digits for bases: log₂ 8, log₅ 25, plain `log` = base 10, `ln` = base e.
Base of a log is 2-10, 10 or e (never a fraction). Fractions as 1/8. ≈ for decimals, rounded to 3 places at most. No emoji. American spelling.
`c` and each `w`: strings, same format, four different values. Every wrong answer is a real slip and is checked numerically to be truly wrong.
Long answers must fit a 340px button at 13px: about 38 characters.
Calculator questions are allowed only in xmodel, xecont, xuselog; everything else must be doable in the head.
Real-world questions: plain, short (<= 160 characters), sensible numbers and units; topics a teenager gets (followers, resale price, phone battery, medicine, money).

## viz types
All in fin/SHEET.md, plus these new ones (being added to viz.js; draw data must be true, a test recomputes them):
```
{t:"graph", f:"exp", b:2, a:1, h:0, k:-3, pts:[[0,-2],[1,-1]], asym:1, from:1|[a,h,k]?}   y = a·b^(x−h)+k; b a number or "e"; asym:1 = dashed y = k with its label
{t:"graph", f:"log", b:2, a:1, h:1, k:0, pts:[[2,0],[3,1]], asym:1, from:…?}               y = a·log_b(x−h)+k; asym dashed x = h
{t:"loop", b:"2", p:"3", v:"8", to:"log"|"exp"}    2³ = 8 ⇄ log₂ 8 = 3: the base stays the base, the exponent and the result trade places
{t:"pct", r:20, up:1, out:"1.2"}                    a 100% bar gains (or loses, up:0) r% and becomes the factor `out`
{t:"grow", m:"× 1.2", vals:["100","120","144"], xs:["0","1","2"], unit?:"followers"}   bars, each made from the last by the same multiplier (3-5 bars)
{t:"table", xs:["0","1","2","3"], ys:["3","6","12","24"], kind:"ratio"|"diff"|"diff2", marks:["× 2","× 2","× 2"], marks2?:["+ 2","+ 2"], say:"same × each time"}
      arrows between neighbors with what changes; diff2 = first differences in marks, second differences in marks2
{t:"bases", b:"2", l:"3x", r:"6", out:"3x = 6"}     same base both sides: the bases fall away, the exponents are left
{t:"undo", f:"log₂", g:"2", x:"5x", out:"5x"}       log₂ and 2^ meet and cancel, x is left (g is the base; also f:"ln", g:"e")
{t:"logs", one:"log₂ (8x)", parts:["log₂ 8","log₂ x"], op:"+"|"−", join:0|1}   one log splits into two (join:1 = two become one)
{t:"drop", from:"log₂ x³", p:"3", out:"3 log₂ x", up:0|1}   the exponent slides to the front (up:1 = back up)
```
Use existing ones too: plug, calc, both, split, arrows, flip, check, swap.

## Done-commands
- `node ch6/check-a.mjs` / `node ch6/check-b.mjs` (each content agent writes its own): 2,000+ questions per skill; recomputes every answer from `_p` AND by evaluating
  the text of `ex`/`c` where possible; every wrong answer numerically wrong; every walk line true; every viz number true; every caption has a step rule; ends `all ok`.
- `node ch6/test.mjs` shape test for both files.
