(function(){
  "use strict";
  // Chapter 6, sections H1-H3: xgrow, xmodel (6.1), xesimp, xecont (6.2), xlform, xleval, xlinv (6.3).
  // Shapes: ch6/CONTRACT.md. Checked by ch6/check-a.mjs.
  const M = "−", RETRY = { retry: 1 };
  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const coin = () => Math.random() < 0.5;
  const shuf = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rnd = (v, d) => Math.round(v * Math.pow(10, d) + (v < 0 ? -1e-7 : 1e-7)) / Math.pow(10, d);
  const N = v => { v = rnd(v, 6); return v < 0 ? M + (-v) : "" + v; };
  const com = s => String(s).replace(/^(\d+)(\d{3})(?!\d)/, "$1,$2");
  const money2 = v => "$" + com(v.toFixed(2));
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  const fr = (n, d) => { const g = gcd(n, d) * (d < 0 ? -1 : 1); n /= g; d /= g; return d === 1 ? N(n) : N(n) + "/" + d; };
  const sup = s => { s = String(s); return s === "2" ? "²" : s === "3" ? "³" : "<sup>" + s + "</sup>"; };
  const wrap = s => /[\/ ]|^−/.test(s) ? "(" + s + ")" : "" + s;       // brackets around fractions, sums, negatives
  const pw = (b, p) => wrap("" + b) + sup(p);
  const sub = n => String(n).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]);
  const lgn = b => b === "e" ? "ln" : b === 10 ? "log" : "log" + sub(b);
  const lg = (b, v) => lgn(b) + " " + wrap("" + v);
  const near = (a, b) => Math.abs(a - b) <= 1e-9 * (1 + Math.abs(b));

  const cd = (s, k) => ({ s: s, k: k === undefined ? s : typeof k === "number" ? k.toPrecision(9) : k });
  // three different wrong answers, none with the right answer's value (k) or text (s)
  function choose(R, cands){
    const seen = new Set([R.k]), texts = new Set([R.s]), out = [];
    shuf(cands.filter(Boolean)).forEach(o => { if(out.length < 3 && !seen.has(o.k) && !texts.has(o.s)){ seen.add(o.k); texts.add(o.s); out.push(o.s); } });
    if(out.length < 3) throw RETRY;
    return out;
  }
  // the type is picked once, so a type that retries more is not seen less
  function build(fn, types){
    const n = pick(types);
    for(let i = 0; i < 2000; i++){
      try { return fn(n); } catch(e){ if(e !== RETRY) throw e; }
    }
    throw new Error("ch6 a: could not build " + n);
  }
  const Q = (n, v, q, ex, R, cands, why, walk, p, words) => { const o = { _n: n, _v: v, _p: p, q: q, ex: ex, c: R.s, w: choose(R, cands), why: why, walk: walk }; if(words) o.words = 1; return o; };
  const calc = (...rows) => ({ t: "calc", rows: rows });
  const loop = (b, p, v, to) => ({ t: "loop", b: "" + b, p: "" + p, v: "" + v, to: to });

  // ================= shared: growth and decay =================
  // bars a, ab, ab²...: only exact values that fit under a bar
  function grow(a, bs, b, n){
    const vals = []; for(let i = 0; i <= n; i++) vals.push(N(a * Math.pow(b, i)));
    if(vals.some((s, i) => s.length > 7 || !near(+s, a * Math.pow(b, i)))) throw RETRY;
    return { t: "grow", m: "× " + bs, vals: vals, xs: vals.map((_, i) => "" + i) };
  }
  const pct = (r, up) => ({ t: "pct", r: r, up: up ? 1 : 0, out: N(up ? 1 + r / 100 : 1 - r / 100) });
  const fn = (a, bs, x) => "y = " + a + "(" + bs + ")<sup>" + (x || "x") + "</sup>";
  const look = (bs, up) => bs + (up ? " is above 1" : " is between 0 and 1");
  const lookC = up => up ? "Above 1: it grows" : "Between 0 and 1: it decays";
  const PCTS = [2, 5, 10, 15, 20, 25, 30, 40, 50], fac = (r, up) => (up ? 100 + r : 100 - r) / 100;
  const FRB = [[1, 2], [2, 3], [3, 4], [1, 4], [1, 3], [3, 2], [4, 3], [5, 4], [5, 2]];

  // a base with front numbers that keep the bars exact
  function baseA(up){
    if(coin()){ const r = pick(PCTS), b = fac(r, up); return { s: N(b), v: b, a: pick([10, 20, 40, 50, 80, 100, 200]) }; }
    if(up && coin()){ const b = pick([2, 3, 4]); return { s: "" + b, v: b, a: pick([0.5, 0.2, 5, 6, 7, 10]) }; }
    const f = pick(FRB.filter(f => f[0] > f[1] === up)); return { s: f[0] + "/" + f[1], v: f[0] / f[1], a: f[1] * f[1] * pick([1, 2, 3]) };
  }
  function xgrow(n){
    const up = coin(), G = up ? "Growth" : "Decay", O = up ? "Decay" : "Growth";
    if(n === 6101){
      const B = baseA(up); if(B.a === B.v) throw RETRY;
      const ex = fn(B.a, B.s), R = cd(G + ", factor " + B.s);
      return Q(n, 0, "Growth or decay? What is the factor?", ex, R, [cd(O + ", factor " + B.s), cd(G + ", factor " + B.a), cd(O + ", factor " + B.a)],
        "Look at the base only. " + look(B.s, up) + ", so it " + (up ? "grows." : "decays."), [
          [ex, "Look at the base only"],
          ["base = " + B.s, "The base has the exponent on it", calc(["base", B.s])],
          [look(B.s, up), lookC(up), grow(B.a, B.s, B.v, 2)],
          [R.s, "The base is the factor"]], { a: B.a, b: B.v }, 1);
    }
    const r = pick(PCTS), b = fac(r, up), bs = N(b), d = r / 100, a = pick([10, 20, 40, 50, 80, 100, 200, 300, 400]);
    const dist = up ? bs + " " + M + " 1 = " + N(d) : "1 " + M + " " + bs + " = " + N(d);
    if(n === 6102){
      const ex = fn(a, bs, "t"), g = up ? "% growth" : "% decay", R = cd(r + g);
      return Q(n, 0, "What is the percent change each time?", ex, R, [cd((up ? 100 + r : 100 - r) + g), cd(r + (up ? "% decay" : "% growth")), cd(bs + g), cd(N(d) + g)],
        "The percent is the distance from 1: " + dist + ", so " + r + "%.", [
          [ex, "Look at the base only"],
          [look(bs, up), lookC(up), grow(a, bs, b, 2)],
          [dist, "The percent is the distance from 1", pct(r, up)],
          [N(d) + " = " + r + "%", "Move the dot two places right", calc([N(d), r + "%"])],
          [R.s, up ? "Above 1, so growth" : "Below 1, so decay"]], { a: a, b: b });
    }
    if(n === 6103){
      const per = pick(["day", "week", "month", "year"]), ex = (up ? "up " : "down ") + r + "% each " + per, R = cd(bs, b);
      const line = "1 " + (up ? "+ " : M + " ") + N(d) + " = " + bs, dot = up ? 1 + r / 10 : r / 10;
      return Q(n, 0, up ? "What is the growth factor?" : "What is the decay factor?", ex, R, [cd(N(d), d), cd(N(fac(r, !up)), fac(r, !up)), cd(N(dot), dot), cd("" + r, r), up ? cd("" + (100 + r), 100 + r) : cd("" + (100 - r), 100 - r)],
        (up ? "Up: add to 1. " : "Down: take away from 1. ") + line + ".", [
          [ex, "The factor is 1, plus or minus the percent"],
          [r + "% = " + N(d), "Write the percent as a decimal", calc([r + "%", N(d)])],
          [line, up ? "Up: add it to 1" : "Down: take it away from 1", pct(r, up)],
          [bs, "Each time, multiply by this factor", grow(100, bs, b, 2)]], { r: r, up: up ? 1 : 0 });
    }
    // 6104: four functions, one goes the asked way; the front number is the trap
    const mk = u => { const B = baseA(u); B.a = u ? pick([0.5, 0.2, 0.8, 5, 10, 20, 36]) : pick([36, 72, 144, 100, 200]); return B; };
    const T = mk(up), bad = [mk(!up), mk(!up), mk(!up)], all = [T].concat(bad);
    if(new Set(all.map(o => N(o.v))).size < 4) throw RETRY;
    const ex = "y = a(b)<sup>x</sup>", R = cd(fn(T.a, T.s)), sorted = all.slice().sort((p, q) => p.v - q.v);
    return Q(n, 0, up ? "Which function shows growth?" : "Which function shows decay?", ex, R, bad.map(o => cd(fn(o.a, o.s))),
      "Look at the base only. " + look(T.s, up) + ".", [
        [ex, "Skip a. Look at the base b only"],
        ["Bases: " + sorted.map(o => o.s).join(", "), "List the four bases", calc(...sorted.map(o => ["base", o.s]))],
        [look(T.s, up), lookC(up), grow(T.a, T.s, T.v, 2)],
        [R.s, "This function has that base"]], { b: T.v, up: up ? 1 : 0 });
  }

  // ================= xmodel =================
  // s: story, ask: value question, y: what y counts, u: unit after a plain number ("" = dollars)
  const UPS = [
    { s: "A video channel has # followers. The count grows %% each week.", ask: "How many followers after ^?", y: "followers", u: "followers", per: "week", a: [200, 400, 500, 800, 1000, 2000] },
    { s: "A rare sneaker sells for $#. The price goes up %% each year.", ask: "What is the price after ^?", y: "the price in dollars", u: "", per: "year", a: [100, 200, 400, 500] },
    { s: "A rare trading card is worth $#. The value goes up %% each year.", ask: "What is the card worth after ^?", y: "the card's value in dollars", u: "", per: "year", a: [100, 200, 400, 800, 1000] },
    { s: "A new game has # players. The number goes up %% each month.", ask: "How many players after ^?", y: "players", u: "players", per: "month", a: [400, 500, 1000, 2000, 4000] }];
  const DNS = [
    { s: "A phone costs $# new. Its value drops %% each year.", ask: "What is it worth after ^?", y: "the phone's value in dollars", u: "", per: "year", a: [400, 500, 800, 1000] },
    { s: "A car is worth $#. Its value drops %% each year.", ask: "What is it worth after ^?", y: "the car's value in dollars", u: "", per: "year", a: [4000, 5000, 8000, 10000] },
    { s: "You take # mg of medicine. The amount in your body drops %% each hour.", ask: "How much is left after ^?", y: "mg of medicine left", u: "mg", per: "hour", a: [200, 400, 500, 800] },
    { s: "A phone battery lasts # minutes. That time drops %% each year.", ask: "How long does it last after ^?", y: "battery minutes", u: "minutes", per: "year", a: [400, 500, 600, 800, 1000] }];
  const MULT = [
    { s: "A meme has # shares. The number @ every hour.", per: "hour", up: 1 }, { s: "A dish holds # bacteria. The number @ every day.", per: "day", up: 1 },
    { s: "A club has # members. The number @ every year.", per: "year", up: 1 }, { s: "You have # mg of a medicine in your body. The amount @ every hour.", per: "hour", up: 0 },
    { s: "A video gets # views today. The daily number @ every day.", per: "day", up: 0 }];
  function xmodel(n){
    const m = (A, B) => cd("y = " + A + "(" + N(B) + ")<sup>t</sup>");
    if(n === 6114){
      const S = pick(MULT), w = S.up ? pick([["doubles", 2], ["triples", 3], ["is multiplied by 4", 4]]) : ["is cut in half", 0.5], b = w[1], a = pick(S.up ? [5, 8, 10, 20, 30, 40, 50, 100] : [8, 16, 24, 40, 80, 200, 400]);
      const R = m(a, b), ex = "Start " + a + ", " + w[0].replace("is ", "") + " each " + S.per;
      return Q(n, 0, S.s.replace("#", a).replace("@", w[0]) + " Which model fits after t " + S.per + "s?", ex, R,
        S.up ? [m(a, 1 + b), m(b, a), m(a, 1 + b / 100), cd("y = " + a + " + " + b + "t")] : [m(a, 2), m(a, 1.5), m(b, a), cd("y = " + a + " " + M + " 0.5t")],
        "Start in front. " + (S.up ? "The factor is " + b : "Half means the factor is 0.5") + ", and it gets the exponent.", [
          [ex, "Find the start and the factor"],
          ["factor = " + N(b), S.up ? "The word tells you what to multiply by" : "Cut in half means multiply by 0.5", calc([a + " · " + N(b), N(a * b)], [N(a * b) + " · " + N(b), N(a * b * b)])],
          [R.s, "Start in front, factor gets the exponent", grow(a, N(b), b, 3)]], { a: a, b: b });
    }
    const up = coin(), S = pick(up ? UPS : DNS), a = pick(S.a), r = pick([5, 10, 20, 25, 30, 40, 50]), d = r / 100, b = fac(r, up), bs = N(b);
    const st = S.s.replace("#", com(a)).replace("%%", r + "%"), one = "1 " + (up ? "+ " : M + " ") + N(d) + " = " + bs;
    if(n !== 6112 && S.u && !near(a * b * b, Math.round(a * b * b))) throw RETRY;            // no half followers in the bars
    if(n === 6111){
      const ex = "Start " + a + ", " + (up ? "up " : "down ") + r + "% each " + S.per, R = m(a, b);
      return Q(n, 0, st + " Which model fits after t " + S.per + "s?", ex, R, [m(a, d), m(a, fac(r, !up)), m(b, a), m(a, up ? 1 + r : r)],
        "Start in front. The factor is " + one + ".", [
          [ex, "Find the start and the percent"],
          [r + "% = " + N(d), "Write the percent as a decimal", calc([r + "%", N(d)])],
          [one, up ? "Up: add it to 1" : "Down: take it away from 1", pct(r, up)],
          [R.s, "Start in front, factor gets the exponent", grow(a, bs, b, 2)]], { a: a, r: r, up: up ? 1 : 0 });
    }
    if(n === 6112){
      const t = pick([2, 2, 3]), v = a * Math.pow(b, t), ts = t + " " + S.per + "s", f = v => S.u ? com(N(v)) + " " + S.u : "$" + com(N(v)), R = cd(f(v), v), s1 = up ? 1 : -1;
      const ex = "Start " + a + ", " + (up ? "up " : "down ") + r + "% each " + S.per + ", " + ts, whole = x => near(x, Math.round(x));
      if(!whole(v)) throw RETRY;
      const sl = [a * (1 + s1 * d * t), a * b, a * Math.pow(d, t), a * Math.pow(fac(r, !up), t), a * Math.pow(b, t + 1), a * b * t].filter(x => x > 0 && whole(x));
      return Q(n, 0, st + " " + S.ask.replace("^", ts), ex, R, sl.map(x => cd(f(x), x)),
        "Multiply by " + bs + " once for each " + S.per + ": " + a + "(" + bs + ")" + sup(t) + " = " + N(v) + ".", [
          [ex, "Find the start, the percent and the time"],
          [one, up ? "Up: add " + r + "% to 1" : "Down: take " + r + "% away from 1", pct(r, up)],
          ["y = " + a + "(" + bs + ")" + sup(t), "Start in front, time is the exponent", { t: "plug", parts: [{ s: "y = " }, { s: "a", to: "" + a }, { s: "(" }, { s: "b", to: bs }, { s: ")^" }, { s: "t", to: "" + t }], key: [["a", "" + a], ["b", bs], ["t", "" + t]] }],
          [a + (" · " + bs).repeat(t) + " = " + N(v), "Multiply by the factor " + t + " times", grow(a, bs, b, t)],
          [R.s, "Write the answer with its unit"]], { a: a, r: r, up: up ? 1 : 0, t: t });
    }
    // 6113: read a model
    const ex = fn(a, bs, "t"), say = (A, u, R) => cd("Starts at " + A + ", " + (u ? "up " : "down ") + R + "% each " + S.per), R = say(a, up, r);
    const dist = up ? bs + " " + M + " 1 = " + N(d) : "1 " + M + " " + bs + " = " + N(d);
    return Q(n, 0, "Here y is " + S.y + " after t " + S.per + "s. What does the model say?", ex, R, [say(a, up, up ? 100 + r : 100 - r), say(a, !up, r), say(bs, up, r), say(a, up, bs)],
      "The front is the start. The percent is the distance from 1: " + dist + ".", [
        [ex, "Two looks: the front, then the base"],
        ["Starts at " + a, "The number in front is the start", calc([a + "(" + bs + ")<sup>0</sup>", "" + a])],
        [look(bs, up), lookC(up), grow(a, bs, b, 2)],
        [dist + " = " + r + "%", "The percent is the distance from 1", pct(r, up)],
        [R.s, "Put the start and the percent together"]], { a: a, b: b }, 1);
  }

  // ================= xesimp =================
  const E = (k, x) => x ? (k === 1 ? "x" : k === -1 ? M + "x" : N(k) + "x") : N(k);      // exponent k or kx
  const eT = (A, exp) => (A === 1 ? "" : N(A)) + "e" + (exp === "1" ? "" : sup(exp));
  const X0 = 0.37;                                                     // test point for telling answers apart
  const eV = (A, k, x) => A * Math.exp(k * (x ? X0 : 1));
  function xesimp(n){
    const x = coin(), eC = (A, k) => k === 0 ? null : cd(eT(A, E(k, x)), eV(A, k, x)), pe = k => k < 0 ? "(" + E(k, x) + ")" : E(k, x);
    if(n === 6201){
      const A = pick([1, 2, 3, 4, 5]), B = A === 1 ? 1 : pick([2, 3, 4, 5]), m = ri(2, 7), k = pick([-3, -2, 2, 3, 4, 5]); if(m + k < 2) throw RETRY;
      const ex = eT(A, E(m, x)) + " · " + eT(B, E(k, x)), R = eC(A * B, m + k), add = E(m, x) + " + " + pe(k) + " = " + E(m + k, x), walk = [[ex, "Treat e like any letter"]];
      if(A > 1) walk.push([A + " · " + B + " = " + A * B, "Multiply the plain numbers", calc([A + " · " + B, "" + A * B])]);
      walk.push([add, "Multiplying: add the exponents", calc(add.split(" = "))], [R.s, "Put it back on e", calc([ex, R.s])]);
      const mul = x ? cd(eT(A * B, N(m * k) + "x²"), A * B * Math.exp(m * k * X0 * X0)) : eC(A * B, m * k);
      return Q(n, 0, "Simplify.", ex, R, [mul, A > 1 ? eC(A + B, m + k) : eC(2, m + k), eC(A * B, m - k), A > 1 ? eC(A + B, m - k) : cd("(2e)" + sup(E(m + k, x)), Math.pow(2 * Math.E, (m + k) * (x ? X0 : 1)))],
        "Multiplying with the same letter e: add the exponents. " + add + ".", walk, { A: A, B: B, m: m, k: k, x: x ? 1 : 0 });
    }
    if(n === 6202){
      const B = pick([2, 3, 4, 5]), q = pick([2, 3, 4, 5]), A = B * q, m = ri(3, 9), k = pick([-2, 2, 3, 4, 5]); if(m - k < 2) throw RETRY;
      const ex = eT(A, E(m, x)) + "/(" + eT(B, E(k, x)) + ")", R = eC(q, m - k), s = E(m, x) + " " + M + " " + pe(k) + " = " + E(m - k, x);
      return Q(n, 0, "Simplify.", ex, R, [eC(q, m + k), eC(A - B, m - k), eC(q, k - m), m % k ? eC(A - B, m + k) : cd(eT(q, E(m / k, 0)), eV(q, m / k, 0))],
        "Dividing with the same letter e: subtract the exponents. " + s + ".", [
          [ex, "Treat e like any letter"],
          [A + " ÷ " + B + " = " + q, "Divide the plain numbers", calc([A + " ÷ " + B, "" + q])],
          [s, "Dividing: subtract the exponents", calc(s.split(" = "))],
          [R.s, "Put it back on e", calc([ex, R.s])]], { A: A, B: B, m: m, k: k, x: x ? 1 : 0 });
    }
    if(n === 6203){
      const p = pick([2, 2, 3]), A = p === 3 ? pick([2, 3]) : pick([2, 3, 4, 5, 6]), m = pick([-4, -3, -2, 2, 3, 4, 5]), T = Math.pow(A, p);
      const ex = "(" + eT(A, E(m, x)) + ")" + sup(p), R = eC(T, m * p), mu = E(m, x) + " · " + p + " = " + E(m * p, x);
      const sm = x ? cd(eT(T, E(m, 1) + " + " + p), T * Math.exp(m * X0 + p)) : eC(T, m + p);
      return Q(n, 0, "Simplify.", ex, R, [eC(A * p, m * p), sm, eC(A, m * p), eC(T, m)],
        "Power on a power: multiply the exponents. The " + A + " gets the power too.", [
          [ex, "The outside power hits everything inside"],
          [A + sup(p) + " = " + T, "The plain number gets the power", calc([A + sup(p), "" + T])],
          [mu, "Power on a power: multiply the exponents", calc(mu.split(" = "))],
          [R.s, "Put it back on e", calc([ex, R.s])]], { A: A, m: m, p: p, x: x ? 1 : 0 });
    }
    const A = ri(2, 9), m = ri(2, 7), e = "e" + sup(E(m, x)), en = "e" + sup(E(-m, x)), ex = A + en, V = Math.exp(m * (x ? X0 : 1)), R = cd(A + "/" + e, A / V);
    return Q(n, 0, "Write it with a positive exponent.", ex, R, [cd("1/(" + A + e + ")", 1 / (A * V)), cd(M + A + e, -A * V), cd(A + e, A * V), cd(M + A + "/" + e, -A / V), cd(e + "/" + A, V / A)],
      "Only e has the minus exponent, so only e moves to the bottom.", [
        [ex, "Look for the minus exponent"],
        [en + " = 1/" + e, "Minus exponent: e moves to the bottom", { t: "flip", from: en, stay: "1", move: e, out: "1/" + e }],
        [R.s, "The " + A + " has no minus, so it stays", { t: "flip", from: ex, stay: "" + A, move: e, out: R.s }]], { A: A, m: m, x: x ? 1 : 0 });
  }

  // ================= xecont =================
  const CONT = [
    { y: "mg of medicine left", u: "mg", per: "hour", up: 0, a: [40, 50, 80, 100, 200] }, { y: "grams of ice left", u: "grams", per: "minute", up: 0, a: [20, 30, 50, 60, 80] },
    { y: "grams of mold", u: "grams", per: "day", up: 1, a: [2, 3, 4, 5, 10] }, { y: "thousands of fans", u: "thousand", per: "month", up: 1, a: [2, 4, 5, 8, 10] }];
  const about = (v, d) => "about " + N(rnd(v, d));
  function xecont(n){
    if(n === 6211){
      const up = coin(), r = pick([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 2, 3]), a = pick([2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 0.5]), xp = E(up ? r : -r, 1), ex = "y = " + a + "e<sup>" + xp + "</sup>", rs = N(up ? r : -r);
      if(a === r) throw RETRY;
      const o = (u, s) => cd((u ? "Growth" : "Decay") + ", starts at " + s), R = o(up, a);
      return Q(n, 0, "Growth or decay? Where does it start?", ex, R, [o(!up, a), o(up, rs), o(!up, rs)], (up ? "No minus in the exponent: growth." : "Minus in the exponent: decay.") + " The front number is the start.", [
        [ex, "Two looks: the exponent's sign, then the front"],
        ["exponent = " + xp, up ? "No minus in the exponent: it grows" : "Minus in the exponent: it decays", calc(["e<sup>" + rs + "</sup>", about(Math.exp(up ? r : -r), 3)])],
        ["Starts at " + a, "The number in front is the start", calc([a + "e<sup>0</sup>", "" + a])],
        [R.s, "Put the two looks together"]], { a: a, r: up ? r : -r }, 1);
    }
    if(n === 6214){
      const S = pick(CONT), r = pick([0.1, 0.2, 0.3, 0.4, 0.5]) * (S.up ? 1 : -1), t = ri(2, 6), a = pick(S.a), k = rnd(r * t, 6); if(Math.abs(k) > 2) throw RETRY;
      const f = v => rnd(v, 1).toFixed(1), v = a * Math.exp(k), g = v => rnd(v, 1) > 0 ? cd(f(v) + " " + S.u) : null, R = g(v), ex = "y = " + a + "e<sup>" + N(r) + "t</sup>";
      return Q(n, 0, "Here y is " + S.y + " after t " + S.per + "s. Find y after " + t + " " + S.per + "s.", ex, R, [g(a * Math.exp(-k)), g(a * Math.exp(r)), g(Math.exp(k)), g(a * (1 + k))],
        "Put in t = " + t + ". The exponent is " + N(r) + " · " + t + " = " + N(k) + ".", [
          [ex, "Find t in the exponent"],
          ["y = " + a + "e<sup>" + N(r) + " · " + t + "</sup>", "Put the time in for t", { t: "plug", parts: [{ s: "y = " + a + "e^(" + N(r) + " · " }, { s: "t", to: "" + t }, { s: ")" }], key: [["t", "" + t]] }],
          ["y = " + a + "e<sup>" + N(k) + "</sup>", "Multiply the exponent first", calc([N(r) + " · " + t, N(k)])],
          [R.s, "Type it in the calculator, round to tenths", calc([a + "e<sup>" + N(k) + "</sup>", "about " + f(v)])]], { a: a, r: r, t: t });
    }
    const P = pick([100, 200, 300, 400, 500, 800, 1000]), r = ri(2, 9), d = r / 100, t = pick([2, 3, 4, 5, 10]), k = rnd(d * t, 6);
    const ex = "P = " + P + ", r = " + r + "%, t = " + t, q = "$" + com(P) + " earns " + r + "% a year, compounded continuously. ";
    const lin = (A, R, T) => "A = " + A + "e<sup>" + R + " · " + T + "</sup>", dec = [r + "% = " + N(d), "Write the percent as a decimal", calc([r + "%", N(d)])];
    const putIn = [lin(P, N(d), t), "Put in P, r and t", { t: "plug", parts: [{ s: "A = " }, { s: "P", to: "" + P }, { s: "e^(" }, { s: "r", to: N(d) }, { s: " · " }, { s: "t", to: "" + t }, { s: ")" }], key: [["P", "" + P], ["r", N(d)], ["t", "" + t]] }];
    if(n === 6212){
      return Q(n, 0, q + "Which gives the balance after " + t + " years?", ex, cd(lin(P, N(d), t)), [cd(lin(P, r, t)), cd("A = " + P + "(" + N(1 + d) + ")" + sup(t)), cd(lin(t, N(d), P)), cd(lin(P, N(r / 10), t))],
        "Continuously means base e: A = Pe<sup>rt</sup>, with the percent as a decimal.", [
          [ex, "Read the start, the rate and the time"],
          ["A = Pe<sup>rt</sup>", "Continuously means use base e", calc(["e", about(Math.E, 3)])], dec, putIn], { P: P, r: r, t: t });
    }
    const v = P * Math.exp(k), g = v => cd(money2(rnd(v, 2))), R = g(v);
    return Q(n, 0, q + "Find the balance after " + t + " years.", ex, R, [g(P * Math.pow(1 + d, t)), g(P * (1 + k)), g(P * Math.exp(d)), g(P * Math.exp(-k)), k * 10 <= 3 ? g(P * Math.exp(k * 10)) : null],
      "Continuously means base e: A = Pe<sup>rt</sup>. The exponent is " + N(d) + " · " + t + " = " + N(k) + ".", [
        [ex, "Continuously means A = Pe<sup>rt</sup>"], dec, putIn,
        ["A = " + P + "e<sup>" + N(k) + "</sup>", "Multiply the exponent first", calc([N(d) + " · " + t, N(k)])],
        [R.s, "Type it in the calculator, round to cents", calc([P + "e<sup>" + N(k) + "</sup>", "about " + rnd(v, 2).toFixed(2)])]], { P: P, r: r, t: t });
  }

  // ================= logs =================
  // b^p = v with friendly numbers; v is text ("8" or "1/8"), n its value, s the size of b^|p|
  const FACTS = [];
  for(let b = 2; b <= 10; b++) for(let p = -4; p <= 6; p++){ const s = Math.pow(b, Math.abs(p)); if(p !== 1 && (s <= 100 || (b === 5 && Math.abs(p) === 3) || (b === 10 && s <= 10000))) FACTS.push({ b: b, p: p, v: p < 0 ? "1/" + s : "" + s, n: Math.pow(b, p), s: s }); }
  const POS = FACTS.filter(f => f.p > 1), NEGF = FACTS.filter(f => f.p < 0), ZER = FACTS.filter(f => f.p === 0);
  const lnv = (b, v) => Math.log(v) / Math.log(b === "e" ? Math.E : b);
  // a wrong power line / log line; dropped when it happens to be true
  const eqP = (b, bn, p, pn, v, vn) => near(Math.pow(bn, pn), vn) ? null : cd(pw(b, p) + " = " + v);
  const eqL = (b, v, vn, p, pn) => b < 2 || b > 10 || near(lnv(b, vn), pn) ? null : cd(lg(b, v) + " = " + p);
  function xlform(n){
    if(n === 6303){
      const b = pick(["e", 10]), bn = lgn(b), ob = b === "e" ? 10 : "e";
      if(coin()){
        const p = ri(2, 6), ex = bn + " x = " + p, R = cd(pw(b, p) + " = x");
        return Q(n, 0, "Rewrite in power form.", ex, R, [cd(pw(b, "x") + " = " + p), cd(pw(p, b) + " = x"), cd(pw(ob, p) + " = x"), cd(pw("x", p) + " = " + b)],
          (b === "e" ? "ln is just log with base e." : "No small number means base 10.") + " The log IS the exponent.", [
            [ex, "Find the base, then the exponent"],
            ["base = " + b, b === "e" ? "ln is just log with base e" : "No small number means base 10", calc(["base", "" + b])],
            ["exponent = " + p, "The log IS the exponent", calc(["exponent", "" + p])],
            [R.s, "Base to the exponent makes the inside", loop(b, p, "x", "exp")]], { b: b, p: p, dir: "exp" });
      }
      const v = ri(2, 9), ex = pw(b, "x") + " = " + v, R = cd(bn + " " + v + " = x");
      return Q(n, 0, "Rewrite in log form.", ex, R, [cd(lgn(ob) + " " + v + " = x"), cd(bn + " x = " + v), cd(lg(v, b) + " = x"), cd(lg(v, "x") + " = " + b)],
        (b === "e" ? "Base e means write ln." : "Base 10 means write plain log.") + " The exponent IS the log.", [
          [ex, "Find the base, then the exponent"],
          ["base = " + b, b === "e" ? "Base e means write ln" : "Base 10 means write plain log", calc(["base", "" + b])],
          ["exponent = x", "The exponent IS the log", calc(["exponent", "x"])],
          [R.s, "Log of the result equals the exponent", loop(b, "x", v, "log")]], { b: b, v: v, dir: "log" });
    }
    const f = pick(Math.random() < 0.6 ? POS : Math.random() < 0.7 ? NEGF : ZER), b = f.b, p = N(f.p), pow = pw(b, p) + " = " + f.v, log = lg(b, f.v) + " = " + p;
    if(n === 6301) return Q(n, 0, "Rewrite in power form.", log, cd(pow), [eqP(p, f.p, b, b, f.v, f.n), eqP(b, b, f.v, f.n, p, f.p), eqP(f.v, f.n, p, f.p, b, b), f.p < 0 ? eqP(b, b, "" + -f.p, -f.p, f.v, f.n) : eqP(f.v, f.n, b, b, p, f.p)],
      "The base stays the base. The log IS the exponent.", [
        [log, "Find the base, then the exponent"],
        ["base = " + b, b === 10 ? "No small number means base 10" : "The small number is the base. It stays", calc(["base", "" + b])],
        ["exponent = " + p, "The log IS the exponent", calc(["exponent", p])],
        [pow, "Base to the exponent makes the inside", loop(b, p, f.v, "exp")]], { b: b, p: f.p });
    return Q(n, 0, "Rewrite in log form.", pow, cd(log), [eqL(b, p, f.p, f.v, f.n), eqL(f.p, f.v, f.n, b, b), eqL(f.p, b, b, f.v, f.n), b !== 10 ? eqL(10, f.v, f.n, p, f.p) : null, f.p < 0 ? eqL(b, f.v, f.n, "" + -f.p, -f.p) : null]
      .concat(f.p === 0 ? [eqL(b, "1", 1, "" + b, b), eqL(b, "1", 1, "1", 1), eqL(b, b, b, "0", 0)] : []),
      "The base stays the base. The exponent IS the log.", [
        [pow, "Find the base, then the exponent"],
        ["base = " + b, b === 10 ? "Base 10 means write plain log" : "The base stays the base", calc(["base", "" + b])],
        ["exponent = " + p, "The exponent IS the log", calc(["exponent", p])],
        [log, "Log of the result equals the exponent", loop(b, p, f.v, "log")]], { b: b, p: f.p });
  }

  const ROOTS = [[4, 2, 2, 1], [9, 3, 2, 1], [8, 2, 3, 1], [8, 2, 3, 2], [4, 2, 2, 3], [9, 3, 2, 3]];   // base, its root, root number, power
  const ASK = (b, v) => [b + " to what power is " + v + "?", "Read the log as a question", calc([pw(b, "?"), "" + v])];
  const ISEXP = "The log IS the exponent";
  function xleval(n){
    const q = "Evaluate.", num = cd, no0 = o => o.s !== "0";
    if(n === 6311){
      const f = pick(POS), b = f.b, p = f.p, ex = lg(b, f.v), rows = []; for(let i = 1; i <= p; i++) rows.push([pw(b, i), N(Math.pow(b, i))]);
      return Q(n, 0, q, ex, cd("" + p, p), [num(N(f.n / b), f.n / b), num(N(f.n * b), f.n * b), num("" + (p + 1), p + 1), num(N(f.n - b), f.n - b), num(M + p, -p)].filter(no0),
        "Ask: " + b + " to what power is " + f.v + "? " + pw(b, p) + " = " + f.v + ".", [
          [ex, "A log asks for an exponent"], ASK(b, f.v),
          [Array(p).fill(b).join(" · ") + " = " + f.v, "Count the " + b + "s you multiply", calc(...rows)],
          ["" + p, ISEXP, loop(b, p, f.v, "log")]], { b: b, v: f.n });
    }
    if(n === 6312){
      const f = pick(NEGF), b = f.b, k = -f.p, ex = lg(b, f.v), big = pw(b, k), up = N(f.p);
      return Q(n, 0, q, ex, cd(up, f.p), [num("" + k, k), num(fr(1, k), 1 / k), num(M + f.s / b, -f.s / b), num("1/" + f.s * b, 1 / (f.s * b)), num(N(f.p - 1), f.p - 1), k === 1 ? num("0", 0) : null],
        "1 over means a minus exponent: " + pw(b, up) + " = " + f.v + ".", [
          [ex, "A log asks for an exponent"], ASK(b, f.v),
          [big + " = " + f.s, "Skip the 1 over: what power makes " + f.s + "?", calc([big, "" + f.s])],
          [pw(b, up) + " = " + f.v, "1 over means a minus exponent", { t: "flip", from: pw(b, up), stay: "1", move: k === 1 ? "" + b : big, out: k === 1 ? f.v : "1/" + big }],
          [up, ISEXP, loop(b, up, f.v, "log")]], { b: b, v: f.n });
    }
    if(n === 6313){
      const b = pick(["e", "e", 2, 3, 4, 5, 6, 7, 8, 9, 10]), z = coin(), bv = b === "e" ? Math.E : b, v = z ? 1 : b, ex = lg(b, v), ans = z ? 0 : 1, line = pw(b, ans) + " = " + v;
      return Q(n, 0, q, ex, cd("" + ans, ans), z ? [num("1", 1), num("" + b, bv), num("1/" + b, 1 / bv), num(M + "1", -1)] : [num("0", 0), num("" + b, bv), num(b === "e" ? "e²" : "" + b * b, bv * bv), num(M + "1", -1)],
        (z ? "Any base to the 0 is 1" : "Any base to the 1 is itself") + ": " + line + ".", [
          [ex, b === "e" ? "ln is just log with base e" : "A log asks for an exponent"], ASK(b, v),
          [line, z ? "Any base to the 0 is 1" : "Any base to the 1 is itself", calc([pw(b, ans), "" + v])],
          ["" + ans, ISEXP, loop(b, ans, v, "log")]], { b: b, v: z ? 1 : bv });
    }
    const [b, s, r, p] = pick(ROOTS), v = Math.pow(s, p), ex = lg(b, v), f = fr(p, r), rt = r === 2 ? "square root" : "cube root", one = pw(b, fr(1, r));
    const walk = [[ex, "A log asks for an exponent"], ASK(b, v), [one + " = " + s, "The " + rt + " of " + b + " is " + s, calc([Array(r).fill(s).join(" · "), "" + b], [one, "" + s])]];
    if(p > 1) walk.push([pw(b, f) + " = " + v, "Power on top, root on the bottom", { t: "fexp", base: "" + b, p: "" + p, r: "" + r, root: "" + s, ans: "" + v, neg: 0 }]);
    walk.push([f, ISEXP, loop(b, f, v, "log")]);
    return Q(n, 0, q, ex, cd(f, p / r), [num(fr(r, p), r / p), num(fr(v, b), v / b), num(fr(b, v), b / v), num(M + f, -p / r), num("" + b * v, b * v)],
      "A root is a fraction exponent: " + pw(b, f) + " = " + v + ".", walk, { b: b, v: v });
  }

  const UND = (b, x, rev) => ({ t: "undo", f: rev ? "" + b : lgn(b), g: rev ? lgn(b) : "" + b, x: x, out: x });   // rev: the power is outside
  function xlinv(n){
    if(n <= 6322){
      const b = pick(["e", "e", 2, 3, 4, 5, 6, 7, 10]), bn = b === "e" ? Math.E : b, k = ri(2, 9), kind = pick(["kx", "kx", "x+k", n === 6322 ? "k" : "kx"]);
      const X = kind === "kx" ? k + "x" : kind === "k" ? "" + k : "x + " + k, V = kind === "kx" ? k * X0 : kind === "k" ? k : X0 + k, ex = n === 6321 ? lgn(b) + " " + b + "<sup>" + X + "</sup>" : b + "<sup>" + lg(b, X) + "</sup>";
      const T = b === "e" ? null : kind === "kx" ? cd(b * k + "x", b * V) : kind === "k" ? cd("" + b * k, b * V) : cd(b + "x + " + b * k, b * V);
      const half = kind === "k" ? cd("" + b, bn) : cd("x", X0), other = n === 6321 ? cd(b + "<sup>" + X + "</sup>", Math.pow(bn, V)) : cd(lg(b, X), lnv(b, V));
      return Q(n, 0, "Simplify.", ex, cd(X, V), [T, half, other, kind === "k" ? cd("1", 1) : cd("" + k, k), b === "e" ? cd("1/" + (kind === "k" ? X : "(" + X + ")"), 1 / V) : null],
        "Same base " + b + ", so the log and the power undo each other.", [
          [ex, b === "e" ? "ln is just log with base e" : b === 10 ? "No small number means base 10" : "Look at the two bases"],
          ["log base = " + b + ", power base = " + b, "Same base: they undo each other", calc(["log base", "" + b], ["power base", "" + b])],
          [X, "They cancel. Keep what is left", UND(b, X, n === 6322)]], { b: b, k: k, kind: kind });
    }
    if(n === 6323){
      const f = pick(POS), b = f.b, k = f.p, ex = lgn(b) + " " + f.v + "<sup>x</sup>", R = cd(k + "x", k * X0);
      return Q(n, 0, "Simplify.", ex, R, [cd(f.v + "x", f.n * X0), cd(b + "x", b * X0), cd("x" + sup(k), Math.pow(X0, k)), cd("x + " + k, X0 + k), cd("x/" + k, X0 / k)],
        f.v + " = " + pw(b, k) + ", so the bases match and undo each other.", [
          [ex, "Make the bases match first"],
          [f.v + " = " + pw(b, k), "Write " + f.v + " with base " + b, calc([Array(k).fill(b).join(" · "), f.v], [pw(b, k), f.v])],
          [lgn(b) + " " + b + "<sup>" + k + "x</sup>", "Power on a power: multiply the exponents", calc(["(" + pw(b, k) + ")<sup>x</sup>", b + "<sup>" + k + "x</sup>"])],
          [R.s, "Same base: they undo each other", UND(b, k + "x")]], { b: b, v: f.n });
    }
    const b = pick(["e", "e", 2, 3, 4, 5, 6, 7, 8, 9, 10]), h = pick([0, 0, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]), ob = b === "e" ? 10 : "e";
    const sg = v => v ? (v < 0 ? " " + M + " " + -v : " + " + v) : "", ab = Math.abs(h), mv = (h > 0 ? M + " " : "+ ") + ab, mvC = h > 0 ? "Subtract " + ab + " from both sides" : "Add " + ab + " to both sides";
    const L = (B, k) => "y = " + lgn(B) + " " + (k ? "(x" + sg(k) + ")" : "x"), PWR = (B, e, k) => "y = " + B + "<sup>" + e + "</sup>" + sg(k), last = s => [s, "Write y first"];
    if(n === 6324){                                                     // y = b^x + h  →  y = log_b (x − h)
      const ex = PWR(b, "x", h), R = cd(L(b, -h)), y = b + "<sup>y</sup>", inn = "x" + sg(-h), fm = ["y", " = " + b, "<sup>x</sup>"], to = ["x", " = " + b, "<sup>y</sup>"]; if(h){ to.push(sg(h)); fm.push(sg(h)); }
      const walk = [[ex, "The inverse of a power is a log"], ["x = " + y + sg(h), "Swap x and y", { t: "swap", from: fm, to: to }]];
      if(h) walk.push([inn + " = " + y, mvC, { t: "both", l: "x", r: y + sg(h), op: mv, l2: inn, r2: y }]);
      walk.push([lg(b, inn) + " = y", "Log form: the base stays the base", loop(b, "y", inn, "log")], last(R.s));
      return Q(n, 0, "Find the inverse.", ex, R, h ? [cd(L(b, h)), cd(L(b, 0) + sg(-h)), cd(L(ob, -h)), cd(PWR(b, "x", -h))] : [cd(L(ob, 0)), cd("y = x" + sup(b)), cd("y = " + b + "<sup>" + M + "x</sup>"), b === "e" ? null : cd("y = " + b + "x")],
        "The inverse of a power is a log with the same base" + (h ? ". Undo the " + sg(h).trim() + " first." : "."), walk, { b: b, h: h });
    }
    const ex = L(b, h), R = cd(PWR(b, "x", -h)), inn = "y" + sg(h), pwx = b + "<sup>x</sup>", LN = lgn(b), fm = h ? ["y", " = " + LN + " (", "x", sg(h) + ")"] : ["y", " = " + LN + " ", "x"], to = fm.slice(); to[0] = "x"; to[2] = "y";
    const walk = [[ex, "The inverse of a log is a power"], ["x = " + lg(b, inn), "Swap x and y", { t: "swap", from: fm, to: to }], [pwx + " = " + inn, "Power form: the base stays the base", loop(b, "x", inn, "exp")]];
    if(h) walk.push([pwx + sg(-h) + " = y", mvC, { t: "both", l: pwx, r: inn, op: mv, l2: pwx + sg(-h), r2: "y" }]);
    walk.push(last(R.s));
    return Q(n, 0, "Find the inverse.", ex, R, h ? [cd(PWR(b, "x", h)), cd(PWR(b, "x" + sg(-h), 0)), cd(PWR(ob, "x", -h)), cd(L(b, -h))] : [cd(PWR(ob, "x", 0)), cd("y = x" + sup(b)), cd("y = " + b + "<sup>" + M + "x</sup>"), b === "e" ? null : cd("y = " + b + "x")],
      "The inverse of a log is a power with the same base" + (h ? ". Then undo the " + sg(h).trim() + "." : "."), walk, { b: b, h: h });
  }

  // ================= lightning makers =================
  const tf = (s, t, why) => ({ s: s, t: t, why: why });
  const LTg = [
    () => { const up = coin(), B = baseA(up), say = coin(); return tf(fn(B.a, B.s) + (say ? " grows" : " decays"), say === up, look(B.s, up) + "."); },
    () => { const up = coin(), B = up ? { s: "" + pick([2, 3, 1.5]), a: pick([0.2, 0.5, 0.7]) } : { s: "" + pick([0.2, 0.5, 0.7]), a: pick([20, 50, 90]) }, say = coin(); return tf(fn(B.a, B.s) + (say ? " shows growth" : " shows decay"), say === up, "Skip the front. " + look(B.s, up) + "."); },
    () => { const up = coin(), r = pick(PCTS), t = coin(), c = t ? r : up ? 100 + r : r === 50 ? 5 : 100 - r; return tf("Factor " + N(fac(r, up)) + " means " + c + "% " + (up ? "growth" : "decay"), t, "The distance from 1 is " + r + "%."); },
    () => { const r = pick(PCTS), t = coin(); return tf("Up " + r + "% means multiply by " + N(t ? 1 + r / 100 : r / 100), t, "Up: 1 + " + N(r / 100) + " = " + N(1 + r / 100) + "."); },
    () => { const r = pick(PCTS), t = r === 50 || coin(); return tf("Down " + r + "% means multiply by " + N(t ? 1 - r / 100 : r / 100), t, "Down: 1 " + M + " " + N(r / 100) + " = " + N(1 - r / 100) + "."); },
    () => { const a = ri(3, 40) * 10, b = pick([0.8, 0.9, 1.2, 1.5]), t = coin(); return tf(fn(a, b) + " starts at " + (t ? a : b), t, "The number in front is the start: " + a + "."); }];
  const LTm = [
    LTg[3], LTg[4], LTg[5],
    () => { const up = coin(), r = pick([10, 20, 30, 40]), a = ri(2, 9) * 100, t = coin(); return tf("Start " + a + ", " + (up ? "up " : "down ") + r + "%: " + fn(a, N(fac(r, t ? up : !up)), "t"), t, (up ? "Up: add to 1." : "Down: take away from 1.") + " The factor is " + N(fac(r, up)) + "."); },
    () => { const b = pick([2, 3]), a = ri(1, 9) * 10, t = coin(); return tf("Start " + a + ", " + (b === 2 ? "doubles" : "triples") + ": " + fn(a, t ? b : b + 1, "t"), t, (b === 2 ? "Doubles" : "Triples") + " means times " + b + "."); },
    () => { const a = pick([100, 200, 400]), up = coin(), t = coin(), y = a * Math.pow(up ? 1.5 : 0.5, 2), l = up ? a * 2 : a * 0.75; return tf("Start " + a + ", " + (up ? "up" : "down") + " 50% twice gives " + (t ? y : l), t, "Multiply by " + (up ? 1.5 : 0.5) + " two times: " + y + "."); }];
  const pr = () => { let m, k; do { m = ri(2, 6); k = ri(2, 6); } while(m * k === m + k); return [m, k]; };
  const LTs = [
    () => { const [m, k] = pr(), t = coin(); return tf(eT(1, m) + " · " + eT(1, k) + " = " + eT(1, t ? m + k : m * k), t, "Multiplying: add the exponents, " + m + " + " + k + " = " + (m + k) + "."); },
    () => { const k = ri(2, 4), m = k * ri(2, 3), t = m - k === m / k || coin(); return tf(eT(1, m) + "/" + eT(1, k) + " = " + eT(1, t ? m - k : m / k), t, "Dividing: subtract the exponents, " + m + " " + M + " " + k + " = " + (m - k) + "."); },
    () => { const [m, k] = pr(), t = coin(); return tf("(" + eT(1, m) + ")" + sup(k) + " = " + eT(1, t ? m * k : m + k), t, "Power on a power: multiply the exponents, " + m + " · " + k + " = " + m * k + "."); },
    () => { const A = ri(3, 6), m = ri(2, 5), t = coin(); return tf("(" + eT(A, m) + ")² = " + eT(t ? A * A : 2 * A, 2 * m), t, "The " + A + " is squared too: " + A * A + "."); },
    () => { const A = ri(2, 9), m = ri(2, 6), t = coin(); return tf(eT(A, M + m) + " = " + (t ? A + "/e" + sup(m) : "1/(" + eT(A, m) + ")"), t, "Only e has the minus exponent, so only e moves."); },
    () => { const t = coin(); return tf("e is about " + (t ? "2.718" : pick(["3.142", "1.718", "2.178"])), t, "e is a number, about 2.718."); }];
  const LTc = [
    () => { const up = coin(), say = coin(), r = pick([0.1, 0.2, 0.5, 2, 3]), a = pick([2, 5, 9, 0.5]); return tf("y = " + a + "e<sup>" + N(up ? r : -r) + "x</sup>" + (say ? " grows" : " decays"), say === up, up ? "No minus in the exponent: it grows." : "Minus in the exponent: it decays."); },
    () => { const a = ri(3, 9), r = pick([0.2, 0.4, 0.5]), t = coin(); return tf("y = " + a + "e<sup>" + r + "x</sup> starts at " + (t ? a : r), t, "The number in front is the start: " + a + "."); },
    () => { const r = ri(2, 9), t = coin(); return tf("In A = Pe<sup>rt</sup>, " + r + "% goes in as " + N(t ? r / 100 : r / 10), t, r + "% = " + N(r / 100) + "."); },
    () => { const r = ri(2, 6), k = ri(2, 5), P = ri(1, 9) * 100, t = coin(); return tf("$" + P + " at " + r + "% continuously, " + k + " years: " + P + "e<sup>" + N(r * k / (t ? 100 : 10)) + "</sup>", t, "The exponent is " + N(r / 100) + " · " + k + " = " + N(r * k / 100) + "."); },
    () => { const t = coin(); return tf("Compounded continuously means use base " + (t ? "e" : "10"), t, "Continuously means A = Pe<sup>rt</sup>."); },
    () => { const a = ri(2, 9), t = coin(); return tf(a + "e<sup>0</sup> = " + (t ? a : 0), t, "e<sup>0</sup> = 1, so only the front is left."); }];
  const LTf = [
    () => { const f = pick(POS), t = near(Math.pow(f.p, f.b), f.n) || coin(); return tf(lg(f.b, f.v) + " = " + f.p + " means " + (t ? pw(f.b, f.p) : pw(f.p, f.b)) + " = " + f.v, t, "The base stays the base: " + pw(f.b, f.p) + " = " + f.v + "."); },
    () => { const f = pick(POS), t = coin(); return tf(pw(f.b, f.p) + " = " + f.v + " means " + (t ? lg(f.b, f.v) + " = " + f.p : lg(f.b, f.p) + " = " + f.v), t, "The exponent IS the log: " + lg(f.b, f.v) + " = " + f.p + "."); },
    () => { const t = coin(); return tf("ln means log with base " + (t ? "e" : "10"), t, "ln is just log with base e."); },
    () => { const t = coin(), v = pick([20, 50, 70]); return tf("In log " + v + ", the base is " + (t ? "10" : pick(["1", "e", "" + v])), t, "No small number means base 10."); },
    () => { const b = ri(2, 9), v = pick([20, 30, 50]), t = coin(); return tf("In " + lg(b, v) + ", the base is " + (t ? b : v), t, "The small number is the base: " + b + "."); },
    () => { const p = ri(2, 6), t = coin(); return tf("ln x = " + p + " means " + (t ? pw("e", p) + " = x" : pw("e", "x") + " = " + p), t, "The log IS the exponent, so e" + sup(p) + " = x."); }];
  const LTv = [
    () => { const f = pick(POS), t = coin(); return tf(lg(f.b, f.v) + " = " + (t ? f.p : f.p + 1), t, f.b + " to what power is " + f.v + "? " + f.p + "."); },
    () => { const f = pick(POS.filter(f => f.n / f.b !== f.p)), t = coin(); return tf(lg(f.b, f.v) + " = " + (t ? f.p : f.n / f.b), t, "Ask for the power, do not divide: " + pw(f.b, f.p) + " = " + f.v + "."); },
    () => { const f = pick(NEGF), t = coin(); return tf(lg(f.b, f.v) + " = " + (t ? N(f.p) : -f.p), t, "1 over means a minus exponent."); },
    () => { const b = pick(["e", 2, 3, 5, 7, 10]), t = coin(); return tf(lg(b, 1) + " = " + (t ? 0 : 1), t, "Any base to the 0 is 1."); },
    () => { const b = pick(["e", 2, 3, 5, 7, 10]), t = coin(); return tf(lg(b, b) + " = " + (t ? 1 : 0), t, "Any base to the 1 is itself."); },
    () => { const [b, s, r] = pick(ROOTS.filter(o => o[3] === 1)), t = coin(); return tf(lg(b, s) + " = " + (t ? "1/" + r : r), t, s + " is the " + (r === 2 ? "square" : "cube") + " root of " + b + ", so the power is 1/" + r + "."); }];
  const LTi = [
    () => { const b = pick(["e", 2, 3, 5, 10]), k = ri(2, 9), t = coin(); return tf(lgn(b) + " " + b + "<sup>" + k + "x</sup> = " + (t ? k + "x" : "x"), t, "Same base: they undo each other. " + k + "x is left."); },
    () => { const b = pick(["e", 2, 3, 5, 10]), k = pick([4, 6, 7, 8, 9]), t = coin(); return tf(b + "<sup>" + lg(b, k) + "</sup> = " + (t ? k : b), t, "Same base: they undo each other. " + k + " is left."); },
    () => { const f = pick(POS), t = coin(); return tf(lgn(f.b) + " " + f.v + "<sup>x</sup> = " + (t ? f.p : f.v) + "x", t, f.v + " = " + pw(f.b, f.p) + ", so " + f.p + "x is left."); },
    () => { const b = ri(2, 9), t = coin(); return tf("The inverse of y = " + b + "<sup>x</sup> is y = " + (t ? lgn(b) + " x" : "x" + sup(b)), t, "The inverse of a power is a log with the same base."); },
    () => { const t = coin(); return tf("The inverse of y = ln x is y = " + (t ? "e" : "10") + "<sup>x</sup>", t, "ln has base e, so its inverse is a power of e."); },
    () => { const h = ri(1, 6), t = coin(); return tf("The inverse of y = e<sup>x</sup> + " + h + " is y = ln (x " + (t ? M : "+") + " " + h + ")", t, "Undo + " + h + " by subtracting " + h + "."); }];

  // ================= skills =================
  const chk = (q, o, why) => ({ q: q, o: o, a: 0, why: why });
  const DECS = [/^Write the percent as a decimal/, "Percent to decimal"], ABOVE = "Is the base above 1?", DIST = "How far from 1?", FRONT = "Read the front number";
  const FROM1 = [/^(Up: add|Down: take)/, "Go up or down from 1"], INP = "Plug in the numbers", CALCB = "Use the calculator", LOOK1 = [/^(Above 1|Between 0 and 1): it/, ABOVE];
  const U = { skills: [
    { key: "xgrow", sec: "H1", tag: "Growth or decay", hw: "6.1",
      rule: "Look at the <b>base only</b>: above 1 grows, between 0 and 1 decays. The percent is the <b>distance from 1</b>.",
      ex: "y = 50(1.2)<sup>x</sup><br>1.2 is above 1: 20% growth", gen: () => build(xgrow, [6101, 6102, 6103, 6104]),
      lessons: [
        { hw: "6.1 · Growth or decay", t: "Look at the base only", rule: "The base is the number with the exponent on it. <b>Above 1</b> grows. <b>Between 0 and 1</b> decays. Skip the front number.", prob: "y = 40(0.5)<sup>x</sup>",
          steps: [["y = 40(0.5)<sup>x</sup>", "Skip the 40. Look at the base only"], ["base = 0.5", "The base has the exponent on it"], ["0.5 is between 0 and 1", "Between 0 and 1: it decays"], ["40, 20, 10", "Check: each number is 0.5 times the last"]],
          chk: chk("Which one grows?", ["y = 0.5(3)<sup>x</sup>", "y = 3(0.5)<sup>x</sup>", "y = 90(0.9)<sup>x</sup>", "y = 8(1/4)<sup>x</sup>"], "Look at the base only: 3 is above 1.") },
        { hw: "6.1 · Percent", t: "The percent is the distance from 1", rule: "How far is the base from 1? That is the <b>percent</b>. 1.3 is 0.3 above 1: 30% growth. 0.9 is 0.1 below 1: 10% decay.", prob: "y = 200(0.85)<sup>t</sup>",
          steps: [["y = 200(0.85)<sup>t</sup>", "Look at the base only"], ["0.85 is between 0 and 1", "Between 0 and 1: it decays"], ["1 − 0.85 = 0.15", "The percent is the distance from 1"], ["0.15 = 15%", "Move the dot two places right"], ["15% decay", "Below 1, so decay"]],
          chk: chk("What does the factor 1.05 mean?", ["5% growth", "50% growth", "105% growth", "5% decay"], "1.05 − 1 = 0.05, and that is 5%.") }],
      lt: LTg,
      steps: [[/^The base has the exponent/, "Read the base"], LOOK1, [/^The base is the factor/, 1], [/^The percent is the distance/, DIST], [/^Move the dot/, "Make it a percent"], [/, so (growth|decay)$/, 1],
        DECS, FROM1, [/^Each time, multiply/, "Write the factor"], [/^List the four/, "List the bases"], [/^This function has/, 1]],
      wrong: { 6101: [FRONT, "Set it equal to 0"], 6102: ["Divide by the front number", "Read the exponent"], 6103: ["Divide 1 by the percent", "Multiply percent by 100"], 6104: ["Compare the front numbers", "Plug in x = 0"] } },
    { key: "xmodel", sec: "H1", tag: "Growth models", hw: "6.1",
      rule: "y = a(1 ± r)<sup>t</sup>. The <b>start</b> goes in front. The <b>factor</b> gets the exponent: up adds to 1, down takes away from 1.",
      ex: "Start 500, up 20% a week<br>y = 500(1.2)<sup>t</sup>", gen: () => build(xmodel, [6111, 6112, 6113, 6114]),
      lessons: [
        { hw: "6.1 · Write a model", t: "Start in front, factor gets the exponent", rule: "Two looks. The <b>start</b> goes in front. The percent makes the <b>factor</b>: up adds to 1, down takes away from 1.", prob: "A bike costs $300. Its value drops 10% each year.",
          steps: [["Start 300, down 10% each year", "Find the start and the percent"], ["10% = 0.1", "Write the percent as a decimal"], ["1 − 0.1 = 0.9", "Down: take it away from 1"], ["y = 300(0.9)<sup>t</sup>", "Start in front, factor gets the exponent"]],
          chk: chk("Start 60, up 30% each year. Which model?", ["y = 60(1.3)<sup>t</sup>", "y = 60(0.3)<sup>t</sup>", "y = 60(0.7)<sup>t</sup>", "y = 1.3(60)<sup>t</sup>"], "Up 30%: 1 + 0.3 = 1.3. The start goes in front.") },
        { hw: "6.1 · Use a model", t: "Multiply by the factor each time", rule: "The exponent says <b>how many times</b> to multiply by the factor.", prob: "$200 grows 50% each year. How much after 2 years?",
          steps: [["Start 200, up 50% each year, 2 years", "Find the start, the percent and the time"], ["1 + 0.5 = 1.5", "Up: add 50% to 1"], ["y = 200(1.5)²", "Start in front, time is the exponent"], ["200 · 1.5 · 1.5 = 450", "Multiply by the factor 2 times"], ["$450", "Write the answer with its unit"]],
          chk: chk("Start 100, down 50% each hour. What is left after 2 hours?", ["25", "0", "50", "225"], "100 · 0.5 · 0.5 = 25.") }],
      lt: LTm,
      steps: [DECS, FROM1, [/^Start in front, factor/, "Write the model"], [/^Start in front, time/, INP], [/^Multiply by the factor/, "Multiply by the factor"], [/^Write the answer with/, 1], [/^The number in front/, FRONT], LOOK1,
        [/^The percent is the distance/, DIST], [/^Put the start/, 1], [/^(The word tells|Cut in half)/, "Find the factor"]],
      wrong: { 6111: ["Multiply start by percent", "Set it equal to 0"], 6112: ["Multiply percent by time", "Divide by the time"], 6113: ["Plug in t = 1", "Set it equal to 0"], 6114: [FROM1[1], "Add 1 to the factor"] } },
    { key: "xesimp", sec: "H2", tag: "Simplify e powers", hw: "6.2",
      rule: "<b>e</b> works like any letter. Multiplying: <b>add</b> the exponents. Dividing: <b>subtract</b>. Power on a power: <b>multiply</b>.",
      ex: "2e³ · 5e<sup>4</sup><br>= 10e<sup>7</sup>", gen: () => build(xesimp, [6201, 6202, 6203, 6204]),
      lessons: [
        { hw: "6.2 · Simplify with e", t: "Treat e like a letter", rule: "e is a number, about 2.718, but it works like <b>any letter</b>. Multiplying: <b>add</b> the exponents. Dividing: <b>subtract</b>.", prob: "3e² · 4e<sup>5</sup>",
          steps: [["3e² · 4e<sup>5</sup>", "Treat e like any letter"], ["3 · 4 = 12", "Multiply the plain numbers"], ["2 + 5 = 7", "Multiplying: add the exponents"], ["12e<sup>7</sup>", "Put it back on e"]],
          chk: chk("Simplify 8e<sup>6</sup>/(2e²)", ["4e<sup>4</sup>", "4e³", "6e<sup>4</sup>", "4e<sup>8</sup>"], "8 ÷ 2 = 4 and 6 − 2 = 4.") },
        { hw: "6.2 · Powers and minus exponents", t: "The outside power hits everything", rule: "Power on a power: <b>multiply</b> the exponents, and the plain number gets the power too. A <b>minus exponent</b> moves e to the bottom.", prob: "(3e<sup>−4x</sup>)²",
          steps: [["(3e<sup>−4x</sup>)²", "The outside power hits everything inside"], ["3² = 9", "The plain number gets the power"], ["−4x · 2 = −8x", "Power on a power: multiply the exponents"], ["9e<sup>−8x</sup>", "Put it back on e"]],
          chk: chk("Write 7e<sup>−2</sup> with a positive exponent", ["7/e²", "1/(7e²)", "−7e²", "7e²"], "Only e has the minus exponent, so only e moves.") }],
      lt: LTs,
      steps: [[/^Multiply the plain/, "Multiply the numbers"], [/^Divide the plain/, "Divide the numbers"], [/^Multiplying: add/, "Add the exponents"], [/^Dividing: subtract/, "Subtract the exponents"], [/^The plain number gets/, "Power on the number"],
        [/^Power on a power/, "Multiply the exponents"], [/^Put it back/, "Put it back on e"], [/^Minus exponent: e/, "Move e to the bottom"], [/no minus, so it stays$/, "Keep the number on top"]],
      wrong: { 6201: ["Multiply the exponents", "Add the numbers"], 6202: ["Divide the exponents", "Subtract the numbers"], 6203: ["Add the exponents", "Multiply number by power"], 6204: ["Move the number down too", "Make the answer negative"] } },
    { key: "xecont", sec: "H2", tag: "Growth with e", hw: "6.2",
      rule: "Look at the <b>exponent's sign</b>: a minus decays, no minus grows. Compounded <b>continuously</b> means A = Pe<sup>rt</sup>.",
      ex: "y = 4e<sup>−0.3x</sup><br>minus: decay, starts at 4", gen: () => build(xecont, [6211, 6212, 6213, 6214]),
      lessons: [
        { hw: "6.2 · Growth or decay with e", t: "Look for a minus in the exponent", rule: "Two looks. <b>Minus in the exponent</b>: decays. No minus: grows. The number <b>in front</b> is the start.", prob: "y = 6e<sup>−0.5x</sup>",
          steps: [["y = 6e<sup>−0.5x</sup>", "Two looks: the exponent's sign, then the front"], ["exponent = −0.5x", "Minus in the exponent: it decays"], ["Starts at 6", "The number in front is the start"], ["Decay, starts at 6", "Put the two looks together"]],
          chk: chk("Which one grows?", ["y = 2e<sup>0.4x</sup>", "y = 9e<sup>−x</sup>", "y = 5e<sup>−0.1x</sup>", "y = 20e<sup>−3x</sup>"], "It is the only one with no minus in the exponent.") },
        { hw: "6.2 · Continuous interest", t: "Continuously means base e", rule: "See the word <b>continuously</b>? Use A = Pe<sup>rt</sup>. P is the start, r is the percent as a decimal, t is the time.", prob: "$300 earns 5% a year, compounded continuously, for 2 years",
          steps: [["P = 300, r = 5%, t = 2", "Continuously means A = Pe<sup>rt</sup>"], ["5% = 0.05", "Write the percent as a decimal"], ["A = 300e<sup>0.05 · 2</sup>", "Put in P, r and t"], ["A = 300e<sup>0.1</sup>", "Multiply the exponent first"], ["$331.55", "Type it in the calculator, round to cents"]],
          chk: chk("$100 at 6% continuously for 2 years", ["A = 100e<sup>0.06 · 2</sup>", "A = 100e<sup>6 · 2</sup>", "A = 100(1.06)²", "A = 2e<sup>0.06 · 100</sup>"], "6% = 0.06, the start is in front and the base is e.") }],
      lt: LTc,
      steps: [[/inus in the exponent: it/, "Minus in the exponent?"], [/^The number in front/, FRONT], [/^Put the two looks/, 1], [/^Continuously means use/, "Pick the formula"], DECS, [/^Put (in P|the time)/, INP], [/^Multiply the exponent first/, "Multiply the exponent"], [/^Type it in/, CALCB]],
      wrong: { 6211: ["Compare the front with 1", "Set it equal to 0"], 6212: ["Add the rate to 1", "Multiply start by time"], 6213: ["Add the rate to 1", "Multiply start by time"], 6214: ["Multiply front by time", "Add 1 to the exponent"] } },
    { key: "xlform", sec: "H3", tag: "Log and power form", hw: "6.3",
      rule: "The <b>base stays the base</b>. The <b>log IS the exponent</b>. <b>ln</b> is just log with base e.",
      ex: "log₂ 8 = 3<br>2³ = 8", gen: () => build(xlform, [6301, 6302, 6303]),
      lessons: [
        { hw: "6.3 · Log form", t: "The log IS the exponent", rule: "Two looks. The <b>small number is the base</b>, and it stays the base. What the log <b>equals</b> is the exponent.", prob: "log₂ 8 = 3",
          steps: [["log₂ 8 = 3", "Find the base, then the exponent"], ["base = 2", "The small number is the base. It stays"], ["exponent = 3", "The log IS the exponent"], ["2³ = 8", "Base to the exponent makes the inside"]],
          chk: chk("Rewrite log₇ 49 = 2 in power form", ["7² = 49", "2<sup>7</sup> = 49", "7<sup>49</sup> = 2", "49² = 7"], "Base 7 stays the base. The log, 2, is the exponent.") },
        { hw: "6.3 · ln and log", t: "The two hidden bases", rule: "<b>ln</b> is just log with base e. <b>log</b> with no small number has base 10.", prob: "ln x = 5",
          steps: [["ln x = 5", "Find the base, then the exponent"], ["base = e", "ln is just log with base e"], ["exponent = 5", "The log IS the exponent"], ["e<sup>5</sup> = x", "Base to the exponent makes the inside"]],
          chk: chk("Rewrite 10<sup>x</sup> = 7 in log form", ["log 7 = x", "ln 7 = x", "log x = 7", "log₇ x = 10"], "Base 10 means plain log. The exponent, x, is what it equals.") }],
      lt: LTf,
      steps: [[/^(The small number is|No small number means|ln is just|Base (e|10) means|The base stays)/, "Find the base"], [/IS the (exponent|log)$/, "Find the exponent"], [/^Base to the exponent/, "Write the power form"], [/^Log of the result/, "Write the log form"]],
      wrong: { 6301: ["Multiply base and log", "Swap base and exponent"], 6302: ["Multiply base and exponent", "Swap base and exponent"], 6303: ["Divide both sides by x", "Swap base and exponent"] } },
    { key: "xleval", sec: "H3", tag: "Evaluate logs", hw: "6.3",
      rule: "Read log₂ 8 as a question: <b>2 to what power is 8?</b> The answer is the exponent.",
      ex: "log₂ 8<br>2³ = 8, so the answer is 3", gen: () => build(xleval, [6311, 6312, 6313, 6314]),
      lessons: [
        { hw: "6.3 · Evaluate a log", t: "Ask: what power?", rule: "Read the log as a question: <b>base to what power is the inside?</b> The answer is that power.", prob: "log₃ 81",
          steps: [["log₃ 81", "A log asks for an exponent"], ["3 to what power is 81?", "Read the log as a question"], ["3 · 3 · 3 · 3 = 81", "Count the 3s you multiply"], ["4", "The log IS the exponent"]],
          chk: chk("Evaluate log₅ 25", ["2", "5", "125", "3"], "5 to what power is 25? 5² = 25.") },
        { hw: "6.3 · Special logs", t: "1 over, 1, and roots", rule: "Inside is <b>1 over</b> a power of the base: minus exponent. Inside is <b>1</b>: the answer is 0. Inside is a <b>root</b> of the base: fraction exponent.", prob: "log₂ (1/16)",
          steps: [["log₂ (1/16)", "A log asks for an exponent"], ["2 to what power is 1/16?", "Read the log as a question"], ["2<sup>4</sup> = 16", "Skip the 1 over: what power makes 16?"], ["2<sup>−4</sup> = 1/16", "1 over means a minus exponent"], ["−4", "The log IS the exponent"]],
          chk: chk("Evaluate log₄ 2", ["1/2", "2", "−2", "8"], "The square root of 4 is 2, and a square root is the power 1/2.") }],
      lt: LTv,
      steps: [[/^Read the log as/, "Ask: what power?"], [/^Count the/, "Count the multiplies"], [/^The log IS/, "Write the exponent"], [/^Skip the 1 over/, "Find the power without 1/"], [/^1 over means/, "1 over: minus exponent"], [/^Any base to the/, "Is it power 0 or 1?"], [/^The (square|cube) root/, "Take a root"], [/^Power on top/, "Then the power on top"]],
      wrong: { 6311: ["Divide by the base", "Multiply by the base"], 6312: ["Divide by the base", "Make the answer 1 over"], 6313: ["Divide by the base", "Subtract the base"], 6314: ["Divide by the base", "Multiply by the base"] } },
    { key: "xlinv", sec: "H3", tag: "Logs undo powers", hw: "6.3",
      rule: "A log and a power with the <b>same base undo each other</b>. So the inverse of a power is a log, and the inverse of a log is a power.",
      ex: "log₂ 2<sup>5x</sup> = 5x<br>e<sup>ln 7</sup> = 7", gen: () => build(xlinv, [6321, 6322, 6323, 6324, 6325]),
      lessons: [
        { hw: "6.3 · Logs undo powers", t: "Same base? They cancel", rule: "Look at the two bases. <b>Same base</b>: the log and the power undo each other. Keep what is left.", prob: "log₅ 5<sup>3x</sup>",
          steps: [["log₅ 5<sup>3x</sup>", "Look at the two bases"], ["log base = 5, power base = 5", "Same base: they undo each other"], ["3x", "They cancel. Keep what is left"]],
          chk: chk("Simplify e<sup>ln 4x</sup>", ["4x", "x", "4", "ln 4x"], "ln has base e, so ln and e undo each other.") },
        { hw: "6.3 · Inverse functions", t: "Swap, then change form", rule: "<b>Swap x and y</b>. Then change the form: a power becomes a log, a log becomes a power. The <b>base stays the base</b>.", prob: "y = ln (x + 2)",
          steps: [["y = ln (x + 2)", "The inverse of a log is a power"], ["x = ln (y + 2)", "Swap x and y"], ["e<sup>x</sup> = y + 2", "Power form: the base stays the base"], ["e<sup>x</sup> − 2 = y", "Subtract 2 from both sides"], ["y = e<sup>x</sup> − 2", "Write y first"]],
          chk: chk("Inverse of y = 3<sup>x</sup>", ["y = log₃ x", "y = x³", "y = log x", "y = 3<sup>−x</sup>"], "The inverse of a power is a log with the same base.") }],
      lt: LTi,
      steps: [[/^Same base/, "Same base?", [6321, 6322]], [/^They cancel/, "Cancel them"], [/^Write \d+ with base/, "Make the bases match"], [/^Power on a power/, "Multiply the exponents"], [/^Same base/, "Cancel them", [6323]], [/^Swap x and y/, "Swap x and y"],
        [/^Subtract \d+ from both/, "Subtract from both sides"], [/^Add \d+ to both/, "Add to both sides"], [/^Log form/, "Change to log form"], [/^Power form/, "Change to power form"], [/^Write y first/, 1]],
      wrong: { 6321: ["Multiply by the base", "Divide by the base"], 6322: ["Multiply by the base", "Divide by the base"], 6323: ["Divide by the base", "Add the exponents"], 6324: ["Put 1 over it", "Change to power form"], 6325: ["Put 1 over it", "Change to log form"] } }
  ] };
  if(typeof window !== "undefined") (window.RRFin = window.RRFin || { units: [] }).units.push(U);
  if(typeof module !== "undefined") module.exports = U;
})();
