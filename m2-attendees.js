/* =========================================================
   Event X — Milestone 2 · Days 1–3
   Registration (staff + attendee self-service), tickets,
   check-in & verification, attendance records and statistics.
   ========================================================= */

const regFilter = { q: "", eventId: "All", status: "All" };
const openEvents = () => DB.all("events").filter(e => Logic.registrationOpen(e, today()).ok).sort((a, b) => a.date.localeCompare(b.date));

/* ---------- the registration form (Day 1), used by staff and by attendees ---------- */
function regFormHTML({ self, eventId, prefix = "rg" }) {
  const cats = self ? SELF_CATEGORIES : ATTENDEE_CATEGORIES;
  const evs = openEvents();
  return `<form id="${prefix}-form" class="form-grid reg-form" novalidate>
    <div class="field full"><label for="${prefix}-name">Full name <span class="req">*</span></label><input class="input" id="${prefix}-name" autocomplete="name" placeholder="e.g. Rahul Sharma" value="${self ? esc(session.name) : ""}"><span class="err" data-err="name"></span></div>
    <div class="field"><label for="${prefix}-email">Email address <span class="req">*</span></label><input class="input" id="${prefix}-email" type="email" autocomplete="email" placeholder="name@example.com" value="${self ? esc(session.email) : ""}" ${self ? "readonly" : ""}><span class="err" data-err="email"></span>${self ? `<span class="help">Tickets are linked to your account email.</span>` : ""}</div>
    <div class="field"><label for="${prefix}-phone">Phone number <span class="req">*</span></label><input class="input" id="${prefix}-phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="98765 43210"><span class="err" data-err="phone"></span></div>
    <div class="field full"><label for="${prefix}-event">Event <span class="req">*</span></label><select class="input" id="${prefix}-event">
      <option value="">Choose an event</option>${evs.map(e => `<option value="${e.id}" ${e.id === eventId ? "selected" : ""}>${esc(e.name)} · ${fmtDate(e.date)}</option>`).join("")}</select><span class="err" data-err="eventId"></span></div>
    <div class="field full"><label>Attendee category <span class="req">*</span></label>
      <div class="chips" role="radiogroup">${cats.map((c, i) => `<label class="chip"><input type="radio" name="${prefix}-cat" value="${c}" ${i === 0 ? "checked" : ""}><span>${c}</span></label>`).join("")}</div>
      <span class="err" data-err="category"></span>${self ? `<span class="help">VIP, Speaker and Sponsor tickets are issued by the organizers.</span>` : ""}</div>
    <div class="full" id="${prefix}-out"></div>
    <div class="full"><button class="btn btn-accent" type="submit" id="${prefix}-submit">${icon("ticket")} Register and issue ticket</button></div>
  </form>`;
}

function bindRegForm({ self, prefix = "rg", onDone }) {
  const f = $(`#${prefix}-form`);
  const read = () => ({
    name: $(`#${prefix}-name`).value.trim(), email: $(`#${prefix}-email`).value.trim().toLowerCase(),
    phone: $(`#${prefix}-phone`).value.trim(), eventId: $(`#${prefix}-event`).value,
    category: (f.querySelector(`input[name="${prefix}-cat"]:checked`) || {}).value
  });
  const show = errors => {
    $$("[data-err]", f).forEach(s => s.textContent = errors[s.dataset.err] || "");
    [["name", "name"], ["email", "email"], ["phone", "phone"], ["eventId", "event"]].forEach(([k, id]) => $(`#${prefix}-${id}`).classList.toggle("invalid", !!errors[k]));
  };
  // clear a field's error as soon as it's fixed
  f.addEventListener("input", () => { if (f.dataset.tried) show(Logic.validateRegistration(read())); });
  f.addEventListener("submit", async e => {
    e.preventDefault();
    f.dataset.tried = "1";
    const form = read();
    // Store.mode supabase: attendees only see their own tickets, so the database also checks duplicates
    const chk = Logic.checkRegistration(DB.data, form, today());
    show(chk.errors || {});
    if (!chk.ok) { $(`#${prefix}-out`).innerHTML = alertBox("bad", chk.msg, chk.detail); return; }
    const btn = $(`#${prefix}-submit`); btn.disabled = true;
    try {
      const reg = await Store.insert("registrations", {
        eventId: form.eventId, name: form.name, email: form.email, phone: Logic.normalizePhone(form.phone), category: form.category,
        userId: self ? session.uid : null, status: "Registered", registeredBy: session.email
      });
      const ev = DB.find("events", reg.eventId);
      await Store.notify([{ toEmail: reg.email, title: "Registration confirmed", body: `Your ticket ${reg.ticketId} for ${ev.name} on ${fmtDate(ev.date)} is ready. Show its QR code at the entrance.`, kind: "registration" }]);
      if (!self) Store.log("registration", `${reg.name} registered for ${ev.name} (${reg.ticketId})`);
      onDone && onDone(reg);
    } catch (ex) {
      $(`#${prefix}-out`).innerHTML = alertBox("bad", ex.message);
      btn.disabled = false;
    }
  });
}

