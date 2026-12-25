import "./solver.js";
const S = globalThis.RRSolve.solve;
let pass = 0, fail = 0;
// html -> plain text: <sup class="hk-ix">3</sup>√<span class="hk-ov">2</span> -> 3√(2), x<sup>2</sup> -> x^2
function plain(h) {
  return String(h || "")
    .replace(/<sup class="hk-ix">(.*?)<\/sup>/g, "[$1]")
    .replace(/<span class="hk-ov">(.*?)<\/span><\/span>/g, "($1)")
    .replace(/<sup>(.*?)<\/sup>/g, "^$1")
    .replace(/<[^>]+>/g, "");
}
function t(input, want, field = "answer") {
  const r = S(input), got = r.ok ? plain(r[field]) : "ERR:" + r.msg;
  if (got === want) { pass++; } else { fail++; console.log("FAIL", JSON.stringify(input), "→", JSON.stringify(got), "want", JSON.stringify(want)); }
}
// 5.1 evaluate by hand
t("∛-27", "−3");
t("16^(3/4)", "8");
t("27^(-2/3)", "1/9");
t("(-32)^(1/5)", "−2");
t("-16^(1/4)", "−2");
t("(-16)^(1/4)", "Not a real number");
t("root(4, 81)", "3");
t("⁴√81", "3");
t("32^(2/5)", "4");
// calculator values
t("7^(1/3)", "[3]√(7)");
t("7^(1/3)", "1.91", "decimal");
t("5^(3/4)", "[4]√(125)");
// simplest form
t("√72", "6√(2)");
t("∛54", "3[3]√(2)");
t("√80/√5", "4");
t("√(18)*√2", "6");
t("∛4*∛16", "4");
t("1/√2", "√(2)/2");
t("3/√5", "3√(5)/5");
t("∛(2/3)", "[3]√(18)/3");
t("2/(1+√3)", "−1 + √(3)");
// properties of exponents
t("6^(2/3)*6^(1/3)", "6");
t("(5^(1/3))^3", "5");
t("(4^3)^(1/2)", "8");
t("8^(-1/3)", "1/2");
t("6^(1/2)*6^(1/3)", "[6]√(7776)");
// like radicals
t("2√12+3√27", "13√(3)");
t("5*3^(1/4)+2*3^(1/4)", "7[4]√(3)");
t("5*3^(1/4)+2*3^(1/4)", "7·3^1/4", "alt");
t("√50 - √18", "2√(2)");
t("∛81 + ∛24", "5[3]√(3)");
// variables
t("√(x^3)", "x√(x)");
t("∛(27y^6)", "3y^2");
t("x^(1/2)*x^(1/3)", "[6]√(x^5)");
t("√(49x^4 y^5)", "7x^2y^2√(y)");
t("x^(-1/2)", "√(x)/x");
// equations
t("x^3 = -64", "x = −4");
t("x^4 = 16", "x = ±2");
t("x^4 = -16", "No real solution");
t("3x^4 + 5 = 53", "x = ±2");
t("4x^5 = 128", "x = 2");
t("(x-2)^3 = 8", "x = 4");
t("(x+3)^2 = 16", "x = 1 or x = −7");
t("2(x+3)^3 - 5 = 49", "x = 0");
t("(x-2)^2 = 3", "x = 2 ± √(3)");
t("(x+1)^2 = 8", "x = −1 ± 2√(2)");
t("x^2 = 7", "x = ±√(7)");
t("x^(2/3) = 4", "x = ±8");
t("x^(3/2) = 27", "x = 9");
t("√x = 5", "x = 25");
t("√x = -5", "No real solution");
t("x^5 + 10 = 42", "x = 2");
t("6x^3 = 48", "x = 2");
t("5 = x^3 - 3", "x = 2");
t("x^3=10", "x ≈ 2.15", "decimal");
// errors
t("2+", "ERR:Something is missing near the end");
t("x^2 = x", "ERR:Put the x on one side only (e.g. move everything to the left)");
// ================= Chapter 6 =================
const N5 = pass;
// evaluate logs
t("log_2 8", "3"); t("log₂ 8", "3"); t("log2(8)", "3"); t("log_2(8)", "3"); t("log2 8", "3"); t("log base 2 of 8", "3"); t("Log_2 8", "3");
t("log 1000", "3"); t("log₁₀ 100", "2"); t("log(0.01)", "−2"); t("ln e^3", "3"); t("ln e", "1"); t("ln 1", "0"); t("ln(1/e)", "−1");
t("log_9 27", "3/2"); t("log_9 27", "1.5", "decimal"); t("log_2(1/8)", "−3"); t("log_(1/2) 8", "−3"); t("log_3 √3", "1/2"); t("log_8 4", "2/3");
t("log_2 5", "≈ 2.322"); t("ln 5", "≈ 1.609"); t("log 7", "≈ 0.845"); t("log28", "≈ 1.447"); t("ln 5 / ln 2", "≈ 2.322"); t("log_2(8) + log_3(9)", "5");
t("log(-5)", "Not a real number"); t("ln 0", "Not a real number");
t("log_2 8", "log₂ 8", "typed"); t("log2(8)", "log₂(8)", "typed"); t("log28", "log 28", "typed");
// powers of e, logs and powers that undo each other
t("e^2", "e^2"); t("e^2", "7.389", "decimal"); t("e^-1", "0.368", "decimal"); t("3e^2", "22.167", "decimal"); t("e²", "7.389", "decimal"); t("1000e^(0.05*3)", "1161.834", "decimal");
t("e^2*e^5", "e^7"); t("12e^5/(3e^2)", "4e^3"); t("√(9e^4)", "3e^2"); t("e^(2x)*e^(3x)", "e^5x"); t("(4e^(-3x))^2", "16e^−6x");
t("e^(ln 5)", "5"); t("10^(log x)", "x"); t("ln e^(3x)", "3x"); t("log_2 4^x", "2x"); t("e^0", "1");
// growth models
t("400(0.85)^3", "4913/20"); t("400(0.85)^3", "245.65", "decimal"); t("400(1-0.15)^3", "245.65", "decimal"); t("1000(1.05)^10", "1628.89", "decimal");
// same base
t("2^(3x)=64", "x = 2"); t("2^(3x) = 64", "x = 2"); t("9^x=3^(x-1)", "x = −1"); t("(1/2)^x=64", "x = −6"); t("4^x=8^(x+1)", "x = −3"); t("5^(2x)=5^(x+3)", "x = 3");
t("2^(x)=√8", "x = 3/2"); t("2^(x^2)=16", "x = ±2"); t("e^x=e^4", "x = 4"); t("27^x=9", "x = 2/3"); t("3*2^x=48", "x = 4"); t("2^x=2^(x+1)", "No real solution"); t("2^x=2^x", "All real numbers");
// isolate, then log
t("5*2^(3x)=60", "x = (log₂ 12)/3"); t("5*2^(3x)=60", "x ≈ 1.195", "decimal"); t("5·2^(3x) = 60", "x = (log₂ 12)/3"); t("5×2^(3x)−4=56", "x = (log₂ 12)/3");
t("3e^(2x)+4=19", "x = (ln 5)/2"); t("3e^(2x)+4=19", "x ≈ 0.805", "decimal"); t("10^x=3", "x = log 3"); t("e^x=5", "x = ln 5"); t("2^(x+1)=5", "x = log₂ 5 − 1"); t("2^(3-x)=5", "x = 3 − log₂ 5");
t("1000e^(0.05t)=2000", "t = (ln 2)/0.05"); t("500(1.05)^t=1000", "t ≈ 14.207", "decimal"); t("100(1/2)^(t/5)=20", "t ≈ 11.61", "decimal"); t("3^x=5*2^x", "x ≈ 3.969", "decimal");
t("60=5*2^(3x)", "x = (log₂ 12)/3"); t("2^x=-4", "No real solution"); t("2^x+5=5", "No real solution"); t("e^x=0", "No real solution"); t("x = ln 5", "x ≈ 1.609", "decimal"); t("2x = ln 5", "x = (ln 5)/2");
// log equations
t("log_2(x-7)=6", "x = 71"); t("log2(x-7)=6", "x = 71"); t("6=log₂(x−7)", "x = 71"); t("log x + log(x-3)=1", "x = 5"); t("ln(3x-2)=ln(2x-8)", "No real solution");
t("ln(3x-2)=ln(2x-8)", "x = −6 makes the inside of a log zero or negative (extraneous).", "note"); t("log_3 x + log_3(x-8) = 2", "x = 9"); t("3log_2(x)+1=7", "x = 4"); t("2 log x = log(x+6)", "x = 3");
t("ln x = 2", "x = e^2"); t("ln x = 2", "x ≈ 7.389", "decimal"); t("ln(x+1)=2", "x = e^2 − 1"); t("log_4 x = 1/2", "x = 2"); t("log_5(x+3)-log_5(x-1)=1", "x = 2"); t("log_2(x^2-4)=5", "x = ±6");
t("log x = log(2x)", "No real solution"); t("log_2(-x)=3", "x = −8"); t("ln x - ln 3 = 2", "x = 3e^2"); t("ln e^(2x)=6", "x = 3"); t("e^(ln x)=-5", "No real solution"); t("log x = -12", "x ≈ 1 × 10^−12");
// true or false, log form to power form
t("log_2 8 = 3", "True"); t("log_2 8 = 3", "Power form: 2^3 = 8", "note"); t("log_2 8 = 4", "False"); t("log_2 8 = 4", "Power form: 2^4 = 8 is not true, because 2^4 = 16.", "note");
t("log_2 5 = 2.322", "True, rounded"); t("ln 5 = 1.7", "False"); t("log 2 + log 5 = 1", "True"); t("log_2 8 = x", "x = 3"); t("log_9 27 = 3/2", "True"); t("e = 2.718", "True, rounded");
for (const q of ["2^3x=64", "5*2^3x=60", "2^-3x=8", "(1/2)^3x=8"]) t(q, "ERR:Put ( ) around the whole power, e.g. 2^(3x)");
// two ways to read it, or not supported: ask or refuse, never guess
const CANT = "ERR:I can't solve this kind yet", LOGP = "ERR:Put ( ) around everything the log takes, e.g. log_2(8x)", POWP = "ERR:Put ( ) around the whole power, e.g. e^(2x)";
t("log_2 1/8", LOGP); t("log 8*2", LOGP); t("log x(x-3)=1", LOGP); t("log(x)(x-3)=1", LOGP); t("e^2x=5", POWP); t("e^-2x=5", POWP);
t("log2x", "ERR:Write log_2(x) for base 2, or log(2x)"); t("log 2 8", "ERR:Write the base with _, e.g. log_2(8)"); t("log(x)^2=4", "ERR:Write (log(8))^2 or log(8^2), so I know what the power is on");
t("e^(2x)-5e^x+6=0", CANT); t("ln x + x = 3", CANT); t("log_2 x + log_4 x = 3", CANT); t("ln x + ln(x+2) = 1", CANT); t("e^x = x + 2", CANT); t("(log x)^2 = 4", CANT); t("ln(ln x) = 1", CANT);
t("2^x=x^2", "ERR:Put the x on one side only (e.g. move everything to the left)"); t("2^x+3^x=5", "ERR:I can't solve this kind yet (x appears in more than one term)"); t("2^(1/x)=8", "ERR:I can't solve for a letter in the exponent");
t("y = e^x", "ERR:I can only solve for one letter at a time"); t("log_1 5", "ERR:A log's base must be a positive number, not 1"); t("1e5", "ERR:Put ^ before a power, or * to multiply"); t("ln(", "ERR:Something is missing near the end");
// steps: the wording taught in class
const caps = s => (S(s).steps || []).map(z => plain(z.m) + " | " + z.c).join("\n");
function has(input, line) { if (caps(input).includes(line)) pass++; else { fail++; console.log("FAIL steps", input, "\n" + caps(input), "\nwant", line); } }
has("9^x=3^(x-1)", "2x = x − 1 | Same base, so the exponents are equal");
has("5*2^(3x)=60", "2^3x = 12 | Divide both sides by 5");
has("5*2^(3x)=60", "3x = log₂ 12 | The log IS the exponent");
has("log x + log(x-3)=1", "x = −2 ✗ | Check: it makes the inside of a log zero or negative");
has("log_2 8", "2^3 = 8 | That power works");
console.log(`chapter 6: ${pass - N5} passed, ${fail} failed`);

