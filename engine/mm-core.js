/* =====================================================================
   mm-core.js — the quiz engine core, copied from Mad Minute
   ---------------------------------------------------------------------
   Copied ONCE from manafest01/MadMinute, commit 0c090ac (Dec 2026),
   file index.html. Mad Minute itself was not changed.

   What came from Mad Minute:
     - shuffle()                 -> copied word for word
     - the question row shape    -> {t, lv, q, o:[RIGHT ANSWER FIRST, wrong, wrong, wrong], e}
     - the adaptive placement    -> startPlacement(), pickPlacementQuestion(), settleTopic()
       idea: climb levels in a topic while you keep getting them right,
       and stop the path when a topic comes back weak.
     - the "Not sure" button     -> counts as wrong, but is honest

   What changed for the Learning Game:
     - questions are GENERATED (fresh numbers every time) instead of a fixed list
     - topics are grouped into 4 Tower floors (9th-12th grade)
     - the path stops at the first weak FLOOR, not the first weak topic
   ===================================================================== */

(function () {
  // Fisher-Yates shuffle: walk backwards through the list and swap each item
  // with a random earlier one. Every order is equally likely.
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // Turn a question row into what the screen shows: the options in a random
  // order, and which spot now holds the right answer.
  function present(q) {
    const order = shuffle(q.o.map((_, i) => i));
    return { q, options: order.map(i => q.o[i]), answer: order.indexOf(0) };
  }

  /* ---------- Placement test ----------
     skills: [{id, floor, name, gen(lv)}] in learning order.
     For each skill: ask a level-1 question. Right? ask level 2.
     Skill score = 0, 1 or 2.
     After the last skill on a floor: if the floor scored under half,
     the test stops there. That floor is where the player starts. */
  const MAX_LV = 2;

  function startPlacement(skills) {
    return { mode: "placement", skills, si: 0, lv: 1, results: {}, floorDone: {}, stoppedFloor: null, asked: 0, right: 0, log: [] };
  }

  // Record the score for the current skill and move to the next one.
  function settleSkill(p, level) {
    const s = p.skills[p.si];
    p.results[s.id] = Math.max(0, level);
    p.lv = 1;
    p.si++;
    // Was that the last skill on this floor? Then check the floor.
    const next = p.skills[p.si];
    if (!next || next.floor !== s.floor) {
      const onFloor = p.skills.filter(k => k.floor === s.floor);
      const got = onFloor.reduce((n, k) => n + (p.results[k.id] || 0), 0);
      const pass = got >= onFloor.length * MAX_LV / 2;
      p.floorDone[s.floor] = { got, of: onFloor.length * MAX_LV, pass };
      if (!pass) { p.stoppedFloor = s.floor; p.si = p.skills.length; }   // path stops here
    }
  }

  // Next question, or null when the test is over.
  function nextPlacementQuestion(p) {
    if (p.si >= p.skills.length) return null;
    const s = p.skills[p.si];
    const q = s.gen(p.lv);
    q.skill = s.id;
    return q;
  }

  // correct = true/false. Climbs a level on a right answer, settles on a wrong one.
  function recordPlacement(p, correct) {
    const s = p.skills[p.si];
    p.asked++; if (correct) p.right++;
    p.log.push({ skill: s.id, lv: p.lv, correct });
    if (correct && p.lv < MAX_LV) p.lv++;
    else settleSkill(p, correct ? p.lv : p.lv - 1);
  }

  window.MMCore = { shuffle, present, startPlacement, nextPlacementQuestion, recordPlacement, MAX_LV };
})();
