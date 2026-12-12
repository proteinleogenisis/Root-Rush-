# Finals week units: contract

Root Rush is a phone study game (Algebra 2). The Finals day teaches the fall final review, one skill at a time,
easy to hard. Each unit file in `fin/` adds a few skills. `index.html` loads every unit with a plain `<script src>`
before its own script and reads `window.RRFin.units`.

## File shape (plain browser JS, no imports, no build)

```js
(function(){
  // own helpers only, prefixed with the unit letter (e.g. fa_ri). Do NOT use globals from index.html.
  const U = { skills: [ /* one object per skill, in easy-to-hard order */ ] };
  (window.RRFin = window.RRFin || { units: [] }).units.push(U);
  if (typeof module !== "undefined") module.exports = U;   // lets node tests require the file
})();
```

## One skill object

```js
{
  key: "ffac",                       // given in your brief; never change it
  tag: "Factor quadratics",          // short name, <= 26 chars, shown everywhere
  hw: "#9-12",                       // which review problems it covers
  rule: "…",                         // 1-2 plain sentences: the rule card (HTML allowed: <b>, <sup>)
  ex: "x² − 8x + 12<br>= (x − 2)(x − 6)",   // a worked example for the rule card
  gen(tier) { return { q, ex, c, w, why, walk, words? } },   // tier 0 easy, 1 medium, 2 test-level
  lessons: [ /* 1 or 2 Learn lessons, see below */ ],
  lt: [ () => ({ s, t, why }), … ]   // at least 6 lightning true/false makers, about half true
}
```

### gen(tier) returns
- `q`: the question (HTML ok). Ask it the way the review sheet asks ("Factor x² − 8x + 12").
- `ex`: the bare expression or equation (HTML ok), shown under the question.
- `c`: the right answer, a string. `w`: exactly 3 wrong answers, strings, all different from each other and from `c`.
  Every wrong answer is a REAL slip a student makes (sign error, forgot the GCF, i² = +1, added exponents
  instead of multiplying, wrong end behavior side…), in the same format as `c`. Never a random number.
  A wrong answer must never be secretly right (equal value or equivalent form): check it numerically.
- `why`: one short sentence explaining the right answer.
- `walk`: 2-6 steps `[mathHtml, caption]`, the written lines a teacher wants to see. Caption <= 10 words.
- `words: 1` only when answers are sentences/descriptions rather than math.
- Tiers: tier 0 = smallest friendly numbers, one idea; tier 1 = a negative, a leading coefficient, a second step;
  tier 2 = exactly the style and difficulty of the review sheet problems. Every tier must be solvable without a calculator
  except where the sheet allows decimals.

### Lesson (Learn tab)
```js
{ hw: "Final #9-12 · Factoring", t: "Find two numbers", rule: "…plain sentence…",
  prob: "x² − 8x + 12",
  steps: [["x² − 8x + 12", "Look for two numbers"], …],        // 3-6 steps, caption <= 10 words
  chk: { q: "Factor x² + 5x + 6", o: ["(x + 2)(x + 3)", "(x − 2)(x − 3)", "(x + 1)(x + 6)", "(x + 5)(x + 1)"], a: 0,
         why: "2 · 3 = 6 and 2 + 3 = 5." } }
```
First lesson of a skill uses the easiest case. If a skill has two styles (e.g. factor by grouping and sum of cubes), give 2 lessons.

### Lightning maker
`() => ({ s: "statement", t: true|false, why: "one short reason" })`. Truth is computed, not assumed.
Quick to judge: 2-3 seconds each.

## Style
- American spelling. No emoji. Math uses real symbols: − (U+2212) for minus, ², ³, ⁴, √, ∛, i, ±, ≥, ≤, →, ∞.
- Use `<sup>` for exponents bigger than 5 or fractional ones.
- Text is short and plain; the student has ADHD and reads on a phone.

## Done-command for every unit
`node fin/test.mjs fin/<your file>.js` must print `all ok`. It checks shape, tiers, 3 distinct wrong answers,
no NaN/undefined/[object, walk and lessons present, >= 6 lightning makers per skill with both true and false seen,
over 3000 generated questions per skill. Your own `fin/check-<letter>.mjs` must ALSO recompute every right answer
independently from the generated numbers (parse or carry the parameters) and confirm no wrong answer is equivalent.