// ---------- nothing that worked before may change: hashes of the whole result, made with the Chapter 5 solver ----------
const SNAP = [
  ["∛-27","1pi2svk"],
  ["16^(3/4)","1ah6cc3"],
  ["27^(-2/3)","1rb99ea"],
  ["(-32)^(1/5)","1xxq4jj"],
  ["-16^(1/4)","g7cbhv"],
  ["(-16)^(1/4)","lf090x"],
  ["root(4, 81)","dal7p7"],
  ["⁴√81","dal7p7"],
  ["32^(2/5)","16z5pw1"],
  ["7^(1/3)","1rhjodg"],
  ["5^(3/4)","sc6cof"],
  ["√72","1ksda6v"],
  ["∛54","14l5pvn"],
  ["√80/√5","158c269"],
  ["√(18)*√2","1jyjgrj"],
  ["∛4*∛16","1yurlpp"],
  ["1/√2","15l4hre"],
  ["3/√5","ybp420"],
  ["∛(2/3)","1xo4p5s"],
  ["2/(1+√3)","22q1mt"],
  ["6^(2/3)*6^(1/3)","1igg87f"],
  ["(5^(1/3))^3","102u4pq"],
  ["(4^3)^(1/2)","1onri6z"],
  ["8^(-1/3)","1i13cuu"],
  ["6^(1/2)*6^(1/3)","kjwydp"],
  ["2√12+3√27","1y2g9kl"],
  ["5*3^(1/4)+2*3^(1/4)","ygpoqn"],
  ["√50 - √18","1i6jhl5"],
  ["∛81 + ∛24","bnnp0f"],
  ["√(x^3)","17lm24q"],
  ["∛(27y^6)","16h5daa"],
  ["x^(1/2)*x^(1/3)","wll8rk"],
  ["√(49x^4 y^5)","pqbozp"],
  ["x^(-1/2)","sath18"],
  ["x^3 = -64","186kob4"],
  ["x^4 = 16","16n7st8"],
  ["x^4 = -16","1rxpzc9"],
  ["3x^4 + 5 = 53","5fsasy"],
  ["4x^5 = 128","2kqwv0"],
  ["(x-2)^3 = 8","13zuenh"],
  ["(x+3)^2 = 16","1r318jl"],
  ["2(x+3)^3 - 5 = 49","1r0mqje"],
  ["(x-2)^2 = 3","9ykt9d"],
  ["(x+1)^2 = 8","10jt5tf"],
  ["x^2 = 7","zkomge"],
  ["x^(2/3) = 4","1fnovti"],
  ["x^(3/2) = 27","21wp41"],
  ["√x = 5","vne710"],
  ["√x = -5","zphk4w"],
  ["x^5 + 10 = 42","1tf6gp0"],
  ["6x^3 = 48","8zuvck"],
  ["5 = x^3 - 3","5xn3p7"],
  ["x^3=10","ajk8f5"],
  ["2+","qfnv8n"],
  ["x^2 = x","1vryfdh"],
  ["400(0.85)^3","17g58m3"],
  ["1000(1.05)^10","am6wd3"],
  ["250*1.2^4","ljzmn7"],
  ["100(1/2)^3","t36m71"],
  ["72","syqe21"],
  ["-3^2","13g35w"],
  ["(-3)^2","1f3v085"],
  ["2^-3","16rqfdf"],
  ["√-4","47ywnt"],
  ["∛(x^6 y^4)","ielsln"],
  ["√(1/2)","10ep8sm"],
  ["1/(√5-√3)","tnmn24"],
  ["root(5, 32)","l01n8t"],
  ["sqrt(50)","1h1lsk"],
  ["cbrt(16)","15yspni"],
  ["√12*√3","1o6bpmg"],
  ["0.5^2","1sgyreg"],
  ["2x=8","zh0dmw"],
  ["x/3=4","104fgly"],
  ["-x=5","1szs3c9"],
  ["12/x=3","1k104tw"],
  ["(2x-1)^2=9","1pzdezk"],
  ["x^2=0","1sqpzo2"],
  ["x^2=-1","b08vtp"],
  ["√(x+1)=3","np5j6w"],
  ["√(2x-3)+4=9","1gklvhm"],
  ["∛(x-1)=2","13gvo81"],
  ["x^(1/2)=3","7ot1sq"],
  ["x^(4/3)=16","128w2zf"],
  ["2(x-1)^4+3=35","192caew"],
  ["x^2+x=6","toaht2"],
  ["3=x","1q7jywi"],
  ["y^3=27","10tyfbq"],
  ["xy=6","zcvgev"],
  ["2^x=","qfnv8n"],
  ["5=5","owljjp"],
  ["2^3=8","owljjp"],
  ["1/0","1qkcbvc"],
  ["x+","qfnv8n"],
  ["(3","hki3xv"],
  ["3)","vjm972"],
  ["$5","1mhw5de"],
  ["x²=9","hyc79y"],
  ["2³","cfphyr"],
  ["√x³","17lm24q"],
  ["3√x - √x","1jtbfpp"],
  ["root(1, 4)","9i5h6h"],
  ["3^(1/2)+2","g9767b"],
  ["x^3/x^5","1lpa1jb"],
  ["(x^2)^3","1jcv1ny"],
  ["7..2","1snl2uo"],
  [",","14nimpf"],
  ["2^x","10n3ghb"],
  ["(1+√2)^3","q2v9c4"],
  ["9999999999999999","1d29b1g"],
];
const hash = s => { let a = 2166136261; for (const c of s) a = Math.imul(a ^ c.codePointAt(0), 16777619) >>> 0; return a.toString(36); };
let same = 0;
for (const [s, h] of SNAP) { if (hash(JSON.stringify(S(s))) === h) same++; else { fail++; console.log("CHANGED", s, JSON.stringify(S(s))); } }
console.log(`old inputs: ${same} of ${SNAP.length} identical`);

