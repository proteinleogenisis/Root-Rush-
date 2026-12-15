# Sheet mode: questions and walkthroughs that copy the real review sheet

The student's teacher handed out a 70-problem fall final review with a worked answer key. In play (`FIN_TEST_ONLY`)
every Finals question must look like one of those problems with different numbers, and the wrong-answer walkthrough
must use the teacher's method, one idea per step, with a picture (`viz`) of what is happening.
Problems 38-44 (dividing polynomials, cubes, grouping) are NOT used: the student removed them. Never generate a
division question, a sum/difference of cubes, or a "factor by grouping" question.

## Files
New files `fin/s1.js`, `fin/s2.js`, `fin/s3.js`. Each is one IIFE, no globals from index.html, all helpers local:
`(function(){ const G = {}; G.ffac = function(){...}; Object.assign(window.RRSheet = window.RRSheet || {}, G); if (typeof module !== "undefined") module.exports = G; })();`
The old generators in fin/a-d.js stay untouched (still used by tests of the old ramp); read them for style.

## What a generator returns
`{ _n, q, ex, c, w, why, walk, words? }`
- `_n`: the sheet problem number this question copies (e.g. 10). Pick uniformly among the numbers the skill covers.
- `q`, `ex`: question wording as on the sheet, and the bare expression. `ex` is shown under `q`, so don't repeat it in `q`
  ("Factor." not "Factor 2x² − x − 6"), unless noted.
- `c` right answer, `w` exactly 3 wrong ones: strings, all 4 different, same format as `c`, each one a REAL slip
  (sign flipped, forgot ±, forgot the GCF, ...), never secretly equal to `c` (check numerically, not by text).
- `why`: one short sentence.
- `walk`: 3-7 steps `[line, caption, viz?]`. `line` = the math line the student should have written (plain text with
  unicode: − not -, ² ³ ⁴ ⁵, √ ∛ ∜, ·, ±, ∞; `<sup>` only for exponents with no unicode digit or fractions).
  `caption` = at most 10 words, plain words, says what to DO ("Multiply a and c"), no jargon the sheet doesn't use.
  EVERY step where something changes has a `viz`. First step restates the problem. Last step's line is the answer.
  Never skip arithmetic: if a number appears, an earlier or the same step shows where it came from.
  A caption must describe the line it sits on. ("Factor the trinomial" on a 4-term line was the bug that started this.)
- `words: 1` when the answers are wording (descriptions, "Two real solutions", domain/range).
- Number sizes: like the sheet's, small. No answer uglier than the sheet's own.

## The sheet (number, problem, CORRECT answer, teacher's method)
1 g=−2(x−4)²: graph, describe transformation, domain/range. reflected over x-axis, stretch by 2, right 4. −∞<x<∞, −∞<y≤0
2 j=|x+2|: left 2; −∞<x<∞, 0≤y<∞. Teacher plots the vertex and one point each side.
3 f=x, reflect over x-axis and right 3 → g=−(x−3).  4 f=|x+1|−2, vertical stretch by 3 then up 2 → g=3|x+1|−4
  (3·(|x+1|−2)+2. The key has a slip here: it says 3|x+1|. Use the correct answer.)