/* =========================================================
   REGISTRATIONS (staff) — Day 1 form + Day 2 tickets + booking management
   ========================================================= */
PAGES.registrations = () => {
  const regs = DB.all("registrations");
  const s = Logic.attendanceStats(regs);
  $("#view").innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Milestone 2 · Day 1–2 · <b>Registration &amp; ticketing</b></div><h1>Registrations</h1>
    <p class="sub">Register attendees, issue QR tickets and manage bookings.</p></div>
    <a class="btn btn-ghost" href="#checkin">${icon("qr")} Open check-in</a>
  </div>
  <section class="stats" aria-label="Summary">
    <div class="stat hero"><span class="label">${icon("ticket", "i-sm")} Tickets issued</span><span class="value">${s.registered}</span><span class="hint">all time</span></div>
    <div class="stat"><span class="label">${icon("users", "i-sm")} Active registrations</span><span class="value">${s.active}</span><span class="hint">not cancelled</span></div>
    <div class="stat"><span class="label">${icon("check", "i-sm")} Checked in</span><span class="value">${s.present}</span><span class="hint">${s.rate}% of active</span></div>
    <div class="stat"><span class="label">${icon("x", "i-sm")} Cancelled</span><span class="value">${s.cancelled}</span><span class="hint">QR codes rejected</span></div>
  </section>
  <div class="grid-2 reg-grid">
    <section class="panel">
      <div class="panel-head"><h2>All registrations</h2>
        <div class="filters">
          <input class="input" id="rf-q" type="search" placeholder="Name, email, phone or ticket ID" value="${esc(regFilter.q)}">
          <select class="input" id="rf-event" aria-label="Event"><option value="All">All events</option>${DB.all("events").map(e => `<option value="${e.id}" ${regFilter.eventId === e.id ? "selected" : ""}>${esc(e.name)}</option>`).join("")}</select>
          <select class="input" id="rf-status" aria-label="Status">${["All", "Registered", "Checked in", "Cancelled"].map(x => `<option ${regFilter.status === x ? "selected" : ""}>${x}</option>`).join("")}</select>
        </div></div>
      <div class="table-wrap" id="rf-table"></div>
      <div class="panel-foot muted small" id="rf-count"></div>
    </section>
    <section class="panel">
      <div class="panel-head"><h2>Register an attendee</h2></div>
      <div class="panel-body">${regFormHTML({ self: false })}</div>
    </section>
  </div>`;
  const draw = () => {
    const q = regFilter.q.toLowerCase();
    const list = DB.all("registrations").filter(r =>
      (!q || [r.name, r.email, r.phone, r.ticketId].some(x => String(x).toLowerCase().includes(q))) &&
      (regFilter.eventId === "All" || r.eventId === regFilter.eventId) &&
      (regFilter.status === "All" || Logic.ticketState(r).label === regFilter.status)).sort((a, b) => b.id - a.id);
    $("#rf-count").textContent = `Showing ${list.length} of ${DB.all("registrations").length} registrations`;
    $("#rf-table").innerHTML = list.length ? `<table>
      <thead><tr><th>Ticket</th><th>Attendee</th><th>Event</th><th>Category</th><th>Registered</th><th>Status</th><th class="num">Actions</th></tr></thead>
      <tbody>${list.map(r => { const ev = DB.find("events", r.eventId) || {}; return `<tr>
        <td class="mono"><button class="link-btn mono" data-show-ticket="${esc(r.ticketId)}">${esc(r.ticketId)}</button></td>
        <td><div class="cell-title">${esc(r.name)}</div><div class="cell-sub">${esc(r.email)} · ${esc(r.phone)}</div></td>
        <td>${esc(ev.name || "—")}<div class="cell-sub">${fmtDate(ev.date)}</div></td>
        <td><span class="tag">${esc(r.category)}</span></td>
        <td class="small muted" style="white-space:nowrap">${fmtDateTime(r.registeredAt)}</td>
        <td>${ticketPill(r)}</td>
        <td><div class="actions">
          <button class="icon-btn" data-show-ticket="${esc(r.ticketId)}" aria-label="View ticket ${esc(r.ticketId)}" title="View ticket">${icon("qr")}</button>
          ${r.status === "Registered" && !r.checkedInAt ? `<button class="icon-btn danger" data-cancel-reg="${r.id}" aria-label="Cancel ${esc(r.ticketId)}" title="Cancel">${icon("x")}</button>` : ""}
          ${r.status === "Cancelled" ? `<button class="icon-btn" data-restore-reg="${r.id}" aria-label="Restore ${esc(r.ticketId)}" title="Restore">${icon("refresh")}</button>` : ""}
        </div></td></tr>`; }).join("")}</tbody></table>`
      : `<div class="empty">No registrations match. Register someone with the form.</div>`;
  };
  $("#rf-q").oninput = e => { regFilter.q = e.target.value; draw(); };
  $("#rf-event").onchange = e => { regFilter.eventId = e.target.value; draw(); };
  $("#rf-status").onchange = e => { regFilter.status = e.target.value; draw(); };
  draw();
  bindRegForm({ self: false, onDone: reg => { toast(`Ticket ${esc(reg.ticketId)} issued to ${esc(reg.name)}`); render(); showTicket(reg.ticketId, alertBox("ok", "Registration successful", `${reg.name} is registered. Share the ticket or download it as an image.`)); } });
};

document.addEventListener("click", async e => {
  const b = e.target.closest("[data-restore-reg]"); if (!b) return;
  const r = DB.find("registrations", b.dataset.restoreReg); if (!r) return;
  try { await Store.update("registrations", r.id, { status: "Registered" }); Store.log("registration", `${r.ticketId} restored`); toast(`Restored ${esc(r.ticketId)}`); }
  catch (err) { toast(esc(err.message), "bad"); }
  render();
});

/* =========================================================
   CHECK-IN & VERIFY (staff) — Day 2 verification page + Day 3 QR check-in
   ========================================================= */
const ci = { eventId: "", mode: "checkin", last: null };

PAGES.checkin = () => {
  const evs = DB.all("events").filter(e => e.status !== "Cancelled").sort((a, b) => a.date.localeCompare(b.date));
  if (ci.eventId && !DB.find("events", ci.eventId)) ci.eventId = "";
  $("#view").innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Milestone 2 · Day 2–3 · <b>Verification &amp; check-in</b></div><h1>Check-in &amp; verify</h1>
    <p class="sub">Scan a ticket's QR code or type its ticket ID. Invalid, cancelled and repeat tickets are rejected.</p></div>
  </div>
  <section class="panel">
    <div class="panel-body ci-controls">
      <div class="field"><label for="ci-event">Checking in for</label><select class="input" id="ci-event">
        <option value="">Any event</option>${evs.map(e => `<option value="${e.id}" ${ci.eventId === e.id ? "selected" : ""}>${esc(e.name)} · ${fmtDate(e.date)}</option>`).join("")}</select></div>
      <div class="field"><label>Mode</label><div class="seg seg-inline" role="tablist">
        <button type="button" class="${ci.mode === "checkin" ? "on" : ""}" data-ci-mode="checkin">Check in</button>
        <button type="button" class="${ci.mode === "verify" ? "on" : ""}" data-ci-mode="verify">Verify only</button></div></div>
      <div class="ci-mini" id="ci-mini"></div>
    </div>
  </section>
  <div class="grid-2e">
    <section class="panel">
      <div class="panel-head"><h2>Scan QR code</h2><span class="muted small" id="cam-state">Camera off</span></div>
      <div class="panel-body" style="display:flex;flex-direction:column;gap:14px">
        <div class="scanner" id="scanner"><video id="cam" playsinline muted></video><div class="scan-frame" aria-hidden="true"></div>
          <div class="scan-idle" id="scan-idle">${icon("camera")}<span>Point the camera at the ticket's QR code</span></div></div>
        <div class="gate-actions"><button class="btn btn-primary" id="cam-start">${icon("camera")} Start camera</button><button class="btn btn-ghost" id="cam-stop" hidden>${icon("stop")} Stop camera</button>
          <label class="btn btn-ghost">${icon("upload")} Upload QR photo<input type="file" id="qr-file" accept="image/*" hidden></label></div>
        <div class="or"><span>or type the ticket ID</span></div>
        <form id="ci-form" class="ci-manual" novalidate><input class="input mono" id="ci-ticket" placeholder="EVT1001" autocomplete="off" aria-label="Ticket ID"><button class="btn btn-accent" type="submit">${ci.mode === "checkin" ? "Check in" : "Verify"}</button></form>
      </div>
    </section>
    <section class="panel" id="ci-result-panel">
      <div class="panel-head"><h2>Result</h2></div>
      <div class="panel-body" id="ci-result">${ci.last ? resultHTML(ci.last) : `<div class="empty">Scan a ticket to see the result here.</div>`}</div>
    </section>
  </div>
  <section class="panel">
    <div class="panel-head"><h2>Recent check-ins</h2><a class="btn btn-ghost btn-sm" href="#attendance">Attendance report ${icon("arrow", "i-sm")}</a></div>
    <div class="table-wrap" id="ci-recent"></div>
  </section>`;

  const drawSide = () => {
    const regs = DB.all("registrations").filter(r => !ci.eventId || r.eventId === ci.eventId);
    const s = Logic.attendanceStats(regs);
    $("#ci-mini").innerHTML = `<div><span class="big num">${s.present}</span><span class="muted small"> of ${s.active} checked in</span></div><div class="meter" style="width:160px"><span style="width:${s.rate}%;background:var(--ok)"></span></div>`;
    const recent = regs.filter(r => r.checkedInAt).sort((a, b) => String(b.checkedInAt).localeCompare(String(a.checkedInAt))).slice(0, 8);
    $("#ci-recent").innerHTML = recent.length ? `<table><thead><tr><th>Ticket</th><th>Name</th><th>Event</th><th>Category</th><th>Checked in</th><th>By</th></tr></thead><tbody>
      ${recent.map(r => `<tr><td class="mono">${esc(r.ticketId)}</td><td class="cell-title">${esc(r.name)}</td><td>${esc((DB.find("events", r.eventId) || {}).name || "")}</td><td>${esc(r.category)}</td><td class="small" style="white-space:nowrap">${fmtDateTime(r.checkedInAt)}</td><td class="small muted">${esc(r.checkedInBy || "")}</td></tr>`).join("")}
    </tbody></table>` : `<div class="empty">No one is checked in yet${ci.eventId ? " for this event" : ""}.</div>`;
  };
  drawSide();

  const handle = async text => {
    const id = Logic.extractTicketId(text);
    if (!id) { showResult({ result: "invalid", ticketId: String(text).slice(0, 40) }); return; }
    if (scanState) scanState.paused = true;
    try {
      const r = await Store.checkIn(id, ci.eventId, ci.mode === "checkin");
      showResult(r);
      if (r.result === "checked_in") Store.log("checkin", `${r.name} checked in to ${r.eventName} (${r.ticketId})`);
      drawSide();
    } catch (e) { $("#ci-result").innerHTML = alertBox("bad", e.message); }
    setTimeout(() => { if (scanState) scanState.paused = false; }, 1800);
  };
  const showResult = r => { ci.last = r; $("#ci-result").innerHTML = resultHTML(r); $("#ci-result-panel").scrollIntoView({ block: "nearest", behavior: "smooth" }); };

  $("#ci-event").onchange = e => { ci.eventId = e.target.value; drawSide(); };
  $$("[data-ci-mode]").forEach(b => b.onclick = () => { ci.mode = b.dataset.ciMode; $$("[data-ci-mode]").forEach(x => x.classList.toggle("on", x === b)); $("#ci-form button").textContent = ci.mode === "checkin" ? "Check in" : "Verify"; });
  $("#ci-form").addEventListener("submit", e => { e.preventDefault(); const v = $("#ci-ticket").value.trim(); if (!v) { $("#ci-ticket").focus(); return; } handle(v); $("#ci-ticket").select(); });
  $("#cam-start").onclick = async () => {
    try {
      $("#cam-state").textContent = "Starting camera…";
      await startScanner($("#cam"), handle);
      $("#scanner").classList.add("live"); $("#cam-start").hidden = true; $("#cam-stop").hidden = false; $("#cam-state").textContent = "Scanning…";
    } catch (e) { $("#cam-state").textContent = "Camera off"; $("#ci-result").innerHTML = alertBox("warn", e.message); }
  };
  $("#cam-stop").onclick = () => { stopScanner(); $("#scanner").classList.remove("live"); $("#cam-start").hidden = false; $("#cam-stop").hidden = true; $("#cam-state").textContent = "Camera off"; };
  $("#qr-file").onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    const text = await decodeImageFile(file).catch(() => null);
    e.target.value = "";
    if (!text) { $("#ci-result").innerHTML = alertBox("bad", "No QR code found in that photo.", "Take a clear, straight photo of the QR code and try again."); return; }
    handle(text);
  };
};

