/* =========================================================
   Event X — Milestone 2 · Day 5: functional testing & test report
   Runs every scenario from the brief against a fresh copy of the
   sample data (your real data is never touched), plus a real QR
   round trip: make a QR code, then read it back with the scanner library.
   ========================================================= */

function runM2Tests() {
  const T = "2026-11-01";
  const fresh = () => JSON.parse(JSON.stringify(seedData()));
  const out = [];
  let n = 14;
  const test = (day, name, fn) => {
    const id = "TC" + String(n++).padStart(2, "0");
    try { out.push({ id, day, name, ...fn() }); } catch (e) { out.push({ id, day, name, pass: false, out: "Error: " + e.message }); }
  };
  const form = (o = {}) => ({ name: "Rahul Sharma", email: "rahul@example.com", phone: "98765 00001", eventId: "E004", category: "General", ...o });

  // ---- Day 1: registration ----
  test("Day 1", "Valid registration passes every check", () => { const r = Logic.checkRegistration(fresh(), form(), T); return { pass: r.ok, out: r.ok ? "✅ accepted" : "❌ " + r.msg }; });
  test("Day 1", "Empty required fields show errors", () => { const e = Logic.validateRegistration({}); return { pass: ["name", "email", "phone", "eventId", "category"].every(k => e[k]), out: Object.values(e).join(" | ") }; });
  test("Day 1", "Invalid email and phone are rejected", () => { const e = Logic.validateRegistration(form({ email: "rahul@", phone: "12345" })); return { pass: !!(e.email && e.phone), out: `${e.email} | ${e.phone}` }; });
  test("Day 1", "Same email can't register twice for one event", () => { const r = Logic.checkRegistration(fresh(), form({ eventId: "E001", email: "Priya.Sharma@example.com", phone: "9000000000" }), T); return { pass: !r.ok && !!r.duplicate, out: "❌ " + r.msg }; });
  test("Day 1", "Same phone can't register twice for one event", () => { const r = Logic.checkRegistration(fresh(), form({ eventId: "E001", email: "new@example.com", phone: "+91 98765 43210" }), T); return { pass: !r.ok && !!r.duplicate, out: "❌ " + r.msg }; });
  test("Day 1", "Same person may register for a different event", () => { const r = Logic.checkRegistration(fresh(), form({ eventId: "E004", email: "priya.sharma@example.com", phone: "9876543210" }), T); return { pass: r.ok, out: r.ok ? "✅ accepted for Business Summit" : r.msg }; });
  test("Day 1", "A cancelled registration frees the email to register again", () => { const r = Logic.checkRegistration(fresh(), form({ eventId: "E001", email: "arjun.das@example.com", phone: "9876543217" }), T); return { pass: r.ok, out: r.ok ? "✅ EVT1008 was cancelled, new registration allowed" : r.msg }; });
  test("Day 1", "Registration is closed for completed events", () => { const r = Logic.checkRegistration(fresh(), form({ eventId: "E005" }), T); return { pass: !r.ok, out: "❌ " + r.msg }; });

  // ---- Day 2: tickets + QR ----
  test("Day 2", "Every ticket has a unique ID like EVT1001", () => { const ids = fresh().registrations.map(r => r.ticketId); return { pass: ids.every(i => /^EVT\d{4}$/.test(i)) && new Set(ids).size === ids.length, out: `${ids.length} tickets, ${ids[0]} … ${ids[ids.length - 1]}, all unique` }; });
  test("Day 2", "QR code holds the ticket ID and scans back correctly", () => {
    const c = document.createElement("canvas"); c.width = c.height = 300;
    drawQR(c.getContext("2d"), "EVT1004", 0, 0, 300);
    const img = c.getContext("2d").getImageData(0, 0, 300, 300);
    const code = jsQR(img.data, 300, 300);
    return { pass: !!code && code.data === "EVT1004", out: code ? `Made QR for EVT1004 → scanner read "${code.data}"` : "Scanner could not read the QR" };
  });
  test("Day 2", "Verification of a valid ticket doesn't check it in", () => { const d = fresh(); const r = Logic.checkInDecision(d, "EVT1004", "", false); return { pass: r.result === "valid" && !d.registrations[3].checkedInAt, out: `✅ ${r.result} · ${r.name}` }; });
  test("Day 2", "Unknown ticket ID is reported as invalid", () => { const r = Logic.checkInDecision(fresh(), "EVT9999", "", false); return { pass: r.result === "invalid", out: "❌ invalid ticket EVT9999" }; });

  // ---- Day 3: check-in ----
  test("Day 3", "Scanning a valid ticket checks the attendee in", () => { const r = Logic.checkInDecision(fresh(), "EVT1004", "E001", true); return { pass: r.result === "checked_in", out: `✅ ${r.name} checked in to ${r.eventName}` }; });
  test("Day 3", "A second scan of the same ticket is refused", () => { const r = Logic.checkInDecision(fresh(), "EVT1001", "E001", true); return { pass: r.result === "already", out: "❌ already checked in" }; });
  test("Day 3", "A cancelled ticket's QR code is rejected", () => { const r = Logic.checkInDecision(fresh(), "EVT1008", "E001", true); return { pass: r.result === "cancelled", out: "❌ registration cancelled" }; });
  test("Day 3", "A ticket for another event is rejected", () => { const r = Logic.checkInDecision(fresh(), "EVT1009", "E001", true); return { pass: r.result === "wrong_event", out: `❌ ticket is for ${r.eventName}` }; });
  test("Day 3", "QR text with extra characters still finds the ticket", () => { return { pass: Logic.extractTicketId("ticket: evt1006 ") === "EVT1006", out: `"ticket: evt1006 " → ${Logic.extractTicketId("ticket: evt1006 ")}` }; });
  test("Day 3", "Attendance statistics for TechFest 2026", () => {
    const s = Logic.attendanceStats(fresh().registrations.filter(r => r.eventId === "E001"));
    return { pass: s.registered === 8 && s.cancelled === 1 && s.present === 4 && s.absent === 3 && s.rate === 57.1, out: `registered ${s.registered} · present ${s.present} · absent ${s.absent} · cancelled ${s.cancelled} · rate ${s.rate}%` };
  });

  // ---- Day 4: vendors ----
  test("Day 4", "Vendor form requires company, contact, email, phone and a service", () => { const e = Logic.validateVendor({}); return { pass: ["company", "contact", "email", "phone", "services"].every(k => e[k]), out: Object.keys(e).join(", ") }; });
  test("Day 4", "A vendor waiting for approval can't be assigned", () => { const r = Logic.checkAssignment(fresh(), { vendorId: "VND004", eventId: "E001", service: "Photography", cost: 20000 }, T); return { pass: !r.ok, out: "❌ " + r.msg }; });
  test("Day 4", "The same vendor can't be assigned twice to one event", () => { const r = Logic.checkAssignment(fresh(), { vendorId: "VND001", eventId: "E001", service: "Catering", cost: 1000 }, T); return { pass: !r.ok, out: "❌ " + r.msg }; });
  test("Day 4", "A vendor can't be in two places at the same time", () => {
    const d = fresh(); d.events.push({ id: "E099", name: "Alumni Lunch", type: "Corporate", date: "2026-11-15", start: "12:00", end: "14:00", venueId: "V005", attendees: 80, budget: 90000, status: "Planned" });
    const r = Logic.checkAssignment(d, { vendorId: "VND001", eventId: "E099", service: "Catering", cost: 30000 }, T); return { pass: !r.ok, out: "❌ " + r.msg + " " + (r.detail || "") };
  });
  test("Day 4", "Assigning an approved, free vendor works", () => { const r = Logic.checkAssignment(fresh(), { vendorId: "VND003", eventId: "E004", service: "Decoration", cost: 20000 }, T); return { pass: r.ok, out: r.ok ? "✅ Petal & Frame Decor → Business Summit" : r.msg }; });
  test("Day 4", "Going over the event budget shows a warning", () => { const r = Logic.checkAssignment(fresh(), { vendorId: "VND003", eventId: "E004", service: "Decoration", cost: 900000 }, T); return { pass: r.ok && r.warnings.some(w => /over budget/.test(w)), out: "⚠️ " + r.warnings.join(" ") }; });
  test("Day 4", "Contracts: expired and expiring soon are detected", () => {
    const d = fresh(); const a = Logic.contractState(d.vendors[4], T), b = Logic.contractState(d.vendors[1], T), c = Logic.contractState(d.vendors[0], T);
    return { pass: a.label === "Expired" && b.cls === "warn" && c.label === "Active", out: `SafeGuard: ${a.label} · SoundWave: ${b.label} · Spice Route: ${c.label}` };
  });
  return out;
}

