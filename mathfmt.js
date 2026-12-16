// Real math layout (Dec 15, student: "make it look like the actual quadratic formula with the nice shape"): turns the app's
// plain text math, like x = (−6 ± √4)/4, into stacked fractions and root signs with a bar.
// RRMath.html(s) = the same line as HTML; RRMath.parse(s) = pieces, used by viz.js to draw it in SVG. Only <sup> is understood:
// text with any other tag, or with nothing to stack, comes back unchanged. The slash, root sign and dropped brackets stay in the
// HTML hidden (.mh), so the element's textContent is still the plain line.
(function () {
  "use strict";
  const FRAC_SCALE = 0.86;   // size of the text in a fraction next to the line it sits in
  const SUPC = "⁰¹²³⁴⁵⁶⁷⁸⁹⁻ⁿ", ROOTS = { "√": "", "∛": "3", "∜": "4" };
  const dec = s => s.replace(/&minus;/g, "−").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  // pieces: {c:"x"} char, {sup:"2"}, {grp:[...]} balanced brackets, {root:[...], i:"3", par:1}, {n:[...], d:[...], np, dp} fraction
  function chars(s) { const out = [], re = /<sup>(.*?)<\/sup>|&[a-z]+;|[^]/g; let m; while ((m = re.exec(s))) out.push(m[1] != null ? { sup: dec(m[1]) } : { c: dec(m[0]) }); return out; }
  function build(a) { const out = []; let i = 0;
    const close = k => { let d = 0; for (let j = k; j < a.length; j++) { if (a[j].c === "(") d++; else if (a[j].c === ")" && !--d) return j; } return -1; };
    while (i < a.length) { const u = a[i];
      if (u.c === "(") { const j = close(i); if (j > 0) { out.push({ grp: build(a.slice(i + 1, j)) }); i = j + 1; continue; } }
      if (u.c in ROOTS) { let idx = ROOTS[u.c], k = i + 1, b = null, par = 0;
        if (a[k] && a[k].c === "(") { const j = close(k); if (j > 0) { b = build(a.slice(k + 1, j)); par = 1; k = j + 1; } }
        else { const st = k; if (a[k] && a[k].c === "−" && a[k + 1] && /\d/.test(a[k + 1].c || "")) k++; if (a[k] && /\d/.test(a[k].c || "")) while (a[k] && /[\d.]/.test(a[k].c || "")) k++; else if (a[k] && /[a-z]/i.test(a[k].c || "")) { k++; while (a[k] && (a[k].sup || SUPC.includes(a[k].c))) k++; } if (k > st) b = a.slice(st, k); }
        if (b) { const ix = [];   // ⁵√32: small digits before the sign are its index unless they are the power of something (y³√y)
          if (u.c === "√") { let q = out.length; while (q && (out[q - 1].sup || SUPC.includes(out[q - 1].c || "~"))) q--; const before = out[q - 1];
            if (q < out.length && !(before && (before.grp || before.root || /[\w|)]/.test(before.c || "")))) { ix.push(...out.splice(q)); idx = ix.map(x => x.sup || String("0123456789−n"[SUPC.indexOf(x.c)])).join(""); } }
          out.push({ root: b, i: idx, par, sym: ix.map(x => x.sup || x.c).join("") + u.c }); i = k; continue; } }
      out.push(u); i++; }
    return fracs(out); }
  const tight = u => u && (u.sup || u.grp || u.root || /[0-9A-Za-z.|⅓⅔½¼¾⅕⅖⅗⅘π⁰¹²³⁴⁵⁶⁷⁸⁹⁻ⁿ]/.test(u.c || ""));
  function fracs(U) { for (let i = 1; i < U.length - 1; i++) { if (U[i].c !== "/") continue;
      let r = i - 1, l, k = i + 1; if (U[r].c === " ") r--; l = r; while (l >= 0 && tight(U[l])) l--; if (U[k].c === " ") k++; let e = k; while (e < U.length && tight(U[e])) e++;
      const N = U.slice(l + 1, r + 1), D = U.slice(k, e); if (!N.length || !D.length || /[A-Za-z]{3}/.test(N.concat(D).map(u => u.c || " ").join(""))) continue;
      const one = A => A.length === 1 && A[0].grp; const f = { n: one(N) || N, d: one(D) || D, np: !!one(N), dp: !!one(D), sl: U.slice(r + 1, k).map(u => u.c).join("") }; U.splice(l + 1, e - l - 1, f); i = l + 1; }
    return U; }
  const solo = g => g.length === 1 && g[0].n;   // brackets around nothing but a fraction are not needed
  const rich = U => U.some(u => u.n || u.root || (u.grp && rich(u.grp)));
  function parse(s) { s = String(s == null ? "" : s); if (!/[\/√∛∜]/.test(s.replace(/<\/?sup>/g, "")) || /<(?!\/?sup>)/.test(s)) return null; const U = build(chars(s)); return rich(U) ? U : null; }
  const H = t => `<i class="mh">${esc(t)}</i>`;
  const SIGN = '<svg class="mrs" viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true"><path d="M.6 12.4 L3 10.8 L6 19 L9.6 .8"/></svg>';
  function out(U) { let h = ""; U.forEach((u, i) => {
      if (u.n) h += `<span class="mf"><span class="mn">${u.np ? H("(") : ""}${out(u.n)}${u.np ? H(")") : ""}</span>${H(u.sl)}<span class="md">${u.dp ? H("(") : ""}${out(u.d)}${u.dp ? H(")") : ""}</span></span>`;
      else if (u.root) h += `<span class="mr${u.i ? " mi" + (u.i.length > 1 ? " mi2" : "") : ""}">${H(u.sym)}${u.i ? `<b class="mx" data-i="${u.i}"></b>` : ""}<span class="mb">${SIGN}${u.par ? H("(") : ""}${out(u.root)}${u.par ? H(")") : ""}</span></span>`;
      else if (u.grp) { const b = solo(u.grp) && !(U[i + 1] && (U[i + 1].sup || SUPC.includes(U[i + 1].c || "~"))) && !tight(U[i - 1]), big = !b && u.grp.some(x => x.n); const br = c => b ? H(c) : big ? `<span class="mp">${c}</span>` : c; h += br("(") + out(u.grp) + br(")"); }
      else h += u.sup ? `<sup>${esc(u.sup)}</sup>` : esc(u.c); }); return h; }
  function html(s) { const U = parse(s); return U ? out(U) : String(s == null ? "" : s); }
  const CSS = `.mh{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:pre;font-size:1px}
.mf{display:inline-grid;grid-template-rows:1fr 1fr;vertical-align:middle;text-align:center;font-size:${FRAC_SCALE}em;line-height:1.2;margin:0 .12em;position:relative;white-space:nowrap}
.mf .mf{font-size:.9em}.mn{align-self:end;padding:0 .25em .14em}.md{align-self:start;padding:.14em .25em 0;position:relative}.md::before{content:"";position:absolute;left:0;right:0;top:-.04em;height:.08em;min-height:1.5px;background:currentColor;border-radius:1px}
.mr{display:inline-block;position:relative;white-space:nowrap;vertical-align:baseline}.mr:has(.mf){vertical-align:middle}.mb{display:inline-block;position:relative;padding:.08em .1em 0 .68em;line-height:1.15}.mb::before{content:"";position:absolute;left:.6em;right:0;top:0;height:.075em;min-height:1.4px;background:currentColor}
.mrs{position:absolute;left:0;top:0;width:.64em!important;height:100%!important;max-width:none!important;overflow:visible}.mrs path{fill:none;stroke:currentColor;stroke-width:1.6px;vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round}
.mi{padding-left:.1em}.mi2{padding-left:.4em}.mx{position:absolute;left:0;top:-.15em;font-size:.55em;font-weight:inherit;line-height:1}.mx::before{content:attr(data-i)}.mp{display:inline-block;transform:scaleY(1.9);vertical-align:middle;line-height:1}`;
  if (typeof document !== "undefined") { const s = document.createElement("style"); s.id = "mathCss"; s.textContent = CSS; document.head.appendChild(s); }
  const api = { html, parse, tight, solo, SUPC, FRAC_SCALE }; if (typeof window !== "undefined") window.RRMath = api; if (typeof module !== "undefined") module.exports = api;
})();