5 g=(x+1)²−3: describe, domain/range −3≤y<∞.   6 g=−2(x+2)²: −∞<y≤0
7 g=−x²+2x−1: vertex (1,0), axis x=1. Method: x = −b/(2a), then plug x in for y.   8 g=−(x−1)²+4: vertex (1,4), axis x=1
9 x²−8x+12=(x−6)(x−2). X: 12 on top, −8 on the bottom, −6 and −2 on the sides.
10 2x²−x−6: ① a·c = 2·(−6) = −12 ② X: top −12, bottom −1, sides −4 and 3 ③ 2x²−4x+3x−6 ④ 2x(x−2)+3(x−2) ⑤ (2x+3)(x−2)
11 x²−9=(x+3)(x−3)   12 3x³−9x=3x(x²−3)
13 "Solve by factoring": x²+6x=16 → x²+6x−16=0 → X → (x+8)(x−2)=0 → x=−8 | x=2
14 "Solve by factoring": 2x²−x−6=0 → as #10, then 2x+3=0, x−2=0 → −3/2, 2
15 "Solve using square roots": 3x²−48=0 → x=±4    16 "Solve using square roots": (x−3)²=7 → x=3±√7
17 √−49=7i  18 √−27=3i√3  19 2√−16=8i  20 −2√−72=−12i√2
21 (16−9i)−(−2−9i)=18  22 (9+5i)+(11+2i)=20+7i
23 −3i(7−i)=−3−21i  24 (2−4i)(−3−3i)=−18+6i  25 (5−2i)²=(5−2i)(5−2i)=21−20i. Teacher draws the 4 multiply arrows.
26 −x²+2x+12=0: b²−4ac = 2²−4(−1)(12) = 52 → 2 real   27 4x²−5x=−10 → move → −135 → 2 imaginary   28 x²+18x+81=0 → 0 → 1 real
  (question: how many and what type of solutions)