/* Results of the security tests run directly on the Supabase database (1 Nov 2026),
   acting as each kind of user. They test the rules in database/schema.sql. */
const DB_TESTS = [
  ["Sign-up asking for the admin role", "gets Attendee"], ["Owner email before entering the setup code", "Attendee (not admin yet)"],
  ["Attendee adds a venue", "blocked"], ["Attendee registers themselves", "ticket issued (EVT…)"], ["Attendee registers twice for one event", "blocked (unique)"],
  ["Attendee gives themselves a VIP ticket", "blocked"], ["Attendee registers someone else's email", "blocked"], ["Registering for a completed event", "Registration is closed"],
  ["Invalid phone number", "blocked"], ["Attendee sees other people's registrations", "no (own only)"], ["Attendee checks themselves in", "blocked"],
  ["Attendee cancels own ticket, then registers again", "allowed, new ticket"], ["Attendee calls check-in", "forbidden"], ["Attendee makes themselves admin", "blocked"],
  ["Someone else uses the admin code", "refused"], ["Organizer checks in EVT1004", "checked in"], ["Same ticket scanned again", "already checked in"],
  ["Cancelled ticket", "rejected"], ["Unknown ticket", "invalid"], ["Ticket for another event", "wrong event"], ["Verify only", "valid, not checked in"],
  ["Venue clash (AI Conference, 15 Nov 12–3 PM)", "Venue Conflict"], ["Same booking on 16 Nov", "created"], ["500 people in a 200-seat hall", "insufficient capacity"],
  ["Organizer adds a venue", "blocked (admin only)"], ["Assigning a vendor that isn't approved", "blocked"], ["Assigning the same vendor twice", "blocked (unique)"],
  ["Approving a vendor creates a contract ID", "CNT-2026-…"], ["Organizer changes someone's role", "blocked"], ["Vendor sees other vendors / registrations", "no"],
  ["Vendor edits own contract value", "blocked"], ["Vendor edits own address", "allowed"], ["Vendor approves itself", "blocked"], ["New vendor applies (Pending)", "allowed"],
  ["Owner with wrong code", "refused"], ["Owner with right code", "becomes Admin"], ["Admin demoted by another admin", "blocked (owner stays admin)"],
  ["Invited email signs up", "gets the invited role"]
];

