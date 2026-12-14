/* =====================================================================
   world-iso.js — draws the map in isometric view (3D-looking, 30° angle)
   ---------------------------------------------------------------------
   How isometric works: every point has x, y (on the ground) and z (height).
   iso() turns that 3D point into a 2D screen point:
       screen x = (x - y) × cos 30°      (x goes down-right, y goes down-left)
       screen y = (x + y) × sin 30° - z  (higher z = higher on screen)
   A box shows 3 faces: its top, its +x side (right) and its +y side (left).
   Things are drawn back-to-front so nearer things cover farther ones.
   The building is a "dollhouse": the front walls are cut away so you can
   see into each room.
   ===================================================================== */

(function () {
  const U = 22;                          // size of one unit on screen
  const C = Math.cos(Math.PI / 6), S = 0.5;
  const pts = [];                        // every point drawn, to size the picture
  function iso(x, y, z) { const p = [(x - y) * C * U, (x + y) * S * U - z * U]; pts.push(p); return p; }
  const poly = (list, fill, cls) => `<polygon ${cls ? `class="${cls}" ` : ""}points="${list.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ")}" fill="${fill}"/>`;
  // make a color darker or lighter (for shading the sides of a box)
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f))));
    return "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
  }
  // A solid box: top is the real color, right side a bit darker, left side darker still.
  function box(x, y, z, w, d, h, color, cls) {
    return poly([iso(x + w, y, z), iso(x + w, y + d, z), iso(x + w, y + d, z + h), iso(x + w, y, z + h)], shade(color, 0.78), cls) +   // +x side
      poly([iso(x, y + d, z), iso(x + w, y + d, z), iso(x + w, y + d, z + h), iso(x, y + d, z + h)], shade(color, 0.62), cls) +           // +y side
      poly([iso(x, y, z + h), iso(x + w, y, z + h), iso(x + w, y + d, z + h), iso(x, y + d, z + h)], color, cls);                          // top
  }
  // flat rectangles lying on a wall or the floor
  const floorTile = (x, y, z, w, d, color, cls) => poly([iso(x, y, z), iso(x + w, y, z), iso(x + w, y + d, z), iso(x, y + d, z)], color, cls);
  const wallY = (x, y, z, w, h, color, cls) => poly([iso(x, y, z), iso(x + w, y, z), iso(x + w, y, z + h), iso(x, y, z + h)], color, cls);  // wall along x (faces +y)
  const wallX = (x, y, z, d, h, color, cls) => poly([iso(x, y, z), iso(x, y + d, z), iso(x, y + d, z + h), iso(x, y, z + h)], color, cls);  // wall along y (faces +x)
  function label(x, y, z, text, small) {
    const [sx, sy] = iso(x, y, z);
    return `<text x="${sx.toFixed(1)}" y="${sy.toFixed(1)}" text-anchor="middle"${small ? ' class="sm"' : ""}>${text}</text>`;
  }

  /* ---------- the apartment: one level, walls cut low (like a dollhouse seen from above) ---------- */
  const H = 2.2, LOW = 0.45, MID = 2.5, DEPTH = 5;   // tall back walls, low inside walls
  // Each room is a tappable group. Floors are drawn first (they never cover anything),
  // then walls and furniture from back to front.
  const ROOMS = [
    // id,            x0,  x1,  y0,  y1,   floor,     name
    ["kitchenRoom", 0, 3, 0, MID, "#c8b89a", "KITCHEN", true],
    ["deskRoom", 3, 6, 0, MID, "#9fa8da", "DESK", false],
    ["mailboxRoom", 0, 2, MID, DEPTH, "#8a7aa8", "MAIL", true],
    ["doorRoom", 2, 3.4, MID, DEPTH, "#a1887f", "DOOR", true],
    ["garageRoom", 3.4, 6, MID, DEPTH, "#78909c", "GARAGE", true],
  ];
  const lockCls = l => "room" + (l ? " locked" : "");
  // furniture for each room (boxes), drawn after the walls
  function furniture(id) {
    switch (id) {
      case "kitchenRoom": return box(0.15, 0.1, 0, 0.8, 0.75, 1.9, "#e0e6ea") +          // fridge
        box(1.05, 0.1, 0, 1.75, 0.7, 0.9, "#8d6e63") +                                       // counter
        box(1.3, 0.2, 0.9, 0.6, 0.45, 0.04, "#37474f") +                                     // stove top
        box(1.4, 0.3, 0.94, 0.12, 0.12, 0.03, "#ff7043") + box(1.7, 0.3, 0.94, 0.12, 0.12, 0.03, "#ff7043") +
        box(1.1, 1.3, 0, 1.0, 0.8, 0.7, "#a1887f");                                         // table
      case "deskRoom": return box(3.5, 0.25, 0, 1.9, 0.8, 0.75, "#a1887f") +               // desk
        box(4.1, 0.35, 0.75, 0.75, 0.12, 0.55, "#222") + wallY(4.15, 0.48, 0.8, 0.65, 0.45, "#4fd18b") +  // monitor + screen
        box(5.0, 0.4, 0.75, 0.1, 0.1, 0.45, "#cccccc") + box(4.85, 0.3, 1.2, 0.4, 0.3, 0.12, "#ffd166") +  // lamp
        box(4.2, 1.35, 0, 0.6, 0.6, 0.45, "#37474f") + box(4.2, 1.85, 0.45, 0.6, 0.1, 0.6, "#37474f");    // chair
      case "mailboxRoom": return box(0.2, 2.7, 0, 1.3, 0.4, 1.3, "#c9a227") +             // wall of mail slots
        [0, 1, 2].map(r => [0, 1, 2].map(c => wallY(0.3 + c * 0.4, 3.11, 0.25 + r * 0.35, 0.3, 0.22, "#8d6e1a")).join("")).join("") +
        box(0.7, 4.0, 0, 0.6, 0.45, 0.7, "#2e7d32") + box(0.92, 4.12, 0.7, 0.16, 0.16, 0.25, "#d32f2f");  // mailbox + flag
      case "doorRoom": return box(2.25, 2.7, 0, 0.1, 0.1, 1.5, "#5d4037") + box(3.05, 2.7, 0, 0.1, 0.1, 1.5, "#5d4037") +
        box(2.25, 2.7, 1.5, 0.9, 0.1, 0.12, "#5d4037") + wallY(2.35, 2.79, 0, 0.7, 1.45, "#3e2723") +          // door frame + door
        floorTile(2.3, 3.4, 0.01, 0.8, 0.6, "#c62828");                                                       // welcome mat
      case "garageRoom": return box(3.8, 3.2, 0.15, 2, 1.1, 0.5, "#c62828") +             // car body
        box(4.25, 3.3, 0.65, 1.0, 0.9, 0.4, "#8e1b1b") + wallY(4.27, 4.21, 0.68, 0.95, 0.3, "#90caf9") +     // cabin + windshield
        box(3.95, 4.28, 0, 0.35, 0.1, 0.32, "#111") + box(5.35, 4.28, 0, 0.35, 0.1, 0.32, "#111") +            // wheels
        box(5.5, 2.65, 0, 0.4, 0.4, 0.6, "#e53935");                                                         // toolbox
    }
    return "";
  }

  function build() {
    let s = "";
    /* ground, sidewalk, path to the Tower */
    s += floorTile(-1.2, -1.2, 0, 12.4, 7.9, "#2d5a3a");
    s += floorTile(-1.2, 5.45, 0, 12.4, 0.9, "#6b7280");     // sidewalk in front
    s += floorTile(6.1, 0.5, 0, 1.3, 0.9, "#6b7280");        // path to the Tower

    /* ---------- FIRST APARTMENT ---------- */
    s += box(-0.2, -0.2, -0.08, 6.4, DEPTH + 0.4, 0.08, "#4a322b");                 // foundation
    // 1) floors (inside each room's group so the whole floor is tappable)
    ROOMS.forEach(([id, x0, x1, y0, y1, fl, , lk]) => { s += `<g class="${lockCls(lk)}" id="${id}">` + floorTile(x0, y0, 0, x1 - x0, y1 - y0, fl, "bg") + `</g>`; });
    // 2) tall outside walls at the back and left
    s += wallX(0, 0, 0, DEPTH, H, "#5b3f36") + wallY(0, 0, 0, 3, H, "#3d6b73") + wallY(3, 0, 0, 3, H, "#4c5ba8");
    s += box(-0.15, -0.15, H, 6.3, 0.15, 0.15, "#7a4b3a") + box(-0.15, -0.15, H, 0.15, DEPTH + 0.15, 0.15, "#7a4b3a");  // wall caps
    // 3) back row: low divider, then furniture (a group per room, taps go to the room)
    const part = (id, html) => { const r = ROOMS.find(q => q[0] === id); return `<g class="${lockCls(r[7])}" data-for="${id}">${html}</g>`; };
    s += part("kitchenRoom", furniture("kitchenRoom"));
    s += box(2.95, 0, 0, 0.1, MID, LOW, "#4a322b");
    s += part("deskRoom", furniture("deskRoom"));
    // 4) low wall between the back row and the front row
    s += box(0, MID - 0.05, 0, 6, 0.1, LOW, "#4a322b");
    // 5) front row
    s += part("mailboxRoom", furniture("mailboxRoom"));
    s += box(1.95, MID, 0, 0.1, DEPTH - MID, LOW, "#4a322b");
    s += part("doorRoom", furniture("doorRoom"));
    s += box(3.35, MID, 0, 0.1, DEPTH - MID, LOW, "#4a322b");
    s += part("garageRoom", furniture("garageRoom"));
    // 6) room names floating above each room
    ROOMS.forEach(([id, x0, x1, y0, y1, , name, lk]) => { s += label((x0 + x1) / 2, y1 - 0.35, 0.05, name + (lk ? " 🔒" : ""), y0 > 0); });
    s += label(0, 0, H + 1.2, "FIRST APARTMENT");
    s += box(9.7, 4.6, 0, 0.25, 0.25, 0.5, "#6d4c41") + box(9.4, 4.3, 0.5, 0.85, 0.85, 0.8, "#3f8a4f");   // a tree out front

    /* ---------- THE TOWER ---------- */
    const TX = 7.4, TY = -0.3, TW = 2.3, TD = 2.3, FH = 1.5;
    let t = `<g id="towerGroup">`;
    t += box(TX - 0.15, TY - 0.15, 0, TW + 0.3, TD + 0.3, 0.3, "#2a2f55", "tbody");
    const names = ["1 · ALGEBRA 1", "2 · GEOMETRY", "3 · ALGEBRA 2", "4 · PRE-CALC"];
    for (let f = 0; f < 4; f++) {
      const z = 0.3 + f * FH;
      t += `<g class="tfloor" id="tf${f + 1}">`;
      t += box(TX, TY, z, TW, TD, FH, f % 2 ? "#3a3f6b" : "#424878", "tbody");
      // windows on the two faces you can see
      for (let i = 0; i < 3; i++) {
        t += poly([iso(TX + TW + 0.01, TY + 0.25 + i * 0.7, z + 0.35), iso(TX + TW + 0.01, TY + 0.7 + i * 0.7, z + 0.35), iso(TX + TW + 0.01, TY + 0.7 + i * 0.7, z + 1.15), iso(TX + TW + 0.01, TY + 0.25 + i * 0.7, z + 1.15)], "#2a3366", "win");
        if (!(f === 0 && i === 1)) t += poly([iso(TX + 0.25 + i * 0.7, TY + TD + 0.01, z + 0.35), iso(TX + 0.7 + i * 0.7, TY + TD + 0.01, z + 0.35), iso(TX + 0.7 + i * 0.7, TY + TD + 0.01, z + 1.15), iso(TX + 0.25 + i * 0.7, TY + TD + 0.01, z + 1.15)], "#2a3366", "win");
      }
      t += box(TX - 0.05, TY - 0.05, z + FH - 0.08, TW + 0.1, TD + 0.1, 0.08, "#2a2f55");   // ledge between floors
      t += `</g>`;
    }
    // front door of the Tower
    t += poly([iso(TX + 0.95, TY + TD + 0.02, 0.3), iso(TX + 1.4, TY + TD + 0.02, 0.3), iso(TX + 1.4, TY + TD + 0.02, 1.4), iso(TX + 0.95, TY + TD + 0.02, 1.4)], "#1b1f3b");
    const top = 0.3 + 4 * FH;
    t += box(TX - 0.1, TY - 0.1, top, TW + 0.2, TD + 0.2, 0.25, "#2a2f55", "tbody");
    t += box(TX + TW / 2 - 0.05, TY + TD / 2 - 0.05, top + 0.25, 0.1, 0.1, 1.4, "#bbbbbb");                    // flag pole
    t += poly([iso(TX + TW / 2, TY + TD / 2, top + 1.65), iso(TX + TW / 2 + 0.9, TY + TD / 2, top + 1.4), iso(TX + TW / 2, TY + TD / 2, top + 1.15)], "#ff6b6b");
    // floor names on the side, plus the title
    for (let f = 0; f < 4; f++) {
      const [sx, sy] = iso(TX + TW, TY + TD, 0.3 + f * FH + FH / 2);
      t += `<text class="sm" x="${(sx + 6).toFixed(1)}" y="${(sy + 3).toFixed(1)}" text-anchor="start">${names[f]}</text>`;
    }
    t += label(TX + TW / 2, TY + TD / 2, top + 2.1, "THE TOWER");
    t += `</g>`;
    s += t;
    return s;
  }

  // Draw into the <svg id="world"> and fit the picture to its contents.
  function draw() {
    const svg = document.getElementById("world");
    if (!svg) return;
    pts.length = 0;
    const body = build();
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const pad = 6, minX = Math.min(...xs) - pad, minY = Math.min(...ys) - pad - 14;
    const w = Math.max(...xs) + pad + 62 - minX, h = Math.max(...ys) + pad - minY;
    svg.setAttribute("viewBox", `${minX.toFixed(0)} ${minY.toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}`);
    svg.innerHTML = `<rect x="${minX}" y="${minY}" width="${w}" height="${h}" fill="url(#sky)"/>` +
      `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2250"/><stop offset="1" stop-color="#3b4a8c"/></linearGradient></defs>` +
      `<g fill="#fff" opacity=".7">${[[.1, .05], [.3, .12], [.55, .04], [.8, .09], [.92, .2], [.2, .25]].map(([a, b]) => `<rect x="${(minX + a * w).toFixed(0)}" y="${(minY + b * h).toFixed(0)}" width="2" height="2"/>`).join("")}</g>` +
      `<circle cx="${(minX + w * 0.1).toFixed(0)}" cy="${(minY + 26).toFixed(0)}" r="12" fill="#f4f1d0"/><circle cx="${(minX + w * 0.1 + 5).toFixed(0)}" cy="${(minY + 22).toFixed(0)}" r="10" fill="#1d2454"/>` +
      body;
    // taps on furniture count as taps on that room
    svg.querySelectorAll("[data-for]").forEach(g => g.addEventListener("click", () => document.getElementById(g.dataset.for).dispatchEvent(new MouseEvent("click"))));
  }
  window.WorldIso = { draw };
  draw();
})();