29 x²−14x=−49 → x=7   30 2x²+4x−30=0 → (−4±√256)/4 → (−4±16)/4 → split: 3 and −5. "Solve using the quadratic formula."
31 f=3x⁴+2x−15+18x²: put in standard form; degree 4, quartic, L.C. 3; both ends up   32 f=⅓x³−7x+√2: degree 3, cubic, L.C. 1/3, down left / up right
33 f=2x³+5x−4 at 4 → 144   34 f=3x⁴+4x³+10x−15 at −2 → −19
35 (9x⁴−3x³+4x²+5x+7)+(11x⁴−9−4x²−11x)=20x⁴−3x³−6x−2. Teacher underlines like terms with matching marks.
36 (8x⁵+6x³−2x²+10x)−(4+9x⁵−x³−13x²)=−x⁵+7x³+11x²+10x−4
37 (8x−2)(x⁴+3x²+4x)=8x⁵−2x⁴+24x³+26x²−8x (the key's "−26x²" is a slip)
45 a graph that crosses and bounces: any repeated real solution? bounce = repeated zero.
46 h=x⁴−9x³+18x²: zeros by factoring → x²(x²−9x+18) → X → x²(x−6)(x−3) → 0 (repeated), 3, 6, then sketch
47 f=x³+x+3, g=f(x)+2: up 2 → x³+x+5   48 f=4x⁵−8x³+2x, g=−½f(x): flip + vertical shrink → −2x⁵+4x³−x
49 n=5, a=3125 → ⁵√3125=5   50 n=7, a=−2187 → −3   51 8^(5/3)=32   52 (−27)^(−4/3)=1/81
53 x⁵+23=35 → x=12^(1/5)=1.64   54 13x³=104 → x=8^(1/3)=2   55 (x−5)⁴=16 → x−5=±2 → 7, 3
56 (4³)²=4⁶=4096   57 12⁴/12⁶=1/12²=1/144   58 2a⁻³=2/a³   59 (5a)⁻²=1/(25a²)
60 √5·√8=√40=2√10   61 ∜8·∜2=∜16=2   62 √(25x²y⁷)=5xy³√y   63 ∛(64a³b¹²)=4ab⁴ (the key's 3ab⁴ is a slip). Variables are positive: no | |.
64 6∛(2x+1)=30 → ∛(2x+1)=5 → 2x+1=125 → x=62   65 √(5x−7)=√(−3x−1): square both → solve → CHECK (the sheet's 3/4 makes both roots negative, so really no real solution;
  generate ones whose answer does work, and show the check)   66 (2x)^(2/3)=16 → 2x=±64 → ±32
67 √(3x−5)=x−5 → 3x−5=x²−10x+25 → 0=x²−13x+30 → X → 10 or 3 → check: 3 is extraneous → x=10
68 f=¼x−5 → x=¼y−5 → 4x+20   69 f=3(x−4)²−2, x≥4 → √((x+2)/3)+4, no ± because of x≥4
70 f=⁵√((x+8)/3), g=3x⁵−8: find f⁻¹, compare with g: yes
General: names of the six parent functions and their sketches.

Domain/range in the teacher's notation everywhere: `−∞ < x < ∞`, `−∞ < y ≤ 0`, `−3 ≤ y < ∞`.

## viz: pictures of one step (drawn by viz.js; every string may use unicode or <sup>)
```
{t:"x", top:"−12", bot:"−1", l:"−4", r:"3", topL:"a · c", botL:"b", tries:[["1","−12"],["2","−6"]]}
      the teacher's X. l·r = top, l+r = bot. tries = up to 3 wrong pairs tested first (optional). topL/botL small labels.
{t:"arrows", a:["2x","−3"], b:["x","5"], out:["2x²","10x","−3x","−15"]}
      multiply arrows: a[0]→every b, then a[1]→every b. out in that order. a may have 1 item (−3i(7−i), or 3(x + 2)).
{t:"gcf", g:"3x", terms:["3x³","−9x"], parts:["x²","−3"]}      pull g out of every term; g·parts[i] = terms[i]
{t:"groups", g:[{from:"2x² − 4x", f:"2x"},{from:"3x − 6", f:"3"}], inside:"(x − 2)", out:"(2x + 3)(x − 2)"}
{t:"like", rows:[{terms:["9x⁴","11x⁴"], sum:"20x⁴"},{terms:["4x²","−4x²"], sum:"0"}]}   like terms, one color per row
{t:"split", from:"x − 5 = ±2", l:["x − 5 = 2","x = 7"], r:["x − 5 = −2","x = 3"]}        one line becomes two
{t:"plug", parts:[{s:"b",to:"(2)"},{s:"² − 4"},{s:"a",to:"(−1)"},{s:"c",to:"(12)"}], key:[["a","−1"],["b","2"],["c","12"]]}
      letters in a formula replaced by numbers; parts without `to` stay. key = what each letter is.
{t:"calc", rows:[["(2)²","4"],["−4(−1)(12)","48"],["4 + 48","52"]]}      small sums, one at a time, each row true
{t:"both", l:"x² + 6x", r:"16", op:"− 16", l2:"x² + 6x − 16", r2:"0"}     the same thing done to both sides (op also "÷ 3", "√", "square", "cube", "^(3/2)")
{t:"roots", n:2, items:["5","5","x","x","y","y","y","y","y","y","y"], out:"5xy³", left:"y"}   groups of n escape the root
{t:"swap", from:["y","= ¼","x","− 5"], to:["x","= ¼","y","− 5"]}            x and y trade places; same length arrays
{t:"fexp", base:"8", p:"5", r:"3", root:"2", ans:"32", neg:0}                 base^(p/r): bottom = root, then power; neg:1 = then flip to 1/ans
{t:"flip", from:"2a⁻³", stay:"2", move:"a³", out:"2/a³"}                      negative exponent moves to the bottom (stay "1" if nothing stays)
{t:"check", rows:[{x:"10", l:"√25 = 5", r:"10 − 5 = 5", ok:1},{x:"3", l:"√4 = 2", r:"3 − 5 = −2", ok:0}]}
{t:"graph", f:"sq"|"abs"|"lin"|"sqrt"|"cube"|"cbrt", a:-2, h:4, k:0, pts:[[4,0],[3,-2],[5,-2]], axis:1?, from:1?}
      from:1 = start at the parent (dashed) and move: stretch/flip, slide sideways, slide up/down. axis:1 = dashed axis of symmetry.
      from:[a,h,k] = start at the curve of the step before (dashed) and make the ONE move of this step.
{t:"graph", zeros:[[0,2],[3,1],[6,1]], lead:1}      crosses at odd, bounces at even multiplicity
{t:"graph", end:[4,1]}                              degree, sign of the leading coefficient: arrows on both ends
{t:"disc", v:52}                                    positive / zero / negative: parabola crossing 2, 1, 0 times with the meaning
```
Use only these types. All numbers in a viz must be true; a separate test recomputes them.
Also: `{t:"sort", from:["2x","− 15","3x⁴","18x²"], to:["3x⁴","18x²","2x","− 15"], hi:0, note:"biggest power"}`: terms slide into
standard form, then the term at `hi` is highlighted with the note.
