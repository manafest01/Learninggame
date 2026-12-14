/* =====================================================================
   game.js — Learning Game, Phase 1
   ---------------------------------------------------------------------
   The loop:  Tower (math) earns a paycheck  ->  Desk (budget) spends it
              ->  meters react  ->  next month, back to the Tower.
   Phase 1 = placement test, work shifts, the Desk, Money + Stress meters.
   Other rooms are on the map but locked until their phase.
   Saves live in this device's browser (localStorage key "lg_v1").
   ===================================================================== */

(function () {
  const $ = id => document.getElementById(id);
  const money = n => (n < 0 ? "-$" : "$") + Math.abs(Math.round(n)).toLocaleString();

  /* ---------- game rules (change numbers here) ---------- */
  // Job depends on how many Tower floors the placement test cleared.
  const JOBS = [
    { title: "Dish washer", pay: 1800 },
    { title: "Shop helper", pay: 2050 },
    { title: "Apprentice tech", pay: 2300 },
    { title: "Lab assistant", pay: 2600 },
    { title: "Junior analyst", pay: 2900 },
  ];
  // Bills that come out every month no matter what (autopay).
  const FIXED = [
    { id: "rent", name: "Rent (studio apartment)", amt: 850 },
    { id: "util", name: "Power, water & internet", amt: 140 },
    { id: "phone", name: "Phone", amt: 45 },
    { id: "ins", name: "Car insurance", amt: 130 },
    { id: "gas", name: "Gas for the car", amt: 120 },
  ];
  const FIXED_TOTAL = FIXED.reduce((s, b) => s + b.amt, 0);
  const SHIFT_LEN = 5;          // questions per work shift
  const START_CASH = 300;       // money in checking on day one
  const OVERDRAFT_FEE = 35;

  // Rooms on the map. phase = when it unlocks.
  const ROOMS = {
    kitchen: { name: "Kitchen", phase: 3, teaser: "Plan a week of dinners on a grocery budget, then cook one for real. Plus breakdowns: the light won't come on, the disposal hums, the fridge runs warm." },
    mailbox: { name: "Mailbox", phase: 3, teaser: "Bills, a W-2 and your first tax return. Spot an overcharge. Surprise mail like jury duty." },
    garage: { name: "Garage", phase: 4, teaser: "Car breakdowns: headlight out? Bulb, then fuse, then connector and ground. Fix it yourself for parts cost, or pay the shop." },
    door: { name: "Front door", phase: 6, teaser: "Big choices: a new apartment, a roommate, a raise or a better schedule." },
  };

  /* ---------- save file ---------- */
  const KEY = "lg_v1";
  let db = load();
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { players: {}, current: null }; } catch (e) { return { players: {}, current: null }; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* private mode: play without saving */ } }
  const me = () => db.players[db.current];
  // A dated line for the homeschool portfolio log.
  function logIt(kind, detail) { const p = me(); p.log.push({ at: new Date().toISOString(), kind, detail }); if (p.log.length > 500) p.log = p.log.slice(-500); }

  function newPlayer(name) {
    const id = "p" + Date.now();
    db.players[id] = { id, name, placed: false, floorsCleared: 0, startFloor: 1, skill: {}, checking: START_CASH, savings: 0, stress: 20, month: 1, payReady: 0, history: [], log: [] };
    db.current = id; save();
  }

  /* ---------- screens ---------- */
  const SCREENS = ["playersScreen", "worldScreen", "quizScreen", "placeResultScreen", "deskScreen", "monthScreen"];
  function show(id) { SCREENS.forEach(s => $(s).hidden = s !== id); window.scrollTo(0, 0); }

  /* ===== Player select ===== */
  function showPlayers() {
    show("playersScreen");
    const list = $("playerList"); list.innerHTML = "";
    Object.values(db.players).forEach(p => {
      const b = document.createElement("button"); b.className = "btn big";
      b.innerHTML = `<b>${esc(p.name)}</b><small>${p.placed ? JOBS[p.floorsCleared].title + " · Month " + p.month : "New player"}</small>`;
      b.onclick = () => { db.current = p.id; save(); showWorld(); };
      list.appendChild(b);
    });
  }
  $("addPlayerBtn").onclick = () => {
    const name = $("newName").value.trim();
    if (!name) { $("newName").focus(); return; }
    $("newName").value = ""; newPlayer(name.slice(0, 20)); showWorld();
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ===== World map ===== */
  function renderHud() {
    const p = me();
    $("hudName").textContent = p.name;
    $("hudSub").textContent = p.placed ? `${JOBS[p.floorsCleared].title} · Month ${p.month}` : "Month 1 · no job yet";
    $("hudMoney").textContent = money(p.checking + p.savings);
    $("hudMoneySub").textContent = `checking ${money(p.checking)} · saved ${money(p.savings)}`;
    $("stressFill").style.width = p.stress + "%";
    $("stressFill").className = "fill " + (p.stress >= 70 ? "bad" : p.stress >= 40 ? "mid" : "ok");
    $("stressNum").textContent = p.stress;
  }
  function showWorld() {
    show("worldScreen"); renderHud();
    const p = me();
    // light up the Tower: cleared floors gold, current floor blinking
    for (let f = 1; f <= 4; f++) {
      const g = $("tf" + f);
      g.classList.toggle("cleared", p.placed && f <= p.floorsCleared);
      g.classList.toggle("current", p.placed && f === p.startFloor && p.floorsCleared < 4);
    }
    $("deskRoom").classList.toggle("glow", p.payReady > 0);
    $("towerGroup").classList.toggle("glow", !p.placed || p.payReady === 0);
    // the "what to do next" card
    let hint;
    if (!p.placed) hint = "Start at <b>The Tower</b>: take the placement test. It finds your level and gets you a job.";
    else if (p.payReady) hint = `Payday! <b>${money(p.payReady)}</b> is waiting. Go to the <b>Desk</b> and budget month ${p.month}.`;
    else hint = `Month ${p.month}: work a shift in <b>The Tower</b> to earn this month's paycheck.`;
    $("hint").innerHTML = hint;
  }
  $("towerGroup").onclick = () => openTower();
  $("deskRoom").onclick = () => openDesk();
  Object.keys(ROOMS).forEach(k => { $(k + "Room").onclick = () => modal(`🔒 ${ROOMS[k].name}`, `${ROOMS[k].teaser}<br><br><i>Opens in Phase ${ROOMS[k].phase}.</i>`); });
  $("switchPlayer").onclick = () => showPlayers();

  function modal(title, html, buttons) {
    $("modalTitle").textContent = title; $("modalBody").innerHTML = html;
    const row = $("modalBtns"); row.innerHTML = "";
    (buttons || [{ label: "OK" }]).forEach(b => {
      const el = document.createElement("button"); el.className = "btn" + (b.primary ? " primary" : "");
      el.textContent = b.label; el.onclick = () => { $("modal").hidden = true; if (b.go) b.go(); };
      row.appendChild(el);
    });
    $("modal").hidden = false;
  }

  /* ===== The Tower ===== */
  function openTower() {
    const p = me();
    if (!p.placed) {
      return modal("The Tower", "Four floors, one per grade: <b>Algebra 1 → Geometry → Algebra 2 → Pre-Calc & Stats</b>.<br><br>The placement test climbs until a floor gets tough. Wrong answers are fine: every one shows how to solve it. Tap <b>Not sure</b> instead of guessing so the test finds your real level.",
        [{ label: "Later" }, { label: "Start placement test", primary: true, go: startPlacement }]);
    }
    const btns = [{ label: "Retake placement", go: startPlacement }];
    if (!p.payReady) btns.push({ label: "Work a shift", primary: true, go: startShift });
    else btns.push({ label: "Go to the Desk", primary: true, go: openDesk });
    modal("The Tower", `You work on <b>Floor ${p.startFloor}: ${MathGen.FLOORS[p.startFloor]}</b> as a <b>${JOBS[p.floorsCleared].title}</b> (${money(JOBS[p.floorsCleared].pay)}/month take-home).<br><br>` +
      (p.payReady ? "This month's pay is already earned. Spend it at the Desk." : `A shift is ${SHIFT_LEN} questions. Every right answer bumps your paycheck; all ${SHIFT_LEN} right = full pay.`), btns);
  }

  /* ===== Quiz screen (used by placement and shifts) ===== */
  let run = null;   // the quiz in progress
  function startPlacement() {
    run = { kind: "placement", pl: MMCore.startPlacement(MathGen.SKILLS), n: 0 };
    show("quizScreen"); $("quizMode").textContent = "Placement test"; nextQuestion();
  }
  function startShift() {
    const p = me(), floorSkills = MathGen.SKILLS.filter(s => s.floor === p.startFloor);
    // weaker skills come up more often
    const pool = []; floorSkills.forEach(s => { const w = 3 - (p.skill[s.id] || 0); for (let i = 0; i < w; i++) pool.push(s); });
    const qs = []; for (let i = 0; i < SHIFT_LEN; i++) { const s = pool[Math.floor(Math.random() * pool.length)]; qs.push(s.gen((p.skill[s.id] || 0) >= 1 && Math.random() < 0.6 ? 2 : 1)); }
    run = { kind: "shift", qs, i: 0, right: 0 };
    show("quizScreen"); $("quizMode").textContent = `Work shift · Floor ${p.startFloor}`; nextQuestion();
  }
  function nextQuestion() {
    let q;
    if (run.kind === "placement") {
      q = MMCore.nextPlacementQuestion(run.pl);
      if (!q) return finishPlacement();
      const s = MathGen.byId(q.t);
      $("quizCount").textContent = `Floor ${s.floor} · ${s.name} · question ${run.pl.asked + 1}`;
      $("quizBar").style.width = Math.round(run.pl.si / run.pl.skills.length * 100) + "%";
    } else {
      if (run.i >= run.qs.length) return finishShift();
      q = run.qs[run.i];
      $("quizCount").textContent = `${MathGen.byId(q.t).name} · question ${run.i + 1} of ${run.qs.length}`;
      $("quizBar").style.width = Math.round(run.i / run.qs.length * 100) + "%";
    }
    run.cur = MMCore.present(q);
    $("quizLv").textContent = q.lv === 1 ? "Level 1" : "Level 2";
    $("quizQ").textContent = q.q;
    $("quizExplain").hidden = true; $("nextBtn").hidden = true;
    const wrap = $("quizOpts"); wrap.innerHTML = "";
    run.cur.options.forEach((text, i) => { const b = document.createElement("button"); b.className = "opt"; b.textContent = text; b.onclick = () => answer(i); wrap.appendChild(b); });
    const ns = document.createElement("button"); ns.className = "opt unsure"; ns.textContent = "Not sure"; ns.onclick = () => answer(-1); wrap.appendChild(ns);
    run.locked = false;
  }
  function answer(i) {
    if (run.locked) return; run.locked = true;
    const correct = i === run.cur.answer, btns = $("quizOpts").children;
    btns[run.cur.answer].classList.add("right");
    if (i >= 0 && !correct) btns[i].classList.add("wrong");
    $("explainHead").textContent = correct ? "✔ Right!" : i < 0 ? "Here's how it works:" : "✘ Not quite. Here's how:";
    $("explainHead").className = correct ? "good" : "bad";
    $("explainText").textContent = run.cur.q.e;
    $("quizExplain").hidden = false; $("nextBtn").hidden = false; $("nextBtn").focus();
    const p = me(), q = run.cur.q;
    if (run.kind === "placement") MMCore.recordPlacement(run.pl, correct);
    else {
      run.i++; if (correct) run.right++;
      // a level-2 right answer proves the skill; a miss knocks it back a notch
      const cur = p.skill[q.t] || 0;
      p.skill[q.t] = correct ? Math.max(cur, q.lv) : Math.max(0, Math.min(cur, q.lv - 1));
    }
  }
  $("nextBtn").onclick = () => nextQuestion();
  $("quitBtn").onclick = () => modal("Stop?", "Progress on this test or shift won't count.", [{ label: "Keep going" }, { label: "Stop", go: showWorld }]);

  function finishPlacement() {
    const p = me(), pl = run.pl;
    let cleared = 0; for (let f = 1; f <= 4; f++) { if (pl.floorDone[f] && pl.floorDone[f].pass) cleared++; else break; }
    const firstTime = !p.placed;
    p.placed = true; p.floorsCleared = cleared; p.startFloor = Math.min(4, cleared + 1);
    MathGen.SKILLS.forEach(s => { if (s.id in pl.results) p.skill[s.id] = pl.results[s.id]; });
    if (firstTime) p.payReady = JOBS[cleared].pay;   // first paycheck comes with the new job (retakes don't pay)
    logIt("placement", `Placement test: cleared ${cleared} of 4 floors, ${pl.right}/${pl.asked} right. Start floor ${p.startFloor}.`);
    save();
    // results screen
    show("placeResultScreen");
    $("placeJob").innerHTML = `New job: <b>${JOBS[cleared].title}</b> · ${money(JOBS[cleared].pay)}/month take-home`;
    $("placeSummary").textContent = `${pl.right} of ${pl.asked} right. ${cleared === 4 ? "All four floors cleared!" : `You start on Floor ${p.startFloor}: ${MathGen.FLOORS[p.startFloor]}.`}`;
    const box = $("placeFloors"); box.innerHTML = "";
    for (let f = 1; f <= 4; f++) {
      const done = pl.floorDone[f], skills = MathGen.SKILLS.filter(s => s.floor === f);
      const rows = skills.map(s => {
        const v = pl.results[s.id];
        const stars = v === undefined ? "<span class='dim'>not tested</span>" : "★".repeat(v) + "<span class='dim'>" + "★".repeat(2 - v) + "</span>";
        return `<div class="srow"><span>${s.name}</span><span class="stars">${stars}</span></div>`;
      }).join("");
      const tag = !done ? "<span class='tag dim'>not reached</span>" : done.pass ? "<span class='tag good'>cleared</span>" : "<span class='tag bad'>your floor</span>";
      box.insertAdjacentHTML("beforeend", `<div class="floorCard"><div class="fhead"><b>Floor ${f}</b> ${MathGen.FLOORS[f]} ${tag}</div>${rows}</div>`);
    }
  }
  $("placeDoneBtn").onclick = () => showWorld();

  function finishShift() {
    const p = me(), job = JOBS[p.floorsCleared];
    const pay = Math.round(job.pay * (0.8 + 0.04 * run.right));
    p.payReady = pay;
    logIt("shift", `Work shift on Floor ${p.startFloor}: ${run.right}/${SHIFT_LEN} right, earned ${money(pay)}.`);
    save();
    modal("Shift done", `${run.right} of ${SHIFT_LEN} right.<br>Paycheck: <b>${money(pay)}</b>${run.right < SHIFT_LEN ? ` (full pay is ${money(job.pay)} — every right answer adds ${money(job.pay * 0.04)})` : " — full pay!"}`,
      [{ label: "Map", go: showWorld }, { label: "Budget it at the Desk", primary: true, go: openDesk }]);
  }

  /* ===== The Desk (budget) ===== */
  const flex = { groceries: 0, fun: 0, savings: 0 };
  function openDesk() {
    const p = me();
    if (!p.payReady) return modal("The Desk", p.placed ? "No paycheck yet this month. Work a shift in <b>The Tower</b> first." : "You need a job first. Take the placement test in <b>The Tower</b>.");
    show("deskScreen"); renderHud();
    $("deskMonth").textContent = `Month ${p.month} budget`;
    $("deskPay").textContent = money(p.payReady);
    $("fixedList").innerHTML = FIXED.map(b => `<div class="brow"><span>✔ ${b.name}</span><span>${money(b.amt)}</span></div>`).join("") +
      `<div class="brow total"><span>Bills total</span><span>${money(FIXED_TOTAL)}</span></div>`;
    flex.groceries = 0; flex.fun = 0; flex.savings = 0;
    renderFlex();
  }
  function renderFlex() {
    const p = me();
    ["groceries", "fun", "savings"].forEach(k => { $(k + "Val").value = flex[k]; });
    const left = p.payReady - FIXED_TOTAL - flex.groceries - flex.fun - flex.savings;
    $("leftVal").textContent = money(left);
    $("leftBox").className = "leftBox " + (left < 0 ? "bad" : left === 0 ? "good" : "");
    $("leftNote").textContent = left < 0 ? `Over by ${money(-left)} — it will come out of checking (${money(p.checking)}).` : left === 0 ? "Every dollar has a job. 👍" : "Unassigned money stays in checking.";
  }
  document.querySelectorAll("[data-step]").forEach(b => b.onclick = () => {
    const k = b.dataset.key; flex[k] = Math.max(0, flex[k] + Number(b.dataset.step)); renderFlex();
  });
  ["groceries", "fun", "savings"].forEach(k => { $(k + "Val").oninput = e => { flex[k] = Math.max(0, Math.round(Number(e.target.value) || 0)); const l = me().payReady - FIXED_TOTAL - flex.groceries - flex.fun - flex.savings; $("leftVal").textContent = money(l); }; $(k + "Val").onchange = renderFlex; });
  $("deskBack").onclick = () => showWorld();
  $("finishMonthBtn").onclick = () => endMonth();

  /* ===== End of month: the meters react ===== */
  function endMonth() {
    const p = me(), pay = p.payReady, g = flex.groceries, f = flex.fun, s = flex.savings;
    const left = pay - FIXED_TOTAL - g - f - s, events = [];
    let dStress = -5;   // a normal month eases stress a little
    p.checking += left; p.savings += s;
    if (p.checking < 0) { p.checking -= OVERDRAFT_FEE; dStress += 20; events.push(["bad", `Overdrawn! The bank charged a ${money(OVERDRAFT_FEE)} overdraft fee.`]); }
    if (g < 150) { dStress += 20; events.push(["bad", "Food ran out mid-month. Lots of ramen. Hard to focus at work."]); }
    else if (g < 250) { dStress += 8; events.push(["mid", "Groceries were tight. You skipped a few meals."]); }
    else events.push(["good", "You ate well all month."]);
    if (f === 0) { dStress += 10; events.push(["bad", "Zero fun money. All work and no play wears you down."]); }
    else events.push(["good", `${money(f)} of fun kept you sane.`]);
    if (s === 0) { dStress += 8; events.push(["mid", "Nothing saved. One surprise bill could sink you."]); }
    else if (s >= pay * 0.1) { dStress -= 8; events.push(["good", `Saved ${money(s)} — 10% or more. That cushion feels good.`]); }
    else events.push(["mid", `Saved ${money(s)}. Aim for 10% of pay (${money(pay * 0.1)}).`]);
    if (left > 0) events.push(["mid", `${money(left)} had no job and sat in checking. Tip: give every dollar a job.`]);
    const before = p.stress;
    p.stress = Math.max(0, Math.min(100, p.stress + dStress));
    // the 50/30/20 check: needs, wants, savings as a share of pay
    const split = { needs: FIXED_TOTAL + g, wants: f, save: s };
    p.history.push({ month: p.month, pay, groceries: g, fun: f, savings: s, left, stress: p.stress });
    logIt("month", `Budgeted month ${p.month}: pay ${money(pay)}, groceries ${money(g)}, fun ${money(f)}, saved ${money(s)}, stress ${before}→${p.stress}.`);
    const doneMonth = p.month;
    p.month++; p.payReady = 0; save();

    show("monthScreen"); renderHud();
    $("monthTitle").textContent = `Month ${doneMonth} report`;
    $("monthEvents").innerHTML = events.map(([c, t]) => `<div class="ev ${c}">${t}</div>`).join("");
    $("monthStress").innerHTML = `Stress ${before} → <b>${p.stress}</b> ${p.stress > before ? "▲" : p.stress < before ? "▼" : ""}` + (p.stress >= 80 ? "<br><span class='bad'>Stress is high. Next month, protect groceries and fun.</span>" : "");
    const bar = (label, amt, target) => {
      const pct = Math.round(amt / pay * 100);
      return `<div class="split"><div class="slabel"><span>${label}</span><span>${pct}% <small>(target ${target}%)</small></span></div><div class="meter"><div class="fill ${Math.abs(pct - target) <= 10 ? "ok" : "mid"}" style="width:${Math.min(100, pct)}%"></div><div class="target" style="left:${target}%"></div></div></div>`;
    };
    $("monthSplit").innerHTML = bar("Needs (bills + food)", split.needs, 50) + bar("Wants (fun)", split.wants, 30) + bar("Savings", split.save, 20) +
      `<p class="small">The 50/30/20 rule is a starting guide, not a law. On a starter paycheck, needs often eat more than 50% — that's normal. Raising your pay (the Tower) is how the split gets easier.</p>`;
  }
  $("monthDoneBtn").onclick = () => showWorld();

  /* ---------- start ---------- */
  if (db.current && db.players[db.current]) showWorld(); else showPlayers();
  // offline support: works with no signal after the first visit
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