// ---------- random equations: every answer is read back from its TEXT and put into the equation; a scan looks for missed roots ----------
const RANDOM_N = 3000;
let seed = 20261224;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = a => a[ri(0, a.length - 1)], nz = (a, b) => ri(a, b) || pick([1, 2, 3]);
const lin = (m, k) => (m === 1 ? "" : m === -1 ? "-" : m) + "x" + (k ? (k > 0 ? "+" : "-") + Math.abs(k) : "");
const P = (b, e) => Math.pow(b, e), LG = (b, a) => a > 0 ? Math.log(a) / Math.log(b) : NaN;
const bt = b => b === "e" ? "e" : String(b), bv = b => b === "e" ? Math.E : b;
const lname = b => b === 10 ? "log" : b === "e" ? "ln" : pick([`log_${b}`, `log${b}`]);
// each returns [text, f(x) whose zeros are the solutions, places the domain ends]
const KINDS = {
  sameBase() { const b = pick([2, 3, 5]), p = ri(1, 3), q = ri(1, 3), m = nz(-3, 4), k = ri(-4, 4), n = nz(-2, 3), j = ri(-4, 4);
    return [`${b ** p}^(${lin(m, k)}) = ${b ** q}^(${lin(n, j)})`, x => p * (m * x + k) - q * (n * x + j)]; },
  sameConst() { const b = pick([2, 3, 4, 5]), m = nz(-3, 4), k = ri(-3, 3), e = ri(0, 4), a = ri(1, 5); return [`${a}*${b}^(${lin(m, k)}) = ${a * b ** e}`, x => m * x + k - e]; },
  half() { const d = pick([2, 3, 4]), e = ri(1, 4), c = pick([d ** e, d ** e + 1]); return [`(1/${d})^x = ${c}`, x => P(1 / d, x) - c]; },
  isolate() { const a = nz(-6, 6), b = pick([2, 3, 7, 10, "e", 1.5]), m = nz(-3, 4), k = ri(-2, 2), c = ri(-9, 9), r = ri(-20, 90); return [`${a}*${bt(b)}^(${lin(m, k)}) ${c < 0 ? "-" : "+"} ${Math.abs(c)} = ${r}`, x => a * P(bv(b), m * x + k) - (r - c)]; },
  growth() { const a = ri(1, 20) * 50, up = ri(0, 1), r = ri(2, 30), f = up ? 1 + r / 100 : 1 - r / 100, y = ri(1, 30) * 50; return [`${a}(${f.toFixed(2)})^x = ${y}`, x => a * P(+f.toFixed(2), x) - y]; },
  growthE() { const a = ri(1, 20) * 10, r = pick([.02, .05, .1, .25, .5, -.05, -.1, -.5]), y = ri(1, 30) * 10; return [`${a}e^(${r}x) = ${y}`, x => a * Math.exp(r * x) - y]; },
  halfLife() { const h = ri(2, 9), a = ri(1, 9) * 10, y = ri(1, 9) * 10; return [`${a}(1/2)^(x/${h}) = ${y}`, x => a * P(.5, x / h) - y]; },
  twoBases() { const [a, b] = pick([[2, 3], [3, 2], [5, 2], [2, 7], [4, 3]]), c = ri(1, 9), k = ri(-2, 2); return [`${c}*${a}^x = ${b}^(${lin(1, k)})`, x => Math.log(c) + x * Math.log(a) - (x + k) * Math.log(b)]; },
  likeTerms() { const b = pick([2, 3]), p = nz(-3, 5), q = nz(-3, 5), r = ri(-10, 80); return [`${p}*${b}^x + ${q}*${b}^(x+1) = ${r}`, x => (p + q * b) * P(b, x) - r]; },
  square() { const b = pick([2, 3]), c = ri(-3, 3), e = ri(-1, 5); return [`${b}^(x^2${c ? (c > 0 ? "+" : "") + c + "x" : ""}) = ${b ** Math.max(e, 0)}`, x => x * x + c * x - Math.max(e, 0)]; },
  logOne() { const b = pick([2, 3, 5, 10, "e"]), m = nz(-4, 5), k = ri(-9, 9), e = ri(-1, 3), a = ri(1, 3), c = ri(-5, 5); return [`${a === 1 ? "" : a + "*"}${lname(b)}(${lin(m, k)}) ${c < 0 ? "-" : "+"} ${Math.abs(c)} = ${a * e + c}`, x => LG(bv(b), m * x + k) - e, [-k / m]]; },
  logSum() { const b = pick([2, 3, 6, 10]), h = ri(-6, 6), j = ri(-9, 9), e = ri(0, 2); return [`${lname(b)}(${lin(1, h)}) + ${lname(b)}(${lin(1, j)}) = ${e}`, x => LG(b, x + h) + LG(b, x + j) - e, [-h, -j]]; },
  logDiff() { const b = pick([2, 3, 5, 10]), h = ri(-6, 6), j = ri(-9, 9), e = ri(1, 2); return [`${lname(b)}(${lin(1, h)}) - ${lname(b)}(${lin(1, j)}) = ${e}`, x => LG(b, x + h) - LG(b, x + j) - e, [-h, -j]]; },
  logBoth() { const b = pick([2, 7, 10, "e"]), m = nz(-4, 5), k = ri(-9, 9); let n = nz(-4, 5), j = ri(-9, 9); if (m === n && k === j) j++; return [`${lname(b)}(${lin(m, k)}) = ${lname(b)}(${lin(n, j)})`, x => LG(bv(b), m * x + k) - LG(bv(b), n * x + j), [-k / m, -j / n]]; },
  logDouble() { const b = pick([2, 3, 10, "e"]), k = ri(-9, 20), m = nz(-3, 6); return [`2 ${lname(b)}(x) = ${lname(b)}(${lin(m, k)})`, x => 2 * LG(bv(b), x) - LG(bv(b), m * x + k), [0, -k / m]]; },
};
// reads "(log₂ 12)/3", "−1 + 2√(3)", "3e^{2} − 1" ... on its own, without solver.js
function readAnswer(html) {
  const s = html.replace(/<sup class="hk-ix">(\d+)<\/sup>√/g, "R$1:").replace(/√/g, "R2:").replace(/<span class="hk-ov">(.*?)<\/span>/g, "($1)").replace(/<sup>(.*?)<\/sup>/g, "^($1)").replace(/<sub>(.*?)<\/sub>/g, "_$1;")
    .replace(/[₀-₉]+/g, d => "_" + [...d].map(c => c.charCodeAt(0) - 0x2080).join("") + ";").replace(/<[^>]+>/g, "").replace(/−/g, "-").replace(/[·×]/g, "*").replace(/\s+/g, "");
  let i = 0; const at = c => s.startsWith(c, i) && (i += c.length, true);
  const num = () => { const m = /^\d+(\.\d+)?/.exec(s.slice(i)); if (!m) throw new Error("unreadable " + s + " at " + i); i += m[0].length; return +m[0]; };
  const sum = () => { let v = prod(); for (;;) { if (at("+")) v += prod(); else if (at("-")) v -= prod(); else return v; } };
  const prod = () => { let v = sgn(); for (;;) { if (at("*")) v *= sgn(); else if (at("/")) v /= sgn(); else if (/^[(eRl]/.test(s.slice(i))) v *= pw(); else return v; } };
  const sgn = () => at("-") ? -sgn() : pw();
  const pw = () => { const b = atom(); return at("^") ? P(b, atom()) : b; };
  const atom = () => { if (at("(")) { const v = sum(); if (!at(")")) throw new Error("unreadable " + s); return v; } if (at("R")) { const n = num(); at(":"); return P(atom(), 1 / n); } if (at("ln")) return Math.log(pw()); if (at("log")) { let b = 10; if (at("_")) { b = num(); if (at("/")) b /= num(); at(";"); } return Math.log(pw()) / Math.log(b); } if (at("e")) return Math.E; return num(); };
  const v = sum(); if (i < s.length) throw new Error("unreadable " + s + " at " + i); return v;
}
function readAnswers(html) {
  if (html === "No real solution") return [];
  const out = [];
  html.split(" or ").forEach(p => {
    const b = p.replace(/^x (=|≈) /, ""); if (b === p) throw new Error("unreadable " + p);
    if (b.includes("±")) { out.push(readAnswer(b.replace(/^±/, "").replace("±", "+")), readAnswer(b.replace(/^±/, "−").replace("±", "−"))); } else out.push(readAnswer(b));
  });
  return out;
}
const GRID = []; for (let i = -8000; i <= 8000; i++) GRID.push(i / 100 + 0.00317); for (let v = 80; v < 1e5; v *= 1.03) GRID.push(v, -v);
function scanRoots(f, edges = []) {
  const xs = GRID.concat(...edges.map(e => { const o = []; for (let d = 1; d > 1e-9; d /= 2) o.push(e + d, e - d); return o; })).sort((a, b) => a - b), roots = []; let px = null, pf = NaN;
  const add = r => { if (!roots.some(z => Math.abs(z - r) < 1e-5 * Math.max(1, Math.abs(r)))) roots.push(r); };
  for (const x of xs) {
    const y = f(x);
    if (y === 0) { if (f(x - 1e-4) !== 0 && f(x + 1e-4) !== 0) add(x); } // not where a tiny power rounds to 0
    else if (isFinite(y) && isFinite(pf) && pf !== 0 && y * pf < 0) { let a = px, b = x; for (let i = 0; i < 70; i++) { const m = (a + b) / 2; if (f(m) * pf > 0) a = m; else b = m; } if (Math.abs(f(a)) < 1e-4 * Math.max(1, Math.abs(y), Math.abs(pf))) add(a); }
    px = x; pf = y;
  }
  return roots;
}
let good = 0, rootsSeen = 0, none = 0, wrong = 0; const why = {};
const kinds = Object.keys(KINDS);
for (let i = 0; i < RANDOM_N; i++) {
  const kind = kinds[i % kinds.length], [text, f, edges] = KINDS[kind](), r = S(text); let bad = "";
  if (!r.ok) bad = "refused: " + r.msg;
  else if (r.answer === "All real numbers") { if (![-2.3, .4, 1.7].every(x => Math.abs(f(x)) < 1e-9)) bad = "not true for every x"; }
  else {
    let sols = [], dec = []; try { sols = readAnswers(r.answer); dec = r.decimal ? r.decimal.split(" or ").map(p => +plain(p).replace(/^x [=≈] /, "").replace("−", "-")) : []; } catch (e) { bad = e.message; }
    if (!bad) {
      for (const v of sols) { const s = Math.max(1e-6, 1e-6 * Math.abs(v)), y = f(v), slope = Math.abs(f(v + s) - f(v - s)); if (!(Math.abs(y) <= Math.max(1e-7, slope))) bad = `x = ${v} doesn't fit (${y})`; }
      dec.forEach((d, k) => { if (!(Math.abs(d - sols[k]) <= 0.000501 || Math.abs(d / sols[k] - 1) < 0.006 && Math.abs(d) < 0.001)) bad = `decimal ${d} for ${sols[k]}`; });
      const found = scanRoots(f, edges); rootsSeen += found.length; if (!sols.length) none++;
      for (const v of found) if (!sols.some(z => Math.abs(z - v) < 1e-4 * Math.max(1, Math.abs(v)))) bad = "missed root " + v;
    }
  }
  if (!bad) good++; else { wrong++; why[kind] = (why[kind] || 0) + 1; if (wrong <= 5) console.log("WRONG", text, "→", r.ok ? plain(r.answer) : "", "|", bad); }
}
if (wrong) { fail += wrong; console.log("by kind:", JSON.stringify(why)); }
console.log(`random: ${good} of ${RANDOM_N} right (${rootsSeen} roots found by scanning, ${none} with no solution), ${wrong} wrong`);
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
