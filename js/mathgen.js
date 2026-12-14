/* =====================================================================
   mathgen.js — math question generators for The Tower
   ---------------------------------------------------------------------
   Every question is made fresh with random numbers, so the answer can't
   be memorized. Each generator returns a question row in Mad Minute's
   shape:  { t, lv, q, o: [RIGHT, wrong, wrong, wrong], e }
     t  = skill id      lv = level (1 easy, 2 harder)
     q  = question      o  = options, right answer FIRST
     e  = worked solution shown after answering
   Wrong answers are the mistakes people really make (flipped sign,
   forgot to square, added instead of multiplied...).
   ===================================================================== */

(function () {
  /* ---------- small helpers ---------- */
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));          // random whole number a..b
  const nz = (a, b) => { let v; do v = R(a, b); while (v === 0); return v; }; // same, but never 0
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; }
  // Reduced fraction as text: frac(6, 8) -> "3/4", frac(4, 2) -> "2"
  function frac(n, d) { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); n /= g; d /= g; return d === 1 ? String(n) : n + "/" + d; }
  // Superscript for exponents: sup("-3") -> "⁻³"
  const SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻", "+": "⁺", "x": "ˣ", "n": "ⁿ" };
  const sup = s => String(s).split("").map(c => SUP[c] || c).join("");
  // Writing terms the way a textbook does: 1x -> x, -1x -> -x, "+ -5" -> "- 5"
  const coef = (a, v) => a === 1 ? v : a === -1 ? "-" + v : a + v;
  const plus = b => b === 0 ? "" : b > 0 ? " + " + b : " - " + (-b);
  const plusTerm = (a, v) => a === 0 ? "" : a > 0 ? " + " + coef(a, v) : " - " + coef(-a, v);
  const lin = (a, b) => a === 0 ? String(b) : coef(a, "x") + plus(b);                  // ax + b
  const quad = (a, b, c) => coef(a, "x²") + plusTerm(b, "x") + plus(c);                 // ax² + bx + c
  const pair = (x, y) => "(" + x + ", " + y + ")";
  const p = n => n < 0 ? "(" + n + ")" : String(n);   // wrap negatives: 3 - (-2), not 3 - -2

  // Build the options list: right answer first, then the first 3 wrong
  // answers that are different from it and from each other.
  function opts(right, wrongs) {
    const out = [String(right)];
    for (const w of wrongs) {
      const s = String(w);
      if (w === null || w === undefined || s === "NaN" || out.includes(s)) continue;
      out.push(s);
      if (out.length === 4) return out;
    }
    throw new Error("not enough wrong answers");   // generator retries with new numbers
  }
  const isInt = n => Number.isInteger(n);

  /* ================= FLOOR 1 — Algebra 1 (9th grade) ================= */
  const F1 = {
    lineq(lv) {
      if (lv === 1) {
        const x = R(-9, 9), a = R(2, 9), b = nz(-15, 15), c = a * x + b;
        const step = b > 0 ? `Subtract ${b} from both sides` : `Add ${-b} to both sides`;
        return { q: `Solve for x:  ${a}x${plus(b)} = ${c}`, o: opts(x, [-x, x + 1, x - 1, c - b, isInt((c + b) / a) ? (c + b) / a : null]),
          e: `${step}: ${a}x = ${c - b}. Divide both sides by ${a}: x = ${x}.` };
      }
      const x = R(-8, 8), a = R(3, 9); let c; do c = R(1, 8); while (c === a);
      const b = R(-12, 12), d = (a - c) * x + b;
      return { q: `Solve for x:  ${a}x${plus(b)} = ${coef(c, "x")}${plus(d)}`,
        o: opts(x, [-x, x + 2, x - 2, isInt((d + b) / (a - c)) ? (d + b) / (a - c) : null, isInt((d - b) / (a + c)) ? (d - b) / (a + c) : null]),
        e: `Get the x's on one side: ${a}x - ${coef(c, "x")} = ${coef(a - c, "x")}. Get the numbers on the other: ${d} ${b >= 0 ? "- " + b : "+ " + (-b)} = ${d - b}. So ${coef(a - c, "x")} = ${d - b}, and x = ${x}.` };
    },
    slope(lv) {
      const x1 = R(-5, 5), dx = nz(-4, 4), m = nz(-5, 5), y1 = R(-8, 8), x2 = x1 + dx, y2 = y1 + m * dx;
      if (lv === 1) {
        return { q: `What is the slope of the line through ${pair(x1, y1)} and ${pair(x2, y2)}?`,
          o: opts(m, [-m, frac(dx, m * dx), m + 1, m - 1, frac(-dx, m * dx)]),
          e: `Slope = rise ÷ run = (y₂ − y₁) ÷ (x₂ − x₁) = (${y2} − ${p(y1)}) ÷ (${x2} − ${p(x1)}) = ${m * dx} ÷ ${p(dx)} = ${m}.` };
      }
      const b = y1 - m * x1, eq = (mm, bb) => "y = " + lin(mm, bb);
      return { q: `Which equation is the line through ${pair(x1, y1)} and ${pair(x2, y2)}?`,
        o: opts(eq(m, b), [eq(-m, b), eq(m, -b), eq(m, y1), eq(m + 1, b), eq(m, b + 1)]),
        e: `Slope m = ${m * dx} ÷ ${p(dx)} = ${m}. Plug in ${pair(x1, y1)}: ${y1} = ${m}·${x1 < 0 ? "(" + x1 + ")" : x1} + b, so b = ${b}. Line: ${eq(m, b)}.` };
    },
    expo(lv) {
      if (lv === 1) {
        const a = R(2, 7), b = R(2, 7), xp = n => "x" + sup(n);
        return { q: `Simplify:  ${xp(a)} · ${xp(b)}`, o: opts(xp(a + b), [xp(a * b), xp(a + b + 1), "2" + xp(a + b), xp(Math.abs(a - b) || 1)]),
          e: `Same base, multiplying: ADD the exponents. ${a} + ${b} = ${a + b}, so the answer is ${xp(a + b)}.` };
      }
      const b = pick([2, 3, 4, 5, 10]), n = b === 10 ? R(1, 3) : R(2, 3), p = b ** n;
      return { q: `What is ${b}${sup("-" + n)}?`, o: opts(frac(1, p), ["-" + p, frac(-1, p), p, frac(1, b * n), "-" + (b * n)]),
        e: `A negative exponent means "flip it": ${b}${sup("-" + n)} = 1 ÷ ${b}${sup(n)} = 1/${p}. It is NOT a negative number.` };
    },
    systems(lv) {
      const x = R(-6, 6), y = R(-6, 6);
      if (lv === 1) {
        const a = y - x, b = y + x;
        return { q: `Solve the system. What is x?\n  y = x${plus(a)}\n  y = -x${plus(b)}`, o: opts(x, [y, -x, x + 1, b - a]),
          e: `Both equal y, so set them equal: x${plus(a)} = -x${plus(b)}. Add x to both sides: 2x${plus(a)} = ${b}. So 2x = ${b - a} and x = ${x}.` };
      }
      const a1 = R(1, 4), b1 = R(1, 4), a2 = R(1, 3), b2 = -R(1, 3), c1 = a1 * x + b1 * y, c2 = a2 * x + b2 * y;
      const eq = (a, b, c) => coef(a, "x") + plusTerm(b, "y") + " = " + c;
      return { q: `Solve the system:\n  ${eq(a1, b1, c1)}\n  ${eq(a2, b2, c2)}`, o: opts(pair(x, y), [pair(y, x), pair(-x, y), pair(x, -y), pair(x + 1, y), pair(x, y + 1)]),
        e: `Answer: ${pair(x, y)}. Check it in both: ${a1}·${p(x)} + ${b1}·${p(y)} = ${c1} ✓ and ${a2}·${p(x)} − ${-b2}·${p(y)} = ${c2} ✓. To find it, multiply one equation so the x's or y's cancel, add the equations, then solve.` };
    },
  };

  /* ================= FLOOR 2 — Geometry (10th grade) ================= */
  const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15]];
  const F2 = {
    pyth(lv) {
      const [a, b, c] = pick(TRIPLES);
      if (lv === 1) return { q: `A right triangle has legs ${a} and ${b}. How long is the hypotenuse?`, o: opts(c, [a + b, c + 1, c - 1, a * a + b * b]),
        e: `a² + b² = c². ${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c}. √${c * c} = ${c}.` };
      return { q: `A right triangle has hypotenuse ${c} and one leg ${a}. How long is the other leg?`, o: opts(b, [c - a, b + 1, b - 1, c * c - a * a, c + a]),
        e: `b² = c² − a² = ${c * c} − ${a * a} = ${b * b}. √${b * b} = ${b}.` };
    },
    angles(lv) {
      if (lv === 1) {
        const A = R(25, 85), B = R(25, 85), C = 180 - A - B;
        return { q: `A triangle has angles of ${A}° and ${B}°. What is the third angle?`, o: opts(C + "°", [(360 - A - B) + "°", (A + B) + "°", (C + 10) + "°", (C - 10) + "°"]),
          e: `The angles of any triangle add to 180°. 180 − ${A} − ${B} = ${C}°.` };
      }
      const n = pick([5, 6, 8, 9, 10, 12]), names = { 5: "pentagon", 6: "hexagon", 8: "octagon", 9: "nonagon", 10: "decagon", 12: "dodecagon" };
      const ang = (n - 2) * 180 / n;
      return { q: `Each inside angle of a regular ${names[n]} (${n} sides) measures…`, o: opts(ang + "°", [(360 / n) + "°", ((n - 2) * 180) + "°", (ang + 10) + "°", (180 - ang + 10) + "°"]),
        e: `All inside angles add to (n − 2) × 180 = ${n - 2} × 180 = ${(n - 2) * 180}°. Split evenly over ${n} angles: ${(n - 2) * 180} ÷ ${n} = ${ang}°.` };
    },
    area(lv) {
      if (lv === 1) {
        let b, h; do { b = R(4, 20); h = R(3, 15); } while ((b * h) % 2);
        return { q: `A triangle has base ${b} cm and height ${h} cm. What is its area?`, o: opts(b * h / 2 + " cm²", [b * h + " cm²", (b + h) + " cm²", (b * h / 2 + b) + " cm²", 2 * (b + h) + " cm²"]),
          e: `Triangle area = ½ × base × height = ½ × ${b} × ${h} = ${b * h / 2} cm². (A triangle is half of a ${b} × ${h} rectangle.)` };
      }
      const r = R(2, 6), h = R(2, 10);
      return { q: `A can (cylinder) has radius ${r} in and height ${h} in. What is its volume?`, o: opts(r * r * h + "π in³", [2 * r * h + "π in³", r * h + "π in³", 2 * r * r * h + "π in³", r * r * h + " in³"]),
        e: `Volume = area of the circle × height = πr²h = π × ${r}² × ${h} = ${r * r * h}π in³ (about ${Math.round(r * r * h * Math.PI)} in³).` };
    },
    similar(lv) {
      const k = R(2, 4);
      if (lv === 1) {
        const a = R(2, 9); let b; do b = R(2, 9); while (b === a);
        return { q: `Two triangles are similar. A side of ${a} on the small one matches ${a * k} on the big one. What does a side of ${b} on the small one match?`,
          o: opts(b * k, [b + (a * k - a), b * k + k, a * k, b * k - 1]),
          e: `The big one is ${a * k} ÷ ${a} = ${k} times bigger. Multiply, don't add: ${b} × ${k} = ${b * k}.` };
      }
      const A = R(3, 20);
      return { q: `A shape is scaled up so every length is ${k}× longer. The small one has area ${A} ft². What is the big one's area?`, o: opts(A * k * k + " ft²", [A * k + " ft²", A * k * k * k + " ft²", (A + k) + " ft²", 2 * A * k + " ft²"]),
        e: `Area grows by the scale factor SQUARED: ${k}² = ${k * k}. ${A} × ${k * k} = ${A * k * k} ft².` };
    },
  };

  /* ================= FLOOR 3 — Algebra 2 (11th grade) ================= */
  const F3 = {
    factor(lv) {
      if (lv === 1) {
        const r1 = nz(-9, 9), r2 = nz(-9, 9), b = -(r1 + r2), c = r1 * r2;
        const ans = (p, q) => { const [s, t] = [p, q].sort((m, n) => m - n); return s === t ? "x = " + s : "x = " + s + " or " + t; };
        return { q: `Solve:  ${quad(1, b, c)} = 0`, o: opts(ans(r1, r2), [ans(-r1, -r2), ans(-r1, r2), ans(r1, -r2), ans(r1 + 1, r2), ans(r1, r2 - 1)]),
          e: `Find two numbers that multiply to ${c} and add to ${b}: ${-r1} and ${-r2}. So (x${plus(-r1)})(x${plus(-r2)}) = 0, and x = ${r1} or x = ${r2}.` };
      }
      const a = pick([1, 2, 3, -1, -2]), h = R(-5, 5), b = -2 * a * h, c = R(-9, 9);
      return { q: `For y = ${quad(a, b, c)}, what is the x-value of the vertex (the turning point)?`, o: opts(h, [-h, h + 1, b, c, -b]),
        e: `Vertex x = −b ÷ (2a) = −(${b}) ÷ (2 × ${p(a)}) = ${-b} ÷ ${p(2 * a)} = ${h}.` };
    },
    funcs(lv) {
      if (lv === 1) {
        const a = nz(-3, 4), b = R(-9, 9), x = nz(-4, 4);
        return { q: `If f(x) = ${quad(a, 0, b)}, what is f(${x})?`, o: opts(a * x * x + b, [(a * x) ** 2 + b, a * x + b, -(a * x * x) + b, a * x * 2 + b]),
          e: `Swap x for ${x}: f(${x}) = ${a}·(${x})² ${b >= 0 ? "+ " + b : "− " + (-b)} = ${a}·${x * x} ${b >= 0 ? "+ " + b : "− " + (-b)} = ${a * x * x + b}. Square first, then multiply.` };
      }
      const a = nz(-3, 3), b = R(-5, 5), c = R(-4, 4), k = nz(-3, 3), g = k * k + c;
      return { q: `f(x) = ${lin(a, b)} and g(x) = x²${plus(c)}. What is f(g(${k}))?`, o: opts(a * g + b, [(a * k + b) ** 2 + c, a * k * k + b, a * k + b + c, g]),
        e: `Work inside out. g(${k}) = ${k * k}${plus(c)} = ${g}. Then f(${g}) = ${a}·${g < 0 ? "(" + g + ")" : g}${plus(b)} = ${a * g + b}.` };
    },
    logs(lv) {
      const b = pick([2, 3, 5, 10]), n = b === 2 ? R(2, 6) : R(2, 4), p = b ** n;
      const SUB = "₀₁₂₃₄₅₆₇₈₉", sub = v => String(v).split("").map(c => SUB[c]).join("");
      if (lv === 1) return { q: `What is log${sub(b)}(${p})?  (log base ${b} of ${p})`, o: opts(n, [n + 1, n - 1, b, p / b]),
        e: `log${sub(b)}(${p}) asks: "${b} to what power gives ${p}?" ${b}${sup(n)} = ${p}, so the answer is ${n}.` };
      const k = R(1, 3);
      return { q: `Solve:  ${b}${sup("x+" + k)} = ${p}`, o: opts(n - k, [n, n + k, k, n - k + 1]),
        e: `${p} = ${b}${sup(n)}, so x + ${k} = ${n}. Subtract ${k}: x = ${n - k}.` };
    },
    poly(lv) {
      if (lv === 1) {
        const a = nz(-6, 6), b = R(-9, 9), c = nz(-6, 6), d = R(-9, 9);
        return { q: `Simplify:  (${lin(a, b)}) + (${lin(c, d)})`, o: opts(lin(a + c, b + d), [lin(a + c, b - d), lin(a * c, b + d), lin(a + c + 1, b + d), lin(a - c, b + d), lin(a + c, b * d)]),
          e: `Add like terms: x-terms ${a} + ${c < 0 ? "(" + c + ")" : c} = ${a + c}, numbers ${b} + ${d < 0 ? "(" + d + ")" : d} = ${b + d}. Answer: ${lin(a + c, b + d)}.` };
      }
      const a = nz(-7, 7), b = nz(-7, 7);
      return { q: `Multiply out:  (x${plus(a)})(x${plus(b)})`, o: opts(quad(1, a + b, a * b), [quad(1, 0, a * b), quad(1, a * b, a + b), quad(1, a + b, -a * b), quad(1, a - b, a * b), quad(1, 2 * (a + b), a * b)]),
        e: `FOIL: x·x = x², outer + inner = ${a}x + ${p(b)}x = ${a + b}x, last = ${a}·${p(b)} = ${a * b}. Answer: ${quad(1, a + b, a * b)}.` };
    },
  };

  /* ================= FLOOR 4 — Pre-Calc / Stats (12th grade) ================= */
  const EXACT = [["sin 30°", "1/2"], ["cos 30°", "√3/2"], ["sin 45°", "√2/2"], ["cos 45°", "√2/2"], ["sin 60°", "√3/2"], ["cos 60°", "1/2"], ["tan 45°", "1"], ["tan 60°", "√3"], ["tan 30°", "√3/3"], ["sin 90°", "1"], ["cos 90°", "0"]];
  const EXACT_POOL = ["1/2", "√3/2", "√2/2", "1", "0", "√3", "√3/3", "2"];
  const F4 = {
    trig(lv) {
      if (lv === 1) {
        const [o, a, h] = pick(TRIPLES), fn = pick(["sin", "cos", "tan"]);
        const val = { sin: frac(o, h), cos: frac(a, h), tan: frac(o, a) };
        return { q: `Right triangle: the side opposite angle A is ${o}, the side next to it is ${a}, the hypotenuse is ${h}. What is ${fn} A?`,
          o: opts(val[fn], [val.sin, val.cos, val.tan, frac(h, o), frac(h, a), frac(a, o)]),
          e: `SOH CAH TOA: sin = opposite/hypotenuse, cos = adjacent/hypotenuse, tan = opposite/adjacent. ${fn} A = ${val[fn]}.` };
      }
      const [name, v] = pick(EXACT);
      return { q: `What is the exact value of ${name}?`, o: opts(v, MMCore.shuffle(EXACT_POOL)),
        e: `${name} = ${v}. Memory trick: sin of 0°, 30°, 45°, 60°, 90° = √0/2, √1/2, √2/2, √3/2, √4/2. Cos runs the same list backwards.` };
    },
    seq(lv) {
      if (lv === 1) {
        const a1 = R(-10, 20), d = nz(-6, 9), n = R(6, 20), list = [0, 1, 2, 3].map(i => a1 + i * d).join(", ");
        return { q: `The sequence ${list}, … keeps adding the same amount. What is term #${n}?`, o: opts(a1 + (n - 1) * d, [a1 + n * d, n * d, a1 + (n - 2) * d, a1 * (n - 1) * d]),
          e: `It adds ${d} each step. Term n = first + (n − 1) × step = ${a1} + ${n - 1} × ${d} = ${a1 + (n - 1) * d}.` };
      }
      const a1 = R(1, 5), r = pick([2, 3, -2]), n = R(4, 7), list = [0, 1, 2].map(i => a1 * r ** i).join(", ");
      return { q: `The sequence ${list}, … keeps multiplying by the same number. What is term #${n}?`, o: opts(a1 * r ** (n - 1), [a1 * r ** n, a1 * r * (n - 1), (a1 * r) ** (n - 1), a1 * r ** (n - 2)]),
        e: `It multiplies by ${r} each step. Term n = first × ratio^(n − 1) = ${a1} × (${r})${sup(n - 1)} = ${a1 * r ** (n - 1)}.` };
    },
    prob(lv) {
      if (lv === 1) {
        const red = R(2, 8), blue = R(2, 8), green = R(1, 6), t = red + blue + green;
        return { q: `A bag has ${red} red, ${blue} blue and ${green} green marbles. You grab one without looking. Chance it's red?`,
          o: opts(frac(red, t), [frac(red, t - red), frac(blue, t), frac(green, t), frac(1, t), frac(1, 3)]),
          e: `Chance = what you want ÷ everything. ${red} red out of ${t} total = ${frac(red, t)}.` };
      }
      const k = R(1, 4), good = 6 - k;
      return { q: `You roll a 6-sided die and flip a coin. Chance of rolling higher than ${k} AND getting heads?`, o: opts(frac(good, 12), [frac(good, 6), frac(good, 8), frac(1, 12), frac(good + 1, 12), frac(1, 2)]),
        e: `Die higher than ${k}: ${good} of 6 = ${frac(good, 6)}. Heads: 1/2. Both happen: MULTIPLY. ${frac(good, 6)} × 1/2 = ${frac(good, 12)}.` };
    },
    stats(lv) {
      if (lv === 1) {
        const m = R(8, 30), four = [0, 1, 2, 3].map(() => m + R(-7, 7)), last = 5 * m - four.reduce((s, v) => s + v, 0);
        if (last < 0) throw new Error("retry");
        const nums = MMCore.shuffle([...four, last]), sorted = nums.slice().sort((a, b) => a - b);
        return { q: `Quiz scores: ${nums.join(", ")}. What is the mean (average)?`, o: opts(m, [sorted[2], m + 1, m - 1, Math.round(5 * m / 4)]),
          e: `Add them: ${nums.join(" + ")} = ${5 * m}. Divide by how many (5): ${5 * m} ÷ 5 = ${m}.` };
      }
      const set = new Set(); while (set.size < 6) set.add(R(1, 40));
      const nums = MMCore.shuffle([...set]), s = nums.slice().sort((a, b) => a - b), med = (s[2] + s[3]) / 2;
      const mean = Math.round(nums.reduce((a, b) => a + b, 0) / 6 * 10) / 10;
      return { q: `Find the median of: ${nums.join(", ")}`, o: opts(med, [(nums[2] + nums[3]) / 2, s[2], s[3], mean]),
        e: `Put them in order first: ${s.join(", ")}. Six numbers, so the median is the average of the middle two: (${s[2]} + ${s[3]}) ÷ 2 = ${med}.` };
    },
  };

  /* ---------- the skill list, floor by floor ---------- */
  const SKILLS = [
    { id: "lineq", floor: 1, name: "Linear equations", gen: F1.lineq },
    { id: "slope", floor: 1, name: "Slope & lines", gen: F1.slope },
    { id: "expo", floor: 1, name: "Exponents", gen: F1.expo },
    { id: "systems", floor: 1, name: "Systems of equations", gen: F1.systems },
    { id: "pyth", floor: 2, name: "Pythagorean theorem", gen: F2.pyth },
    { id: "angles", floor: 2, name: "Angles & polygons", gen: F2.angles },
    { id: "area", floor: 2, name: "Area & volume", gen: F2.area },
    { id: "similar", floor: 2, name: "Similar shapes", gen: F2.similar },
    { id: "factor", floor: 3, name: "Quadratics", gen: F3.factor },
    { id: "funcs", floor: 3, name: "Functions", gen: F3.funcs },
    { id: "logs", floor: 3, name: "Exponents & logs", gen: F3.logs },
    { id: "poly", floor: 3, name: "Polynomials", gen: F3.poly },
    { id: "trig", floor: 4, name: "Trigonometry", gen: F4.trig },
    { id: "seq", floor: 4, name: "Sequences", gen: F4.seq },
    { id: "prob", floor: 4, name: "Probability", gen: F4.prob },
    { id: "stats", floor: 4, name: "Statistics", gen: F4.stats },
  ];
  const FLOORS = { 1: "Algebra 1 · 9th", 2: "Geometry · 10th", 3: "Algebra 2 · 11th", 4: "Pre-Calc & Stats · 12th" };

  // Wrap each generator: retry with new numbers if it couldn't make 4 different options.
  SKILLS.forEach(s => {
    const raw = s.gen;
    s.gen = lv => {
      for (let i = 0; i < 50; i++) {
        try { const q = raw(lv); return Object.assign(q, { t: s.id, lv }); } catch (e) { /* try new numbers */ }
      }
      throw new Error("generator failed: " + s.id);
    };
  });

  window.MathGen = { SKILLS, FLOORS, byId: id => SKILLS.find(s => s.id === id) };
})();
