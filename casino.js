/* Root Rush casino. Plain script: sets globalThis.RRCasino = {logic, mount}.
   Loads in Node (no document/window access at load time). See docs/economy-contract.md. */
(function () {
  "use strict";

  // ---------- tunables ----------
  var CHIPS = [10, 25, 50, 100];
  var MIN_BET = 10;
  var STACK_MAX = 9;           // most chips drawn in a pile
  var WIN_MID = 3;             // a win of this many times the bet pops up on the table...
  var WIN_BIG = 10;            // ...and from here on it is a big one. Smaller wins only light the result line
  var DEAL_STEP_MS = 230;      // stagger between dealt cards at the start of a hand
  var SLIDE_MS = 380;          // a card sliding from the shoe to its spot
  var FLIP_MS = 340;           // a card turning over (casino.css uses the same time)
  var DEALER_STEP_MS = 720;    // pause between dealer draws
  var REEL_STOP_MS = [1000, 1500, 2000];
  var WHEEL_SPIN_MS = 5200;    // wheel and ball, until the ball lies in its pocket
  var ROUL_SHOW_MS = 1900;     // how long the wheel stays up after the result before the table comes back
  var DICE_MS = 1150;          // the dice in the air and bouncing
  var ZOOM_MS = 400;           // floor <-> table zoom
  var SKIP_AFTER_MS = 350;     // a tap can skip the animation only after this long, so a double tap on Deal does not
  var REBET_GUARD_MS = 350;    // after a result, bets are ignored this long, so fast tapping never bets by accident
  var HILO_EDGE = 0.92;        // higher/lower: each guess is paid HILO_EDGE / P(win), so the house keeps 8%
  var HILO_MAX_MULT = 50;      // higher/lower: pot multiplier cap; reaching it cashes out by itself
  var BACC_BANKER_RETURN = 1.95; // baccarat: coins returned per coin on a winning Banker bet (0.95:1)
  var BACC_TIE_RETURN = 9;     // baccarat: coins returned per coin on a winning Tie bet (8:1)
  var BACC_STEP_MS = 620;      // pause between baccarat cards
  var VP_STEP_MS = 150;        // stagger between video poker cards
  var BALL_TRACK_R = 94, BALL_REST_R = 67; // ball distance from the middle: on the track, in a pocket (the wheel is 114 wide)
  // average share of a bet that comes back, in percent. Checked in casino.test.mjs.
  var RETURNS = { bj: 99.6, hl: 92, sl: 89, vp: 98.4, ro: 97.3, ba: 98.9, baP: 98.8, baT: 84.2, cr: 98.6 };

  // ---------- pure logic ----------
  var SUITS = ["♠", "♥", "♦", "♣"];

  function makeDeck(rng) {
    rng = rng || Math.random;
    var d = [], r, i;
    for (i = 0; i < 4; i++) for (r = 1; r <= 13; r++) d.push({ r: r, s: SUITS[i] });
    for (i = d.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = d[i]; d[i] = d[j]; d[j] = t;
    }
    return d;
  }

  function handValue(cards) {
    var total = 0, aces = 0;
    for (var i = 0; i < cards.length; i++) {
      var r = cards[i].r;
      if (r === 1) { aces++; total += 11; } else total += r >= 10 ? 10 : r;
    }
    while (total > 21 && aces > 0) { total -= 10; aces--; }
    return total;
  }
  function isBlackjack(cards) { return cards.length === 2 && handValue(cards) === 21; }
  function dealerShouldHit(cards) { return handValue(cards) < 17; }

  function settleBlackjack(player, dealer, bet) {
    var p = handValue(player), d = handValue(dealer);
    if (p > 21) return 0;
    var pb = isBlackjack(player), db = isBlackjack(dealer);
    if (pb && !db) return Math.floor(2.5 * bet);
    if (pb && db) return bet;
    if (db) return 0; // dealer blackjack beats any other hand, even a 3-card 21
    if (d > 21) return 2 * bet;
    if (p > d) return 2 * bet;
    if (p === d) return bet;
    return 0;
  }

  // Weights total 30. Three of a kind only. Exact return: see casino.test.mjs.
  var SLOT_SYMBOLS = [
    { sym: "🍒", weight: 12, pay3: 5 },
    { sym: "🍋", weight: 9, pay3: 10 },
    { sym: "🔔", weight: 6, pay3: 25 },
    { sym: "💎", weight: 3, pay3: 100 }
  ];
  function spinReels(rng) {
    rng = rng || Math.random;
    var total = 0, i;
    for (i = 0; i < SLOT_SYMBOLS.length; i++) total += SLOT_SYMBOLS[i].weight;
    var out = [];
    for (var k = 0; k < 3; k++) {
      var x = rng() * total, acc = 0, pick = SLOT_SYMBOLS[SLOT_SYMBOLS.length - 1].sym;
      for (i = 0; i < SLOT_SYMBOLS.length; i++) {
        acc += SLOT_SYMBOLS[i].weight;
        if (x < acc) { pick = SLOT_SYMBOLS[i].sym; break; }
      }
      out.push(pick);
    }
    return out;
  }
  function slotPayout(reels, bet) {
    if (!reels || reels.length !== 3 || reels[0] !== reels[1] || reels[1] !== reels[2]) return 0;
    for (var i = 0; i < SLOT_SYMBOLS.length; i++) {
      if (SLOT_SYMBOLS[i].sym === reels[0]) return Math.floor(SLOT_SYMBOLS[i].pay3 * bet);
    }
    return 0;
  }

  var ROULETTE_REDS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
  function rouletteColor(n) {
    if (n === 0) return "green";
    return ROULETTE_REDS.indexOf(n) >= 0 ? "red" : "black";
  }
  function roulettePayout(bet, n, amount) {
    if (!bet) return 0;
    switch (bet.type) {
      case "red": return n !== 0 && rouletteColor(n) === "red" ? 2 * amount : 0;
      case "black": return n !== 0 && rouletteColor(n) === "black" ? 2 * amount : 0;
      case "odd": return n !== 0 && n % 2 === 1 ? 2 * amount : 0;
      case "even": return n !== 0 && n % 2 === 0 ? 2 * amount : 0;
      case "number": return n === bet.value ? 36 * amount : 0;
    }
    return 0;
  }

  function rankOf(x) { return typeof x === "object" && x !== null ? x.r : x; }
  // Higher/lower. Every draw is an independent random card, so the odds are exact:
  // P(higher) = (13-a)/13, P(lower) = (a-1)/13, and the same rank loses.
  function hiloDraw(rng) {
    rng = rng || Math.random;
    return { r: 1 + Math.floor(rng() * 13), s: SUITS[Math.floor(rng() * 4)] };
  }
  // The pot multiplier a correct guess applies: HILO_EDGE / P(win). 0 means the guess is impossible.
  function hiloOdds(rank) {
    var a = rankOf(rank);
    return {
      higher: a < 13 ? HILO_EDGE * 13 / (13 - a) : 0,
      lower: a > 1 ? HILO_EDGE * 13 / (a - 1) : 0,
      same: HILO_EDGE * 13          // 1 in 13 chance, same house edge: ×11.96
    };
  }
  function hiloResult(cur, next, guess) {
    var a = rankOf(cur), b = rankOf(next);
    if (guess === "same") return a === b ? "win" : "lose";
    if (a === b) return "lose";
    if (guess === "higher") return b > a ? "win" : "lose";
    return b < a ? "win" : "lose";
  }

  // Video poker, Jacks or Better, 9/6 paytable. mult = coins returned per coin bet.
  var VP_PAYTABLE = [
    ["Royal Flush", 250], ["Straight Flush", 50], ["Four of a Kind", 25], ["Full House", 9], ["Flush", 6],
    ["Straight", 4], ["Three of a Kind", 3], ["Two Pair", 2], ["Jacks or Better", 1]
  ];
  function vpMult(name) {
    for (var i = 0; i < VP_PAYTABLE.length; i++) if (VP_PAYTABLE[i][0] === name) return VP_PAYTABLE[i][1];
    return 0;
  }
  function videoPokerRank(cards) {
    if (!cards || cards.length !== 5) return { name: "No win", mult: 0 };
    var cnt = {}, ranks = [], i, flush = true;
    for (i = 0; i < 5; i++) {
      cnt[cards[i].r] = (cnt[cards[i].r] || 0) + 1;
      ranks.push(cards[i].r);
      if (cards[i].s !== cards[0].s) flush = false;
    }
    ranks.sort(function (x, y) { return x - y; });
    var groups = Object.keys(cnt).map(function (k) { return cnt[k]; }).sort(function (x, y) { return y - x; });
    var wheel = ranks.join() === "1,10,11,12,13";
    var straight = groups.length === 5 && (ranks[4] - ranks[0] === 4 || wheel);
    var name = "No win";
    if (straight && flush && wheel) name = "Royal Flush";
    else if (straight && flush) name = "Straight Flush";
    else if (groups[0] === 4) name = "Four of a Kind";
    else if (groups[0] === 3 && groups[1] === 2) name = "Full House";
    else if (flush) name = "Flush";
    else if (straight) name = "Straight";
    else if (groups[0] === 3) name = "Three of a Kind";
    else if (groups[0] === 2 && groups[1] === 2) name = "Two Pair";
    else if (groups[0] === 2) {
      for (var k in cnt) if (cnt[k] === 2 && (+k === 1 || +k >= 11)) name = "Jacks or Better";
    }
    return { name: name, mult: vpMult(name) };
  }
  function videoPokerPayout(cards, bet) { return Math.floor(videoPokerRank(cards).mult * bet); }

  // Baccarat (punto banco). Cards are taken from the END of the deck array (like makeDeck().pop()).
  function baccaratValue(cards) {
    var t = 0;
    for (var i = 0; i < cards.length; i++) t += cards[i].r >= 10 ? 0 : cards[i].r;
    return t % 10;
  }
  // Banker's third-card rule. playerThird = baccarat value (0-9) of the player's third card, or null if the player stood.
  function baccaratBankerDraws(bTotal, playerThird) {
    if (bTotal >= 7) return false;
    if (playerThird === null) return bTotal <= 5;
    var p = playerThird;
    if (bTotal <= 2) return true;
    if (bTotal === 3) return p !== 8;
    if (bTotal === 4) return p >= 2 && p <= 7;
    if (bTotal === 5) return p >= 4 && p <= 7;
    return p === 6 || p === 7; // bTotal 6
  }
  function baccaratPlay(src) {
    var deck = Array.isArray(src) ? src : makeDeck(src);
    var p = [], b = [], deals = [];
    function give(hand, who) { var c = deck.pop(); hand.push(c); deals.push({ who: who, card: c }); }
    give(p, "p"); give(b, "b"); give(p, "p"); give(b, "b");
    var pt = baccaratValue(p), bt = baccaratValue(b), natural = pt >= 8 || bt >= 8;
    if (!natural) {
      var third = null;
      if (pt <= 5) { give(p, "p"); third = baccaratValue([p[2]]); }
      if (baccaratBankerDraws(bt, third)) give(b, "b");
    }
    pt = baccaratValue(p); bt = baccaratValue(b);
    return { player: p, banker: b, deals: deals, pTotal: pt, bTotal: bt, natural: natural, winner: pt > bt ? "player" : bt > pt ? "banker" : "tie" };
  }
  // Coins RETURNED (stake already taken). on and winner are "player" | "banker" | "tie".
  function baccaratPayout(on, winner, amount) {
    if (winner === "tie") return on === "tie" ? Math.floor(amount * BACC_TIE_RETURN) : (on === "player" || on === "banker" ? amount : 0);
    if (on !== winner) return 0;
    return on === "player" ? 2 * amount : Math.floor(amount * BACC_BANKER_RETURN + 1e-9);
  }

  // Craps, pass line only. state = {point: null | 4|5|6|8|9|10}. result: "win" | "lose" | "point" (point just set) | "roll" (keep rolling)
  function crapsStep(state, d1, d2) {
    var t = d1 + d2, pt = state && state.point ? state.point : null;
    if (!pt) {
      if (t === 7 || t === 11) return { result: "win", state: { point: null }, total: t };
      if (t === 2 || t === 3 || t === 12) return { result: "lose", state: { point: null }, total: t };
      return { result: "point", state: { point: t }, total: t };
    }
    if (t === pt) return { result: "win", state: { point: null }, total: t };
    if (t === 7) return { result: "lose", state: { point: null }, total: t };
    return { result: "roll", state: { point: pt }, total: t };
  }
  function crapsPayout(result, bet) { return result === "win" ? 2 * bet : 0; }

  // European wheel: real pocket order, clockwise from the zero. Pocket i is centred
  // (i + 0.5) * POCKET_DEG degrees clockwise from the top of the wheel.
  var WHEEL_ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  var POCKET_DEG = 360 / 37;
  function norm360(a) { return ((a % 360) + 360) % 360; }
  // Rotation (degrees, clockwise) of the wheel that puts pocket n under the pointer at the top.
  function wheelAngleFor(n) {
    var i = WHEEL_ORDER.indexOf(n);
    return i < 0 ? NaN : norm360(-(i + 0.5) * POCKET_DEG);
  }
  // Which number is under the pointer when the wheel is rotated by rot degrees.
  function pocketAt(rot) { return WHEEL_ORDER[Math.floor(norm360(-rot) / POCKET_DEG) % 37]; }
  function pt(r, a) { var t = a * Math.PI / 180; return (r * Math.sin(t)).toFixed(2) + " " + (-r * Math.cos(t)).toFixed(2); }
  function pocketFill(c) { return c === "red" ? "#b02a1c" : c === "black" ? "#121a17" : "#0d7a52"; }
  function wheelDefs() {
    return '<radialGradient id="czw-gold" cx="42%" cy="36%" r="72%"><stop offset="0" stop-color="#f4f6f5"/><stop offset=".5" stop-color="#b4beb9"/><stop offset="1" stop-color="#5b6963"/></radialGradient>' +
      '<radialGradient id="czw-cone" cx="38%" cy="34%" r="70%"><stop offset="0" stop-color="#3f7a66"/><stop offset=".45" stop-color="#17432f"/><stop offset="1" stop-color="#061a13"/></radialGradient>' +
      '<radialGradient id="czw-shade" cx="50%" cy="50%" r="50%"><stop offset=".65" stop-color="#000" stop-opacity=".5"/><stop offset=".84" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></radialGradient>' +
      '<linearGradient id="czw-chrome" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#93a09a"/><stop offset=".55" stop-color="#f4f6f5"/><stop offset="1" stop-color="#5b6963"/></linearGradient>';
  }
  // The turning part of the wheel (pockets, numbers, cone), in a -114..114 box.
  function wheelInner() {
    var s = "", i, r0 = 58, r1 = 89;
    for (i = 0; i < 37; i++) {
      var n = WHEEL_ORDER[i], c = rouletteColor(n), a0 = i * POCKET_DEG, a1 = (i + 1) * POCKET_DEG, mid = (i + 0.5) * POCKET_DEG;
      s += '<path class="cz-pk" data-n="' + n + '" data-c="' + c + '" data-ang="' + mid.toFixed(3) + '" fill="' + pocketFill(c) +
        '" stroke="#cfd7d3" stroke-width=".9" d="M' + pt(r0, a0) + " L" + pt(r1, a0) + " A" + r1 + " " + r1 + " 0 0 1 " + pt(r1, a1) +
        " L" + pt(r0, a1) + " A" + r0 + " " + r0 + " 0 0 0 " + pt(r0, a0) + ' Z"/>';
    }
    s += '<circle r="89" fill="url(#czw-shade)"/><circle r="89" fill="none" stroke="#e8ecea" stroke-width="1.4"/>';
    for (i = 0; i < 37; i++) {
      var m = (i + 0.5) * POCKET_DEG;
      s += '<text transform="rotate(' + m.toFixed(3) + ') translate(0 -82)" y="3" text-anchor="middle" font-size="9" font-weight="800" fill="#fff" font-family="inherit">' + WHEEL_ORDER[i] + "</text>";
    }
    s += '<circle r="58" fill="#0c2a20" stroke="#cfd7d3" stroke-width="1.5"/><circle r="50" fill="url(#czw-cone)"/><circle r="50" fill="none" stroke="#7d8c85" stroke-width=".8"/><circle r="24" fill="url(#czw-gold)" stroke="#33433c" stroke-width="1"/>';
    for (i = 0; i < 4; i++) s += '<rect x="-2" y="-46" width="4" height="30" rx="2" fill="url(#czw-chrome)" stroke="#33433c" stroke-width=".5" transform="rotate(' + (i * 90 + 45) + ')"/>';
    s += '<path d="M-3.4 -8H3.4L8 -3.4V3.4L3.4 8H-3.4L-8 3.4V-3.4Z" fill="#d85a30" stroke="#f4f6f5" stroke-width="1.4"/><path d="M-3.4 -8H3.4L8 -3.4L-8 3.4V-3.4Z" fill="#fff" fill-opacity=".25"/>';
    return s;
  }
  function wheelSvg() {
    return '<svg viewBox="-114 -114 228 228" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>' + wheelDefs() + "</defs>" + wheelInner() + "</svg>";
  }

  // One spin as a list of moments {u: 0..1 of the time, w: wheel angle, b: ball angle, r: ball distance from the middle}.
  // n is already decided; the ball runs on the track against the wheel, drops when it gets slow, hops over a few
  // pockets at random and comes to rest in n, turning with the wheel. w and b are clockwise degrees from the top.
  function ballPath(n, rot0, rng) {
    rng = rng || Math.random;
    var i = WHEEL_ORDER.indexOf(n), rest = (i + 0.5) * POCKET_DEG, W = 360 * (1.7 + rng() * 1.1), DROP = 0.6, LAND = 0.72;
    var hop = [3 + Math.floor(rng() * 4), 1 + Math.floor(rng() * 3), Math.floor(rng() * 3) - 1], at = [LAND, 0.82, 0.89, 0.94], high = [17, 9, 4], D = 360 * (6 + Math.floor(rng() * 2)) + rng() * 360;
    var left = [hop[0] + hop[1] + hop[2], hop[1] + hop[2], hop[2], 0].map(function (k) { return k * POCKET_DEG; }), out = [], N = 260, k, h;
    for (k = 0; k <= N; k++) {
      var u = k / N, w = rot0 + W * (1 - Math.pow(1 - u, 2)), off, r;
      if (u < LAND) {
        off = left[0] + D * Math.pow(1 - u / LAND, 1.55);
        var q = Math.max(0, (u - DROP) / (LAND - DROP));
        r = BALL_TRACK_R - (BALL_TRACK_R - BALL_REST_R) * q * q + (q > 0 ? 3 * Math.sin(q * Math.PI * 2) * (1 - q) : 0);
      } else {
        for (h = 0; h < 2 && u >= at[h + 1]; h++) { /* which hop */ }
        var x = Math.min(1, (u - at[h]) / (at[h + 1] - at[h]));
        off = left[h] + (left[h + 1] - left[h]) * x; r = BALL_REST_R + high[h] * 4 * x * (1 - x);
      }
      out.push({ u: u, w: w, b: w + rest + off, r: r });
    }
    return { frames: out, rot: out[N].w, arm: out[N].b, knocks: at };
  }

  // ---------- the High-Limit Salon bar (pretend drinks: they only change how the screen looks) ----------
  var DRINK_FADE_MS = 8 * 60 * 1000; // one serving wears off in this long (real time)
  var BUZZ_MAX = 8;                  // servings stop stacking here
  var DRINKS = [
    { id: "lager", name: "Imported Lager", icon: "🍺", serv: 1, price: 1000, tint: "#f5c542", note: "Ice cold, from Munich" , tone: "Warm glow", fx: { sw: 0.7, bl: 0.8, dv: 0.6, sy: 0.8, dk: 0.6, spd: 0.9, bub: 0 } },
    { id: "mojito", name: "Mint Mojito", icon: "🍹", serv: 1.5, price: 2500, tint: "#5be37d", note: "Fresh mint and white rum" , tone: "Breezy", fx: { sw: 1.1, bl: 0.6, dv: 0.7, sy: 1.25, dk: 0.4, spd: 1.3, bub: 0 } },
    { id: "wine", name: "Grand Cru Red", icon: "🍷", serv: 1.5, price: 4000, tint: "#c0213f", note: "A glass from a famous vineyard" , tone: "Heavy", fx: { sw: 0.8, bl: 1.2, dv: 0.9, sy: 1.45, dk: 1.5, spd: 0.7, bub: 0 } },
    { id: "martini", name: "Dry Martini", icon: "🍸", serv: 2, price: 6000, tint: "#9fd8ff", note: "Shaken, with an olive" , tone: "Seeing double", fx: { sw: 0.7, bl: 0.6, dv: 2.2, sy: 0.9, dk: 0.8, spd: 1, bub: 0 } },
    { id: "sake", name: "Junmai Daiginjo Sake", icon: "🍶", serv: 2, price: 8000, tint: "#f3eedc", note: "Polished rice, served chilled" , tone: "Dreamy", fx: { sw: 1.1, bl: 1.7, dv: 0.6, sy: 0.9, dk: 0.5, spd: 0.6, bub: 0 } },
    { id: "scotch", name: "18-Year Single Malt", icon: "🥃", serv: 2, price: 12000, tint: "#d98b2b", note: "Smoky, aged in oak" , tone: "Smoky", fx: { sw: 0.6, bl: 1.4, dv: 1, sy: 1, dk: 1.7, spd: 0.8, bub: 0 } },
    { id: "absinthe", name: "Green Fairy Absinthe", icon: "🧪", serv: 3, price: 18000, tint: "#7dff4a", note: "Strong. Everything turns green" , tone: "Trippy", fx: { sw: 2.1, bl: 0.9, dv: 1.3, sy: 1.35, dk: 0.8, spd: 2, bub: 0 } },
    { id: "tower", name: "Champagne Tower", icon: "🥂", serv: 4, price: 25000, tint: "#ffe08a", note: "A pyramid of glasses, poured from the top" , tone: "Bubbly", fx: { sw: 1.2, bl: 0.8, dv: 0.9, sy: 1.05, dk: 0.5, spd: 1.2, bub: 1 } },
    { id: "cognac", name: "Royal Reserve Cognac", icon: "🥃", serv: 3, price: 35000, tint: "#b5651d", note: "From a cellar older than the casino" , tone: "Royal haze", fx: { sw: 1.3, bl: 1.3, dv: 1.4, sy: 1.4, dk: 1.3, spd: 1, bub: 0 } },
    { id: "vintage", name: "1961 Vintage Champagne", icon: "🍾", serv: 5, price: 50000, tint: "#fff3b0", note: "One of the last bottles left" , tone: "Everything at once", fx: { sw: 2.1, bl: 1.7, dv: 2.2, sy: 1.45, dk: 1.7, spd: 2, bub: 1 } }
  ];
  // how many servings are still "in you" right now
  function buzzAt(st, now) {
    if (!st || !(+st.lvl > 0)) return 0;
    var left = +st.lvl - Math.max(0, now - (+st.t || 0)) / DRINK_FADE_MS;
    return left > 0 ? left : 0;
  }
  // a new drink stacks on top of what's left, up to BUZZ_MAX; its color tints the effect
  // the last drink sets the tone (its fx) and the color
  function drinkAdd(st, d, now) { return { lvl: Math.min(BUZZ_MAX, buzzAt(st, now) + d.serv), t: now, tint: d.tint, id: d.id }; }
  function buzzName(lvl) { return lvl < 0.3 ? "Sober" : lvl < 1.5 ? "Tipsy" : lvl < 3 ? "Buzzed" : lvl < 5 ? "Drunk" : "Wasted"; }
  function soberMinutes(lvl) { return Math.ceil(lvl * DRINK_FADE_MS / 60000); }

  var logic = {
    DRINKS: DRINKS, DRINK_FADE_MS: DRINK_FADE_MS, BUZZ_MAX: BUZZ_MAX, buzzAt: buzzAt, drinkAdd: drinkAdd, buzzName: buzzName, soberMinutes: soberMinutes,
    makeDeck: makeDeck, handValue: handValue, isBlackjack: isBlackjack,
    dealerShouldHit: dealerShouldHit, settleBlackjack: settleBlackjack,
    SLOT_SYMBOLS: SLOT_SYMBOLS, spinReels: spinReels, slotPayout: slotPayout,
    ROULETTE_REDS: ROULETTE_REDS, rouletteColor: rouletteColor, roulettePayout: roulettePayout,
    HILO_EDGE: HILO_EDGE, HILO_MAX_MULT: HILO_MAX_MULT, hiloOdds: hiloOdds, hiloDraw: hiloDraw, hiloResult: hiloResult,
    VP_PAYTABLE: VP_PAYTABLE, videoPokerRank: videoPokerRank, videoPokerPayout: videoPokerPayout,
    baccaratValue: baccaratValue, baccaratBankerDraws: baccaratBankerDraws, baccaratPlay: baccaratPlay, baccaratPayout: baccaratPayout,
    crapsStep: crapsStep, crapsPayout: crapsPayout,
    WHEEL_ORDER: WHEEL_ORDER, wheelAngleFor: wheelAngleFor, pocketAt: pocketAt, wheelSvg: wheelSvg, ballPath: ballPath, RETURNS: RETURNS
  };  // ---------- drawing kit: one shape everywhere, the emerald cut (a rectangle with its corners taken off) ----------
  function mix(hex, k) { // k > 0 toward white, k < 0 toward black
    var n = parseInt(hex.slice(1), 16), t = k > 0 ? 255 : 0, a = Math.abs(k), o = "#";
    [16, 8, 0].forEach(function (s) { var v = (n >> s) & 255; o += ("0" + Math.round(v + (t - v) * a).toString(16)).slice(-2); });
    return o;
  }
  function r2(n) { return Math.round(n * 100) / 100; }
  function octPts(w, h, c) { return [[-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c]]; }
  function poly(p) { return "M" + p.map(function (q) { return r2(q[0]) + " " + r2(q[1]); }).join("L") + "Z"; }
  var LIGHT = [0.42, 0.18, -0.1, -0.34, -0.5, -0.3, 0.02, 0.26]; // light from the top left, facet by facet
  // a cut stone centred on 0,0: half width w, half height h, corner c, facet depth d
  function stone(w, h, c, d, col, table) {
    var o = octPts(w, h, c), n = octPts(w - d, h - d, Math.max(0.5, c - d * 0.42)), s = "";
    for (var i = 0; i < 8; i++) { var j = (i + 1) % 8; s += '<path d="' + poly([o[i], o[j], n[j], n[i]]) + '" fill="' + mix(col, LIGHT[i]) + '"/>'; }
    return s + '<path d="' + poly(n) + '" fill="' + (table || col) + '"/>';
  }
  var PT = "#b9c3be", CORAL = "#d85a30";
  var SUIT_D = {
    "♥": "M0 -.35C-.5 -1-1.05 -.45-1.05 .02C-1.05 .5-.42 .78 0 1.2C.42 .78 1.05 .5 1.05 .02C1.05 -.45.5 -1 0 -.35Z",
    "♠": "M0 -1.2C.3 -.55 1.05 -.2 1.05 .38C1.05 .88.42 .98.13 .66L.36 1.2H-.36L-.13 .66C-.42 .98-1.05 .88-1.05 .38C-1.05 -.2-.3 -.55 0 -1.2Z",
    "♦": "M0 -1.25L.88 0L0 1.25L-.88 0Z",
    "♣": "M-.14 .62A.55 .55 0 1 1-.42 -.32A.56 .56 0 1 1.42 -.32A.55 .55 0 1 1.14 .62L.36 1.2H-.36Z"
  };
  var SUIT_NAME = { "♥": "hearts", "♠": "spades", "♦": "diamonds", "♣": "clubs" };
  function isRed(s) { return s === "♥" || s === "♦"; }
  function rankLabel(r) { return r === 1 ? "A" : r === 11 ? "J" : r === 12 ? "Q" : r === 13 ? "K" : String(r); }
  function cardName(c) { return ({ 1: "ace", 11: "jack", 12: "queen", 13: "king" }[c.r] || c.r) + " of " + SUIT_NAME[c.s]; }
  function suitAt(s, x, y, k, flip) { return '<path d="' + SUIT_D[s] + '" transform="translate(' + x + " " + y + ") scale(" + k + (flip ? " " + -k : "") + ')"/>'; }
  var PIP_X = { l: 21.5, c: 32, r: 42.5 };
  // pip places for 2..10: column and height, like a printed deck
  var PIP_AT = {
    2: ["c17", "c73"], 3: ["c17", "c45", "c73"], 4: ["l17", "r17", "l73", "r73"], 5: ["l17", "r17", "c45", "l73", "r73"],
    6: ["l17", "r17", "l45", "r45", "l73", "r73"], 7: ["l17", "r17", "c31", "l45", "r45", "l73", "r73"], 8: ["l17", "r17", "c31", "l45", "r45", "c59", "l73", "r73"],
    9: ["l17", "r17", "l35.7", "r35.7", "c45", "l54.3", "r54.3", "l73", "r73"], 10: ["l17", "r17", "c26.4", "l35.7", "r35.7", "l54.3", "r54.3", "c63.6", "l73", "r73"]
  };
  // half of a court figure (the other half is the same, turned round)
  function courtHalf(r, col) {
    var skin = "#f0d9bf", hair = r === 12 ? "#7a3b1c" : r === 13 ? "#5b5148" : "#33261d", gold = "#cfae68", d = mix(col, -0.35), l = mix(col, 0.35);
    var s = '<path d="M15 45L19 36L27 32.5H37L45 36L49 45Z" fill="' + col + '"/><path d="M15 45L19 36L27 32.5L25 45Z" fill="' + d + '"/><path d="M49 45L45 36L37 32.5L39 45Z" fill="' + l + '"/>' +
      '<path d="M27 32.5L32 40L37 32.5L35 45H29Z" fill="' + gold + '"/><path d="M27 32.5L32 40L32 45H29Z" fill="' + mix(gold, -0.25) + '"/>' +
      '<path d="M29.5 29H34.5V34L32 36.5L29.5 34Z" fill="' + mix(skin, -0.2) + '"/>';
    if (r === 12) s += '<path d="M23.5 21L27 16.5H37L40.5 21V34L37 32V22H27V32L23.5 34Z" fill="' + hair + '"/>';
    if (r === 11) s += '<path d="M25 21H39V29L37 30V22H27V30L25 29Z" fill="' + hair + '"/>';
    s += '<path d="M26.8 20.5L28.6 18H35.4L37.2 20.5V26.5L34.6 30.4H29.4L26.8 26.5Z" fill="' + skin + '"/><path d="M32 18H35.4L37.2 20.5V26.5L34.6 30.4H32L33 25Z" fill="' + mix(skin, -0.12) + '"/>' +
      '<path d="M28.6 23.2h2M33.4 23.2h2" stroke="#1b1512" stroke-width="1"/><path d="M30.6 27.6h2.8" stroke="#a4452f" stroke-width=".9"/>';
    if (r === 13) s += '<path d="M26.8 25L29 26.8H35L37.2 25V29L34 33.6H30L26.8 29Z" fill="' + hair + '"/><path d="M30.6 28.2h2.8" stroke="#d88a72" stroke-width=".9"/><path d="M25.5 19L24.5 11L28.5 14.5L32 9.5L35.5 14.5L39.5 11L38.5 19Z" fill="' + gold + '"/><path d="M32 9.5L35.5 14.5L39.5 11L38.5 19H32Z" fill="' + mix(gold, 0.3) + '"/><path d="M30.6 16.5L32 14.8L33.4 16.5L32 18.2Z" fill="' + col + '"/>';
    if (r === 12) s += '<path d="M26.5 18L26 12.5L29 15L32 11L35 15L38 12.5L37.5 18Z" fill="' + gold + '"/><path d="M32 11L35 15L38 12.5L37.5 18H32Z" fill="' + mix(gold, 0.3) + '"/>';
    if (r === 11) s += '<path d="M24 20L25.5 14H36L40 17V20Z" fill="' + col + '"/><path d="M36 14L40 17V20H33Z" fill="' + l + '"/><path d="M37 15L43 9.5L41 16Z" fill="' + gold + '"/>';
    return s;
  }
  function faceSvg(c) {
    var ink = isRed(c.s) ? "#b8321a" : "#14231d", r = c.r, m = "";
    var idx = '<text x="8.2" y="15" text-anchor="middle" font-size="' + (r === 10 ? 12.5 : 14) + '" font-weight="800"' + (r === 10 ? ' letter-spacing="-1.6"' : "") + ">" + rankLabel(r) + "</text>" + suitAt(c.s, 8.2, 23, 4.1);
    if (r === 1) m = '<path d="' + poly(octPts(17, 25, 7).map(function (p) { return [p[0] + 32, p[1] + 45]; })) + '" fill="none" stroke="' + ink + '" stroke-opacity=".28" stroke-width=".7"/>' + suitAt(c.s, 32, 45, 12);
    else if (r <= 10) m = PIP_AT[r].map(function (p) { var y = +p.slice(1); return suitAt(c.s, PIP_X[p[0]], y, r > 8 ? 5 : 5.6, y > 45); }).join("");
    else {
      var fr = poly([[20, 8], [44, 8], [49, 13], [49, 77], [44, 82], [20, 82], [15, 77], [15, 13]]), h = courtHalf(r, isRed(c.s) ? "#b8431f" : "#1f5a47");
      m = '<path d="' + fr + '" fill="' + (isRed(c.s) ? "#f7e6da" : "#e3ece6") + '"/><g>' + h + '</g><g transform="rotate(180 32 45)">' + h + '</g><path d="M15 45H49" stroke="#f8f6ef" stroke-width=".9"/><path d="' + fr + '" fill="none" stroke="' + ink + '" stroke-width=".8"/>' + suitAt(c.s, 20.5, 15.5, 2.9) + suitAt(c.s, 43.5, 74.5, 2.9, true);
    }
    return '<svg viewBox="0 0 64 90" aria-hidden="true"><g fill="' + ink + '">' + idx + '<g transform="rotate(180 32 45)">' + idx + "</g>" + m + "</g></svg>";
  }
  var BACK_SVG = (function () {
    var l = "", i;
    for (i = -9; i < 16; i++) l += "M" + i * 7 + " 0L" + (i * 7 + 45) + " 90M" + (i * 7 + 20) + " 0L" + (i * 7 - 25) + " 90";
    return '<svg viewBox="0 0 64 90" aria-hidden="true"><rect width="64" height="90" rx="5" fill="#eef1ef"/><path d="' + poly(octPts(28.5, 41.5, 7).map(function (p) { return [p[0] + 32, p[1] + 45]; })) + '" fill="#123a2e"/><svg x="4" y="4" width="56" height="82" viewBox="4 4 56 82"><path d="' + l + '" stroke="#c5cdc9" stroke-opacity=".3" stroke-width=".7" fill="none"/></svg>' +
      '<path d="' + poly(octPts(25.5, 38.5, 6).map(function (p) { return [p[0] + 32, p[1] + 45]; })) + '" fill="none" stroke="#c5cdc9" stroke-width=".9"/><g transform="translate(32 45)">' + stone(12, 17, 5, 2.2, PT) + stone(9.4, 14.4, 4, 3.6, CORAL, "#a83c18") + "</g></svg>";
  })();
  function cardNode(c, hole) {
    var d = document.createElement("div");
    d.className = "cz-c";
    d.innerHTML = '<div class="cz-ci"><div class="cz-cb">' + BACK_SVG + '</div><div class="cz-cf">' + (hole ? "" : faceSvg(c)) + "</div></div>";
    if (!hole) { d.setAttribute("role", "img"); d.setAttribute("aria-label", cardName(c)); }
    return d;
  }
  // ---- chips: eight-sided cut stones, one color per value ----
  var DEN = [[1000, "#dfe5e1"], [500, "#c7a45a"], [100, "#1b2a25"], [50, "#bf4a24"], [25, "#1c7852"], [10, "#3a6a82"], [5, "#7a8a83"], [1, "#a9b5af"]];
  function denCol(v) { for (var i = 0; i < DEN.length; i++) if (v >= DEN[i][0]) return DEN[i][1]; return DEN[DEN.length - 1][1]; }
  function chipTop(v, txt) {
    var col = denCol(v), o = octPts(19, 19, 11.1), s = '<path d="' + poly(octPts(19.6, 19.6, 11.5)) + '" fill="#06110d"/>' + stone(19, 19, 11.1, 5, col), i;
    for (i = 0; i < 8; i++) { // bright metal inlay in the middle of every side
      var a = o[i], b = o[(i + 1) % 8], m1 = [a[0] + (b[0] - a[0]) * 0.32, a[1] + (b[1] - a[1]) * 0.32], m2 = [a[0] + (b[0] - a[0]) * 0.68, a[1] + (b[1] - a[1]) * 0.68];
      s += '<path d="' + poly([m1, m2, [m2[0] * 0.78, m2[1] * 0.78], [m1[0] * 0.78, m1[1] * 0.78]]) + '" fill="' + mix("#e4e9e6", LIGHT[i] * 0.55) + '"/>';
    }
    return '<svg viewBox="-20 -20 40 40" aria-hidden="true">' + s + '<path d="' + poly(octPts(13, 13, 7.6)) + '" fill="' + mix(col, -0.12) + '" stroke="#dfe5e1" stroke-width="1"/>' + (txt === undefined ? "" : '<text y="4.3" text-anchor="middle" font-size="' + (String(txt).length > 2 ? 10.5 : 12.5) + '" font-weight="800" fill="' + (v >= 500 ? "#10201a" : "#fff") + '">' + txt + "</text>") + "</svg>";
  }
  // a pile seen from the player's side; biggest chips at the bottom
  function pileSvg(amount) {
    var out = [], a = amount, i;
    for (i = 0; i < DEN.length; i++) while (a >= DEN[i][0] && out.length < STACK_MAX) { out.push(DEN[i][1]); a -= DEN[i][0]; }
    var T = 5.2, H = 26 + out.length * T, s = "";
    out.forEach(function (col, j) {
      var y = H - 15 - j * T, o = octPts(20, 9, 8).map(function (p) { return [p[0] * (Math.abs(p[1]) === 9 ? 0.78 : 1), p[1]]; });
      var side = [o[2], o[3], o[4], o[5], o[6], o[7]];
      s += '<g transform="translate(22 ' + r2(y) + ')"><path d="' + poly(side.map(function (p, k) { return k < 1 ? p : [p[0], p[1] + (k < 5 ? T : 0)]; }).concat([[o[7][0], o[7][1]]])) + '" fill="' + mix(col, -0.42) + '"/>' +
        '<path d="' + poly([o[4], o[5], [o[5][0], o[5][1] + T], [o[4][0], o[4][1] + T]]) + '" fill="' + mix(col, -0.2) + '"/><path d="M-4 9V' + (9 + T) + "H4V9ZM-16 6L-18 4.5V" + (4.5 + T) + "L-16 " + (6 + T) + "ZM16 6L18 4.5V" + (4.5 + T) + "L16 " + (6 + T) + 'Z" fill="#e4e9e6"/>' +
        '<path d="' + poly(o) + '" fill="' + col + '" stroke="' + mix(col, 0.35) + '" stroke-width=".8"/>' + (j === out.length - 1 ? '<path d="' + poly(o.map(function (p) { return [p[0] * 0.62, p[1] * 0.62]; })) + '" fill="' + mix(col, 0.12) + '" stroke="#e4e9e6" stroke-width=".9"/>' : "") + "</g>";
    });
    return '<svg class="cz-pile" viewBox="0 0 44 ' + r2(H) + '" width="44" height="' + r2(H) + '" aria-hidden="true">' + s + "</svg>";
  }
  function spotHtml(amount, cls) { return amount > 0 ? '<div class="cz-st ' + (cls || "") + '">' + pileSvg(amount) + "<b>" + fmt(amount) + "</b></div>" : ""; }
  function fmt(n) { return Math.floor(n).toLocaleString("en-US"); }
  // ---- slot symbols, cut from the same stones. SYM_ID ties the drawing to the symbol the math uses. ----
  var SYM_ID = { "🍒": "ch", "🍋": "lm", "🔔": "bl", "💎": "gm" }, SYM_NAME = { "🍒": "cherries", "🍋": "lemon", "🔔": "bell", "💎": "stone" };
  function symDefs() {
    var f = function (pts, col, k) { return '<path d="' + poly(pts) + '" fill="' + mix(col, k) + '"/>'; };
    var lem = [[-25, 0], [-15, -13], [0, -18], [15, -13], [25, 0], [15, 13], [0, 18], [-15, 13]], lin = lem.map(function (p) { return [p[0] * 0.55, p[1] * 0.55]; }), ls = "", lk = [0.1, 0.45, 0.3, 0.02, -0.25, -0.35, -0.2, -0.05];
    lem.forEach(function (p, i) { var j = (i + 1) % 8; ls += f([p, lem[j], lin[j], lin[i]], "#e2b62e", lk[i]); });
    var bell = '<path d="M-5 -22H5V-17H-5Z" fill="#8a6a26"/>' + f([[-7, -18], [0, -18], [0, 12], [-20, 12], [-14, 4], [-12, -10]], "#d3a63c", 0.18) + f([[0, -18], [7, -18], [12, -10], [14, 4], [20, 12], [0, 12]], "#d3a63c", -0.18) + f([[-7, -18], [-2, -18], [-5, 4], [-12, 12], [-20, 12], [-14, 4], [-12, -10]], "#d3a63c", 0.45) + f([[-22, 12], [22, 12], [19, 17], [-19, 17]], "#d3a63c", -0.35) + f([[-5, 17], [5, 17], [2, 23], [-2, 23]], "#d3a63c", -0.5);
    return '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
      '<g id="czs-ch"><path d="M4 -22Q-8 -12 -11 1M4 -22Q12 -10 12 5" fill="none" stroke="#3f7a3a" stroke-width="3"/><path d="M4 -22L20 -25L24 -17L12 -14Z" fill="#4f9a48"/><path d="M4 -22L24 -17L12 -14Z" fill="#33702f"/><g transform="translate(-11 11)">' + stone(12, 12, 7, 4.5, "#b3202c", "#c93743") + '</g><g transform="translate(12 13)">' + stone(12, 12, 7, 4.5, "#b3202c", "#c93743") + "</g></g>" +
      '<g id="czs-lm">' + ls + '<path d="' + poly(lin) + '" fill="#f0cb52"/></g><g id="czs-bl">' + bell + "</g>" +
      '<g id="czs-gm">' + stone(27, 20, 9, 3.4, "#cfd7d3") + '<g>' + stone(22.4, 15.4, 7, 6.4, CORAL, "#c04a22") + '<path d="M-16 -9H8L-6 9H-16Z" fill="#fff" fill-opacity=".16"/></g></g></defs></svg>';
  }
  function symSvg(s) { return '<svg class="cz-sy" viewBox="-30 -28 60 56" aria-hidden="true"><use href="#czs-' + SYM_ID[s] + '"/></svg>'; }
  // ---- a playing surface: platinum bevel cut like a setting, dark gap, cloth with weave, light and a pinstripe ----
  var FELT = { bj: ["#1f8059", "#0a2f23"], hl: ["#1d6a6b", "#09282b"], ba: ["#1b7463", "#082b27"], cr: ["#23805a", "#0a2f23"], ro: ["#1c7550", "#082a1f"], sl: ["#8f3315", "#350e05"], vp: ["#24505f", "#0a1d26"] };
  function feltSvg(g, w, h) {
    var a = w / 2, b = h / 2, c = 30, f = FELT[g], id = "czf-" + g;
    return '<svg class="cz-felt" viewBox="' + -a + " " + -b + " " + w + " " + h + '" width="' + w + '" height="' + h + '" aria-hidden="true"><defs><radialGradient id="' + id + '" cx="50%" cy="34%" r="78%"><stop offset="0" stop-color="' + mix(f[0], 0.12) + '"/><stop offset=".45" stop-color="' + f[0] + '"/><stop offset="1" stop-color="' + f[1] + '"/></radialGradient>' +
      '<linearGradient id="' + id + 'l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>' +
      '<pattern id="' + id + 'w" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 3L3 0" stroke="#fff" stroke-opacity=".05" stroke-width=".7"/><path d="M0 0L3 3" stroke="#000" stroke-opacity=".11" stroke-width=".7"/></pattern></defs>' +
      stone(a, b, c, 5, "#9aa7a1", "#66746d") + stone(a - 5, b - 5, c - 2, 4, "#5c6b64", "#04100c") +
      '<path d="' + poly(octPts(a - 11, b - 11, c - 5)) + '" fill="url(#' + id + ')"/>' + (g === "sl" || g === "vp" ? "" : '<path d="' + poly(octPts(a - 11, b - 11, c - 5)) + '" fill="url(#' + id + 'w)"/>') + '<path d="' + poly(octPts(a - 11, b - 11, c - 5)) + '" fill="url(#' + id + 'l)"/>' +
      '<path d="' + poly(octPts(a - 16, b - 16, c - 7)) + '" fill="none" stroke="#dfe5e1" stroke-opacity=".4" stroke-width="1"/></svg>';
  }
  // the table edge drawn again on top, for the roulette wheel to slide under
  function railSvg(w, h) {
    var a = w / 2, b = h / 2, o = octPts(a, b, 30), n = octPts(a - 11, b - 11, 25), s = "", i, j;
    for (i = 0; i < 8; i++) { j = (i + 1) % 8; s += '<path d="' + poly([o[i], o[j], n[j], n[i]]) + '" fill="' + mix("#9aa7a1", LIGHT[i]) + '"/>'; }
    return '<svg class="cz-rail" viewBox="' + -a + " " + -b + " " + w + " " + h + '" aria-hidden="true">' + s + '<path d="' + poly(n) + '" fill="none" stroke="#04100c" stroke-width="2"/></svg>';
  }
  // champagne name plate (the casino's own touch)
  function sign(t) { return '<div class="cz-sign"><i></i><span>' + t + "</span><i></i></div>"; }
  var COIN_SVG = '<svg class="cz-coin-i" viewBox="-12 -12 24 24" aria-hidden="true">' + stone(11, 11, 6.4, 3, "#c5cdc9", "#22433a") + '<path d="M-2.2 -5H2.2V5H-2.2Z" fill="#dfe5e1"/></svg>';
  var ICO = {
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4L7 12L15 20" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5L19 19M19 5L5 19" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4L21 18H3Z" fill="currentColor"/></svg>', down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20L21 6H3Z" fill="currentColor"/></svg>',
    same: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7H20V10.5H4ZM4 13.5H20V17H4Z" fill="currentColor"/></svg>'
  };
  // ---- the Salon's glasses, drawn (id = the drink) ----
  function glass(d) {
    var t = d.tint, k = mix(t, -0.35), l = mix(t, 0.4), g = "#dfe9e4", S = ' stroke="' + g + '" stroke-width="1.3" stroke-linejoin="bevel"', a = "";
    if (d.id === "lager") a = '<path d="M11 13H29L27.5 39H12.5Z" fill="' + t + '"/><path d="M22 13H29L27.5 39H21Z" fill="' + k + '"/><path d="M10 9L14 6H26L30 9V14H10Z" fill="#fff"/><path d="M11 13H29L27.5 39H12.5Z" fill="none"' + S + '/><path d="M29 17H35V31L28.4 33" fill="none" stroke="' + g + '" stroke-width="2.4"/>';
    else if (d.id === "mojito") a = '<path d="M12 12H28L26.5 39H13.5Z" fill="' + t + '" fill-opacity=".6"/><path d="M14 18L20 15L23 21L17 24ZM18 27L24 25L25 32L19 33Z" fill="#f1fbf4" fill-opacity=".75"/><path d="M12 8H28L26.5 39H13.5Z" fill="none"' + S + '/><path d="M20 10L14 3L22 5L27 1L26 9Z" fill="#2f8a4a"/><path d="M24 11L30 2" stroke="' + CORAL + '" stroke-width="2"/>';
    else if (d.id === "wine") a = '<path d="M10.5 15H29.5L27 24L22 27H18L13 24Z" fill="' + t + '"/><path d="M21 15H29.5L27 24L22 27Z" fill="' + k + '"/><path d="M11 5H29L30 15L27 24L21.5 27.5V37H28V39H12V37H18.5V27.5L13 24L10 15Z" fill="none"' + S + "/>";
    else if (d.id === "martini") a = '<path d="M9 10H31L20 24Z" fill="' + t + '" fill-opacity=".75"/><path d="M20 10H31L20 24Z" fill="' + k + '" fill-opacity=".5"/><path d="M5 6H35L21 24V37H28V39H12V37H19V24Z" fill="none"' + S + '/><path d="M14 4L25 15" stroke="#caa86a" stroke-width="1.4"/><path d="M18 9L21.5 8L23 11L20.5 14L17.5 12.5Z" fill="#6f8f2a"/>';
    else if (d.id === "sake") a = '<path d="M16 4H24V11L28 17V36L25 39H15L12 36V17L16 11Z" fill="#e8e5da"/><path d="M21 4H24V11L28 17V36L25 39H20Z" fill="#bdb9aa"/><path d="M12 22H28V27H12Z" fill="' + CORAL + '"/><path d="M29 31H38L36.5 39H30.5Z" fill="#e8e5da"/><path d="M30 33H37" stroke="#9a9585"/>';
    else if (d.id === "scotch") a = '<path d="M9.6 22H30.4L29 37H11Z" fill="' + t + '"/><path d="M12 18L20 15L24 23L15 26ZM22 24L28 22L28 30L22 31Z" fill="#fff" fill-opacity=".6"/><path d="M8 11H32L29.5 39H10.5Z" fill="none"' + S + "/>";
    else if (d.id === "absinthe") a = '<path d="M13 16H27L25 26L21 29H19L15 26Z" fill="' + t + '"/><path d="M20 16H27L25 26L21 29H20Z" fill="' + k + '"/><path d="M10 6H30L27 16L25 26L21.5 29.5V37H28V39H12V37H18.5V29.5L15 26L13 16Z" fill="none"' + S + '/><path d="M6 6H34" stroke="' + g + '" stroke-width="2"/><path d="M17 1H23V5H17Z" fill="#fff"/>';
    else if (d.id === "tower") [[20, 2], [13, 14], [27, 14], [6, 26], [20, 26], [34, 26]].forEach(function (p) { a += '<path d="M' + (p[0] - 6) + " " + p[1] + "H" + (p[0] + 6) + "L" + (p[0] + 1) + " " + (p[1] + 7) + "V" + (p[1] + 11) + "H" + (p[0] - 1) + "V" + (p[1] + 7) + 'Z" fill="' + t + '" stroke="' + g + '" stroke-width=".9"/>'; });
    else if (d.id === "cognac") a = '<path d="M8 21H32L28 30L22 32H18L12 30Z" fill="' + t + '"/><path d="M20 21H32L28 30L22 32H20Z" fill="' + k + '"/><path d="M13 7H27L32 20L28 30L21.5 32.5V37H27V39H13V37H18.5V32.5L12 30L8 20Z" fill="none"' + S + "/>";
    else a = '<path d="M17 3H23V13L28 20V36L26 39H14L12 36V20L17 13Z" fill="#1d4a37"/><path d="M20 3H23V13L28 20V36L26 39H20Z" fill="#0f2c20"/><path d="M16 1H24V8H16Z" fill="#cfae68"/><path d="M12 23H28V33H12Z" fill="' + l + '"/><path d="M16 26H24M17 29H23" stroke="#5a4a1c"/>';
    return '<svg viewBox="0 0 40 41" aria-hidden="true">' + a + "</svg>";
  }


  var BOWL_SVG = '<svg viewBox="-114 -114 228 228" aria-hidden="true"><defs><linearGradient id="czr-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f6f5"/><stop offset=".35" stop-color="#8f9d96"/><stop offset=".55" stop-color="#e9edeb"/><stop offset="1" stop-color="#4c5a54"/></linearGradient><radialGradient id="czr-trk"><stop offset=".84" stop-color="#0a1f18"/><stop offset=".93" stop-color="#1d5140"/><stop offset="1" stop-color="#071510"/></radialGradient></defs>' +
    '<circle r="111" cy="4" fill="#000" fill-opacity=".4"/><circle r="110" fill="url(#czr-rim)"/><circle r="104.5" fill="#12352b"/><circle r="103" fill="url(#czr-trk)" stroke="#5b6963" stroke-width="1"/>' +
    [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) { return '<path transform="rotate(' + a + ') translate(0 -97)" d="M0 -4L2.6 0L0 4L-2.6 0Z" fill="#dfe5e1" stroke="#33433c" stroke-width=".6"/>'; }).join("") + "</svg>";
  var SPOT_NAMES = { bar: "The Salon bar", bj: "Blackjack", sl: "Slots", ro: "Roulette", hl: "Higher / Lower", ba: "Baccarat", vp: "Video Poker", cr: "Craps" };
  var LOBBY_H = 640;           // lobby drawing height (it is 360 wide)
  var FULL_TOP_SHARE = 0.6;   // of the extra height on a tall phone, this share goes above the scene (ceiling), the rest below (floor)
  var FULL_TOP_MIN = 44;       // ...and at least this much on a phone, so the big sign clears the Home button and the coins
  var HERO_Z = 0.27, HERO_X = 25;  // the two featured machines in the left view: distance and how far from the middle
  var AISLE_X = 64;              // the rows of machines further back along the sides
  var TITLE_SCALE = 0.82, TITLE_BACK = 0.78; // game title size (x the old neon size) and how dark the panel behind it is
  var SIDE_Z = 0.17, SIDE_X = 16, HL_SCALE = 0.58, BJ_SCALE = 0.75, SIDE_LABEL = 30; // straight ahead: blackjack and higher/lower side by side (distance, how far apart, table size, sign height)
  var ROUL_DROP = 34;       // the roulette table stands this much lower on the drawing, clear of the two tables behind it
  var STOOL_GAP = 93.3, ROPE_GAP = 268; // Salon: space between bar stools, and between the brass rope posts
  var LOOK = 1;               // which way you're looking: 0 left, 1 straight, 2 right, 3 the salon (kept while the app is open)
  // the back of the room (crowd, far machines) is blurred this much and covered by a haze this strong
  var DOF_FAR_BLUR = 3, DOF_HAZE = 0.45;
  var TURN_MS = 450;          // turning your head between the left / straight / right views
  var SWIPE_PX = 45;          // a sideways drag this long on the floor turns you

  // First-person casino floor in three views you turn between: look left (machine aisle),
  // straight (blackjack + higher/lower) and right (roulette, craps, baccarat).
  // Simple perspective: a world point (X, Y, z) lands at (VX + X / z, VY + Y / z); the floor is Y = EYE.
  // People only stand in the blurred back of the room; the games in focus are left clear.
  var SCENE_DIRS = ["l", "c", "r", "v"];
  var SCENE_NAMES = { l: "Slots · Video poker", c: "Blackjack · Higher/Lower", r: "Roulette · Craps · Baccarat", v: "High-Limit Salon" };
  // tall: drawing height that matches a tall phone; wide: drawing width that matches a wide screen (iPad landscape).
  // The games stay in the middle 360; extra width is more room on both sides (X0 .. X0 + WU).
  function sceneSvg(dir, can, tall, wide) {
    var s = [], i, k, BACK = [], H = LOBBY_H, TH = Math.max(LOBBY_H, tall || LOBBY_H), PAD = Math.max((wide || 0) > 400 ? 14 : FULL_TOP_MIN, Math.round((TH - LOBBY_H) * FULL_TOP_SHARE));
    var WU = Math.max(360, Math.round(wide || 360)), PX = (WU - 360) / 2, X0 = -PX, XR = 360 + PX, MW2 = WU / 360;
    var VX = 180, VY = 250, EYE = 40;
    function r1(n) { return Math.round(n * 10) / 10; }
    function sx(X, z) { return r1(VX + X / z); }
    function sy(Y, z) { return r1(VY + Y / z); }
    function spotOpen(id) {
      return '<g class="cz-spot2' + (can ? " can" : "") + '" data-a="open" data-v="' + id + '" role="button" tabindex="0" aria-label="' + SPOT_NAMES[id] + ", minimum bet " + MIN_BET + ' coins">';
    }
    function neon(cx, y, txt, col, size, delay) {
      return '<g class="cz-flk" style="animation-delay:' + delay + 's"><text x="' + cx + '" y="' + y + '" text-anchor="middle" font-size="' + size + '" font-weight="900" letter-spacing="1.2" fill="#fff" stroke="' + col + '" stroke-width="' + r1(size / 7) + '" paint-order="stroke" filter="url(#czl-neon)" font-family="inherit">' + txt + "</text></g>";
    }
    // Game titles: quiet and classy, like a real casino's table signs. Champagne serif capitals, wide letter
    // spacing, gold hairlines with small diamonds, a soft dark backing, and a short underline in the game's color. No glow.
    function plate(cx, y, txt, col, size) {
      var fs = r1(size * TITLE_SCALE), tw = txt.length * fs * 0.8, w = r1(tw + 56), h = r1(fs + 16), x0, top = r1(y - fs - 5);
      cx = r1(Math.max(w / 2 + 6, Math.min(354 - w / 2, cx))); x0 = r1(cx - w / 2);
      var lx1 = r1(cx - tw / 2 - 26), lx2 = r1(cx - tw / 2 - 8), rx1 = r1(cx + tw / 2 + 8), rx2 = r1(cx + tw / 2 + 26), ly = r1(y - fs * 0.36);
      function dia(x) { return '<path d="M' + x + " " + r1(ly - 2.2) + " L" + r1(x + 2.2) + " " + ly + " L" + x + " " + r1(ly + 2.2) + " L" + r1(x - 2.2) + " " + ly + 'Z" fill="#d9b86a"/>'; }
      return '<g class="cz-title2" transform="translate(0 0)"><path d="' + poly(octPts(w / 2, h / 2, 6).map(function (p) { return [p[0] + cx, p[1] + top + h / 2]; })) + '" fill="#04100c" fill-opacity="' + TITLE_BACK + '" stroke="#c5cdc9" stroke-opacity=".55" stroke-width=".8"/>' +
        '<line x1="' + lx1 + '" y1="' + ly + '" x2="' + lx2 + '" y2="' + ly + '" stroke="#d9b86a" stroke-width=".8"/><line x1="' + rx1 + '" y1="' + ly + '" x2="' + rx2 + '" y2="' + ly + '" stroke="#d9b86a" stroke-width=".8"/>' + dia(lx1) + dia(rx2) +
        '<text x="' + cx + '" y="' + y + '" text-anchor="middle" font-size="' + fs + '" font-weight="700" letter-spacing="' + r1(fs * 0.16) + '" fill="#f3e6c4" font-family="Cinzel, Georgia, \'Times New Roman\', serif">' + txt + "</text>" +
        '<rect x="' + r1(cx - 12) + '" y="' + r1(y + 4) + '" width="24" height="1.6" rx=".8" fill="' + col + '"/></g>';
    }
    // section heading in the same style, without the backing
    function heading(cy, txt, sub) {
      var fs = 20, tw = txt.length * fs * 0.8;
      return '<text x="180" y="' + cy + '" text-anchor="middle" font-size="' + fs + '" font-weight="700" letter-spacing="' + r1(fs * 0.2) + '" fill="#f3e6c4" font-family="Cinzel, Georgia, \'Times New Roman\', serif">' + txt + "</text>" +
        '<line x1="' + r1(180 - tw / 2 - 30) + '" y1="' + (cy - 7) + '" x2="' + r1(180 - tw / 2 - 8) + '" y2="' + (cy - 7) + '" stroke="#d9b86a" stroke-width=".8"/><line x1="' + r1(180 + tw / 2 + 8) + '" y1="' + (cy - 7) + '" x2="' + r1(180 + tw / 2 + 30) + '" y2="' + (cy - 7) + '" stroke="#d9b86a" stroke-width=".8"/>' +
        '<text x="180" y="' + (cy + 18) + '" text-anchor="middle" font-size="8.5" font-weight="600" letter-spacing="4" fill="#d9b86a" opacity=".85" font-family="Cinzel, Georgia, serif">' + sub + "</text>";
    }
    var PP = [["#2b6cb0", "#2a1a10", "#f1c7a0"], ["#c0392b", "#111", "#8d5a3b"], ["#1f8a5b", "#6b3f1f", "#e6b08a"], ["#7a4bc2", "#d9a441", "#f3d2b5"],
      ["#e07b24", "#3a2414", "#c58c62"], ["#d6d6d6", "#1d1d1d", "#6e432a"], ["#e0557e", "#7a2a12", "#f1c7a0"], ["#25303d", "#b9b9b9", "#e8b894"]];
    // a standing guest: body, head, hair (seen from the side/back, drawn soft in the blurred layer)
    function guest(x, y, i, sc) {
      var c = PP[i % PP.length];
      return '<g transform="translate(' + x + " " + y + ") scale(" + sc + ')"><path d="M-9 0 L-8 -26 Q0 -31 8 -26 L9 0 Z" fill="' + c[0] + '"/><rect x="-7" y="0" width="5" height="16" fill="#1b1b24"/><rect x="2" y="0" width="5" height="16" fill="#1b1b24"/>' +
        '<circle cy="-34" r="6.5" fill="' + c[2] + '"/><path d="M-6.5 -35 A6.5 6.5 0 0 1 6.5 -35 Q3 -39 -6.5 -35 Z" fill="' + c[1] + '"/></g>';
    }
    function chip(x, y, col, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + col + '" stroke="#fff" stroke-width="' + r1(r * 0.3) + '" stroke-dasharray="' + r1(r * 0.5) + " " + r1(r * 0.4) + '"/>'; }
    // a stack of chips: dark side under each, then a top with striped edge marks; a ring and a glint on the top one
    function stack(x, y, col, r, n) {
      var o = "", j, ry = r1(r * 0.42), ye = y;
      for (j = 0; j < n; j++) {
        ye = r1(y - j * r * 0.34);
        o += '<ellipse cx="' + x + '" cy="' + r1(ye + r * 0.17) + '" rx="' + r + '" ry="' + ry + '" fill="' + col + '" stroke="#000" stroke-opacity=".4" stroke-width="' + r1(r * 0.1) + '"/>' +
          '<ellipse cx="' + x + '" cy="' + ye + '" rx="' + r + '" ry="' + ry + '" fill="' + col + '" stroke="#f6f0e0" stroke-width="' + r1(r * 0.17) + '" stroke-dasharray="' + r1(r * 0.62) + " " + r1(r * 0.5) + '"/>';
      }
      return o + '<ellipse cx="' + x + '" cy="' + ye + '" rx="' + r1(r * 0.6) + '" ry="' + r1(ry * 0.6) + '" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="' + r1(r * 0.08) + '"/>' +
        '<ellipse cx="' + r1(x - r * 0.28) + '" cy="' + r1(ye - ry * 0.35) + '" rx="' + r1(r * 0.3) + '" ry="' + r1(ry * 0.22) + '" fill="#fff" fill-opacity=".4"/>';
    }
    function pip(kind, x, y, k, col) { return '<use href="#czl-s' + kind + '" transform="translate(' + x + " " + y + ") scale(" + k + ')" fill="' + col + '"/>'; }
    // a playing card: face-down has the lattice + gold medallion back, face-up has paper, an index and a suit pip
    function card(x, y, w, face, red, rot) {
      var h = r1(w * 1.4), t = rot ? ' transform="rotate(' + rot + " " + r1(x + w / 2) + " " + r1(y + h / 2) + ')"' : "";
      if (!face) return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r1(w * 0.12) + '" fill="url(#czl-back)" stroke="#f4efe2" stroke-width="' + r1(w * 0.06) + '"' + t + "/>";
      var col = red ? "#c0212f" : "#15151c", big = w >= 8, o = '<g' + t + '><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r1(w * 0.12) + '" fill="url(#czl-paper)" stroke="#a9a28e" stroke-width="' + r1(w * 0.035) + '"/>';
      if (big) o += '<text x="' + r1(x + w / 2) + '" y="' + r1(y + h * 0.64) + '" text-anchor="middle" font-size="' + r1(w * 0.56) + '" font-weight="900" fill="' + col + '" font-family="inherit">' + face + "</text>" +
        pip(red ? "h" : "s", r1(x + w * 0.2), r1(y + h * 0.2), r1(w * 0.07), col) + pip(red ? "h" : "s", r1(x + w * 0.8), r1(y + h * 0.82), r1(w * 0.07), col);
      else o += '<text x="' + r1(x + w * 0.27) + '" y="' + r1(y + h * 0.3) + '" text-anchor="middle" font-size="' + r1(w * (face.length > 1 ? 0.27 : 0.34)) + '" font-weight="900" fill="' + col + '" font-family="inherit">' + face + "</text>" + pip(red ? "h" : "s", r1(x + w * 0.5), r1(y + h * 0.68), r1(w * 0.22), col);
      return o + "</g>";
    }
    // soft contact shadow and a pool of ceiling light on the floor
    function shade(cx, cy, rx, ry) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="url(#czl-shd)"/>'; }
    function lightPool(cx, cy, rx, ry, op) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="url(#czl-glow)" opacity="' + (op || 0.3) + '"/>'; }
    // a padded stool seen from the front: shadow, chrome pole, foot ring, cushion with piping and a glint
    function stoolSvg(x, y, rx, h, col) {
      var ry = r1(rx * 0.36), cy = r1(y - h);
      return shade(x, y, r1(rx * 1.15), r1(ry * 1.1)) +
        '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r1(rx * 0.62) + '" ry="' + r1(ry * 0.6) + '" fill="url(#czl-chrome)"/>' +
        '<rect x="' + r1(x - rx * 0.13) + '" y="' + cy + '" width="' + r1(rx * 0.26) + '" height="' + h + '" fill="url(#czl-chrome)"/>' +
        '<ellipse cx="' + x + '" cy="' + r1(cy + ry * 0.7) + '" rx="' + rx + '" ry="' + ry + '" fill="' + (col || "#4a1a0a") + '"/>' +
        '<ellipse cx="' + x + '" cy="' + r1(cy) + '" rx="' + rx + '" ry="' + ry + '" fill="url(#czl-seat)" stroke="#e8c05a" stroke-width="' + r1(rx * 0.07) + '"/>' +
        '<ellipse cx="' + r1(x - rx * 0.3) + '" cy="' + r1(cy - ry * 0.25) + '" rx="' + r1(rx * 0.42) + '" ry="' + r1(ry * 0.3) + '" fill="#fff" fill-opacity=".25"/>';
    }
    s.push('<svg class="cz-roomsvg" viewBox="' + X0 + " " + (-PAD) + " " + WU + " " + TH + '" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Casino floor, looking ' + (dir === "l" ? "left" : dir === "r" ? "right" : "straight ahead") + '">');
    s.push("<defs>",
      '<radialGradient id="czl-vig" cx="50%" cy="45%" r="75%"><stop offset="60%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".55"/></radialGradient>',
      '<linearGradient id="czl-ceil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#030a07"/><stop offset=".6" stop-color="#0a2219"/><stop offset="1" stop-color="#1b5442"/></linearGradient>',
      '<linearGradient id="czl-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a2219"/><stop offset=".3" stop-color="#164636"/><stop offset=".62" stop-color="#123a2d"/><stop offset="1" stop-color="#071812"/></linearGradient>',
      '<linearGradient id="czl-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>',
      '<linearGradient id="czl-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c2f24" stop-opacity="0"/><stop offset=".55" stop-color="#0c2f24" stop-opacity="' + DOF_HAZE + '"/><stop offset="1" stop-color="#0c2f24" stop-opacity="0"/></linearGradient>',
      '<radialGradient id="czl-felt" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#2a9a6c"/><stop offset="1" stop-color="#0c4431"/></radialGradient>',
      '<radialGradient id="czl-felt2" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#2a8d8c"/><stop offset="1" stop-color="#0a3a3e"/></radialGradient>',
      '<radialGradient id="czl-glow"><stop offset="0" stop-color="#ffe9c0" stop-opacity=".85"/><stop offset="1" stop-color="#ffe9c0" stop-opacity="0"/></radialGradient>',
      '<linearGradient id="czl-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f9e08e"/><stop offset="1" stop-color="#b98a24"/></linearGradient>',
      '<filter id="czl-neon" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>',
      '<filter id="czl-dof2" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="' + DOF_FAR_BLUR + '"/></filter>',
      // ---- floor-object detail: shared gradients, patterns and suit shapes (defined once, reused by id) ----
      '<radialGradient id="czl-shd"><stop offset="0" stop-color="#000" stop-opacity=".62"/><stop offset=".6" stop-color="#000" stop-opacity=".28"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>',
      '<linearGradient id="czl-tbody" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#120702"/><stop offset=".3" stop-color="#4e2c14"/><stop offset=".5" stop-color="#63391c"/><stop offset=".75" stop-color="#2d1609"/><stop offset="1" stop-color="#0f0602"/></linearGradient>',
      '<linearGradient id="czl-rail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a3f21"/><stop offset=".45" stop-color="#b57a46"/><stop offset=".6" stop-color="#6a3b1d"/><stop offset="1" stop-color="#2a1409"/></linearGradient>',
      '<radialGradient id="czl-fvig" cx="50%" cy="38%" r="72%"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>',
      '<radialGradient id="czl-fsheen" cx="42%" cy="18%" r="62%"><stop offset="0" stop-color="#fff6c8" stop-opacity=".3"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></radialGradient>',
      '<pattern id="czl-weave" width=".6" height=".6" patternUnits="userSpaceOnUse"><circle cx=".15" cy=".15" r=".1" fill="#fff" fill-opacity=".09"/><circle cx=".45" cy=".45" r=".1" fill="#000" fill-opacity=".13"/></pattern>',
      '<linearGradient id="czl-chrome" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a4a58"/><stop offset=".3" stop-color="#f6f6fc"/><stop offset=".6" stop-color="#9a9aaa"/><stop offset="1" stop-color="#3a3a46"/></linearGradient>',
      '<linearGradient id="czl-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6f8f7"/><stop offset=".45" stop-color="#94a29b"/><stop offset=".6" stop-color="#e2e8e5"/><stop offset="1" stop-color="#4c5a54"/></linearGradient>',
      '<linearGradient id="czl-side" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset=".22" stop-color="#000" stop-opacity="0"/><stop offset=".42" stop-color="#fff" stop-opacity=".12"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>',
      '<linearGradient id="czl-marq" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8431f"/><stop offset=".5" stop-color="#f3dca4"/><stop offset="1" stop-color="#b8431f"/></linearGradient>',
      '<linearGradient id="czl-reel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a8272"/><stop offset=".22" stop-color="#fff"/><stop offset=".78" stop-color="#fff"/><stop offset="1" stop-color="#8a8272"/></linearGradient>',
      '<linearGradient id="czl-paper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#ece4cf"/></linearGradient>',
      '<radialGradient id="czl-seat" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#d2683f"/><stop offset="1" stop-color="#5e200c"/></radialGradient>',
      '<radialGradient id="czl-scr" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#1f5a5c"/><stop offset="1" stop-color="#04120f"/></radialGradient>',
      '<linearGradient id="czl-led" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffd27a" stop-opacity="0"/><stop offset=".15" stop-color="#ffe9b0"/><stop offset=".85" stop-color="#ffe9b0"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></linearGradient>',
      '<linearGradient id="czl-ledc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc766" stop-opacity=".5"/><stop offset="1" stop-color="#ffc766" stop-opacity="0"/></linearGradient>',
      '<linearGradient id="czl-bglass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".25" stop-color="#fff" stop-opacity=".1"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>',
      '<radialGradient id="czl-wbowl" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#8a5a32"/><stop offset="1" stop-color="#2e170a"/></radialGradient>',
      '<pattern id="czl-back" width="1" height="1" patternContentUnits="objectBoundingBox"><rect width="1" height="1" fill="#123a2e"/><path d="M.1 .08 L.9 .92 M.9 .08 L.1 .92 M.5 .08 L.9 .5 L.5 .92 L.1 .5Z" fill="none" stroke="#c5cdc9" stroke-opacity=".35" stroke-width=".035"/><rect x=".08" y=".06" width=".84" height=".88" fill="none" stroke="#c5cdc9" stroke-width=".04"/><path d="M.4 .34H.6L.7 .42V.58L.6 .66H.4L.3 .58V.42Z" fill="#d85a30" stroke="#e8ecea" stroke-width=".04"/></pattern>',
      '<path id="czl-sh" d="M0 -.35 C-.5 -1 -1 -.4 -1 .05 C-1 .55 -.4 .85 0 1.2 C.4 .85 1 .55 1 .05 C1 -.4 .5 -1 0 -.35Z"/>',
      '<path id="czl-ss" d="M0 -1.2 C.3 -.5 1 -.2 1 .4 C1 .9 .4 1 .1 .7 L.3 1.2 L-.3 1.2 L-.1 .7 C-.4 1 -1 .9 -1 .4 C-1 -.2 -.3 -.5 0 -1.2Z"/>',
      '<g id="czl-y-ch"><path d="M0 -2.2 Q1.2 -3 2.2 -2 M0 -2.2 L-1.2 1.2" fill="none" stroke="#2a7a2a" stroke-width=".5"/><circle cx="-1.3" cy="1.5" r="1.3" fill="#e01b3c"/><circle cx="1.4" cy=".8" r="1.3" fill="#e01b3c"/></g>',
      '<g id="czl-y-lm"><ellipse rx="2.4" ry="1.7" fill="#ffe14a" stroke="#c9a000" stroke-width=".3"/><path d="M-2.4 0 L-3.2 -.4 M2.4 0 L3.2 -.4" stroke="#c9a000" stroke-width=".4"/></g>',
      '<g id="czl-y-bl"><path d="M-2.2 1.9 Q-2.2 -2 0 -2.2 Q2.2 -2 2.2 1.9 Z" fill="#ffc21a" stroke="#9a6a00" stroke-width=".3"/><circle cy="2.4" r=".8" fill="#9a6a00"/></g>',
      '<g id="czl-y-gm"><path d="M-2.2 -.6 L-1.1 -2.2 L1.1 -2.2 L2.2 -.6 L0 2.4 Z" fill="#4fe3ff" stroke="#fff" stroke-width=".3"/><path d="M-2.2 -.6 H2.2 M-1.1 -2.2 L0 2.4 L1.1 -2.2" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width=".2"/></g>',
      '<pattern id="czl-weave2" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 1H3" stroke="#000" stroke-opacity=".22" stroke-width=".8"/></pattern>',
      wheelDefs(), "</defs>");

    // ---- room shell: a coffered ceiling with lamps, and a carpet of cut tiles, both in true perspective ----
    s.push('<rect x="' + X0 + '" y="' + (-PAD) + '" width="' + WU + '" height="' + (VY + PAD) + '" fill="url(#czl-ceil)"/><rect x="' + X0 + '" y="' + VY + '" width="' + WU + '" height="' + (TH - PAD - VY) + '" fill="url(#czl-floor)"/>');
    var CZ = [0.17, 0.21, 0.265, 0.34, 0.45, 0.62, 0.9, 1.4], CEIL = -62, dark = "", hi = "", face2 = "", lamps = "";
    function quad(X1, X2, Y, za, zb) { return "M" + sx(X1, za) + " " + sy(Y, za) + "L" + sx(X2, za) + " " + sy(Y, za) + "L" + sx(X2, zb) + " " + sy(Y, zb) + "L" + sx(X1, zb) + " " + sy(Y, zb) + "Z"; }
    for (k = 0; k < CZ.length - 1; k++) {
      var za = CZ[k], zb = CZ[k + 1], zi = zb - za, reach = Math.ceil((180 + PX) * zb / 44) + 1;
      if (sy(CEIL, zb) < -PAD) continue;
      for (i = -Math.min(reach, 16); i <= Math.min(reach, 16); i++) {
        var Xa = i * 44 - 22;
        if (sx(Xa, zb) > XR + 40 || sx(Xa + 44, zb) < X0 - 40) continue;
        dark += quad(Xa + 4, Xa + 40, CEIL, za + zi * 0.1, zb - zi * 0.1); face2 += quad(Xa + 9, Xa + 35, CEIL, za + zi * 0.24, zb - zi * 0.24);
        hi += "M" + sx(Xa + 4, zb - zi * 0.1) + " " + sy(CEIL, zb - zi * 0.1) + "L" + sx(Xa + 40, zb - zi * 0.1) + " " + sy(CEIL, zb - zi * 0.1);
        if ((i + k) % 2 === 0) { var zm = (za + zb) / 2, lx = sx(Xa + 22, zm), ly = sy(CEIL, zm), lr = r1(2.3 / zm); lamps += '<ellipse cx="' + lx + '" cy="' + ly + '" rx="' + r1(lr * 3.4) + '" ry="' + r1(lr * 1.8) + '" fill="url(#czl-glow)" opacity=".5"/><g transform="translate(' + lx + " " + ly + ") scale(1 .5)" + '"><path d="' + poly(octPts(lr, lr, lr * 0.55)) + '" fill="#fff6e2" stroke="#8f9d96" stroke-width="' + r1(lr * 0.25) + '"/></g>'; }
      }
    }
    s.push('<path d="' + dark + '" fill="#020806" fill-opacity=".6"/><path d="' + face2 + '" fill="#1d5a47" fill-opacity=".45"/><path d="' + hi + '" stroke="#dfe5e1" stroke-opacity=".22" stroke-width=".8"/>', lamps);
    var FZ = [0.07, 0.083, 0.099, 0.119, 0.145, 0.18, 0.23, 0.3, 0.41, 0.6, 1], t1 = "", t2 = "", tl = "";
    for (k = 0; k < FZ.length - 1; k++) for (i = -14; i <= 14; i++) {
      var fa = FZ[k], fb = FZ[k + 1], fx1 = i * 11 - 5.5, e = (fb - fa) * 0.24;
      if (sx(fx1, fb) > XR + 30 || sx(fx1 + 11, fb) < X0 - 30 || sy(EYE, fb) > TH - PAD) continue;
      var q = "M" + [[fx1 + 2.4, fa], [fx1 + 8.6, fa], [fx1 + 11, fa + e], [fx1 + 11, fb - e], [fx1 + 8.6, fb], [fx1 + 2.4, fb], [fx1, fb - e], [fx1, fa + e]].map(function (p) { return sx(p[0], p[1]) + " " + sy(EYE, p[1]); }).join("L") + "Z";
      if ((i + k) % 2) t1 += q; else t2 += q; if (k < 7) tl += q;
    }
    s.push('<path d="' + t1 + '" fill="#2a7a60" fill-opacity=".16"/><path d="' + t2 + '" fill="#020806" fill-opacity=".2"/><path d="' + tl + '" fill="none" stroke="#dfe5e1" stroke-opacity=".08" stroke-width=".7"/>');
    if (dir !== "v") { // a cut stone woven into the carpet in front of you
      var MZ = [0.0815, 0.128], ring = function (hw, z1, z2, c1) { var d2 = (z2 - z1) * c1; return [[-hw * 0.62, z2], [hw * 0.62, z2], [hw, z2 - d2], [hw, z1 + d2], [hw * 0.62, z1], [-hw * 0.62, z1], [-hw, z1 + d2], [-hw, z2 - d2]].map(function (p) { return [sx(p[0], p[1]), sy(EYE, p[1])]; }); };
      var rings = [ring(15.5, MZ[0], MZ[1], 0.27), ring(14.6, 0.0828, 0.1255, 0.27), ring(13.6, 0.0843, 0.1225, 0.27), ring(8.4, 0.092, 0.1115, 0.27)];
      [[0, 1, "#9aa7a1"], [1, 2, "#0d2c22"], [2, 3, "#6d2c14"]].forEach(function (b) { for (var j = 0; j < 8; j++) { var n = (j + 1) % 8; s.push('<path d="' + poly([rings[b[0]][j], rings[b[0]][n], rings[b[1]][n], rings[b[1]][j]]) + '" fill="' + mix(b[2], LIGHT[j] * 0.75) + '" opacity=".5"/>'); } });
      s.push('<path d="' + poly(rings[3]) + '" fill="#5a2411" opacity=".7"/><path d="' + poly(rings[1]) + '" fill="url(#czl-weave2)"/>');
    }
    // light falling on the floor
    [[180, 330, 200, 60, 0.28], [70, 470, 130, 60, 0.16], [290, 470, 130, 60, 0.16]].forEach(function (p) { s.push(lightPool(p[0], p[1], p[2], p[3], p[4])); });

    // ---- the blurred back of the room: machine lights, distant tables, and the crowd ----
    var seed = dir === "l" ? 3 : dir === "r" ? 7 : 1;
    var BOK = ["#c7653f", "#d9b86a", "#3f9a80", "#5d8a98", "#a9bab2", "#a83c1c"];
    BACK.push('<rect x="' + X0 + '" y="' + (VY - 46) + '" width="' + WU + '" height="52" fill="#05140f"/>');
    for (i = 0; i < Math.round(16 * MW2); i++) { // far machine cabinets
      var mx = r1(X0 + ((i * 23.3 + seed * 11) % (WU + 12)) - 6), mh = 30 + ((i * 7 + seed) % 14);
      BACK.push('<rect x="' + mx + '" y="' + (VY + 4 - mh) + '" width="15" height="' + mh + '" rx="2" fill="' + BOK[(i + seed) % BOK.length] + '" opacity=".85"/><rect x="' + (mx + 3) + '" y="' + (VY + 9 - mh) + '" width="9" height="7" fill="#fff6d6" opacity=".9"/>');
    }
    for (i = 0; i < Math.round(40 * MW2); i++) BACK.push('<circle cx="' + r1(X0 + (i * 37.7 + seed * 19) % WU) + '" cy="' + (VY - 42 + ((i * 13) % 30)) + '" r="' + (2 + (i % 4)) + '" fill="' + BOK[i % BOK.length] + '" opacity=".8"/>');
    [[-60, 1.5], [55, 1.6]].forEach(function (t, j) { // two distant tables
      var tx = sx(t[0] + seed * 4 - 12, t[1]), ty = sy(EYE, t[1]);
      BACK.push('<ellipse cx="' + tx + '" cy="' + r1(ty - 8) + '" rx="' + r1(22 / t[1]) + '" ry="' + r1(7 / t[1]) + '" fill="#0d6a3a" stroke="#5a3218" stroke-width="2"/>');
    });
    for (i = 0; i < Math.round(17 * MW2); i++) { // the crowd: guests standing around, small and soft
      var gz = 1.05 + ((i * 0.37 + seed * 0.13) % 0.9), gX = ((i * 47 + seed * 23) % (300 * MW2)) - 150 * MW2;
      BACK.push(guest(sx(gX, gz), sy(EYE, gz), i + seed, r1(0.85 / gz * 100) / 100));
    }
    s.push('<g class="cz-far"><g filter="url(#czl-dof2)">' + BACK.join("") + '</g><rect x="' + X0 + '" y="' + (VY - 70) + '" width="' + WU + '" height="130" fill="url(#czl-haze)"/></g>');

    function at(X, z) { return 'transform="translate(' + sx(X, z) + " " + sy(EYE, z) + ") scale(" + (1 / z).toFixed(3) + ')"'; }
    function skirt(rx, top, col) { return '<path d="M' + (-rx) + " " + (-top) + " L" + (-rx + 2) + " 0 L" + (rx - 2) + " 0 L" + rx + " " + (-top) + 'Z" fill="' + (col || "#3a1d0c") + '"/>'; }
    var LBL = [], ZONES = [];
    function zone(id, X, z, w, top) { ZONES.push([id, r1(sx(X, z) - w / 2 / z), r1(sy(EYE, z) - top / z), r1(w / z), r1(top / z + 12)]); }

    if (dir === "c") {
      // ---- the big sign: an art-deco marquee. Gold stepped frame with chasing bulbs, a sunburst behind the
      // neon title, gold hairlines around CASINO, a brass-framed LED jackpot, a fan crest on top and fins at the sides ----
      var cham = function (x, y, w, h, c) { return "M" + (x + c) + " " + y + " H" + (x + w - c) + " L" + (x + w) + " " + (y + c) + " V" + (y + h - c) + " L" + (x + w - c) + " " + (y + h) + " H" + (x + c) + " L" + x + " " + (y + h - c) + " V" + (y + c) + "Z"; };
      s.push('<defs><radialGradient id="czl-sgin" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#1a4a3a"/><stop offset=".55" stop-color="#0a231b"/><stop offset="1" stop-color="#030b08"/></radialGradient>',
        '<linearGradient id="czl-sgled" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1f18"/><stop offset=".5" stop-color="#030b08"/><stop offset="1" stop-color="#0a1f18"/></linearGradient>',
        '<pattern id="czl-sgdot" width="2.2" height="2.2" patternUnits="userSpaceOnUse"><circle cx="1.1" cy="1.1" r=".45" fill="#ffb300" opacity=".14"/></pattern>',
        '<clipPath id="czl-sgclip"><path d="' + cham(63, 25, 234, 100, 9) + '"/></clipPath></defs>');
      // side fins (stepped gold bars) and the fan crest
      [[0, 1], [360, -1]].forEach(function (f) {
        var x = f[0] === 0 ? 56 : 304, d = f[1];
        for (var k = 0; k < 3; k++) s.push('<rect x="' + r1(d > 0 ? x - 5 - k * 4 : x + 1 + k * 4) + '" y="' + (44 + k * 9) + '" width="4" height="' + (62 - k * 18) + '" rx="1.2" fill="url(#czl-brass)" opacity="' + (1 - k * .2) + '"/>');
      });
      s.push('<path d="M150 20 A30 30 0 0 1 210 20 Z" fill="url(#czl-brass)" stroke="#33433c" stroke-width=".6"/><path d="M158 20 A22 22 0 0 1 202 20 Z" fill="#071812"/>');
      for (i = 0; i <= 8; i++) { var an = Math.PI * (1 - i / 8); s.push('<line x1="180" y1="20" x2="' + r1(180 + 21 * Math.cos(an)) + '" y2="' + r1(20 - 21 * Math.sin(an)) + '" stroke="#cfd7d3" stroke-width="1.1"/>'); }
      s.push('<circle cx="180" cy="20" r="4" fill="#f28058" filter="url(#czl-neon)"/><path d="M180 -12 L183 -7 L180 -2 L177 -7Z" fill="url(#czl-gold)" transform="translate(0 4)"/>');
      // the frame: gold outer, dark inner panel, neon pink inner line
      s.push('<path d="' + cham(54, 15, 252, 120, 13) + '" fill="#000" opacity=".45" transform="translate(0 3)"/>',
        '<path d="' + cham(54, 15, 252, 120, 13) + '" fill="url(#czl-brass)" stroke="#33433c" stroke-width=".8"/>',
        '<path d="' + cham(57.5, 18.5, 245, 113, 11) + '" fill="none" stroke="#fff6cf" stroke-opacity=".55" stroke-width=".6"/>',
        '<path d="' + cham(63, 25, 234, 100, 9) + '" fill="url(#czl-sgin)" stroke="#0a1f18" stroke-width="1.2"/>');
      // sunburst behind the title
      var rays = "";
      for (i = 0; i < 25; i++) { var ra = Math.PI * (0.06 + 0.88 * i / 24); rays += "M180 104 L" + r1(180 - 190 * Math.cos(ra)) + " " + r1(104 - 190 * Math.sin(ra)) + " "; }
      s.push('<g clip-path="url(#czl-sgclip)"><path d="' + rays + '" stroke="#ffcf6a" stroke-opacity=".1" stroke-width="3"/><ellipse cx="180" cy="58" rx="92" ry="24" fill="#d85a30" opacity=".13"/></g>',
        '<path d="' + cham(66.5, 28.5, 227, 93, 7.5) + '" fill="none" stroke="#f28058" stroke-width="1.4" filter="url(#czl-neon)"/>');
      // chasing bulbs in sockets all the way round the gold frame
      var bulb = function (x, y, dl) { return '<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="2.7" fill="#0a1f18"/><circle class="cz-bulb" style="animation-delay:' + dl.toFixed(2) + 's" cx="' + r1(x) + '" cy="' + r1(y) + '" r="1.9"/>'; };
      for (i = 0; i < 25; i++) s.push(bulb(72 + i * 9, 20.8, i * 0.08) + bulb(72 + i * 9, 129.2, 1.2 - i * 0.08));
      for (i = 0; i < 9; i++) s.push(bulb(59.4, 37 + i * 9.5, 0.4 + i * 0.08) + bulb(300.6, 37 + i * 9.5, 0.8 - i * 0.08));
      // title: a deep extruded shadow under the neon letters
      s.push('<text x="180" y="66.5" text-anchor="middle" font-size="32" font-weight="900" letter-spacing="1.2" fill="#4a1607" stroke="#4a1607" stroke-width="4.6" font-family="inherit" transform="translate(0 2.4)">ROOT RUSH</text>');
      s.push(neon(180, 66, "ROOT RUSH", "#f0561f", 32, 0));
      s.push('<path d="M104 80.5 H136 M224 80.5 H256" stroke="#cfd7d3" stroke-width=".9"/><path d="M101 80.5 l3 -2.4 l3 2.4 l-3 2.4z M253 80.5 l3 -2.4 l3 2.4 l-3 2.4z" fill="url(#czl-gold)"/>');
      s.push('<text x="180" y="84" text-anchor="middle" font-size="12" font-weight="900" letter-spacing="9" fill="#f4f6f5" stroke="#7d8c85" stroke-width="1.6" paint-order="stroke" filter="url(#czl-neon)" font-family="inherit">CASINO</text>');
      // jackpot: brass frame, dark LED inset with a dot screen, a small gold star either side
      s.push('<rect x="90" y="91" width="180" height="27" rx="5.5" fill="url(#czl-brass)" stroke="#33433c" stroke-width=".6"/>',
        '<rect x="93" y="94" width="174" height="21" rx="3.5" fill="url(#czl-sgled)"/><rect x="93" y="94" width="174" height="21" rx="3.5" fill="url(#czl-sgdot)"/>',
        '<rect x="93" y="94" width="174" height="7" rx="3.5" fill="#fff" opacity=".06"/>',
        '<text x="180" y="108.6" text-anchor="middle" font-size="9.4" font-weight="700" fill="#f3e6c4" letter-spacing="1.5" font-family="Cinzel,Georgia,serif">THREE STONES PAY ×100</text>');

      // ---- higher / lower: a card table further back with a big card and up/down arrows ----
      // blackjack (left) and higher/lower (right) side by side, same distance
      var zH = SIDE_Z, zJ = SIDE_Z;
      s.push("<g " + at(SIDE_X, zH) + '><g transform="scale(' + HL_SCALE + ')">', shade(0, -1, 34, 6.5), lightPool(0, -14, 38, 13, 0.4),
        // body: wood with a brass band at the foot, then the padded rim and the felt top
        '<path d="M-26 -13 L-24 0 L24 0 L26 -13 Z" fill="url(#czl-tbody)"/><path d="M-26 -13 L-24 0 L24 0 L26 -13 Z" fill="url(#czl-shade)"/>',
        '<path d="M-24.5 -3.4 L24.5 -3.4 L24.2 -1.8 L-24.2 -1.8 Z" fill="url(#czl-brass)"/>',
        '<ellipse cx="0" cy="-13" rx="27" ry="8" fill="url(#czl-rail)" stroke="#1a0a04" stroke-width=".35"/>',
        '<path d="M-25.6 -13 A25.6 7.6 0 0 0 25.6 -13" fill="none" stroke="#fff" stroke-opacity=".32" stroke-width=".6"/>',
        '<ellipse cx="0" cy="-13.6" rx="24.5" ry="6.6" fill="url(#czl-felt2)"/><ellipse cx="0" cy="-13.6" rx="24.5" ry="6.6" fill="url(#czl-weave)"/><ellipse cx="0" cy="-13.6" rx="24.5" ry="6.6" fill="url(#czl-fvig)"/>',
        '<ellipse cx="0" cy="-13.6" rx="22.6" ry="5.9" fill="none" stroke="#f0cf74" stroke-opacity=".75" stroke-width=".4"/>',
        // the stand: chrome foot, brass frame, lit bulbs, glass screen with the face-up card and the arrows
        '<ellipse cx="0" cy="-12" rx="11" ry="2.4" fill="#000" opacity=".35"/><ellipse cx="0" cy="-13.2" rx="9" ry="2" fill="url(#czl-chrome)"/>',
        '<rect x="-12.4" y="-45.6" width="24.8" height="33" rx="3" fill="#071510" stroke="url(#czl-brass)" stroke-width="1.1"/>',
        '<rect x="-10.6" y="-43.8" width="21.2" height="29.4" rx="2" fill="url(#czl-scr)" stroke="#c5cdc9" stroke-width=".8"/>');
      for (i = 0; i < 5; i++) s.push('<circle class="cz-bulb" style="animation-delay:' + (i * 0.2).toFixed(1) + 's" cx="' + (-8 + i * 4) + '" cy="-47.6" r=".85"/>');
      s.push(card(-6.5, -41, 13, "Q", true, 0),
        '<path d="M-10.4 -43.6 L1 -43.6 L-10.4 -26Z" fill="#fff" fill-opacity=".12"/>',
        '<path d="M15 -36 L20 -29 L10 -29 Z M-15 -36 L-10 -29 L-20 -29 Z" fill="#8fd0ac" stroke="#d8ffe6" stroke-opacity=".7" stroke-width=".5" stroke-linejoin="round"/>',
        '<path d="M15 -19 L20 -26 L10 -26 Z M-15 -19 L-10 -26 L-20 -26 Z" fill="#e07a52" stroke="#ffd9de" stroke-opacity=".7" stroke-width=".5" stroke-linejoin="round"/>',
        card(-20, -16.5, 6, "", false, -8), card(-13.5, -16.5, 6, "", false, -4), stack(14, -12, "#7a4bc2", 2.6, 4), stack(19.5, -10.6, "#ffd23f", 1.9, 2),
        stoolSvg(-13, 6.8, 4.2, 5.5, "#4a1a0a"), stoolSvg(13, 6.8, 4.2, 5.5, "#4a1a0a"), "</g></g>");
      LBL.push(plate(sx(SIDE_X, zH), r1(sy(EYE, zH) - SIDE_LABEL / zH), "HIGHER · LOWER", "#7fc4b0", 12, 1.7));
      zone("hl", SIDE_X, zH, 32, 34);

      // ---- blackjack: empty seats waiting for you ----
      s.push("<g " + at(-SIDE_X, zJ) + '><g transform="scale(' + BJ_SCALE + ')">', shade(0, -1.5, 28, 6), lightPool(0, -11, 32, 13, 0.4),
        // the table's padded front and body down toward the floor: dark wood, brass kick strip, carved flutes
        '<path d="M-21 -15.5 A21 8.5 0 0 0 21 -15.5 L21 -10 A21 8.5 0 0 1 -21 -10 Z" fill="url(#czl-tbody)"/>',
        '<path d="M-21 -15.5 A21 8.5 0 0 0 21 -15.5 L21 -10 A21 8.5 0 0 1 -21 -10 Z" fill="url(#czl-shade)" fill-opacity=".7"/>',
        '<path d="M-21 -10 A21 8.5 0 0 0 21 -10" fill="none" stroke="url(#czl-brass)" stroke-width=".9"/>');
      var fl = "";
      [-15, -7.5, 0, 7.5, 15].forEach(function (fx) { var q = Math.sqrt(1 - fx * fx / 441) * 8.5; fl += "M" + fx + " " + r1(-14.9 + q) + " L" + fx + " " + r1(-10.9 + q) + " "; });
      s.push('<path d="' + fl + '" fill="none" stroke="#d9b86a" stroke-opacity=".5" stroke-width=".18"/>',
        // leather rail with a highlight and stitching, felt with weave, vignette, sheen and a gold pinstripe
        '<path d="M-21 -15.5 A21 8.5 0 0 0 21 -15.5 Z" fill="url(#czl-rail)" stroke="#1a0a04" stroke-width=".3"/>',
        '<path d="M-20.2 -15.3 A20.2 8.1 0 0 0 20.2 -15.3" fill="none" stroke="#fff" stroke-opacity=".34" stroke-width=".4"/>',
        '<path d="M-19.7 -15.2 A19.7 7.7 0 0 0 19.7 -15.2" fill="none" stroke="#f0d9a0" stroke-opacity=".55" stroke-width=".13" stroke-dasharray=".5 .35"/>',
        '<path d="M-19.2 -15.2 A19.2 7.3 0 0 0 19.2 -15.2 Z" fill="url(#czl-felt)"/><path d="M-19.2 -15.2 A19.2 7.3 0 0 0 19.2 -15.2 Z" fill="url(#czl-weave)"/>',
        '<path d="M-19.2 -15.2 A19.2 7.3 0 0 0 19.2 -15.2 Z" fill="url(#czl-fvig)"/><path d="M-19.2 -15.2 A19.2 7.3 0 0 0 19.2 -15.2 Z" fill="url(#czl-fsheen)"/>',
        '<path d="M-18.4 -15.2 A18.4 6.9 0 0 0 18.4 -15.2" fill="none" stroke="#f0cf74" stroke-opacity=".8" stroke-width=".18"/>',
        '<path id="czl-bjarc" d="M-12 -12.6 Q0 -9.6 12 -12.6" fill="none"/><text font-size="1.3" font-weight="900" fill="#f0cf74" letter-spacing=".15" text-anchor="middle" font-family="inherit"><textPath href="#czl-bjarc" startOffset="50%">BLACKJACK PAYS 3 TO 2</textPath></text>',
        '<text x="0" y="-8.9" text-anchor="middle" font-size=".8" font-weight="800" fill="#f0cf74" opacity=".8" font-family="inherit">DEALER STANDS ON ALL 17</text>',
        // dealer's chip tray (brass bracket, six colors with edge stripes) and the card shoe
        '<rect x="-6.5" y="-16.7" width="13" height="3" rx=".6" fill="#160a05" stroke="url(#czl-brass)" stroke-width=".25"/>');
      ["#c0392b", "#2b6cb0", "#1f8a5b", "#111", "#ffd23f", "#7a4bc2"].forEach(function (c, j) {
        var cx = r1(-5.8 + j * 1.95);
        s.push('<rect x="' + cx + '" y="-16.2" width="1.6" height="1.9" rx=".3" fill="' + c + '"/><path d="M' + cx + " -15.5 h1.6 M" + cx + " -14.9 h1.6" + '" stroke="#fff" stroke-opacity=".75" stroke-width=".13"/>');
      });
      s.push('<rect x="-6.1" y="-16.4" width="12.2" height=".5" rx=".25" fill="#fff" opacity=".25"/>',
        '<path d="M8.4 -16.6 L12.6 -17.8 L13.4 -15 L9.2 -14.4 Z" fill="#17120f" stroke="url(#czl-brass)" stroke-width=".25"/><path d="M9.2 -14.4 L13.4 -15 L13.3 -14.6 L9.3 -14" fill="#f4efe2"/><path d="M9.4 -16.3 L12.5 -17.2" stroke="#f0cf74" stroke-width=".25"/>',
        // dealer's cards and three betting spots with cards dealt
        card(-2.6, -14.2, 1.9, "A", false, -4), card(-0.4, -14.2, 1.9, "", false, 3));
      [[-11.5, -10.6, -12], [0, -7.6, 0], [11.5, -10.6, 12]].forEach(function (p, j) {
        s.push('<ellipse cx="' + p[0] + '" cy="' + (p[1] + 2.2) + '" rx="1.7" ry=".85" fill="#000" fill-opacity=".18" stroke="#f0cf74" stroke-opacity=".9" stroke-width=".17"/>',
          card(r1(p[0] - 1.9), r1(p[1] - 1.4), 1.8, ["K", "9", "7"][j], j !== 1, p[2] * 0.6), card(r1(p[0] - 0.2), r1(p[1] - 1.2), 1.8, ["10", "A", "5"][j], j === 1, p[2] * 0.9),
          stack(p[0], r1(p[1] + 2.4), ["#c0392b", "#2b6cb0", "#1f8a5b"][j], 0.75, 3));
      });
      // three stools tucked in front of the players' side
      s.push(stoolSvg(-12.5, 4.6, 3.1, 4, "#4a1a0a"), stoolSvg(0, 5.6, 3.1, 4, "#4a1a0a"), stoolSvg(12.5, 4.6, 3.1, 4, "#4a1a0a"), "</g></g>");
      LBL.push(plate(sx(-SIDE_X, zJ), r1(sy(EYE, zJ) - SIDE_LABEL / zJ), "BLACKJACK", "#d85a30", 12, 0.3));
      zone("bj", -SIDE_X, zJ, 32, 34);
    }

    if (dir === "l") {
      // ---- an aisle of machines: slots on the left, video poker on the right ----
      var SLOTC = ["#a8371a", "#2a6b58", "#b08a3a", "#345f6e", "#8f4a22", "#54706a"];
      var VPC = ["#1b5c56", "#2c4a66", "#3a7a64", "#24465a", "#1f6e62", "#40606a"];
      var ROWZ = [1.6, 1.1, 0.76, 0.52], MW = 32, MH = 64;
      var SYMS = [["7", "7", "7"], ["ch", "ch", "lm"], ["bl", "gm", "bl"], ["BAR", "BAR", "7"], ["gm", "gm", "gm"]];
      // lv: 0 far row, 1 near row, 2 the big featured machine (more detail the closer it is)
      var slot = function (c, n, lv) {
        var sy3 = SYMS[n % SYMS.length], u = '<ellipse class="cz-top" style="animation-delay:-' + (n * 0.4).toFixed(1) + 's" cx="13" cy="0" rx="11" ry="5" fill="' + SLOTC[(n + 3) % SLOTC.length] + '"/>' +
          '<rect width="26" height="44" rx="2" fill="' + c + '"/><rect width="26" height="44" rx="2" fill="url(#czl-side)"/><rect width="26" height="44" rx="2" fill="url(#czl-shade)"/>' +
          '<rect x=".3" y="3" width="1.2" height="40" rx=".6" fill="url(#czl-chrome)"/><rect x="24.5" y="3" width="1.2" height="40" rx=".6" fill="url(#czl-chrome)"/>' +
          // lit marquee
          '<rect x="2" y="1.4" width="22" height="5.2" rx="1.2" fill="#0a1512" stroke="url(#czl-brass)" stroke-width=".5"/><rect x="2.7" y="2.1" width="20.6" height="3.8" rx=".9" fill="url(#czl-marq)" opacity=".85"/>';
        for (var b = 0; b < 5; b++) u += '<circle class="cz-bulb" style="animation-delay:' + ((b * 0.2 + n * 0.13) % 1.2).toFixed(2) + 's" cx="' + (4.5 + b * 4.25) + '" cy="4" r="1"/>';
        // reels behind glass: brass bezel, three drums with shading, drawn symbols, payline, reflection
        u += '<rect x="2.3" y="7.6" width="21.4" height="14.2" rx="1.4" fill="url(#czl-brass)"/><rect x="3" y="8.3" width="20" height="12.8" rx=".8" fill="#fff6d6"/>';
        for (b = 0; b < 3; b++) {
          var rx0 = 3.4 + b * 6.45, k = sy3[b];
          u += '<rect x="' + rx0 + '" y="8.3" width="5.9" height="12.8" fill="url(#czl-reel)"/>';
          if (k === "7" || k === "BAR") u += '<text x="' + r1(rx0 + 2.95) + '" y="' + (k === "BAR" ? 15.4 : 16.4) + '" text-anchor="middle" font-size="' + (k === "BAR" ? 2.7 : 6.2) + '" font-weight="900" fill="' + (k === "7" ? "#e8222f" : "#111") + '" stroke="' + (k === "7" ? "#fff" : "none") + '" stroke-width=".35" paint-order="stroke" font-family="inherit">' + k + "</text>";
          else u += '<use href="#czl-y-' + k + '" transform="translate(' + r1(rx0 + 2.95) + ' 14.7) scale(1.15)"/>';
        }
        if (n === 3) u += '<rect class="cz-scr" x="3" y="8.3" width="20" height="12.8" rx="1" fill="#ffe14a"/>';
        u += '<line x1="3" y1="14.7" x2="23" y2="14.7" stroke="#ff2b2b" stroke-width=".4"/><path d="M3 8.3 H15.5 L8.5 21.1 H3Z" fill="#fff" fill-opacity=".2"/>';
        // button deck, coin slot and tray
        u += '<path d="M2 23.6 H24 L25 31.4 H1Z" fill="#0b1613" stroke="url(#czl-chrome)" stroke-width=".45"/>' +
          '<circle cx="7" cy="27.4" r="1.5" fill="#ffcd1f"/><circle cx="13" cy="27.4" r="1.5" fill="#8fd0c0"/><circle cx="19" cy="27.4" r="1.5" fill="#d85a30"/>';
        if (lv > 0) u += '<circle cx="6.5" cy="26.9" r=".5" fill="#fff" opacity=".8"/><circle cx="12.5" cy="26.9" r=".5" fill="#fff" opacity=".8"/><circle cx="18.5" cy="26.9" r=".5" fill="#fff" opacity=".8"/>';
        u += '<rect x="9" y="32.4" width="8" height="1" rx=".5" fill="#ffe14a"/><rect x="3.5" y="35" width="19" height="7.2" rx="1.3" fill="#050d0a" stroke="url(#czl-chrome)" stroke-width=".6"/>';
        if (lv > 0) u += '<ellipse cx="9.5" cy="40.6" rx="2" ry=".9" fill="#ffd23f"/><ellipse cx="13.5" cy="40.2" rx="2" ry=".9" fill="#f0b400"/><ellipse cx="17" cy="40.7" rx="2" ry=".9" fill="#ffd23f"/>';
        if (lv > 1) u += '<path d="M2.5 33 L13 35.3 L23.5 33" fill="none" stroke="#f0cf74" stroke-width=".35"/><path d="M1.2 8 V31 M24.8 8 V31" stroke="#fff" stroke-opacity=".18" stroke-width=".4"/>';
        // lever: chrome arm and a red ball with a glint
        u += '<rect x="26.8" y="11.5" width="1.3" height="10.5" rx=".6" fill="url(#czl-chrome)"/><circle cx="27.4" cy="11" r="1.9" fill="#e81b30"/>' + (lv > 0 ? '<circle cx="26.8" cy="10.3" r=".6" fill="#fff" opacity=".8"/>' : "");
        return u;
      };
      var vpm = function (c, n, lv) {
        var u = '<ellipse class="cz-top" style="animation-delay:-' + (n * 0.5).toFixed(1) + 's" cx="13" cy="0" rx="11" ry="5" fill="#9fd8c8"/>' +
          '<rect width="26" height="44" rx="2" fill="' + c + '"/><rect width="26" height="44" rx="2" fill="url(#czl-side)"/><rect width="26" height="44" rx="2" fill="url(#czl-shade)"/>' +
          '<rect x=".3" y="3" width="1.2" height="40" rx=".6" fill="url(#czl-chrome)"/><rect x="24.5" y="3" width="1.2" height="40" rx=".6" fill="url(#czl-chrome)"/>' +
          // lit header, then the screen in a brass bezel with glass
          '<rect x="2" y="1.4" width="22" height="3.6" rx="1" fill="#081c1a" stroke="url(#czl-brass)" stroke-width=".4"/>' +
          '<text x="13" y="4.1" text-anchor="middle" font-size="2" font-weight="900" fill="#ffd23f" font-family="inherit">JACKS OR BETTER</text>' +
          '<rect x="2.4" y="6" width="21.2" height="17.6" rx="1.6" fill="url(#czl-chrome)"/><rect x="3" y="6.6" width="20" height="16.4" rx="1" fill="url(#czl-scr)" stroke="#ffd23f" stroke-width=".4"/>' +
          '<path d="M4 8.4 H22 M4 9.5 H22" stroke="#ffd23f" stroke-opacity=".5" stroke-width=".3" stroke-dasharray="1.6 .7"/>';
        var hand = [["A", 1], ["K", 1], ["Q", 1], ["J", 1], ["10", 1]];
        for (var b = 0; b < 5; b++) u += card(r1(4.2 + b * 3.6), 11, 3.1, hand[b][0], b % 2 === 0, 0);
        if (n === 2) u += '<rect class="cz-scr" x="3" y="6.6" width="20" height="16.4" rx="1" fill="#3ff0ff"/>';
        for (b = 0; b < 5; b++) u += '<rect x="' + (4.2 + b * 3.6) + '" y="16.8" width="3.1" height="1.4" rx=".4" fill="#ffd23f" fill-opacity=".85"/>';
        u += '<path d="M3 6.6 H15 L7.5 23 H3Z" fill="#fff" fill-opacity=".14"/>';
        // button deck: five hold buttons and a big deal button, speaker grille, coin tray
        u += '<path d="M2 25.4 H24 L25 33 H1Z" fill="#071a17" stroke="url(#czl-chrome)" stroke-width=".45"/>';
        for (b = 0; b < 5; b++) u += '<rect x="' + (3.6 + b * 3.9) + '" y="27" width="3" height="2" rx=".7" fill="' + (b === 4 ? "#d85a30" : "#ffd23f") + '"/>';
        u += '<rect x="9" y="30.2" width="8" height="1.8" rx=".9" fill="#8fd0c0"/>';
        if (lv > 0) u += '<path d="M4 27.4 h2.4 M8 27.4 h2.4 M11.9 27.4 h2.4 M15.8 27.4 h2.4 M19.7 27.4 h2.4" stroke="#fff" stroke-opacity=".6" stroke-width=".3"/>';
        if (lv > 1) u += '<path d="M3 34.4 H23 M3 35.4 H23" stroke="#000" stroke-opacity=".5" stroke-width=".4" stroke-dasharray="1 .6"/>';
        u += '<rect x="3.5" y="36.4" width="19" height="6" rx="1.2" fill="#050d0a" stroke="url(#czl-chrome)" stroke-width=".6"/>' + (lv > 0 ? '<ellipse cx="11" cy="40.8" rx="2" ry=".8" fill="#ffd23f"/><ellipse cx="15.6" cy="40.5" rx="2" ry=".8" fill="#f0b400"/>' : "");
        return u;
      };
      var rowOf = function (X, unit, cols) {
        ROWZ.forEach(function (z, n) {
          var w = MW / z, h = MH / z, x = sx(X, z) - w / 2, y = sy(EYE, z) - h;
          s.push(shade(sx(X, z), sy(EYE, z), r1(w * 0.72), r1(w * 0.15)), lightPool(sx(X, z), r1(y + h * 0.5), r1(w * 0.9), r1(h * 0.6), 0.16),
            '<g transform="translate(' + r1(x) + " " + r1(y) + ") scale(" + (MW / 26 / z).toFixed(3) + " " + (MH / 44 / z).toFixed(3) + ')">' + unit(cols[n % cols.length], n, z < 0.9 ? 1 : 0) + "</g>");
        });
      };
      // stools in front of the machines, then the machines
      [-AISLE_X, AISLE_X].forEach(function (X) { ROWZ.forEach(function (z) { var zz = z * 0.92; s.push(stoolSvg(sx(X + (X < 0 ? 12 : -12), zz), sy(EYE, zz), r1(6 / z), r1(9 / z), "#4a1a0a")); }); });
      rowOf(-AISLE_X, slot, SLOTC); rowOf(AISLE_X, vpm, VPC);
      // one big featured machine of each kind right in front of you, lit from behind
      var hero = function (X, unit, col, n, glow) {
        var z = HERO_Z, w = MW / z, h = MH / z, x = sx(X, z) - w / 2, y = sy(EYE, z) - h;
        s.push('<ellipse class="cz-top" cx="' + sx(X, z) + '" cy="' + r1(y + h * 0.45) + '" rx="' + r1(w * 0.95) + '" ry="' + r1(h * 0.68) + '" fill="url(#czl-h' + n + ')" opacity=".5"/>',
          shade(sx(X, z), r1(y + h), r1(w * 0.8), r1(w * 0.2)),
          '<g transform="translate(' + r1(x) + " " + r1(y) + ") scale(" + (MW / 26 / z).toFixed(3) + " " + (MH / 44 / z).toFixed(3) + ')">' + unit(col, n, 2) + "</g>");
        return { x: sx(X, z), top: r1(y) };
      };
      s.push('<defs><radialGradient id="czl-h0"><stop offset=".3" stop-color="#d85a30"/><stop offset="1" stop-color="#d85a30" stop-opacity="0"/></radialGradient><radialGradient id="czl-h2"><stop offset=".3" stop-color="#5fb8a0"/><stop offset="1" stop-color="#5fb8a0" stop-opacity="0"/></radialGradient></defs>');
      var hs = hero(-HERO_X, slot, "#a8371a", 0, "#d85a30"), hv = hero(HERO_X, vpm, "#1b5c56", 2, "#5fb8a0");
      LBL.push(plate(hs.x, r1(hs.top - 16), "SLOTS", "#d85a30", 21, 1.1), plate(hv.x, r1(hv.top - 16), "VIDEO POKER", "#7fc4b0", 16, 3.3));
      s.push(heading(74, "MACHINES", "PULL · HOLD · WIN"));
      ZONES.push(["sl", 0, 120, 172, H - 170], ["vp", 188, 120, 172, H - 170]);
    }

    if (dir === "r") {
      s.push(heading(74, "TABLE GAMES", "SPIN · ROLL · BET"));
      // ---- baccarat (back left): kidney table with PLAYER / BANKER / TIE boxes ----
      var zB = 0.44, XB = -40;
      s.push("<g " + at(XB, zB) + ">", shade(0, -1, 31, 5.5), lightPool(0, -11, 34, 12, 0.4),
        '<path d="M-24 -12 L-22.5 0 L22.5 0 L24 -12 Z" fill="url(#czl-tbody)"/><path d="M-24 -12 L-22.5 0 L22.5 0 L24 -12 Z" fill="url(#czl-shade)" fill-opacity=".7"/>',
        '<path d="M-23 -3.4 L23 -3.4 L22.7 -1.8 L-22.7 -1.8 Z" fill="url(#czl-brass)"/>',
        '<ellipse cx="0" cy="-12" rx="25" ry="8" fill="url(#czl-rail)" stroke="#1a0a04" stroke-width=".3"/><path d="M-23.8 -12 A23.8 7.6 0 0 0 23.8 -12" fill="none" stroke="#fff" stroke-opacity=".32" stroke-width=".5"/>',
        '<ellipse cx="0" cy="-12.6" rx="22.5" ry="6.6" fill="url(#czl-felt)"/><ellipse cx="0" cy="-12.6" rx="22.5" ry="6.6" fill="url(#czl-fvig)"/><ellipse cx="0" cy="-12.6" rx="22.5" ry="6.6" fill="url(#czl-fsheen)"/>',
        '<ellipse cx="0" cy="-12.6" rx="21" ry="6" fill="none" stroke="#f0cf74" stroke-opacity=".7" stroke-width=".3"/>',
        '<rect x="-19" y="-16" width="11" height="6" rx="1.5" fill="#9cd0ff" fill-opacity=".1" stroke="#9cd0ff" stroke-width=".6"/><text x="-13.5" y="-12" text-anchor="middle" font-size="2.6" font-weight="900" fill="#9cd0ff" font-family="inherit">PLAYER</text>',
        '<rect x="8" y="-16" width="11" height="6" rx="1.5" fill="#ffa3ad" fill-opacity=".1" stroke="#ffa3ad" stroke-width=".6"/><text x="13.5" y="-12" text-anchor="middle" font-size="2.6" font-weight="900" fill="#ffa3ad" font-family="inherit">BANKER</text>',
        '<ellipse cx="0" cy="-13" rx="4" ry="2" fill="#ffe08a" fill-opacity=".1" stroke="#ffe08a" stroke-width=".5"/><text x="0" y="-12.2" text-anchor="middle" font-size="2.2" font-weight="900" fill="#ffe08a" font-family="inherit">TIE</text>',
        // the shoe and the dealer's chip tray, cards dealt to each side, chips on the boxes
        '<path d="M-3 -17.6 L2.6 -18.6 L3.2 -16.2 L-2.6 -15.6 Z" fill="#17120f" stroke="url(#czl-brass)" stroke-width=".3"/><path d="M-3 -17.2 L2.8 -18.2" stroke="#f0cf74" stroke-width=".3"/>',
        '<rect x="-6" y="-9.6" width="12" height="2" rx=".5" fill="#160a05" stroke="url(#czl-brass)" stroke-width=".25"/>');
      ["#c0392b", "#2b6cb0", "#1f8a5b", "#ffd23f", "#7a4bc2"].forEach(function (c, j) { s.push('<rect x="' + r1(-5.2 + j * 2.2) + '" y="-9.2" width="1.8" height="1.4" rx=".3" fill="' + c + '"/>'); });
      s.push(card(-17, -10.4, 3, "8", true, -6), card(-13.6, -10.4, 3, "K", false, 5), card(9.5, -10.4, 3, "6", false, -5), card(13, -10.4, 3, "Q", true, 6),
        stack(-8.6, -9, "#2b6cb0", 1, 3), stack(8.4, -8.6, "#c0392b", 1, 3),
        stoolSvg(-15, 5, 2.8, 3.6, "#4a1a0a"), stoolSvg(-5, 6.2, 2.8, 3.6, "#4a1a0a"), stoolSvg(5, 6.2, 2.8, 3.6, "#4a1a0a"), stoolSvg(15, 5, 2.8, 3.6, "#4a1a0a"), "</g>");
      LBL.push(plate(sx(XB, zB), r1(sy(EYE, zB) - 30 / zB), "BACCARAT", "#d9b86a", 13, 3.9));
      zone("ba", XB, zB, 54, 32);
      // ---- craps (back right): long table, dice, pass line, point puck ----
      var zC = 0.44, XC = 40;
      s.push("<g " + at(XC, zC) + ">", shade(0, -1, 33, 5.5), lightPool(0, -13, 38, 12, 0.4),
        '<path d="M-26 -9 L-24.5 0 L24.5 0 L26 -9 Z" fill="url(#czl-tbody)"/><path d="M-26 -9 L-24.5 0 L24.5 0 L26 -9 Z" fill="url(#czl-shade)" fill-opacity=".7"/>',
        '<path d="M-25.2 -3.4 L25.2 -3.4 L25 -1.8 L-25 -1.8 Z" fill="url(#czl-brass)"/>',
        // padded rail all around, felt with vignette, gold pinstripe, foam bumper wall along the back
        '<rect x="-27" y="-22" width="54" height="16" rx="8" fill="url(#czl-rail)" stroke="#1a0a04" stroke-width=".3"/><path d="M-20 -6.7 H20" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width=".5"/>',
        '<rect x="-24.5" y="-20.5" width="49" height="13" rx="6.5" fill="url(#czl-felt)"/><rect x="-24.5" y="-20.5" width="49" height="13" rx="6.5" fill="url(#czl-fvig)"/><rect x="-24.5" y="-20.5" width="49" height="13" rx="6.5" fill="url(#czl-fsheen)"/>',
        '<rect x="-23.2" y="-19.3" width="46.4" height="10.6" rx="5.3" fill="none" stroke="#f0cf74" stroke-opacity=".7" stroke-width=".25"/>',
        '<path d="M-19 -20.1 H19" fill="none" stroke="#0a3a20" stroke-width="1.1" stroke-dasharray=".9 .5"/><path d="M-19 -20.5 H19" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width=".3" stroke-dasharray=".9 .5"/>',
        '<path d="M-21 -10.5 Q0 -7.5 21 -10.5" fill="none" stroke="#fff" stroke-width=".7"/><path d="M-22 -9.2 Q0 -6.2 22 -9.2" fill="none" stroke="#ffd23f" stroke-opacity=".7" stroke-width=".35"/><text x="0" y="-8.4" text-anchor="middle" font-size="2" font-weight="900" fill="#fff" font-family="inherit">PASS LINE</text>');
      [4, 5, 6, 8, 9, 10].forEach(function (n, j) { s.push('<rect x="' + (-15 + j * 5) + '" y="-19.5" width="4.4" height="3.6" fill="#000" fill-opacity=".14" stroke="#ffe08a" stroke-width=".35"/><text x="' + (-12.8 + j * 5) + '" y="-16.8" text-anchor="middle" font-size="2.4" font-weight="900" fill="#ffe08a" font-family="inherit">' + n + "</text>"); });
      s.push('<circle cx="10.2" cy="-21.4" r="1.6" fill="#fff" stroke="#111" stroke-width=".4"/><text x="10.2" y="-20.8" text-anchor="middle" font-size="1.2" font-weight="900" fill="#111" font-family="inherit">ON</text>',
        // dice: shaded red cubes with white pips and a glint
        '<g class="cz-dicef"><rect x="-8" y="-14.5" width="4" height="4" rx=".7" fill="#e8222f" stroke="#8f0f18" stroke-width=".25" transform="rotate(-14 -6 -12.5)"/><rect x="-2.5" y="-13.8" width="4" height="4" rx=".7" fill="#e8222f" stroke="#8f0f18" stroke-width=".25" transform="rotate(16 -.5 -11.8)"/>' +
        '<path d="M-7.4 -14 H-4.6 M-1.9 -13.3 H.9" stroke="#fff" stroke-opacity=".5" stroke-width=".35"/>' +
        '<circle cx="-6.8" cy="-13.3" r=".45" fill="#fff"/><circle cx="-5.2" cy="-11.7" r=".45" fill="#fff"/><circle cx="-1.5" cy="-12.6" r=".45" fill="#fff"/><circle cx=".3" cy="-11.6" r=".45" fill="#fff"/><circle cx="-.6" cy="-11" r=".45" fill="#fff"/></g>',
        stack(14, -11, "#1f8a5b", 1.4, 4), stack(18.5, -10.2, "#c0392b", 1.2, 3), stack(-15, -9.2, "#ffd23f", 1.1, 3),
        "</g>");
      LBL.push(plate(sx(XC, zC), r1(sy(EYE, zC) - 30 / zC), "CRAPS", "#7fc4b0", 13, 2.4));
      zone("cr", XC, zC, 58, 32);
      // ---- roulette (front): wheel on the left, number layout on the right ----
      var zR = 0.16;
      s.push('<g transform="translate(0 ' + ROUL_DROP + ')">', "<g " + at(0, zR) + ">", shade(0, -1, 40, 4.5), lightPool(0, -13, 44, 14, 0.4),
        '<path d="M-30 -9 L-28.5 0 L28.5 0 L30 -9 Z" fill="url(#czl-tbody)"/><path d="M-30 -9 L-28.5 0 L28.5 0 L30 -9 Z" fill="url(#czl-shade)" fill-opacity=".7"/>',
        '<path d="M-29.2 -3.2 L29.2 -3.2 L29 -1.7 L-29 -1.7 Z" fill="url(#czl-brass)"/>',
        // padded rail with a highlight, felt with weave, vignette and sheen, gold pinstripe
        '<rect x="-31" y="-20" width="62" height="13" rx="4" fill="url(#czl-rail)" stroke="#1a0a04" stroke-width=".25"/><path d="M-27 -7.5 H27" fill="none" stroke="#fff" stroke-opacity=".32" stroke-width=".35"/>',
        '<rect x="-29.5" y="-19" width="59" height="11" rx="3" fill="url(#czl-felt)"/><rect x="-29.5" y="-19" width="59" height="11" rx="3" fill="url(#czl-weave)"/><rect x="-29.5" y="-19" width="59" height="11" rx="3" fill="url(#czl-fvig)"/><rect x="-29.5" y="-19" width="59" height="11" rx="3" fill="url(#czl-fsheen)"/>',
        '<rect x="-28.6" y="-18.2" width="57.2" height="9.4" rx="2.4" fill="none" stroke="#f0cf74" stroke-opacity=".7" stroke-width=".18"/>',
        // the wheel: wooden bowl, brass rim, glossy highlight and the ball on the track
        '<g transform="translate(-19 -13.5) scale(1 .5)"><g transform="scale(.085)"><circle r="108" fill="url(#czl-wbowl)" stroke="url(#czl-brass)" stroke-width="7"/><circle r="97" fill="#101010"/><g class="cz-spin2">' + wheelInner() + '</g><circle r="97" fill="none" stroke="url(#czl-chrome)" stroke-width="3" stroke-opacity=".8"/><ellipse cx="-34" cy="-46" rx="52" ry="26" fill="#fff" opacity=".14" transform="rotate(-28 -34 -46)"/><circle cx="60" cy="-72" r="4.6" fill="#fff" stroke="#9a9a9a" stroke-width="1"/></g></g>');
      s.push('<rect x="-8" y="-18.2" width="2.2" height="9.4" fill="#0b7a48" stroke="#fff" stroke-width=".12"/><text x="-6.9" y="-12.8" text-anchor="middle" font-size="1.4" font-weight="900" fill="#fff" font-family="inherit">0</text>');
      for (k = 0; k < 36; k++) {
        var n = k + 1, col = Math.floor(k / 3), rw = 2 - (k % 3);
        s.push('<rect x="' + r1(-5.8 + col * 2.6) + '" y="' + r1(-18.2 + rw * 3.13) + '" width="2.6" height="3.13" fill="' + pocketFill(rouletteColor(n)) + '" stroke="#fff" stroke-width=".1"/><text x="' + r1(-4.5 + col * 2.6) + '" y="' + r1(-16.1 + rw * 3.13) + '" text-anchor="middle" font-size="1.1" font-weight="800" fill="#fff" font-family="inherit">' + n + "</text>");
      }
      for (k = 0; k < 3; k++) s.push('<rect x="25.4" y="' + r1(-18.2 + k * 3.13) + '" width="2.8" height="3.13" fill="#0b6a3e" stroke="#f0cf74" stroke-opacity=".8" stroke-width=".1"/>');
      s.push(stack(3.3, -14.4, "#ffd23f", 0.9, 3), stack(-2, -10.5, "#2b6cb0", 0.9, 2), stack(11, -11.6, "#c0392b", 0.9, 4),
        stoolSvg(-20, 4.4, 2.6, 3.4, "#4a1a0a"), stoolSvg(0, 5.4, 2.6, 3.4, "#4a1a0a"), stoolSvg(20, 4.4, 2.6, 3.4, "#4a1a0a"), "</g></g>");
      LBL.push(plate(VX, r1(sy(EYE, zR) - 26 / zR + ROUL_DROP), "ROULETTE", "#d85a30", 18, 0.6));
      ZONES.push(["ro", 0, r1(sy(EYE, zR) - 28 / zR + ROUL_DROP), 360, r1(28 / zR + 40)]);
    }


    if (dir === "v") {
      // ---- the High-Limit Salon: dark wood, gold, a lit back bar full of bottles, a marble bar with empty stools ----
      s.push('<rect x="' + X0 + '" y="' + (-PAD) + '" width="' + WU + '" height="' + TH + '" fill="#030b08" opacity=".5"/>');
      s.push(heading(64, "HIGH-LIMIT SALON", "FINE SPIRITS · RARE VINTAGES"));
      // chandelier
      s.push('<g opacity=".95"><line x1="180" y1="' + (-PAD) + '" x2="180" y2="96" stroke="#c9a24a" stroke-width="1.2"/><path d="M140 104 Q180 128 220 104" fill="none" stroke="#d9b86a" stroke-width="1.6"/><path d="M152 112 Q180 132 208 112" fill="none" stroke="#d9b86a" stroke-width="1.2"/>');
      for (i = 0; i < 9; i++) s.push('<circle class="cz-bulb2" style="animation-delay:' + (i * 0.27).toFixed(2) + 's" cx="' + (144 + i * 9) + '" cy="' + (106 + Math.round(Math.sin(i / 8 * Math.PI) * 12)) + '" r="2" fill="#fff4cf"/><circle cx="' + (144 + i * 9) + '" cy="' + (106 + Math.round(Math.sin(i / 8 * Math.PI) * 12)) + '" r="7" fill="url(#czl-glow)" opacity=".5"/>');
      s.push("</g>");
      // back bar: carved wood wall with a brass cornice, warm backlight, mirror glints, three lit shelves of bottles
      s.push('<defs><linearGradient id="czl-wood2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1d0e"/><stop offset="1" stop-color="#1c0c05"/></linearGradient>' +
        '<radialGradient id="czl-amber" cx="50%" cy="55%" r="60%"><stop offset="0" stop-color="#ffb347" stop-opacity=".75"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="czl-marble" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4efe6"/><stop offset=".6" stop-color="#d9d1c3"/><stop offset="1" stop-color="#b8ad9a"/></linearGradient>' +
        '<linearGradient id="czl-under" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs>');
      s.push('<rect x="22" y="150" width="316" height="196" rx="6" fill="url(#czl-wood2)" stroke="url(#czl-brass)" stroke-width="2"/>',
        '<rect x="17" y="143" width="326" height="9" rx="2" fill="url(#czl-brass)"/><path d="M24 148 H336" stroke="#3a1d0e" stroke-opacity=".7" stroke-width="3" stroke-dasharray="3 3"/>',
        '<rect x="34" y="162" width="292" height="172" rx="3" fill="#120706"/><rect x="34" y="162" width="292" height="172" fill="url(#czl-amber)"/>',
        '<path d="M44 163 L98 163 L68 333 L44 333Z M206 163 L240 163 L212 333 L190 333Z" fill="#fff" fill-opacity=".05"/>',
        '<rect x="24" y="156" width="8" height="186" rx="1.5" fill="url(#czl-tbody)" stroke="url(#czl-brass)" stroke-width=".6"/><rect x="328" y="156" width="8" height="186" rx="1.5" fill="url(#czl-tbody)" stroke="url(#czl-brass)" stroke-width=".6"/>');
      var BOT = ["#2e8b57", "#8b1a1a", "#d98b2b", "#f2e6b8", "#5a3d8a", "#1f5f8b", "#c0213f", "#86ad4c", "#b5651d", "#ffe08a"];
      [196, 254, 312].forEach(function (shy, row) {
        s.push('<rect x="36" y="' + (shy - 34) + '" width="288" height="2.2" rx="1" fill="url(#czl-led)"/><rect x="36" y="' + (shy - 32) + '" width="288" height="26" fill="url(#czl-ledc)"/>');
        for (var b = 0; b < 15; b++) {
          var bx = 42 + b * 19 + (row % 2) * 6, bt = (b + row * 2) % 4, bc = BOT[(b + row * 3) % BOT.length];
          if (bx > 318) continue;
          var bw = [8.6, 9.6, 7.6, 11.4][bt], bH = [32, 28, 31, 22][bt] + ((b * 7 + row * 5) % 3), bh = r1(bH * [0.62, 0.7, 0.55, 0.78][bt]), sh = [5, 3.5, 6, 2.5][bt], nw = [3.2, 3.8, 2.8, 5][bt];
          var cx = r1(bx + bw / 2), tp = shy - bH;
          s.push('<path d="M' + bx + " " + shy + " L" + bx + " " + (shy - bh) + " Q" + bx + " " + (shy - bh - sh) + " " + r1(cx - nw / 2) + " " + (shy - bh - sh) + " L" + r1(cx - nw / 2) + " " + tp + " L" + r1(cx + nw / 2) + " " + tp + " L" + r1(cx + nw / 2) + " " + (shy - bh - sh) + " Q" + r1(bx + bw) + " " + (shy - bh - sh) + " " + r1(bx + bw) + " " + (shy - bh) + " L" + r1(bx + bw) + " " + shy + ' Z" fill="' + bc + '" opacity=".95"/>',
            '<rect x="' + bx + '" y="' + (shy - bh) + '" width="' + bw + '" height="' + bh + '" rx="1.5" fill="url(#czl-bglass)"/>',
            '<rect x="' + r1(bx + 1) + '" y="' + r1(shy - bh * 0.72) + '" width="' + r1(bw - 2) + '" height="' + r1(bh * 0.36) + '" fill="#f6ecd2" opacity=".85"/>',
            '<rect x="' + r1(bx + 1.2) + '" y="' + r1(shy - bh - sh * 0.4) + '" width="1.3" height="' + r1(bh + sh * 0.4 - 2) + '" rx=".6" fill="#fff" opacity=".4"/>',
            '<rect x="' + r1(cx - nw / 2 - 0.4) + '" y="' + (tp - 1) + '" width="' + r1(nw + 0.8) + '" height="3.4" rx="1" fill="' + (bt % 2 ? "#c9a24a" : "#1a1a1a") + '"/>');
        }
        s.push('<rect x="34" y="' + shy + '" width="292" height="3.6" fill="url(#czl-brass)"/><rect x="34" y="' + (shy + 3.6) + '" width="292" height="3" fill="#000" opacity=".4"/>');
      });
      // the bar counter: marble top with veins and a sheen, brass edge, dark carved wood front with a brass band, foot rail
      var veins = "";
      for (i = Math.floor((X0 - 10) / 90); i < Math.ceil((XR + 10) / 90); i++) veins += "M" + (i * 90 + 10) + " 394 q14 7 30 4 t42 9 ";
      s.push('<ellipse cx="180" cy="398" rx="190" ry="11" fill="url(#czl-amber)" opacity=".55"/>',
        '<path d="M' + (X0 - 10) + ' 392 L' + (XR + 10) + ' 392 L' + (XR + 10) + ' 408 L' + (X0 - 10) + ' 408 Z" fill="url(#czl-marble)"/>',
        '<path d="' + veins + '" fill="none" stroke="#8a7d68" stroke-opacity=".35" stroke-width=".8"/><rect x="' + (X0 - 10) + '" y="392" width="' + (WU + 20) + '" height="3" fill="#fff" opacity=".5"/>',
        '<rect x="' + (X0 - 10) + '" y="406" width="' + (WU + 20) + '" height="3.6" fill="url(#czl-brass)"/>',
        '<rect x="' + (X0 - 10) + '" y="409.6" width="' + (WU + 20) + '" height="118" fill="url(#czl-wood2)"/><rect x="' + (X0 - 10) + '" y="409.6" width="' + (WU + 20) + '" height="12" fill="url(#czl-under)"/>',
        '<rect x="' + (X0 - 10) + '" y="452" width="' + (WU + 20) + '" height="5" rx="2" fill="url(#czl-brass)"/>');
      for (i = Math.floor((X0 - 6) / 60); i < Math.ceil((XR - 6) / 60); i++) {
        var bxp = 6 + i * 60;
        s.push('<rect x="' + bxp + '" y="418" width="48" height="28" rx="3" fill="#000" fill-opacity=".18" stroke="#c9a24a" stroke-opacity=".6"/><path d="M' + (bxp + 3) + " 444 L" + (bxp + 20) + " 420 H" + (bxp + 28) + " L" + (bxp + 11) + ' 444Z" fill="#fff" fill-opacity=".05"/>',
          '<rect x="' + bxp + '" y="466" width="48" height="50" rx="3" fill="#000" fill-opacity=".18" stroke="#c9a24a" stroke-opacity=".6"/><path d="M' + (bxp + 3) + " 514 L" + (bxp + 22) + " 468 H" + (bxp + 31) + " L" + (bxp + 12) + ' 514Z" fill="#fff" fill-opacity=".05"/>');
      }
      s.push('<rect x="' + (X0 - 10) + '" y="520" width="' + (WU + 20) + '" height="6" rx="3" fill="url(#czl-brass)"/><rect x="' + (X0 - 10) + '" y="526" width="' + (WU + 20) + '" height="4" fill="#000" opacity=".35"/>');
      for (i = Math.floor((X0 - 6) / 120); i < Math.ceil((XR - 6) / 120); i++) s.push('<rect x="' + (36 + i * 120) + '" y="509" width="4" height="12" fill="url(#czl-brass)"/>');
      // drinks waiting on the bar: martini with an olive, champagne flute, whiskey with ice, wine glass, a wine bottle
      s.push('<g transform="translate(20 392)"><ellipse cx="0" cy="2" rx="9" ry="1.6" fill="#000" opacity=".25"/><path d="M-9 -26 L9 -26 L1 -12 L1 -2 L6 0 L-6 0 L-1 -2 L-1 -12 Z" fill="#9fd8ff" fill-opacity=".55" stroke="#fff" stroke-width=".8"/><path d="M-7 -24.5 H7 L5 -21 H-5Z" fill="#cfeeff" fill-opacity=".55"/><path d="M-6 -25 L-1 -14" stroke="#fff" stroke-opacity=".7" stroke-width="1"/><path d="M-1 -26 L4 -17" stroke="#6b4a1a" stroke-width=".7"/><circle cx="2" cy="-21" r="2.2" fill="#6b8e23"/><circle cx="2.7" cy="-21.4" r=".7" fill="#c0392b"/></g>',
        '<g transform="translate(40 392)"><ellipse cx="0" cy="2" rx="7" ry="1.4" fill="#000" opacity=".25"/><path d="M-4 -34 L4 -34 L3 -12 L1 -10 L1 -2 L5 0 L-5 0 L-1 -2 L-1 -10 L-3 -12 Z" fill="#ffe08a" fill-opacity=".75" stroke="#fff" stroke-width=".8"/><path d="M-2.4 -33 V-14" stroke="#fff" stroke-opacity=".7" stroke-width=".9"/><circle cx="0" cy="-26" r=".9" fill="#fff"/><circle cx="1" cy="-20" r=".7" fill="#fff"/><circle cx="-.6" cy="-15" r=".6" fill="#fff"/></g>',
        '<g transform="translate(320 392)"><ellipse cx="0" cy="2" rx="8" ry="1.4" fill="#000" opacity=".25"/><path d="M-7 -22 Q-9 -12 -2 -10 L-1 -2 L-5 0 L5 0 L1 -2 L2 -10 Q9 -12 7 -22 Z" fill="#c0213f" fill-opacity=".5" stroke="#fff" stroke-width=".8"/><path d="M-7.6 -16 Q-6.5 -11.5 -2 -10.6 L2 -10.6 Q6.5 -11.5 7.6 -16Z" fill="#7a0f2a" fill-opacity=".85"/><path d="M-5 -20 Q-6.5 -13 -3 -11.5" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".9"/></g>',
        '<g transform="translate(338 392)"><ellipse cx="0" cy="2" rx="11" ry="1.5" fill="#000" opacity=".25"/><rect x="-9" y="-16" width="18" height="16" rx="2" fill="#d98b2b" fill-opacity=".6" stroke="#fff" stroke-width=".8"/><rect x="-8.2" y="-3.6" width="16.4" height="3" rx="1.5" fill="#fff" fill-opacity=".3"/><rect x="-6" y="-14" width="7" height="6" rx="1" fill="#e8f6ff" opacity=".8"/><rect x="1.5" y="-10" width="6" height="5.5" rx="1" fill="#e8f6ff" opacity=".6"/><path d="M-7.6 -15 V-3" stroke="#fff" stroke-opacity=".6" stroke-width="1"/></g>',
        '<g transform="translate(-14 392)"><ellipse cx="0" cy="2" rx="9" ry="1.6" fill="#000" opacity=".3"/><rect x="-6" y="-52" width="12" height="40" rx="5" fill="#0f3d20"/><rect x="-6" y="-52" width="12" height="40" rx="5" fill="url(#czl-bglass)"/><rect x="-3" y="-64" width="6" height="14" rx="1.5" fill="#0f3d20"/><rect x="-3.2" y="-66" width="6.4" height="6" rx="1" fill="url(#czl-brass)"/><rect x="-6" y="-12" width="12" height="12" rx="2" fill="#0f3d20"/><rect x="-6" y="-12" width="12" height="12" rx="2" fill="url(#czl-bglass)"/><rect x="-5.4" y="-36" width="10.8" height="13" fill="#f3e6c4"/><rect x="-5.4" y="-31" width="10.8" height="1.2" fill="#c9a24a"/><rect x="-3.8" y="-50" width="1.4" height="34" rx=".7" fill="#fff" opacity=".35"/></g>');
      // stools all along the bar (the same spacing keeps going on wide screens): leather cushion, chrome pole, brass foot ring
      for (k = Math.floor((X0 - 40) / STOOL_GAP) - 1; k <= Math.ceil((XR - 40) / STOOL_GAP) + 1; k++) {
        var x = r1(40 + k * STOOL_GAP);
        if (x < X0 - 30 || x > XR + 30) continue;
        s.push('<ellipse cx="' + x + '" cy="612" rx="26" ry="6" fill="url(#czl-shd)"/><ellipse cx="' + x + '" cy="610" rx="16" ry="4" fill="url(#czl-chrome)"/><rect x="' + (x - 2.5) + '" y="540" width="5" height="70" fill="url(#czl-chrome)"/>',
          '<ellipse cx="' + x + '" cy="584" rx="13" ry="3.2" fill="none" stroke="url(#czl-brass)" stroke-width="2.4"/>',
          '<ellipse cx="' + x + '" cy="542" rx="26" ry="9" fill="#3c1508"/><ellipse cx="' + x + '" cy="538" rx="26" ry="9" fill="#5e200c"/><ellipse cx="' + x + '" cy="534" rx="24" ry="7" fill="url(#czl-seat)" stroke="#e8c05a" stroke-opacity=".8" stroke-width=".8"/>',
          '<ellipse cx="' + x + '" cy="534" rx="19" ry="5" fill="none" stroke="#000" stroke-opacity=".2" stroke-width=".8"/><ellipse cx="' + (x - 7) + '" cy="531.5" rx="10" ry="2.4" fill="#fff" opacity=".25"/>');
      }
      // velvet ropes on brass posts all along the front, with the gap in the middle as the way in
      var posts = [];
      for (k = Math.floor((X0 - 46) / ROPE_GAP) - 1; k <= Math.ceil((XR - 46) / ROPE_GAP) + 1; k++) posts.push(46 + k * ROPE_GAP);
      posts = posts.filter(function (x) { return x > X0 - ROPE_GAP && x < XR + ROPE_GAP; });
      for (k = 0; k + 1 < posts.length; k++) {
        if (posts[k] === 46) continue; // the way in: no rope between the two middle posts
        var a1 = posts[k], a2 = posts[k + 1];
        s.push('<path d="M' + a1 + ' 600 Q' + r1((a1 + a2) / 2) + ' 618 ' + a2 + ' 600" fill="none" stroke="#a8401f" stroke-width="4"/><path d="M' + a1 + ' 598.6 Q' + r1((a1 + a2) / 2) + ' 616.6 ' + a2 + ' 598.6" fill="none" stroke="#ffc2a8" stroke-opacity=".45" stroke-width="1.1"/>');
      }
      posts.forEach(function (x) { if (x >= X0 - 10 && x <= XR + 10) s.push('<ellipse cx="' + x + '" cy="641" rx="9" ry="2.6" fill="url(#czl-shd)"/><rect x="' + (x - 2.5) + '" y="596" width="5" height="44" fill="url(#czl-chrome)"/><rect x="' + (x - 2.5) + '" y="596" width="5" height="44" fill="url(#czl-brass)" opacity=".7"/><circle cx="' + x + '" cy="594" r="5" fill="#f3e6c4"/><circle cx="' + (x - 1.6) + '" cy="592.4" r="1.6" fill="#fff" opacity=".8"/>'); });
      LBL.push(plate(180, 382, "THE BAR · ORDER A DRINK", "#d9b86a", 13, 0));
      ZONES.push(["bar", 0, 140, 360, 420]);
    }
    // the vignette, the labels, and the tap zones on top
    s.push('<rect x="' + X0 + '" y="' + (-PAD) + '" width="' + WU + '" height="' + TH + '" fill="url(#czl-vig)" pointer-events="none"/>');
    s.push(LBL.join(""));
    ZONES.forEach(function (zn2) { s.push(spotOpen(zn2[0]) + '<rect x="' + zn2[1] + '" y="' + zn2[2] + '" width="' + zn2[3] + '" height="' + zn2[4] + '" fill="#000" fill-opacity="0.001"/></g>'); });
    s.push("</svg>");
    return s.join("");
  }
  // ---------- hands still open ----------
  // A bet and its result are booked in one go: the moment the result is known, the coins are paid, and the
  // table only shows it afterwards. Hands that wait for a choice from you (blackjack, higher/lower, video poker,
  // a craps point) are kept on this device, so closing the app or walking away never loses the bet.
  var HAND_KEY = "rootrush_czhand", MEM_HANDS = {};
  function readHands() {
    try { var v = globalThis.localStorage.getItem(HAND_KEY); var o = v ? JSON.parse(v) : {}; return o && typeof o === "object" ? o : {}; } catch (e) { return MEM_HANDS; }
  }
  function writeHands(h) { MEM_HANDS = h; try { globalThis.localStorage.setItem(HAND_KEY, JSON.stringify(h)); } catch (e) { /* private mode: kept in memory */ } }
  function keepHand(game, rec) { var h = readHands(); h[game] = rec; writeHands(h); }
  // take the hand off the books; false when it is not there any more (already paid, for example in another tab)
  function closeHand(game, id) { var h = readHands(); if (!h[game] || h[game].id !== id) return false; delete h[game]; writeHands(h); return true; }
  function handOpen(game, id) { var h = readHands(); return !!h[game] && h[game].id === id; }
  var handSeq = 0;
  function handId() { return Date.now().toString(36) + "-" + (++handSeq) + "-" + Math.floor(Math.random() * 1e6).toString(36); }

  // ---------- rules and odds shown on every table ----------
  var HOW = {
    bj: { rows: [["Win", "1 to 1"], ["Blackjack (ace + 10 card)", "3 to 2"], ["Same total", "bet comes back"]], back: RETURNS.bj, note: "with careful play",
      text: "Get closer to 21 than the dealer without going over. Aces count 1 or 11. The dealer stops at 17. Double adds the same bet again and gives you one last card. Every hand uses a fresh deck." },
    hl: { rows: [["Right guess", "pot grows by the number on the button"], ["Same rank", "×11.96, 1 in 13"], ["Highest pot", "×50, then it pays out by itself"]], back: RETURNS.hl, note: "on every guess",
      text: "Guess if the next card is higher or lower. Ace is 1, jack 11, queen 12, king 13. The same rank loses unless you picked Same rank. Cash out any time after a right guess. A wrong guess loses the whole pot, and each extra guess costs another 8% on average." },
    sl: { rows: [], back: RETURNS.sl, note: "1 spin in 10 wins",
      text: "Three of the same on the middle line pays. Every reel stops at random, and the rows above and below are random too: they mean nothing." },
    vp: { rows: [], back: RETURNS.vp, note: "with perfect holds",
      text: "You get five cards. Tap the ones to keep, then draw new ones for the rest. The table on the machine shows what each hand pays, for every coin bet. A pair of jacks or better gives your bet back." },
    ro: { rows: [["Red, black, odd, even", "1 to 1, 18 in 37"], ["One number", "35 to 1, 1 in 37"]], back: RETURNS.ro, note: "on every bet",
      text: "Pick a color, odd or even, or one number. 0 is green and loses every bet except the number 0. The wheel has no memory: past numbers say nothing about the next one." },
    ba: { rows: [["Player", "1 to 1"], ["Banker", "0.95 to 1"], ["Tie", "8 to 1"]], back: RETURNS.ba, note: "Banker. Player " + RETURNS.baP + "%, Tie " + RETURNS.baT + "%",
      text: "Closest to 9 wins. Aces count 1, tens and faces count 0, and only the last digit of the total counts. You bet on a side, the cards play themselves. A tie gives Player and Banker bets back. Part coins are rounded down." },
    cr: { rows: [["Pass line", "1 to 1"], ["Win chance", "244 in 495"]], back: RETURNS.cr, note: "on the pass line",
      text: "First roll: 7 or 11 wins, 2, 3 or 12 loses. Any other total becomes the point. Then keep rolling, with no new bet: the point again wins, a 7 loses." }
  };
  var TITLE = { bj: "Blackjack", hl: "Higher · Lower", sl: "Lucky Roots", vp: "Jacks or Better", ro: "Roulette", ba: "Baccarat", cr: "Craps" };
  // table size in its own units: width at least 360, height at least this; it is scaled to the screen
  var BOX_W = 360, BOX_W_MAX = 540, BOX_H = { bj: 430, hl: 335, sl: 352, vp: 376, ro: 412, ba: 364, cr: 346 }, BOX_H_MAX = 560;

  // ---------- UI ----------
  function mount(el, api) {
    var tok = {};
    el.__czTok = tok;
    function live() { return el.__czTok === tok; }
    // live() stays true after you leave the casino (the page is only hidden), so ask if it is on screen too
    function shown() { return live() && el.getClientRects().length > 0; }
    var reduce = false;
    try { reduce = !!(globalThis.matchMedia && globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { /* ignore */ }

    // ----- the clock: every step of a hand goes through later(), so a tap can jump to the end -----
    var steps = [], anims = [], fast = false, busyAt = 0;
    function later(fn, t) {
      var s = { fn: fn, at: Date.now() + (reduce || fast ? 0 : t), id: 0 };
      s.id = setTimeout(function () {
        var i = steps.indexOf(s); if (i < 0) return;
        steps.splice(i, 1);
        if (!live()) return;
        if (!shown()) { steps.push(s); return finishNow(); } // you left: finish the picture quietly, run nothing in the background
        fn();
      }, reduce || fast ? 0 : t);
      steps.push(s);
    }
    function finishNow() {
      if (!steps.length) return;
      fast = true; el.classList.add("cz-fast");
      anims.splice(0).forEach(function (a) { try { a.finish(); } catch (e) { /* ignore */ } });
      var guard = 0;
      while (steps.length && guard++ < 400) {
        steps.sort(function (a, b) { return a.at - b.at; });
        var s = steps.shift(); clearTimeout(s.id);
        try { s.fn(); } catch (e) { fast = false; el.classList.remove("cz-fast"); throw e; }
      }
      fast = false; void el.offsetWidth; el.classList.remove("cz-fast");
    }
    function skip() { if (steps.length && Date.now() - busyAt > SKIP_AFTER_MS) finishNow(); }
    // purely decorative timers (sparks, chips sliding away): never part of a hand, never block anything
    function fx(fn, t) { setTimeout(function () { if (shown()) fn(); }, reduce ? 0 : t); }
    function anim(n, frames, o) {
      if (!n || reduce || fast || !n.animate || !shown()) return null;
      var a = n.animate(frames, Object.assign({ fill: "backwards", easing: "linear" }, o));
      anims.push(a);
      a.onfinish = a.oncancel = function () { var i = anims.indexOf(a); if (i >= 0) anims.splice(i, 1); };
      return a;
    }
    function snd(k) { if (fast || !shown()) return; try { api.sound(k); } catch (e) { /* ignore */ } }
    function toast(h) { if (!shown()) return; try { api.toast(h); } catch (e) { /* ignore */ } }

    // ----- coins -----
    // held = coins already paid for a result the table has not shown yet
    var held = 0, visit = 0, last = 0, openedAt = 0;
    function shownCoins() { return Math.max(0, api.coins() - held); }
    function charge(n, why) { if (!api.spend(n, why)) { toast("Not enough coins"); return false; } visit -= n; return true; }
    function book(back, why) { back = Math.floor(back); if (back > 0) { api.earn(back, why); held += back; } return back; }

    var view = "lobby", navBusy = false, doneAt = 0, rulesOpen = false;
    var g = { bet: MIN_BET, all: false };
    function fresh(o) { return Object.assign({ phase: "bet", bet: 0, res: null }, o); }
    var S = {
      bj: fresh({ p: [], d: [], deck: [], reveal: false, visP: [], visD: [] }),
      hl: fresh({ cur: null, streak: 0, mult: 1, run: [] }),
      sl: fresh({ reels: [SLOT_SYMBOLS[0].sym, SLOT_SYMBOLS[1].sym, SLOT_SYMBOLS[2].sym], top: [SLOT_SYMBOLS[1].sym, SLOT_SYMBOLS[2].sym, SLOT_SYMBOLS[0].sym], bot: [SLOT_SYMBOLS[2].sym, SLOT_SYMBOLS[0].sym, SLOT_SYMBOLS[1].sym] }),
      vp: fresh({ deck: [], hand: [], held: [false, false, false, false, false], rank: null }),
      ro: fresh({ sel: null, n: null, rot: 0, arm: 0, hist: [], wheel: false }),
      ba: fresh({ on: "player", round: null, visP: [], visB: [], hist: [] }),
      cr: fresh({ point: null, d: [4, 3], rolled: 0, trail: [] })
    };
    var bj = S.bj, hl = S.hl, sl = S.sl, vp = S.vp, ro = S.ro, ba = S.ba, cr = S.cr;
    // hands left open last time go back on their tables exactly as they were
    (function () {
      var h = readHands();
      if (h.bj) Object.assign(bj, h.bj, { phase: "play", reveal: false, res: null });
      if (h.hl) Object.assign(hl, h.hl, { phase: "play", res: null });
      if (h.vp) Object.assign(vp, h.vp, { phase: "hold", res: null });
      if (h.cr) Object.assign(cr, h.cr, { phase: "point", res: null });
    })();
    function inHand(k) { var p = S[k].phase; return p !== "bet" && p !== "done"; }
    function busy() { return S[view] ? S[view].phase === "anim" : false; }
    function toBusy(k) { S[k].phase = "anim"; S[k].res = null; busyAt = Date.now(); }

    el.innerHTML = '<div class="cz-bg" aria-hidden="true"></div><div class="cz"><div class="cz-stage" id="cz-stage"></div></div>';
    var bgEl = el.firstChild, rootEl = el.children[1], stage = rootEl.querySelector("#cz-stage");
    function $(sel) { return stage.querySelector(sel); }
    function setHtml(sel, h) { var n = $(sel); if (n) n.innerHTML = h; }
    function headHtml() {
      return '<div class="cz-head">' + (view === "lobby" ? "<span></span>" : '<button class="cz-hb cz-back" data-a="back">' + ICO.back + "Floor</button>") +
        (HOW[view] ? '<button class="cz-hb cz-q" data-a="rules" aria-label="Rules and odds">Rules</button>' : "") + '<div class="cz-plaque">' + COIN_SVG + '<b id="cz-coins"></b></div></div>';
    }
    function updCoins() { var n = $("#cz-coins"); if (n) n.textContent = fmt(shownCoins()); }

    // ----- betting bar: always the same height, whatever the table is doing -----
    function normBet() { var c = shownCoins(); if (!g.all && g.bet > c) g.bet = c >= MIN_BET ? c : 0; }
    function curBet() { var c = shownCoins(); return g.all ? c : Math.min(g.bet, c); }
    function canBet() { return shownCoins() >= MIN_BET; }
    function betDock(label, action, ready, why) {
      normBet();
      var c = shownCoins(), b = curBet(), ok = b >= MIN_BET && ready !== false;
      if (!canBet()) return '<div class="cz-d1 cz-broke">Out of coins. Right answers in a Rush earn more.</div><button class="cz-go quiet" data-a="back">Back to the floor</button>';
      var h = '<div class="cz-d1">';
      CHIPS.forEach(function (v) { h += '<button class="cz-chb" data-a="chip" data-v="' + v + '" aria-label="Add ' + v + ' to the bet"' + (g.all || b + v > c ? " disabled" : "") + ">" + chipTop(v, v) + "</button>"; });
      h += b || !last || last > c ? '<button class="cz-sm" data-a="clear"' + (b ? "" : " disabled") + ">Clear</button>" : '<button class="cz-sm" data-a="rebet">Rebet ' + fmt(last) + "</button>";
      h += '<button class="cz-sm' + (g.all ? " on" : "") + '" data-a="allin" aria-pressed="' + g.all + '">All in</button></div>';
      return h + '<button class="cz-go" data-a="' + action + '"' + (ok ? "" : " disabled") + "><span>" + (ok ? label : b < MIN_BET ? "Tap chips to bet" : why) + "</span>" + (ok ? "<b>" + fmt(b) + "</b>" : "") + "</button>";
    }
    function busyDock(t) { return '<div class="cz-d1 cz-wait-t">' + (t || "") + '</div><button class="cz-go quiet" data-a="skip">Skip to the result</button>'; }
    function setDock(h) {
      var d = $("#cz-dock"); if (!d) return;
      var f = d.contains(document.activeElement) ? document.activeElement.getAttribute("data-a") + "|" + document.activeElement.getAttribute("data-v") : null;
      d.innerHTML = h;
      if (f) { var q = f.split("|"), n = d.querySelector('[data-a="' + q[0] + '"]' + (q[1] !== "null" ? '[data-v="' + q[1] + '"]' : "")); if (!n || n.disabled) n = d.querySelector(".cz-go:not([disabled])"); if (n) n.focus({ preventScroll: true }); }
    }
    function takeBet(k, why) {
      if (inHand(k) || Date.now() - doneAt < REBET_GUARD_MS && doneAt) return 0; // a fast double tap never starts a second bet
      var b = curBet();
      if (b < MIN_BET || !charge(b, why)) return 0;
      last = b; if (g.all) { g.all = false; g.bet = b; }
      snd("chip");
      return b;
    }

    // ----- the result line and what a win, a push and a loss feel like -----
    function resLine(text, cls, amt) {
      var n = $("#cz-res"); if (!n) return;
      n.className = "cz-res " + (cls || "");
      n.innerHTML = (amt ? "<b>" + amt + "</b> " : "") + "<span>" + text + "</span>";
    }
    function showRes(k, idle) { var r = S[k].res; if (r) resLine(r.text, r.cls, r.amt); else resLine(idle, "idle"); }
    // the hand is over: back is already booked, now show it
    function outcome(k, stake, back, text) {
      var net = back - stake;
      held = Math.max(0, held - back); visit += back;
      S[k].phase = "done"; doneAt = Date.now();
      S[k].res = net > 0 ? { cls: "win", amt: "+" + fmt(net), text: text } : net === 0 ? { cls: "push", amt: "Push", text: text } : { cls: "lose", amt: "−" + fmt(-net), text: text };
      snd(net > 0 ? "win" : net === 0 ? "chip" : "lose");
      var wasFast = fast;
      refresh();
      var rl = $("#cz-res");
      if (rl && !reduce) { rl.classList.remove("hit"); void rl.offsetWidth; rl.classList.add("hit"); }
      if (net > 0 && view === k) celebrate(net, net / stake, wasFast);
    }
    // sized to the win: under 3x the bet only the result line lights up
    function celebrate(net, times) {
      if (times < WIN_MID || reduce || !shown()) return;
      var box = $("#cz-fx"); if (!box || !box.animate) return;
      var big = times >= WIN_BIG, n = big ? 26 : 12, h = '<div class="cz-pop' + (big ? " big" : "") + '"><small>' + (big ? "Big win" : "Nice win") + "</small><b>+" + fmt(net) + "</b></div>", i;
      for (i = 0; i < n; i++) h += '<svg class="cz-sh" viewBox="-12 -12 24 24">' + stone(i % 3 ? 7 : 10, i % 3 ? 10 : 7, 4, 3, i % 4 === 0 ? CORAL : i % 4 === 1 ? "#c7a45a" : "#c5cdc9") + "</svg>";
      box.innerHTML = h;
      box.querySelectorAll(".cz-sh").forEach(function (s, j) {
        var a = j / n * 6.283 + Math.random() * 0.4, d = (big ? 150 : 105) * (0.6 + Math.random() * 0.6), x = Math.cos(a) * d, y = Math.sin(a) * d * 0.8;
        s.animate([{ transform: "translate(0,0) scale(.2) rotate(0deg)", opacity: 0 }, { transform: "translate(" + x * 0.8 + "px," + (y * 0.8 - 20) + "px) scale(1) rotate(" + (x > 0 ? 200 : -200) + "deg)", opacity: 1, offset: 0.45 }, { transform: "translate(" + x + "px," + (y + 90) + "px) scale(.7) rotate(" + (x > 0 ? 420 : -420) + "deg)", opacity: 0 }],
          { duration: (big ? 1700 : 1200) + Math.random() * 300, easing: "cubic-bezier(.2,.6,.4,1)", fill: "both" });
      });
      fx(function () { if (box.innerHTML) box.innerHTML = ""; }, big ? 2100 : 1600);
    }
    // chips on the betting spot. After a hand they slide to you or to the house, then the next bet lies there, faded.
    function spot(sel, k) {
      var n = $(sel); if (!n) return;
      var s = S[k], idle = s.phase === "bet" || s.phase === "done", amt = idle ? (canBet() ? curBet() : 0) : s.bet, key = amt + (idle ? "g" : "");
      if (n.__k === key || n.__busy) return;
      n.__k = key; n.innerHTML = spotHtml(amt, idle ? "ghost" : "");
      if (amt) anim(n.firstChild, [{ transform: "translateY(-16px)" }, { transform: "none" }], { duration: 170, easing: "ease-in" });
    }
    function settleChips(sel, k, stake, back) {
      var n = $(sel); if (!n || reduce || fast) return;
      n.__busy = true;
      n.innerHTML = spotHtml(stake) + (back > stake ? spotHtml(back - stake) : "");
      var a = n.children[0], b = n.children[1], y = back > 0 ? 170 : -200;
      if (b) b.animate([{ transform: "translateY(-150px)", opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" });
      [a, b].forEach(function (c, i) { if (c) c.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(" + y + "px) scale(.85)", opacity: 0 }], { duration: 420, delay: (back > stake ? 850 : 480) + i * 70, easing: "cubic-bezier(.5,0,.8,.4)", fill: "forwards" }); });
      setTimeout(function () { n.__busy = false; n.__k = null; if (live() && n.isConnected && S[k]) spot(sel, k); }, back > stake ? 1420 : 1000);
    }

    // ----- cards -----
    // the shoe is the starting point; the card slides in an arc, then turns over
    function dealTo(hand, c, hole, delay, then, shoeSel) {
      var n = cardNode(c, hole);
      hand.appendChild(n); fan(hand);
      var shoe = $(shoeSel || "#cz-shoe");
      if (!reduce && !fast && shoe && n.animate) {
        var k = fitK, a = n.getBoundingClientRect(), s = shoe.getBoundingClientRect(), dx = (s.left + s.width / 2 - a.left - a.width / 2) / k, dy = (s.top + s.height / 2 - a.top - a.height / 2) / k;
        anim(n, [{ transform: "translate(" + dx + "px," + dy + "px) rotate(38deg) scale(.8)", opacity: 0 }, { opacity: 1, offset: 0.12 }, { transform: "translate(" + dx * 0.28 + "px," + dy * 0.12 + "px) rotate(9deg) scale(1.06)", offset: 0.6 }, { transform: "none", opacity: 1 }], { duration: SLIDE_MS, delay: delay, easing: "cubic-bezier(.25,.7,.35,1)" });
      } else n.classList.add("noanim");
      later(function () { if (!hole) n.classList.add("up"); snd("click"); if (then) then(); }, delay + SLIDE_MS - 60);
      return n;
    }
    function putCards(sel, cards, holeAt) {
      var h = $(sel); if (!h) return; h.innerHTML = "";
      cards.forEach(function (c, i) { var n = cardNode(c, i === holeAt); n.className += " noanim" + (i === holeAt ? "" : " up"); h.appendChild(n); });
      fan(h);
    }
    // overlap so any number of cards fits the space
    function fan(h) {
      var n = h.children.length, cw = n ? h.children[0].offsetWidth : 0, gap = 8;
      if (n > 1 && cw) { gap = Math.min(8, (h.clientWidth - cw) / (n - 1) - cw); if (n > 2) gap = Math.min(gap, -cw * 0.42); }
      h.style.setProperty("--ov", r2(gap) + "px");
    }
    function badge(sel, name, v) { var n = $(sel); if (n) n.innerHTML = "<span>" + name + "</span>" + (v === null ? "" : "<b>" + v + "</b>"); }

    // ===== blackjack =====
    function bjSkel() {
      return '<div class="cz-shoe" id="cz-shoe"><i></i><i></i><i></i></div><div class="cz-seat"><div class="cz-badge" id="bj-dl"></div><div class="cz-hand" id="bj-d"></div></div>' +
        '<div class="cz-mid"><div class="cz-arc"><svg viewBox="0 0 300 46" aria-hidden="true"><path id="cza-1" d="M10 12Q150 50 290 12" fill="none"/><text class="cz-arc-t" text-anchor="middle"><textPath href="#cza-1" startOffset="50%">BLACKJACK PAYS 3 TO 2</textPath></text></svg><small>Dealer stands on 17</small></div><div class="cz-spot" id="cz-spot"></div></div>' +
        '<div class="cz-seat"><div class="cz-hand" id="bj-p"></div><div class="cz-badge" id="bj-pl"></div></div>';
    }
    function bjRestore() {
      var hole = bj.phase === "play" && !bj.reveal;
      putCards("#bj-p", bj.p, -1); putCards("#bj-d", bj.d, hole ? 1 : -1);
      bj.visP = bj.p.slice(); bj.visD = hole ? bj.d.slice(0, 1) : bj.d.slice();
    }
    function bjLabels() { badge("#bj-dl", "Dealer", bj.visD.length ? handValue(bj.visD) : null); badge("#bj-pl", "You", bj.visP.length ? handValue(bj.visP) : null); }
    function bjRefresh() {
      bjLabels(); spot("#cz-spot", "bj");
      if (bj.phase === "bet" || bj.phase === "done") { showRes("bj", "Place your bet"); return setDock(betDock(bj.phase === "done" ? "Deal again" : "Deal", "bj-deal")); }
      if (bj.phase === "anim") { resLine(bj.say || "Dealing", "idle"); return setDock(busyDock()); }
      var v = handValue(bj.p), can = bj.p.length === 2 && shownCoins() >= bj.bet;
      resLine("You have " + v + ", the dealer shows " + handValue(bj.d.slice(0, 1)), "idle");
      setDock('<div class="cz-d2 c3"><button data-a="bj-hit">Hit</button><button data-a="bj-stand">Stand</button><button data-a="bj-dbl"' + (can ? "" : " disabled") + ">Double<small>" + (bj.p.length > 2 ? "first two cards only" : can ? "+" + fmt(bj.bet) : "not enough coins") + "</small></button></div>");
    }
    function bjKeep() { keepHand("bj", { id: bj.id, bet: bj.bet, base: bj.base, deck: bj.deck, p: bj.p, d: bj.d }); }
    // the player is finished: play the dealer's cards, pay, and only then show it. extra = cards the dealer draws
    function bjFinish(wait) {
      if (!closeHand("bj", bj.id)) return bjGone();
      var extra = [];
      if (handValue(bj.p) <= 21 && !isBlackjack(bj.p) && !isBlackjack(bj.d)) while (dealerShouldHit(bj.d)) { var c = bj.deck.pop(); bj.d.push(c); extra.push(c); }
      var back = book(settleBlackjack(bj.p, bj.d, bj.bet), "blackjack"), stake = bj.bet;
      bj.phase = "anim"; bj.res = null; busyAt = Date.now(); bj.say = handValue(bj.p) > 21 ? "Over 21" : "Dealer's turn"; bjRefresh();
      later(function () {
        bj.reveal = true;
        var n = $("#bj-d") && $("#bj-d").children[1];
        if (n) { n.querySelector(".cz-cf").innerHTML = faceSvg(bj.d[1]); n.setAttribute("role", "img"); n.setAttribute("aria-label", cardName(bj.d[1])); n.classList.add("up"); }
        snd("click"); bj.visD = bj.d.slice(0, 2); bjLabels();
        extra.forEach(function (c, i) { later(function () { dealTo($("#bj-d"), c, false, 0, function () { bj.visD.push(c); bjLabels(); }); }, DEALER_STEP_MS * (i + 0.8)); });
        later(function () {
          var pv = handValue(bj.p), dv = handValue(bj.d), t = pv > 21 ? "You went over with " + pv : isBlackjack(bj.p) && back > stake ? "Blackjack" : isBlackjack(bj.d) && back === 0 ? "Dealer has blackjack" : dv > 21 ? "Dealer goes over with " + dv : back === stake ? "Both have " + pv + ", bet back" : pv + " against " + dv;
          bj.visD = bj.d.slice(); bj.visP = bj.p.slice();
          settleChips("#cz-spot", "bj", stake, back);
          outcome("bj", stake, back, t);
        }, extra.length ? DEALER_STEP_MS * (extra.length + 0.7) + SLIDE_MS : 520);
      }, wait);
    }
    // this hand was already finished somewhere else (another tab): clear the table, pay nothing
    function bjGone() { Object.assign(bj, { phase: "bet", p: [], d: [], visP: [], visD: [], res: null }); toast("That hand is already finished"); if (view === "bj") render(); }
    function bjDeal() {
      var b = takeBet("bj", "blackjack"); if (!b) return;
      var deck = makeDeck();
      Object.assign(bj, { id: handId(), bet: b, base: b, deck: deck, reveal: false, visP: [], visD: [], say: "Dealing" });
      bj.p = [deck.pop(), deck.pop()]; bj.d = [deck.pop(), deck.pop()];
      bjKeep(); toBusy("bj");
      var natural = isBlackjack(bj.p) || isBlackjack(bj.d);
      setHtml("#bj-p", ""); setHtml("#bj-d", ""); updCoins(); bjRefresh();
      [["p", 0], ["d", 0], ["p", 1], ["d", 1]].forEach(function (q, i) {
        var c = bj[q[0]][q[1]], hole = q[0] === "d" && q[1] === 1;
        dealTo($(q[0] === "p" ? "#bj-p" : "#bj-d"), c, hole, i * DEAL_STEP_MS, function () { if (!hole) (q[0] === "p" ? bj.visP : bj.visD).push(c); bjLabels(); });
      });
      if (natural) return bjFinish(3 * DEAL_STEP_MS + SLIDE_MS + 500);
      later(function () { bj.phase = "play"; bjRefresh(); }, 3 * DEAL_STEP_MS + SLIDE_MS + 260);
    }
    function bjHit() {
      if (bj.phase !== "play") return;
      if (!handOpen("bj", bj.id)) return bjGone();
      var c = bj.deck.pop(); bj.p.push(c); bjKeep();
      toBusy("bj"); bj.say = "Hit"; bjRefresh();
      dealTo($("#bj-p"), c, false, 0, function () { bj.visP.push(c); bjLabels(); });
      if (handValue(bj.p) >= 21) return bjFinish(SLIDE_MS + 420);
      later(function () { bj.phase = "play"; bjRefresh(); }, SLIDE_MS + 280);
    }
    function bjStand() { if (bj.phase !== "play") return; snd("click"); bjFinish(120); }
    function bjDouble() {
      if (bj.phase !== "play" || bj.p.length !== 2) return;
      if (!handOpen("bj", bj.id)) return bjGone();
      if (!charge(bj.bet, "blackjack double")) return bjRefresh();
      snd("chip"); bj.bet *= 2;
      var c = bj.deck.pop(); bj.p.push(c); bjKeep(); updCoins();
      dealTo($("#bj-p"), c, false, 0, function () { bj.visP.push(c); bjLabels(); });
      bjFinish(SLIDE_MS + 420);
    }

    // ===== higher / lower =====
    function hlPot() { return Math.floor(hl.bet * hl.mult); }
    function x2(m) { return "×" + m.toFixed(2); }
    function hlSkel() {
      return sign("Higher · Lower") + '<div class="cz-hlrow"><div class="cz-slot"><div class="cz-deck" id="cz-shoe">' + BACK_SVG + '</div><small>Deck</small></div><div class="cz-slot"><div class="cz-hand" id="hl-cur"></div><small id="hl-curv">Now</small></div><div class="cz-slot"><div class="cz-hand" id="hl-next"></div><small>Next</small></div></div>' +
        '<div class="cz-potrow"><div class="cz-spot" id="cz-spot"></div><div class="cz-pot"><small id="hl-potl"></small><b id="hl-pot"></b></div></div><div class="cz-run" id="hl-run"></div>';
    }
    function hlRestore() {
      putCards("#hl-cur", hl.cur ? [hl.cur] : [], -1);
      setHtml("#hl-next", hl.cur && hl.phase === "play" ? "" : '<div class="cz-hole"></div>');
      if (!hl.cur) setHtml("#hl-cur", '<div class="cz-hole"></div>');
      if (hl.cur && hl.phase === "play") putCards("#hl-next", [hl.cur], 0);
    }
    function hlValue(c) { return c && (c.r === 1 || c.r > 10) ? "Now · counts " + c.r : "Now"; }
    function hlRefresh() {
      var on = inHand("hl"); spot("#cz-spot", "hl");
      setHtml("#hl-potl", on ? "Pot " + x2(hl.mult) : "Your bet"); setHtml("#hl-pot", fmt(on ? hlPot() : canBet() ? curBet() : 0)); setHtml("#hl-curv", hlValue(hl.cur));
      setHtml("#hl-run", (on || hl.phase === "done") && hl.run.length ? hl.run.slice(-9).map(function (c) { return '<i class="' + (isRed(c.s) ? "red" : "") + '">' + rankLabel(c.r) + "</i>"; }).join("") : "<span>Ace is 1, king is 13. Same rank loses unless you pick it.</span>");
      if (!on) { showRes("hl", "Place your bet"); return setDock(betDock(hl.phase === "done" ? "Play again" : "Turn a card", "hl-start")); }
      var o = hiloOdds(hl.cur), r = hl.cur.r, off = hl.phase === "anim";
      resLine(hl.say || "Higher or lower than " + rankLabel(r) + "?", hl.sayCls || "idle");
      if (off) return setDock(busyDock());
      function b(k, ico, t, m, n) { return '<button data-a="hl-' + k + '"' + (m ? "" : " disabled") + "><span>" + ico + t + "</span><small>" + (m ? x2(m) + " · " + n + " in 13" : "not possible") + "</small></button>"; }
      setDock('<div class="cz-d2 g2">' + b("higher", ICO.up, "Higher", o.higher, 13 - r) + b("lower", ICO.down, "Lower", o.lower, r - 1) + b("same", ICO.same, "Same rank", o.same, 1) +
        '<button class="go" data-a="hl-cash"' + (hl.streak < 1 ? " disabled" : "") + "><span>Cash out</span><small>" + (hl.streak < 1 ? "after one right guess" : fmt(hlPot()) + " coins") + "</small></button></div>");
    }
    function hlKeep() { keepHand("hl", { id: hl.id, bet: hl.bet, cur: hl.cur, streak: hl.streak, mult: hl.mult, run: hl.run.slice(-9) }); }
    function hlGone() { Object.assign(hl, { phase: "bet", cur: null, run: [], res: null }); toast("That hand is already finished"); if (view === "hl") render(); }
    function hlStart() {
      var b = takeBet("hl", "higher/lower"); if (!b) return;
      var c = hiloDraw();
      Object.assign(hl, { id: handId(), bet: b, streak: 0, mult: 1, cur: c, run: [c], say: "", sayCls: "" });
      hlKeep(); toBusy("hl"); updCoins(); hlRefresh();
      setHtml("#hl-cur", ""); setHtml("#hl-next", "");
      dealTo($("#hl-cur"), c, false, 0); dealTo($("#hl-next"), c, true, DEAL_STEP_MS);
      later(function () { hl.phase = "play"; hlRefresh(); }, DEAL_STEP_MS + SLIDE_MS + 120);
    }
    function hlGuess(guess) {
      if (hl.phase !== "play") return;
      var m = hiloOdds(hl.cur)[guess]; if (!m) return;
      if (!handOpen("hl", hl.id)) return hlGone();
      var was = hl.cur, nx = hiloDraw(), win = hiloResult(was, nx, guess) === "win", stake = hl.bet, back = 0, max = false;
      hl.cur = nx; hl.run.push(nx);
      if (win) { hl.streak++; hl.mult *= m; if (hl.mult >= HILO_MAX_MULT) { hl.mult = HILO_MAX_MULT; max = true; } }
      if (win && !max) hlKeep(); else { if (!closeHand("hl", hl.id)) return hlGone(); if (max) back = book(hlPot(), "higher/lower"); }
      toBusy("hl"); snd("click");
      resLine("You said " + (guess === "same" ? "same rank" : guess), "idle"); setDock(busyDock());
      var n = $("#hl-next") && $("#hl-next").firstChild;
      if (n) { n.querySelector(".cz-cf").innerHTML = faceSvg(nx); n.classList.remove("noanim"); void n.offsetWidth; n.classList.add("up"); }
      later(function () {
        if (!win) { settleChips("#cz-spot", "hl", stake, 0); putCards("#hl-cur", [was], -1); return outcome("hl", stake, 0, (nx.r === was.r ? "Same rank: " : "It was the ") + cardName(nx)); }
        var from = n ? n.offsetLeft : 0;
        putCards("#hl-cur", [nx], -1);
        if (max) { hlRestore(); settleChips("#cz-spot", "hl", stake, back); return outcome("hl", stake, back, "Highest pot, paid out"); }
        setHtml("#hl-next", "");
        var cw = n ? n.offsetWidth : 80;
        anim($("#hl-cur").firstChild, [{ transform: "translateX(" + (cw + 14) + "px)" }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(.3,.7,.3,1)" });
        dealTo($("#hl-next"), nx, true, 60);
        hl.phase = "play"; hl.say = "Right, " + cardName(nx) + ". Pot " + fmt(hlPot()); hl.sayCls = "ok"; snd("chip"); hlRefresh();
        var p = $("#hl-pot"); anim(p, [{ transform: "scale(1.25)" }, { transform: "none" }], { duration: 260, easing: "ease-out" });
      }, FLIP_MS + 420);
    }
    function hlCash() {
      if (hl.phase !== "play" || hl.streak < 1) return;
      if (!closeHand("hl", hl.id)) return hlGone();
      var stake = hl.bet, back = book(hlPot(), "higher/lower"), t = "Cashed out " + fmt(back) + " after " + hl.streak + (hl.streak === 1 ? " guess" : " guesses");
      settleChips("#cz-spot", "hl", stake, back); outcome("hl", stake, back, t);
      setHtml("#hl-next", '<div class="cz-hole"></div>');
    }

    // ===== slots =====
    function cell(s) { return '<div class="cz-cell">' + symSvg(s) + "</div>"; }
    function slSkel() {
      var i, r = "", p = "";
      for (i = 0; i < 3; i++) r += '<div class="cz-reel" id="sl-rl' + i + '" role="img"><div class="cz-strip3" id="sl-r' + i + '"></div></div>';
      SLOT_SYMBOLS.slice().reverse().forEach(function (s) { p += '<div class="cz-pr" data-s="' + SYM_ID[s.sym] + '"><span>' + symSvg(s.sym) + symSvg(s.sym) + symSvg(s.sym) + "</span><b>×" + s.pay3 + "</b></div>"; });
      return symDefs() + sign("Lucky Roots") + '<div class="cz-slb"><div class="cz-wnd" id="sl-w">' + r + '<i class="cz-line l"></i><i class="cz-line r"></i></div>' +
        '<div class="cz-lv" id="sl-lv" role="button" tabindex="0" aria-label="Pull the lever to spin"><i class="cz-lvbase"></i><i class="cz-lvs" id="sl-lvs"></i><i class="cz-lvb" id="sl-lvb"></i></div></div><div class="cz-prs" id="sl-pay">' + p + "</div>";
    }
    function slStatic(i) { return cell(sl.top[i]) + cell(sl.reels[i]) + cell(sl.bot[i]); }
    function slRestore() { for (var i = 0; i < 3; i++) { var n = $("#sl-r" + i); if (n) { n.innerHTML = slStatic(i); n.parentNode.setAttribute("aria-label", "Reel " + (i + 1) + ": " + SYM_NAME[sl.reels[i]]); } } }
    function slRefresh() {
      var done = sl.phase === "done" && sl.res, w = $("#sl-w"), hit = !!done && slotPayout(sl.reels, 1) > 0;
      if (w) w.classList.toggle("hit", hit);
      stage.querySelectorAll("#sl-pay .cz-pr").forEach(function (n) { n.classList.toggle("lit", hit && n.getAttribute("data-s") === SYM_ID[sl.reels[0]]); });
      if (sl.phase === "anim") { resLine("Reels are turning", "idle"); return setDock(busyDock()); }
      showRes("sl", "Three of a kind on the line pays"); setDock(betDock("Spin", "sl-spin"));
    }
    function slReady() { return view === "sl" && !inHand("sl") && canBet() && curBet() >= MIN_BET && !(doneAt && Date.now() - doneAt < REBET_GUARD_MS); }
    function setLever(p, drag) {
      var s = $("#sl-lvs"), b = $("#sl-lvb"); if (!s || !b) return;
      s.style.transition = b.style.transition = drag || fast ? "none" : "";
      s.style.transform = "scaleY(" + r2(1 - 0.72 * p) + ")"; b.style.transform = "translateY(" + r2(66 * p) + "px)";
    }
    // the fill above, below and between is drawn with the same chances as the real stops: no staged near misses
    function slSpin(fromDrag) {
      if (!slReady()) return;
      var before = [0, 1, 2].map(function (i) { return [sl.top[i], sl.reels[i], sl.bot[i]]; }), b = takeBet("sl", "slots"); if (!b) return;
      sl.bet = b; sl.reels = spinReels(); sl.top = spinReels(); sl.bot = spinReels();
      var back = book(slotPayout(sl.reels, b), "slots");
      toBusy("sl"); updCoins(); slRefresh(); snd("spin");
      if (!fromDrag) { setLever(1); fx(function () { setLever(0); }, 240); }
      [0, 1, 2].forEach(function (i) {
        var n = $("#sl-r" + i), fill = [], k;
        if (n && !reduce) {
          for (k = 0; k < 4 + i * 2; k++) fill = fill.concat(spinReels());
          var seq = [sl.top[i], sl.reels[i], sl.bot[i]].concat(fill, before[i]);
          n.innerHTML = seq.map(cell).join("");
          var ch = n.firstChild.offsetHeight, from = -(seq.length - 3) * ch;
          anim(n, [{ transform: "translateY(" + from + "px)", easing: "cubic-bezier(.35,.1,.45,1)" }, { transform: "translateY(" + ch * 0.16 + "px)", offset: 0.93, easing: "ease-out" }, { transform: "none" }], { duration: REEL_STOP_MS[i] });
        }
        later(function () { var m = $("#sl-r" + i); if (m) { m.innerHTML = slStatic(i); m.parentNode.setAttribute("aria-label", "Reel " + (i + 1) + ": " + SYM_NAME[sl.reels[i]]); } snd("chip"); }, REEL_STOP_MS[i]);
      });
      later(function () { outcome("sl", b, back, back > 0 ? "Three " + ({ ch: "cherries", lm: "lemons", bl: "bells", gm: "stones" })[SYM_ID[sl.reels[0]]] + ", ×" + back / b : "No three of a kind"); }, REEL_STOP_MS[2] + 160);
    }

    // ===== video poker =====
    function vpSkel() {
      var c = "", p = "", i;
      for (i = 0; i < 5; i++) c += '<button class="cz-vps" id="vp-s' + i + '" data-a="vp-hold" data-v="' + i + '" aria-pressed="false" aria-label="Card ' + (i + 1) + '"><span class="cz-hand" id="vp-c' + i + '"></span><em>Hold</em></button>';
      VP_PAYTABLE.forEach(function (r) { p += "<div><span>" + r[0] + "</span><b>" + r[1] + "</b></div>"; });
      return sign("Jacks or Better") + '<div class="cz-vpp" id="vp-pay">' + p + '</div><div class="cz-vph" id="cz-shoe-row">' + c + '</div><div class="cz-potrow sm"><div class="cz-spot" id="cz-spot"></div></div>';
    }
    function vpPut(i, c) { putCards("#vp-c" + i, [c], -1); }
    function vpRestore() { for (var i = 0; i < 5; i++) if (vp.hand[i]) vpPut(i, vp.hand[i]); else putCards("#vp-c" + i, [{ r: 1, s: "♠" }], 0); }
    function vpRefresh() {
      var hold = vp.phase === "hold", i; spot("#cz-spot", "vp");
      for (i = 0; i < 5; i++) { var s = $("#vp-s" + i); if (s) { s.classList.toggle("held", inHand("vp") && vp.held[i]); s.disabled = !hold; s.setAttribute("aria-pressed", vp.held[i] ? "true" : "false"); s.setAttribute("aria-label", "Card " + (i + 1) + (vp.hand[i] ? ", " + cardName(vp.hand[i]) : "") + (vp.held[i] ? ", held" : "")); } }
      var rows = $("#vp-pay") ? $("#vp-pay").children : [];
      for (i = 0; i < rows.length; i++) rows[i].classList.toggle("lit", vp.phase === "done" && !!vp.rank && vp.rank.mult > 0 && VP_PAYTABLE[i][0] === vp.rank.name);
      if (hold) { var n = vp.held.filter(Boolean).length; resLine("Tap the cards to keep, then draw", "idle"); return setDock('<div class="cz-d1 cz-wait-t">' + (n ? "Keeping " + n + ", drawing " + (5 - n) : "Drawing five new cards") + '</div><button class="cz-go" data-a="vp-draw"><span>Draw</span><b>' + fmt(vp.bet) + "</b></button>"); }
      if (vp.phase === "anim") { resLine(vp.say, "idle"); return setDock(busyDock()); }
      showRes("vp", "Pair of jacks or better pays"); setDock(betDock(vp.phase === "done" ? "Deal again" : "Deal", "vp-deal"));
    }
    function vpKeep() { keepHand("vp", { id: vp.id, bet: vp.bet, deck: vp.deck.slice(-5), hand: vp.hand, held: vp.held }); }
    function vpGone() { Object.assign(vp, { phase: "bet", hand: [], res: null }); toast("That hand is already finished"); if (view === "vp") render(); }
    function vpFlip(i, c, delay) {
      var h = $("#vp-c" + i); if (!h) return; h.innerHTML = "";
      var n = cardNode(c, false); h.appendChild(n);
      anim(n, [{ transform: "translateY(-46px) rotate(-7deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 240, delay: delay, easing: "cubic-bezier(.3,.7,.3,1)" });
      later(function () { n.classList.add("up"); snd("click"); }, delay + 220);
    }
    function vpDeal() {
      var b = takeBet("vp", "video poker"); if (!b) return;
      var deck = makeDeck();
      Object.assign(vp, { id: handId(), bet: b, deck: deck, hand: deck.splice(-5), held: [false, false, false, false, false], rank: null, say: "Dealing" });
      vpKeep(); toBusy("vp"); updCoins(); vpRefresh();
      vp.hand.forEach(function (c, i) { vpFlip(i, c, i * VP_STEP_MS); });
      later(function () { vp.phase = "hold"; vpRefresh(); }, 4 * VP_STEP_MS + 240 + FLIP_MS);
    }
    function vpToggle(i) { if (vp.phase !== "hold" || !(i >= 0 && i < 5)) return; vp.held[i] = !vp.held[i]; vpKeep(); snd("click"); vpRefresh(); }
    function vpDraw() {
      if (vp.phase !== "hold") return;
      if (!closeHand("vp", vp.id)) return vpGone();
      var k = 0, stake = vp.bet, i;
      toBusy("vp"); vp.say = "Drawing"; snd("click");
      for (i = 0; i < 5; i++) if (!vp.held[i]) { vp.hand[i] = vp.deck.pop(); vpFlip(i, vp.hand[i], k++ * VP_STEP_MS); }
      vp.rank = videoPokerRank(vp.hand);
      var back = book(videoPokerPayout(vp.hand, stake), "video poker");
      vpRefresh();
      later(function () { settleChips("#cz-spot", "vp", stake, back); outcome("vp", stake, back, back > stake ? vp.rank.name : back ? "Jacks or better, bet back" : "No paying hand"); }, k ? (k - 1) * VP_STEP_MS + 240 + FLIP_MS + 160 : 260);
    }

    function chipTxt(n) { return n < 1000 ? n : n < 10000 ? Math.floor(n / 100) / 10 + "K" : n < 1e6 ? Math.floor(n / 1000) + "K" : Math.floor(n / 1e5) / 10 + "M"; }
    // ===== roulette =====
    function roSkel() {
      var h = "", n;
      [["red", "Red"], ["black", "Black"], ["odd", "Odd"], ["even", "Even"]].forEach(function (t) { h += '<button class="cz-num ' + (t[0] === "red" || t[0] === "black" ? t[0] : "") + '" data-a="ro-pick" data-v="' + t[0] + '">' + t[1] + "</button>"; });
      h = '<div class="cz-sel4">' + h + '</div><div class="cz-grid">';
      for (n = 0; n <= 36; n++) h += '<button class="cz-num ' + rouletteColor(n) + (n === 0 ? " cz-zero" : "") + '" data-a="ro-num" data-v="' + n + '">' + n + "</button>";
      return '<div class="cz-wcam" id="ro-cam"><div class="cz-wbox">' + BOWL_SVG + '<div class="cz-wheel" id="ro-wheel">' + wheelSvg() + '</div><div class="cz-arm" id="ro-arm"><i class="cz-ball" id="ro-ball"></i></div>' + '<div class="cz-hub" id="ro-hub"></div></div></div><div class="cz-lay" id="ro-lay">' + h + "</div></div>";
    }
    var WHEEL_PX = 316; // wheel size in table units
    function roSet() {
      var w = $("#ro-wheel"), a = $("#ro-arm"), b = $("#ro-ball"); if (!w) return;
      w.style.transform = "rotate(" + ro.rot + "deg)"; a.style.transform = "rotate(" + ro.arm + "deg)"; b.style.transform = "translateY(" + r2(-(ro.n === null ? BALL_TRACK_R : BALL_REST_R) * WHEEL_PX / 228) + "px)";
    }
    function selName() { return !ro.sel ? "" : ro.sel.type === "number" ? "number " + ro.sel.value : ro.sel.type; }
    function roLook(wheel) { ro.wheel = wheel; var bx = $(".cz-box"); if (bx) bx.classList.toggle("spin", wheel); var l = $("#ro-lay"); if (l) l.inert = wheel; }
    function roRestore() { roSet(); roLook(false); }
    function roRefresh() {
      var v = inHand("ro") ? ro.bet : canBet() ? curBet() : 0;
      stage.querySelectorAll("#ro-lay .cz-num").forEach(function (b) {
        var k = b.getAttribute("data-v"), num = b.getAttribute("data-a") === "ro-num", on = !!ro.sel && (num ? ro.sel.type === "number" && ro.sel.value === +k : ro.sel.type === k), old = b.querySelector(".cz-plc");
        b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); b.classList.toggle("won", ro.phase === "done" && num && ro.n === +k);
        if (old) old.remove(); if (on && v) b.insertAdjacentHTML("beforeend", '<i class="cz-plc">' + chipTop(v, chipTxt(v)) + "</i>");
      });
      setHtml("#ro-hub", ro.phase === "done" && ro.n !== null ? '<b class="' + rouletteColor(ro.n) + '">' + ro.n + "</b>" : "");
      if (ro.phase === "anim") { resLine("No more bets", "idle"); return setDock(busyDock("Your bet: " + fmt(ro.bet) + " on " + selName())); }
      showRes("ro", ro.sel ? "Betting on " + selName() : "Pick a color, odd, even or a number"); setDock(betDock("Spin on " + selName(), "ro-spin", !!ro.sel, "Pick a bet on the table"));
    }
    function roPick(sel) { if (inHand("ro")) return; if (ro.wheel) roLook(false); ro.sel = sel; if (ro.phase === "done") { ro.phase = "bet"; ro.res = null; } snd("click"); roRefresh(); }
    function roSpin() {
      if (!ro.sel) return;
      var b = takeBet("ro", "roulette"); if (!b) return;
      ro.bet = b; ro.n = Math.floor(Math.random() * 37);
      var back = book(roulettePayout(ro.sel, ro.n, b), "roulette"), path = ballPath(ro.n, ro.rot);
      toBusy("ro"); updCoins(); snd("spin");
      ro.rot = norm360(path.rot); ro.arm = norm360(path.arm);
      roRefresh(); roLook(true); roSet();
      var fr = path.frames, k = WHEEL_PX / 228, o = { duration: WHEEL_SPIN_MS, delay: 260 };
      var turn = Math.round((path.rot - ro.rot)), armTurn = Math.round((path.arm - ro.arm)); // whole turns taken off again
      anim($("#ro-wheel"), fr.map(function (f) { return { transform: "rotate(" + r2(f.w - turn) + "deg)", offset: f.u }; }), o);
      anim($("#ro-arm"), fr.map(function (f) { return { transform: "rotate(" + r2(f.b - armTurn) + "deg)", offset: f.u }; }), o);
      anim($("#ro-ball"), fr.map(function (f) { return { transform: "translateY(" + r2(-f.r * k) + "px)", offset: f.u }; }), o);
      path.knocks.forEach(function (u) { later(function () { snd("click"); }, 260 + u * WHEEL_SPIN_MS); });
      later(function () {
        ro.hist.unshift(ro.n); ro.hist.length = Math.min(8, ro.hist.length);
        var c = rouletteColor(ro.n); outcome("ro", b, back, c[0].toUpperCase() + c.slice(1) + " " + ro.n);
        fx(function () { if (view === "ro" && ro.phase !== "anim") roLook(false); }, ROUL_SHOW_MS);
      }, 260 + WHEEL_SPIN_MS + 80);
    }

    // ===== baccarat =====
    function baSkel() {
      function z(k, t, p) { return '<button class="cz-zn ' + k + '" data-a="ba-on" data-v="' + k + '"><span>' + t + "</span><small>" + p + '</small><i class="cz-zc"></i></button>'; }
      return '<div class="cz-shoe mid" id="cz-shoe"><i></i><i></i><i></i></div><div class="cz-bac"><div class="cz-bcol p"><div class="cz-badge" id="ba-pl"></div><div class="cz-hand" id="ba-p"></div></div><div class="cz-bcol b"><div class="cz-badge" id="ba-bl"></div><div class="cz-hand" id="ba-b"></div></div></div>' +
        '<div class="cz-zs">' + z("player", "Player", "1 to 1") + z("tie", "Tie", "8 to 1") + z("banker", "Banker", "0.95 to 1") + '</div><div class="cz-run" id="ba-run"></div>';
    }
    function baRestore() { var r = ba.phase === "done" && ba.round; putCards("#ba-p", r ? r.player : [], -1); putCards("#ba-b", r ? r.banker : [], -1); ba.visP = r ? r.player.slice() : []; ba.visB = r ? r.banker.slice() : []; }
    function baLabels() { badge("#ba-pl", "Player", ba.visP.length ? baccaratValue(ba.visP) : null); badge("#ba-bl", "Banker", ba.visB.length ? baccaratValue(ba.visB) : null); }
    function baRefresh() {
      baLabels();
      var off = ba.phase === "anim", w = ba.phase === "done" && ba.round ? ba.round.winner : "", v = off ? ba.bet : canBet() ? curBet() : 0;
      stage.querySelectorAll(".cz-zn").forEach(function (b) { var k = b.getAttribute("data-v"), on = ba.on === k; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); b.classList.toggle("won", w === k); b.disabled = off; b.querySelector(".cz-zc").innerHTML = on && v ? chipTop(v, chipTxt(v)) : ""; });
      setHtml("#ba-run", ba.hist.length ? "<span>Last rounds</span>" + ba.hist.slice(0, 9).map(function (x) { return '<i class="' + x[0] + '">' + x[0].toUpperCase() + "</i>"; }).join("") : "<span>Closest to 9 wins. Tens and faces count 0.</span>");
      if (off) { resLine("No more bets", "idle"); return setDock(busyDock("Your bet: " + fmt(ba.bet) + " on " + ba.on)); }
      showRes("ba", "Betting on " + ba.on); setDock(betDock("Deal on " + ba.on, "ba-deal"));
    }
    function baDeal() {
      var b = takeBet("ba", "baccarat"); if (!b) return;
      ba.bet = b; ba.round = baccaratPlay(); ba.visP = []; ba.visB = [];
      var r = ba.round, on = ba.on, back = book(baccaratPayout(on, r.winner, b), "baccarat");
      toBusy("ba"); setHtml("#ba-p", ""); setHtml("#ba-b", ""); updCoins(); baRefresh();
      r.deals.forEach(function (d, i) { later(function () { dealTo($(d.who === "p" ? "#ba-p" : "#ba-b"), d.card, false, 0, function () { (d.who === "p" ? ba.visP : ba.visB).push(d.card); baLabels(); }); }, i * (i < 4 ? BACC_STEP_MS * 0.6 : BACC_STEP_MS)); });
      later(function () {
        ba.hist.unshift(r.winner); ba.hist.length = Math.min(9, ba.hist.length); ba.visP = r.player.slice(); ba.visB = r.banker.slice();
        var hi = Math.max(r.pTotal, r.bTotal), lo = Math.min(r.pTotal, r.bTotal);
        outcome("ba", b, back, r.winner === "tie" ? "Tie at " + hi + (on === "tie" ? "" : ", bet back") : (r.winner === "player" ? "Player" : "Banker") + " wins " + hi + " to " + lo);
      }, (r.deals.length - 1) * BACC_STEP_MS + SLIDE_MS + FLIP_MS + 160);
    }

    // ===== craps (pass line) =====
    var PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
    var DIE_ROT = { 1: [0, 0], 2: [-90, 0], 3: [0, -90], 4: [0, 90], 5: [90, 0], 6: [0, 180] };
    function dieHtml(i) {
      var h = "", f, k; for (f = 1; f <= 6; f++) { h += '<div class="f' + f + '">'; for (k = 0; k < 9; k++) h += "<i" + (PIPS[f].indexOf(k) >= 0 ? ' class="on"' : "") + "></i>"; h += "</div>"; }
      return '<div class="cz-dw" id="cr-w' + i + '"><div class="cz-die" id="cr-d' + i + '">' + h + '</div><div class="cz-flat" id="cr-f' + i + '"></div></div>';
    }
    function dieT(v, i, sx3, sy3) { return "rotateX(" + (DIE_ROT[v][0] + (sx3 || 0)) + "deg) rotateY(" + (DIE_ROT[v][1] + (sy3 || 0)) + "deg)"; }
    // a die lying still is one flat face (sharp everywhere); the turning cube is only shown while it is in the air
    function dieFlat(i, v) { var f = $("#cr-f" + i); if (!f) return; f.innerHTML = $("#cr-d" + i + " .f" + v).innerHTML; f.setAttribute("role", "img"); f.setAttribute("aria-label", "Die shows " + v); $("#cr-w" + i).classList.remove("roll"); }
    function crSkel() {
      var p = ""; [4, 5, 6, 8, 9, 10].forEach(function (n) { p += '<div data-p="' + n + '">' + n + "</div>"; });
      return sign("Craps") + '<div class="cz-pts" id="cr-pts">' + p + '</div><div class="cz-dice" id="cr-dice">' + dieHtml(0) + dieHtml(1) + '</div><div class="cz-run" id="cr-run"></div><div class="cz-pass"><span>Pass line</span><div class="cz-spot" id="cz-spot"></div><small>pays 1 to 1</small></div>';
    }
    function crRestore() { [0, 1].forEach(function (i) { var d = $("#cr-d" + i); if (d) { d.style.transform = dieT(cr.d[i], i); dieFlat(i, cr.d[i]); } }); }
    function crRefresh() {
      spot("#cz-spot", "cr");
      stage.querySelectorAll("#cr-pts>div").forEach(function (n) { var on = inHand("cr") && cr.mark === +n.getAttribute("data-p"); n.classList.toggle("on", on); n.innerHTML = n.getAttribute("data-p") + (on ? "<b>Point</b>" : ""); });
      setHtml("#cr-run", cr.trail.length ? "<span>Rolls</span>" + cr.trail.slice(-9).map(function (t) { return "<i>" + t + "</i>"; }).join("") : "<span>7 or 11 wins. 2, 3 or 12 loses. The rest set the point.</span>");
      if (cr.phase === "anim") { resLine("Dice are out", "idle"); return setDock(busyDock(cr.mark ? "You need " + cr.mark + " before a 7" : "First roll")); }
      if (cr.phase === "point") { resLine(cr.trail.length > 1 ? "Rolled " + cr.trail[cr.trail.length - 1] + ". You need " + cr.point : "The point is " + cr.point, "idle"); return setDock('<div class="cz-d1 cz-wait-t">Roll ' + cr.point + ' before a 7. No new bet needed.</div><button class="cz-go" data-a="cr-roll"><span>Roll again</span><b>' + fmt(cr.bet) + "</b></button>"); }
      showRes("cr", "Bet on the pass line"); setDock(betDock("Roll", "cr-roll"));
    }
    function crGone() { Object.assign(cr, { phase: "bet", point: null, mark: null, trail: [], res: null }); toast("That hand is already finished"); if (view === "cr") render(); }
    function crRoll() {
      if (cr.phase === "anim") return;
      if (cr.phase === "point") { if (!handOpen("cr", cr.id)) return crGone(); }
      else { var b = takeBet("cr", "craps"); if (!b) return; Object.assign(cr, { id: handId(), bet: b, point: null, mark: null, trail: [] }); }
      var a1 = 1 + Math.floor(Math.random() * 6), a2 = 1 + Math.floor(Math.random() * 6), was = cr.point, first = !was, st = crapsStep({ point: was }, a1, a2), over = st.result === "win" || st.result === "lose", back = 0;
      cr.d = [a1, a2]; cr.point = st.state.point;
      if (over) { if (!first && !closeHand("cr", cr.id)) return crGone(); back = book(crapsPayout(st.result, cr.bet), "craps"); }
      else keepHand("cr", { id: cr.id, bet: cr.bet, point: cr.point, mark: cr.point, d: cr.d, trail: cr.trail.concat(st.total).slice(-9) });
      toBusy("cr"); updCoins(); crRefresh(); snd("spin");
      [a1, a2].forEach(function (v, i) {
        var d = $("#cr-d" + i), w = $("#cr-w" + i); if (!d) return;
        d.style.transform = dieT(v, i); if (!reduce) w.classList.add("roll");
        later(function () { dieFlat(i, v); }, DICE_MS + i * 60);
        var s = i ? 1 : -1, j = Math.random() * 14;
        anim(d, [{ transform: dieT(v, i, 1080 + 360 * i, -720) }, { transform: dieT(v, i, 360, -180), offset: 0.5 }, { transform: dieT(v, i, 0, 0) }], { duration: DICE_MS, easing: "cubic-bezier(.2,.55,.35,1)", delay: i * 60 });
        anim(w, [{ transform: "translate(" + (190 + j) + "px,-60px) scale(1.25) rotate(" + s * 60 + "deg)", easing: "ease-in" }, { transform: "translate(" + (70 + j) + "px,0px) scale(1) rotate(" + s * 40 + "deg)", offset: 0.34, easing: "ease-out" }, { transform: "translate(" + (30 - j) + "px,-34px) scale(1.12) rotate(" + s * 24 + "deg)", offset: 0.52, easing: "ease-in" }, { transform: "translate(" + -j + "px,0px) rotate(" + s * 10 + "deg)", offset: 0.7, easing: "ease-out" }, { transform: "translate(-3px,-9px) rotate(" + s * 4 + "deg)", offset: 0.82, easing: "ease-in" }, { transform: "none" }], { duration: DICE_MS, delay: i * 60 });
      });
      later(function () { snd("click"); }, DICE_MS * 0.34); later(function () { snd("click"); }, DICE_MS * 0.7);
      later(function () {
        cr.trail.push(st.total); snd("chip");
        if (!over) { cr.mark = cr.point; cr.phase = "point"; return crRefresh(); }
        settleChips("#cz-spot", "cr", cr.bet, back);
        outcome("cr", cr.bet, back, st.result === "win" ? (first ? st.total + " on the first roll" : "Made the point, " + st.total) : first ? st.total + " on the first roll loses" : "7 before the " + was);
      }, DICE_MS + 160);
    }

    // ===== the salon bar =====
    function buzzNow() { try { return api.buzz ? api.buzz() : 0; } catch (e) { return 0; } }
    function barHtml() {
      return '<div class="cz-tb bar" data-g="bar">' + headHtml() + '<div class="cz-bar"><div class="cz-bar-in">' + sign("The Salon Bar") + '<div class="cz-buzz" id="bar-buzz"></div><div class="cz-drinks" id="bar-list"></div><p class="cz-bar-n">Pretend drinks: they only change how your screen looks for a while. Every serving wears off in about ' + Math.round(DRINK_FADE_MS / 60000) + " minutes.</p></div></div></div>";
    }
    function barRefresh() {
      var lv = buzzNow(), h = "", j;
      for (j = 0; j < BUZZ_MAX; j++) h += '<i style="--f:' + Math.max(0, Math.min(1, lv - j)).toFixed(2) + '"></i>';
      setHtml("#bar-buzz", "<div><b>" + buzzName(lv) + "</b><span>" + (lv < 0.3 ? "Clear-headed" : "Sober in about " + soberMinutes(lv) + " min") + '</span></div><div class="cz-stones">' + h + "</div>");
      setHtml("#bar-list", DRINKS.map(function (d) {
        return '<div class="cz-drink"><div class="cz-dk-i">' + glass(d) + '</div><div class="cz-dk-b"><h3>' + d.name + "</h3><p>" + d.note + "</p><small>" + d.serv + (d.serv === 1 ? " serving" : " servings") + " · " + d.tone + '</small></div><button class="cz-dk-o" data-a="drink" data-v="' + d.id + '" aria-label="Order ' + d.name + ", " + fmt(d.price) + ' coins"' + (shownCoins() < d.price ? " disabled" : "") + ">" + COIN_SVG + fmt(d.price) + "</button></div>";
      }).join(""));
    }
    function barOrder(id) {
      var d = null; DRINKS.forEach(function (x) { if (x.id === id) d = x; });
      if (!d || !api.spend(d.price, "salon " + d.id)) return;
      try { if (api.drink) api.drink(d); } catch (e) { /* ignore */ }
      updCoins(); snd("buy"); toast(d.name + ". Cheers!"); barRefresh();
    }

    // ===== the rules panel =====
    function rulesHtml(k) {
      var h = HOW[k], r = h.rows.map(function (x) { return "<div><dt>" + x[0] + "</dt><dd>" + x[1] + "</dd></div>"; }).join("");
      if (k === "sl") r = SLOT_SYMBOLS.slice().reverse().map(function (s) { return "<div><dt>" + symSvg(s.sym) + symSvg(s.sym) + symSvg(s.sym) + "</dt><dd>×" + s.pay3 + " <small>1 in " + fmt(Math.round(Math.pow(30 / s.weight, 3))) + "</small></dd></div>"; }).join("");
      return '<div class="cz-sheet" role="dialog" aria-modal="true" aria-labelledby="cz-rt"><div class="cz-sheet-in"><button class="cz-hb cz-x" data-a="rules-x" aria-label="Close the rules">' + ICO.x + '</button><h2 id="cz-rt">' + TITLE[k] + "</h2><p>" + h.text + "</p>" + (r ? "<dl>" + r + "</dl>" : "") +
        '<div class="cz-rtp"><b>' + h.back + "%</b><span>comes back on average, " + h.note + ". So 100 coins bet cost about " + r2(100 - h.back) + ' over time.</span></div><p class="cz-visit">This visit: <b>' + (visit + openStake() >= 0 ? "+" : "−") + fmt(Math.abs(visit + openStake())) + "</b> coins. The table always wins a little in the long run, so play for fun, not to earn.</p></div></div>";
    }
    // coins lying on the tables right now are not lost yet
    function openStake() { return ["bj", "hl", "vp", "cr"].reduce(function (n, k) { return n + (S[k].phase === "play" || S[k].phase === "hold" || S[k].phase === "point" ? S[k].bet : 0); }, 0); }
    function rules(open) {
      var old = $(".cz-sheet");
      if (open && !old && HOW[view]) { $(".cz-tb").insertAdjacentHTML("beforeend", rulesHtml(view)); rulesOpen = true; $(".cz-x").focus({ preventScroll: true }); snd("click"); }
      else if (!open && old) { old.remove(); rulesOpen = false; var q = $(".cz-q"); if (q) q.focus({ preventScroll: true }); snd("click"); }
    }

    // ===== the floor =====
    function fullTall() { return Math.round(360 * globalThis.innerHeight / globalThis.innerWidth); }
    // a screen wider than the drawing's shape (iPad, landscape): draw more room on the sides instead of dark bars
    function fullWide() { return Math.round(LOBBY_H * globalThis.innerWidth / globalThis.innerHeight); }
    var drawnTall = 0;
    function waiting() { var h = readHands(), k = ["bj", "hl", "vp", "cr"].filter(function (x) { return h[x]; }); return k; }
    function lobbyHtml() {
      var can = canBet(), w = waiting().map(function (k) { return '<button data-a="open" data-v="' + k + '"><span>' + SPOT_NAMES[k] + " hand is waiting</span><b>" + fmt(S[k].bet) + "</b></button>"; }).join("");
      function arrow(d) { return '<button class="cz-turn ' + (d < 0 ? "l" : "r") + '" data-a="turn" data-v="' + d + '" aria-label="Look ' + (d < 0 ? "left" : "right") + '"><svg viewBox="-24 -34 48 68" aria-hidden="true">' + stone(22, 32, 11, 4, "#aab6b0", "#12352b") + '<path d="M6 -12L-6 0L6 12" fill="none" stroke="#f3e6c4" stroke-width="3.2"' + (d > 0 ? ' transform="scale(-1 1)"' : "") + "/></svg></button>"; }
      return '<div class="cz-room"><div class="cz-pano" style="transform:translateX(-' + (LOOK * 100 / SCENE_DIRS.length) + '%)">' +
        SCENE_DIRS.map(function (d) { return '<div class="cz-pv">' + sceneSvg(d, can, fullTall(), fullWide()) + "</div>"; }).join("") + "</div>" + arrow(-1) + arrow(1) +
        (w ? '<div class="cz-open">' + w + "</div>" : "") + '<div class="cz-look" aria-live="polite"></div>' + headHtml() + "</div>";
    }
    function lookUpdate() {
      var pano = $(".cz-pano"); if (!pano) return;
      pano.style.transform = "translateX(-" + (LOOK * 100 / SCENE_DIRS.length) + "%)";
      $(".cz-turn.l").disabled = LOOK === 0;
      $(".cz-turn.r").disabled = LOOK === SCENE_DIRS.length - 1;
      $(".cz-look").innerHTML = SCENE_DIRS.map(function (_, j) { return '<i class="' + (j === LOOK ? "on" : "") + '"></i>'; }).join("") + "<span>" + SCENE_NAMES[SCENE_DIRS[LOOK]] + "</span>";
      // only the view you're looking at can be tabbed to / tapped, and only it moves
      stage.querySelectorAll(".cz-pv").forEach(function (pv, j) { pv.classList.toggle("on", j === LOOK); pv.setAttribute("aria-hidden", j === LOOK ? "false" : "true"); pv.querySelectorAll(".cz-spot2").forEach(function (q) { q.setAttribute("tabindex", j === LOOK ? "0" : "-1"); }); });
    }
    function turn(d) { var n = Math.max(0, Math.min(SCENE_DIRS.length - 1, LOOK + d)); if (n === LOOK) return; LOOK = n; snd("click"); lookUpdate(); }

    // ===== render + events =====
    var SKEL = { bj: bjSkel, hl: hlSkel, sl: slSkel, vp: vpSkel, ro: roSkel, ba: baSkel, cr: crSkel };
    var RESTORE = { bj: bjRestore, hl: hlRestore, sl: slRestore, vp: vpRestore, ro: roRestore, ba: baRestore, cr: crRestore };
    var REFRESH = { bj: bjRefresh, hl: hlRefresh, sl: slRefresh, vp: vpRefresh, ro: roRefresh, ba: baRefresh, cr: crRefresh, bar: barRefresh };
    function refresh() { if (!live()) return; updCoins(); if (REFRESH[view] && $(".cz-tb")) REFRESH[view](); }
    var fitK = 1, fitKey = "";
    // the table is drawn in its own units and scaled to whatever room the screen leaves between the header and the betting bar
    function fit() {
      var f = $(".cz-fit"), b = $(".cz-box"); if (!f || !b) return;
      var W = f.clientWidth, H = f.clientHeight; if (!W || !H) return;
      fitK = Math.min(W / BOX_W, H / BOX_H[view]);
      var w = Math.round(Math.min(W / fitK, BOX_W_MAX)), h = Math.round(Math.min(H / fitK, BOX_H_MAX)), key = view + w + "x" + h;
      b.style.width = w + "px"; b.style.height = h + "px"; b.style.transform = "translate(-50%,-50%) scale(" + fitK.toFixed(4) + ")";
      var ex = h - BOX_H[view]; // room to spare: bigger cards, taller reels
      b.style.setProperty("--ex", ex + "px"); b.style.setProperty("--cw", ({ bj: Math.min(92, 64 + ex * 0.16), hl: Math.min(112, (w - 84) / 3), vp: Math.min(76, (w - 60) / 5), ba: Math.min(72, 58 + ex * 0.08, (w - 80) / 4) }[view] || 64) + "px");
      b.classList.toggle("tall", ex > 90);
      if (key !== fitKey) { fitKey = key; var old = b.querySelector(".cz-felt"); if (old) old.remove(); b.insertAdjacentHTML("afterbegin", feltSvg(view, w, h)); if (view === "ro") { old = b.querySelector(".cz-rail"); if (old) old.remove(); b.insertAdjacentHTML("beforeend", railSvg(w, h)); } }
      b.querySelectorAll(".cz-hand").forEach(fan);
    }
    function render() {
      try { document.body.classList.toggle("cz-fs", shown()); document.body.classList.toggle("cz-intable", view !== "lobby"); } catch (e) { /* ignore */ }
      rulesOpen = false; fitKey = "";
      if (view === "lobby") {
        stage.innerHTML = lobbyHtml(); drawnTall = fullTall() + fullWide(); updCoins(); lookUpdate();
        // the blurred floor stays behind until the lobby has finished fading in, so the switch never shows a black frame
        setTimeout(function () { if (live() && view === "lobby" && !navBusy) { bgEl.classList.remove("on"); bgEl.innerHTML = ""; } }, (reduce ? 0 : ZOOM_MS) + 80);
        return;
      }
      bgFill();
      if (view === "bar") { stage.innerHTML = barHtml(); updCoins(); return barRefresh(); }
      stage.innerHTML = '<div class="cz-tb" data-g="' + view + '">' + headHtml() + '<div class="cz-fit" data-a="skip"><div class="cz-box">' + SKEL[view]() + '<div class="cz-fx" id="cz-fx" aria-hidden="true"></div></div></div><div class="cz-res" id="cz-res" role="status" aria-live="polite"></div><div class="cz-dock" id="cz-dock"></div></div>';
      fit(); RESTORE[view](); refresh();
    }
    // The blurred casino floor behind a game: a still picture (blurring a moving one every frame is what makes phones hot)
    function bgFill() {
      if (!bgEl.innerHTML) bgEl.innerHTML = sceneSvg("c", false, fullTall(), fullWide()).replace('class="cz-roomsvg"', 'class="cz-roomsvg" preserveAspectRatio="xMidYMid slice"').replace(/ data-a="open"/g, "").replace(/tabindex="0"/g, "") + '<i class="cz-lamp a"></i><i class="cz-lamp b"></i>';
      bgEl.classList.add("on");
    }
    function onResize() { if (!live()) return globalThis.removeEventListener("resize", onResize); if (!shown()) return; if (view !== "lobby") return fit(); if (Math.abs(fullTall() + fullWide() - drawnTall) > 8) render(); }
    try { globalThis.addEventListener("resize", onResize); } catch (e) { /* ignore */ }

    var ZOOM_CLS = ["cz-outg", "cz-outl", "cz-inl", "cz-ing"];
    function zoomEl() { return stage.firstElementChild || stage; }
    function unzoom(n) { ZOOM_CLS.forEach(function (c) { n.classList.remove(c); }); n.style.transformOrigin = ""; }
    function go(v, from) {
      if (navBusy || !live() || v === view) return;
      if (steps.length) finishNow(); // the result is already booked; just show the end of it
      navBusy = true;
      var out = zoomEl();
      if (from && from.getBoundingClientRect && v !== "lobby") {
        var r = from.getBoundingClientRect(), s = out.getBoundingClientRect();
        out.style.transformOrigin = ((r.left + r.width / 2 - s.left) / s.width * 100) + "% " + ((r.top + r.height / 2 - s.top) / s.height * 100) + "%";
      }
      bgFill();
      unzoom(out); out.classList.add(v === "lobby" ? "cz-outg" : "cz-outl");
      snd("click");
      setTimeout(function () {
        navBusy = false;
        if (!live()) return;
        view = v; doneAt = 0;
        if (S[v] && S[v].phase === "done") S[v].res = null, S[v].phase = "bet";
        render();
        var inn = zoomEl();
        inn.classList.add(v === "lobby" ? "cz-inl" : "cz-ing");
        setTimeout(function () { if (live() && view === v) unzoom(inn); }, (reduce ? 0 : ZOOM_MS) + 60);
      }, reduce ? 0 : ZOOM_MS * 0.8);
    }

    function act(t) {
      var a = t.getAttribute("data-a"), v = t.getAttribute("data-v");
      if (rulesOpen && a !== "rules-x") return;
      switch (a) {
        case "open": openedAt = Date.now(); return go(v, t);
        case "turn": return turn(+v);
        case "drink": return barOrder(v);
        case "back": return go("lobby");
        case "rules": return rules(true);
        case "rules-x": return rules(false);
        case "skip": return skip();
      }
      if (S[view] && S[view].phase === "anim") return;
      switch (a) {
        case "chip": case "clear": case "allin": case "rebet":
          if (inHand(view)) return;
          if (a === "chip") { g.bet = Math.min(shownCoins(), (g.all ? 0 : g.bet || 0) + (+v)); g.all = false; }
          else if (a === "rebet") { g.all = false; g.bet = Math.min(shownCoins(), last); }
          else { g.all = a === "allin" && !g.all; if (a === "clear") g.bet = 0; }
          snd(a === "clear" ? "click" : "chip"); return refresh();
        case "bj-deal": return bjDeal();
        case "bj-hit": return bjHit();
        case "bj-stand": return bjStand();
        case "bj-dbl": return bjDouble();
        case "sl-spin": return slSpin(false);
        case "ro-pick": return roPick({ type: v });
        case "ro-num": return roPick({ type: "number", value: +v });
        case "ro-spin": return roSpin();
        case "hl-start": return hlStart();
        case "hl-higher": return hlGuess("higher");
        case "hl-lower": return hlGuess("lower");
        case "hl-same": return hlGuess("same");
        case "hl-cash": return hlCash();
        case "vp-deal": return vpDeal();
        case "vp-draw": return vpDraw();
        case "vp-hold": return vpToggle(+v);
        case "ba-on": ba.on = v; snd("click"); return baRefresh();
        case "ba-deal": return baDeal();
        case "cr-roll": return crRoll();
      }
    }
    var swipe = null, swipeBlock = 0;
    rootEl.addEventListener("pointerdown", function (e) { if (view === "lobby" && e.target.closest && e.target.closest(".cz-pano")) swipe = { x: e.clientX, y: e.clientY }; });
    rootEl.addEventListener("pointerup", function (e) {
      if (!swipe) return; var dx = e.clientX - swipe.x, dy = e.clientY - swipe.y; swipe = null;
      if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.3) { swipeBlock = Date.now() + 400; turn(dx < 0 ? 1 : -1); }
    });
    rootEl.addEventListener("click", function (e) {
      if (Date.now() < swipeBlock) return;
      if (rulesOpen && e.target.classList && e.target.classList.contains("cz-sheet")) return rules(false);
      var t = e.target.closest ? e.target.closest("[data-a]") : null;
      if (!t || t.disabled || !live()) return;
      act(t);
    });
    rootEl.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && rulesOpen) { e.preventDefault(); return rules(false); }
      if (e.key === "Tab" && rulesOpen) { e.preventDefault(); return $(".cz-x").focus(); }
      if (e.key !== "Enter" && e.key !== " ") return;
      if (e.target.closest && e.target.closest("#sl-lv")) { e.preventDefault(); return slSpin(false); }
      var t = e.target.closest ? e.target.closest("g[data-a]") : null;
      if (t && live()) { e.preventDefault(); act(t); }
    });
    // slot lever: tap it, or drag it down
    var drag = null;
    rootEl.addEventListener("pointerdown", function (e) {
      var lv = e.target.closest && e.target.closest("#sl-lv");
      if (!lv || !slReady()) return;
      drag = { y: e.clientY, max: 0 };
      try { lv.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      e.preventDefault();
    });
    rootEl.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dy = Math.max(0, Math.min(70, e.clientY - drag.y));
      drag.max = Math.max(drag.max, dy);
      setLever(dy / 70, true);
    });
    function dragEnd(e) {
      if (!drag) return;
      var d = drag; drag = null;
      var pulled = e.type === "pointerup" && (d.max < 6 || d.max >= 40);
      if (pulled && d.max >= 6) { setLever(0); slSpin(true); }
      else if (pulled) slSpin(false);
      else setLever(0);
    }
    rootEl.addEventListener("pointerup", dragEnd);
    rootEl.addEventListener("pointercancel", dragEnd);

    render();
  }

  globalThis.RRCasino = { logic: logic, mount: mount };
})();