function resultHTML(r) {
  const det = r.name ? `<div class="ci-person"><span class="avatar lg">${esc(r.name.split(" ").map(w => w[0]).join("").slice(0, 2))}</span>
    <div><div class="cell-title" style="font-size:1.1rem">${esc(r.name)}</div><div class="muted small">${esc(r.email || "")}</div>
    <div class="small">${esc(r.category || "")} · <span class="mono">${esc(r.ticketId)}</span></div></div></div>
    <dl class="kv"><dt>Event</dt><dd>${esc(r.eventName || "")}</dd><dt>Date</dt><dd>${fmtDate(r.eventDate)}${r.start ? `, ${fmtTime(r.start)}` : ""}</dd><dt>Venue</dt><dd>${esc(r.venue || "")}</dd></dl>` : "";
  const v = {
    checked_in: ["ok", "check", "Check-in successful", `Checked in at ${fmtDateTime(r.checkedInAt)}.`],
    valid: ["ok", "check", "Ticket valid", "This ticket is genuine and hasn't been used yet. Switch to Check in to admit them."],
    already: ["warn", "alert", "Already checked in", `This ticket was used at ${fmtDateTime(r.checkedInAt)}${r.checkedInBy ? ` by ${r.checkedInBy}` : ""}. Entry refused.`],
    cancelled: ["bad", "x", "Registration cancelled", "This ticket was cancelled, so its QR code is no longer valid."],
    invalid: ["bad", "x", "Invalid ticket", `No ticket with ID ${r.ticketId || "—"} exists.`],
    wrong_event: ["bad", "x", "Wrong event", `This ticket is for ${r.eventName}, not the event you're checking in.`],
    forbidden: ["bad", "x", "Not allowed", "Only organizers and admins can check people in."]
  }[r.result] || ["bad", "x", "Unknown result", ""];
  return `<div class="ci-result ${v[0]}"><div class="ci-badge">${icon(v[1])}</div><div><h3>${v[2]}</h3><p>${esc(v[3])}</p></div></div>${det}`;
}