PAGES.tests = () => {
  const m1 = runTests(), m2 = runM2Tests();
  const p1 = m1.filter(r => r.pass).length, p2 = m2.filter(r => r.pass).length;
  const list = rs => `<ul class="test-list">${rs.map(r => `<li><span class="tid">${r.id}<br>${r.day}</span>
    <div><div class="cell-title">${esc(r.name)}</div><div class="out">${esc(r.out)}</div></div>
    <span class="pill ${r.pass ? "ok" : "bad"}">${r.pass ? "Pass" : "Fail"}</span></li>`).join("")}</ul>`;
  $("#view").innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Milestone 2 · Day 5 · <b>Testing &amp; validation</b></div><h1>Test report</h1>
    <p class="sub">Every scenario from both briefs, run on a fresh copy of the sample data. Your real data isn't touched.</p></div>
    <div class="filters"><button class="btn btn-ghost" id="copy-report">${icon("copy")} Copy report</button><button class="btn btn-primary" data-act="rerun">${icon("play")} Run again</button></div>
  </div>
  <section class="stats">
    <div class="stat hero"><span class="label">All tests</span><span class="value" style="color:${p1 + p2 === m1.length + m2.length ? "var(--ok)" : "var(--bad)"}">${p1 + p2} / ${m1.length + m2.length}</span><span class="hint">passed in this browser</span></div>
    <div class="stat"><span class="label">Milestone 1</span><span class="value">${p1} / ${m1.length}</span><span class="hint">events, venues, resources, conflicts</span></div>
    <div class="stat"><span class="label">Milestone 2</span><span class="value">${p2} / ${m2.length}</span><span class="hint">registration, tickets, check-in, vendors</span></div>
    <div class="stat"><span class="label">Database security</span><span class="value">${DB_TESTS.length}</span><span class="hint">checks run on Supabase</span></div>
  </section>
  <section class="panel"><div class="panel-head"><h2>Milestone 2 · registration, tickets, attendance, vendors</h2><span class="pill ${p2 === m2.length ? "ok" : "bad"}">${p2}/${m2.length} pass</span></div>${list(m2)}</section>
  <section class="panel"><div class="panel-head"><h2>Milestone 1 · events, venues, resources, scheduling</h2><span class="pill ${p1 === m1.length ? "ok" : "bad"}">${p1}/${m1.length} pass</span></div>${list(m1)}</section>
  <section class="panel"><div class="panel-head"><h2>Database security rules</h2><span class="muted small">Run on the Supabase database on 1 Nov 2026, acting as each kind of user</span></div>
    <div class="table-wrap"><table><thead><tr><th>#</th><th>Scenario</th><th>Result</th></tr></thead><tbody>
    ${DB_TESTS.map(([a, b], i) => `<tr><td class="mono muted">DB${String(i + 1).padStart(2, "0")}</td><td>${esc(a)}</td><td><span class="pill ok">${esc(b)}</span></td></tr>`).join("")}</tbody></table></div></section>`;
  $("#copy-report").onclick = () => {
    const lines = ["EVENT X · TEST REPORT", `Run on ${fmtDate(today())}`, "", `Milestone 2: ${p2}/${m2.length} passed`, ...m2.map(r => `${r.id} [${r.day}] ${r.pass ? "PASS" : "FAIL"} ${r.name} → ${r.out}`), "",
      `Milestone 1: ${p1}/${m1.length} passed`, ...m1.map(r => `${r.id} [${r.day}] ${r.pass ? "PASS" : "FAIL"} ${r.name} → ${r.out}`), "",
      `Database security (Supabase): ${DB_TESTS.length} checks`, ...DB_TESTS.map(([a, b], i) => `DB${String(i + 1).padStart(2, "0")} ${a} → ${b}`)];
    navigator.clipboard.writeText(lines.join("\n")).then(() => toast("Test report copied"), () => toast("Copy was blocked by the browser.", "bad"));
  };
};