/* =========================================================
   ATTENDANCE (staff) — Day 3 records and statistics
   ========================================================= */
const att = { eventId: null, tab: "present", q: "" };

function donut(parts, size = 150) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1, r = 52, c = 2 * Math.PI * r;
  let off = 0;
  const segs = parts.filter(p => p.value > 0).map(p => {
    const len = p.value / total * c;
    const s = `<circle cx="70" cy="70" r="${r}" fill="none" stroke="${p.color}" stroke-width="18" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"/>`;
    off += len; return s;
  }).join("");
  return `<svg viewBox="0 0 140 140" width="${size}" height="${size}" role="img" aria-label="${parts.map(p => `${p.label} ${p.value}`).join(", ")}">
    <circle cx="70" cy="70" r="${r}" fill="none" stroke="var(--grey-bg)" stroke-width="18"/>${segs}
    <text x="70" y="68" text-anchor="middle" font-size="24" font-weight="700" fill="var(--fg)" font-family="var(--font-display)">${parts.reduce((s, p) => s + p.value, 0)}</text>
    <text x="70" y="86" text-anchor="middle" font-size="10" fill="var(--muted)">registrations</text></svg>`;
}

PAGES.attendance = () => {
  const evs = DB.all("events").slice().sort((a, b) => a.date.localeCompare(b.date));
  if (!att.eventId || (att.eventId !== "All" && !DB.find("events", att.eventId))) {
    const withRegs = evs.find(e => DB.all("registrations").some(r => r.eventId === e.id) && Logic.isActive(e, today()));
    att.eventId = withRegs ? withRegs.id : "All";
  }
  const regs = DB.all("registrations").filter(r => att.eventId === "All" || r.eventId === att.eventId);
  const s = Logic.attendanceStats(regs);
  const ev = att.eventId === "All" ? null : DB.find("events", att.eventId);
  const byCat = ATTENDEE_CATEGORIES.map(c => { const rs = regs.filter(r => r.category === c && r.status === "Registered"); return { c, n: rs.length, p: rs.filter(r => r.checkedInAt).length }; }).filter(x => x.n);
  $("#view").innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Milestone 2 · Day 3 · <b>Attendance tracking</b></div><h1>Attendance</h1>
    <p class="sub">${ev ? `${esc(ev.name)} · ${fmtDate(ev.date)} · ${esc((venueOf(ev) || {}).name || "")}` : "All events"}</p></div>
    <div class="filters"><select class="input" id="at-event" aria-label="Event"><option value="All">All events</option>${evs.map(e => `<option value="${e.id}" ${att.eventId === e.id ? "selected" : ""}>${esc(e.name)}</option>`).join("")}</select>
    <button class="btn btn-ghost" id="at-copy">${icon("copy")} Copy as CSV</button></div>
  </div>
  <section class="stats five" aria-label="Attendance statistics">
    <div class="stat"><span class="label">Total registered</span><span class="value">${s.registered}</span><span class="hint">tickets issued</span></div>
    <div class="stat"><span class="label">Present</span><span class="value" style="color:var(--ok)">${s.present}</span><span class="hint">checked in</span></div>
    <div class="stat"><span class="label">Absent</span><span class="value">${s.absent}</span><span class="hint">not checked in yet</span></div>
    <div class="stat"><span class="label">Cancelled</span><span class="value" style="color:var(--bad)">${s.cancelled}</span><span class="hint">registrations</span></div>
    <div class="stat hero"><span class="label">Attendance rate</span><span class="value">${s.rate}%</span><span class="hint">present ÷ active</span></div>
  </section>
  <div class="grid-2">
    <section class="panel">
      <div class="panel-head"><div class="tabs">${[["present", `Present (${s.present})`], ["absent", `Not checked in (${s.absent})`], ["cancelled", `Cancelled (${s.cancelled})`]].map(([k, l]) => `<button class="${att.tab === k ? "on" : ""}" data-at-tab="${k}">${l}</button>`).join("")}</div>
        <input class="input" id="at-q" type="search" placeholder="Search name, email or ticket" value="${esc(att.q)}" style="width:auto"></div>
      <div class="table-wrap" id="at-table"></div>
    </section>
    <div class="stack">
      <section class="panel">
        <div class="panel-head"><h2>Overview</h2></div>
        <div class="panel-body donut-row">${donut([{ label: "Present", value: s.present, color: "var(--ok)" }, { label: "Not checked in", value: s.absent, color: "var(--info)" }, { label: "Cancelled", value: s.cancelled, color: "var(--bad)" }])}
          <ul class="legend">
            <li><i style="background:var(--ok)"></i>Present <b class="num">${s.present}</b></li>
            <li><i style="background:var(--info)"></i>Not checked in <b class="num">${s.absent}</b></li>
            <li><i style="background:var(--bad)"></i>Cancelled <b class="num">${s.cancelled}</b></li></ul></div>
      </section>
      <section class="panel">
        <div class="panel-head"><h2>By category</h2></div>
        <div class="panel-body"><div class="meter-list">${byCat.length ? byCat.map(x => `<div class="meter-row"><div class="meter-top"><span>${x.c}</span><span class="num">${x.p} / ${x.n}</span></div><div class="meter"><span style="width:${x.n ? x.p / x.n * 100 : 0}%;background:var(--ok)"></span></div></div>`).join("") : `<p class="muted">No active registrations.</p>`}</div></div>
      </section>
    </div>
  </div>
  ${att.eventId === "All" ? "" : ""}
  <section class="panel">
    <div class="panel-head"><h2>Attendance by event</h2></div>
    <div class="table-wrap"><table><thead><tr><th>Event</th><th>Date</th><th class="num">Registered</th><th class="num">Present</th><th class="num">Absent</th><th class="num">Cancelled</th><th class="num">Rate</th></tr></thead><tbody>
    ${evs.map(e => { const t = Logic.attendanceStats(DB.all("registrations").filter(r => r.eventId === e.id)); return t.registered ? `<tr class="clickable" data-at-event="${e.id}"><td class="cell-title">${esc(e.name)}</td><td>${fmtDate(e.date)}</td><td class="num">${t.registered}</td><td class="num">${t.present}</td><td class="num">${t.absent}</td><td class="num">${t.cancelled}</td><td class="num">${t.rate}%</td></tr>` : ""; }).join("")}
    </tbody></table></div>
  </section>`;
  const rows = () => {
    const q = att.q.toLowerCase();
    return regs.filter(r => att.tab === "present" ? (r.status === "Registered" && r.checkedInAt) : att.tab === "absent" ? (r.status === "Registered" && !r.checkedInAt) : r.status === "Cancelled")
      .filter(r => !q || [r.name, r.email, r.ticketId].some(x => String(x).toLowerCase().includes(q)));
  };
  const draw = () => {
    const list = rows();
    $("#at-table").innerHTML = list.length ? `<table><thead><tr><th>Ticket</th><th>Name</th><th>Email</th>${att.eventId === "All" ? "<th>Event</th>" : ""}<th>Category</th><th>${att.tab === "present" ? "Check-in time" : att.tab === "cancelled" ? "Cancelled" : "Registered"}</th></tr></thead><tbody>
      ${list.map(r => `<tr><td class="mono">${esc(r.ticketId)}</td><td class="cell-title">${esc(r.name)}</td><td class="small">${esc(r.email)}</td>${att.eventId === "All" ? `<td>${esc((DB.find("events", r.eventId) || {}).name || "")}</td>` : ""}<td>${esc(r.category)}</td>
      <td class="small" style="white-space:nowrap">${fmtDateTime(att.tab === "present" ? r.checkedInAt : att.tab === "cancelled" ? r.cancelledAt : r.registeredAt)}</td></tr>`).join("")}</tbody></table>`
      : `<div class="empty">Nobody here.</div>`;
  };
  draw();
  $("#at-event").onchange = e => { att.eventId = e.target.value; render(); };
  $$("[data-at-tab]").forEach(b => b.onclick = () => { att.tab = b.dataset.atTab; $$("[data-at-tab]").forEach(x => x.classList.toggle("on", x === b)); draw(); });
  $$("[data-at-event]").forEach(tr => tr.onclick = () => { att.eventId = tr.dataset.atEvent; render(); });
  $("#at-q").oninput = e => { att.q = e.target.value; draw(); };
  $("#at-copy").onclick = () => {
    const head = ["Ticket ID", "Name", "Email", "Phone", "Event", "Category", "Status", "Registered", "Checked in", "Cancelled"];
    const csv = [head, ...regs.map(r => [r.ticketId, r.name, r.email, r.phone, (DB.find("events", r.eventId) || {}).name, r.category, Logic.ticketState(r).label, r.registeredAt || "", r.checkedInAt || "", r.cancelledAt || ""])]
      .map(row => row.map(c => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    navigator.clipboard.writeText(csv).then(() => toast("Attendance copied as CSV"), () => toast("Copy was blocked by the browser.", "bad"));
  };
};

/* =========================================================
   ATTENDEE PORTAL — browse events, register, my tickets
   ========================================================= */
PAGES.browse = () => {
  const mine = DB.all("registrations").filter(r => r.email === session.email && r.status === "Registered");
  const evs = DB.all("events").filter(e => e.status !== "Cancelled" && e.date >= today()).sort((a, b) => a.date.localeCompare(b.date));
  $("#view").innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Hello, ${esc(session.name.split(" ")[0])}</div><h1>Find events</h1><p class="sub">Register in a few seconds and get a QR ticket for the entrance.</p></div>
    <a class="btn btn-ghost" href="#tickets">${icon("ticket")} My tickets (${mine.length})</a>
  </div>
  <div class="event-cards">${evs.length ? evs.map(e => {
    const v = venueOf(e) || {}, reg = mine.find(r => r.eventId === e.id), d = parseYmd(e.date);
    return `<article class="event-card">
      <div class="ec-date"><span class="d">${d.getDate()}</span><span class="m">${MONTHS[d.getMonth()]}</span></div>
      <div class="ec-body"><span class="tag">${esc(e.type)}</span><h3>${esc(e.name)}</h3>
        <p class="muted small">${esc(e.description)}</p>
        <div class="small ec-meta"><span>${icon("clock", "i-sm")} ${fmtTime(e.start)} – ${fmtTime(e.end)}</span><span>${icon("pin", "i-sm")} ${esc(v.name || "")}, ${esc(v.location || "")}</span></div>
        <div class="ec-actions">${reg ? `<span class="pill ok">Registered · ${esc(reg.ticketId)}</span><button class="btn btn-ghost btn-sm" data-show-ticket="${esc(reg.ticketId)}">${icon("qr")} Show ticket</button>`
          : isAttendee() ? `<button class="btn btn-accent btn-sm" data-register-for="${e.id}">${icon("ticket")} Register</button>` : `<span class="muted small">Attendees register here.</span>`}</div></div>
    </article>`; }).join("") : `<div class="empty panel">No upcoming events right now. Check back soon.</div>`}</div>`;
};

function selfRegisterModal(eventId) {
  const ev = DB.find("events", eventId);
  openModal({ title: `Register for ${ev.name}`, body: `<p class="muted small">${fmtDate(ev.date)} · ${fmtTime(ev.start)} – ${fmtTime(ev.end)} · ${esc((venueOf(ev) || {}).name || "")}</p>${regFormHTML({ self: true, eventId, prefix: "sr" })}` });
  bindRegForm({ self: true, prefix: "sr", onDone: reg => { closeModal(); toast(`You're registered. Ticket ${esc(reg.ticketId)}`); render(); showTicket(reg.ticketId, alertBox("ok", "Registration successful", "Your ticket is below. Download it or show it on your phone at the entrance.")); } });
}
document.addEventListener("click", e => { const b = e.target.closest("[data-register-for]"); if (b) selfRegisterModal(b.dataset.registerFor); });

PAGES.tickets = () => {
  const mine = DB.all("registrations").filter(r => r.email === session.email)
    .sort((a, b) => (a.status === "Cancelled") - (b.status === "Cancelled") || String((DB.find("events", a.eventId) || {}).date).localeCompare(String((DB.find("events", b.eventId) || {}).date)));
  $("#view").innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Milestone 2 · Day 2 · <b>Digital tickets</b></div><h1>My tickets</h1><p class="sub">Show the QR code at the entrance. You can download or print any ticket.</p></div>
    <a class="btn btn-accent" href="#browse">${icon("plus")} Register for an event</a>
  </div>
  <div class="ticket-list">${mine.length ? mine.map(r => `<div class="ticket-wrap">${ticketHTML(r)}
    <div class="gate-actions">
      <button class="btn btn-primary btn-sm" data-download-ticket="${esc(r.ticketId)}">${icon("download")} Download</button>
      <button class="btn btn-ghost btn-sm" data-print-ticket="${esc(r.ticketId)}">${icon("printer")} Print</button>
      ${r.status === "Registered" && !r.checkedInAt ? `<button class="btn btn-ghost btn-sm danger-text" data-cancel-reg="${r.id}">Cancel registration</button>` : ""}
    </div></div>`).join("") : `<div class="empty panel">You haven't registered for anything yet. <a href="#browse">Find an event</a>.</div>`}</div>`;
};
