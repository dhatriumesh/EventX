/* =========================================================
   Event X — Milestone 2 · Day 4: vendor management
   Onboarding + approval, service categories, contracts,
   assignment to events, and notifications (staff + vendor portal).
   ========================================================= */

const vendorFilter = { q: "", service: "All", status: "All" };
let assignWarnAck = null;

function vendorStatusPill(v) {
  const m = { Active: "ok", Pending: "warn", Rejected: "bad", Inactive: "grey" };
  return `<span class="pill ${m[v.status] || "grey"}">${v.status === "Pending" ? "Pending approval" : esc(v.status)}</span>`;
}
function contractPill(v) { const c = Logic.contractState(v, today()); return `<span class="pill ${c.cls}">${esc(c.label)}</span>`; }
const vendorOf = id => DB.find("vendors", id);
const serviceChips = list => (list || []).map(s => `<span class="tag">${esc(s)}</span>`).join(" ");

PAGES.vendors = () => {
  const t = today(), V = DB.all("vendors");
  const active = V.filter(v => v.status === "Active");
  const pending = V.filter(v => v.status === "Pending");
  const upcomingAssign = DB.all("assignments").filter(a => { const e = DB.find("events", a.eventId); return e && Logic.isActive(e, t); });
  const expiring = V.filter(v => { const c = Logic.contractState(v, t); return v.status === "Active" && (c.label === "Expired" || c.cls === "warn"); });
  $("#view").innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Milestone 2 · Day 4 · <b>Vendor management</b></div><h1>Vendors</h1>
    <p class="sub">Approve vendors, keep contracts up to date and assign them to events.</p></div>
    <button class="btn btn-accent" data-vendor-form="">${icon("plus")} Add vendor</button>
  </div>
  <section class="stats five">
    <div class="stat hero"><span class="label">${icon("briefcase", "i-sm")} Total vendors</span><span class="value">${V.length}</span><span class="hint">registered</span></div>
    <div class="stat"><span class="label">${icon("check", "i-sm")} Active</span><span class="value">${active.length}</span><span class="hint">approved</span></div>
    <div class="stat"><span class="label">${icon("clock", "i-sm")} Pending approval</span><span class="value">${pending.length}</span><span class="hint">waiting for review</span></div>
    <div class="stat"><span class="label">${icon("calendar", "i-sm")} Event assignments</span><span class="value">${upcomingAssign.length}</span><span class="hint">upcoming events</span></div>
    <div class="stat"><span class="label">${icon("alert", "i-sm")} Contracts to renew</span><span class="value">${expiring.length}</span><span class="hint">expired or ≤ 30 days</span></div>
  </section>
  ${pending.length ? `<section class="panel"><div class="panel-head"><h2>Waiting for approval</h2></div><div class="table-wrap"><table>
    <thead><tr><th>Vendor</th><th>Services</th><th>Contact</th><th>Applied</th><th class="num">Decision</th></tr></thead><tbody>
    ${pending.map(v => `<tr><td><div class="cell-title">${esc(v.company)}</div><div class="cell-sub mono">${v.id}</div></td><td>${serviceChips(v.services)}</td>
      <td>${esc(v.contact)}<div class="cell-sub">${esc(v.email)} · ${esc(v.phone)}</div>${v.documentUrl ? `<a class="small" href="${esc(v.documentUrl)}" target="_blank" rel="noopener">Business document</a>` : ""}</td>
      <td class="small muted">${fmtDateTime(v.createdAt)}</td>
      <td><div class="actions"><button class="btn btn-ghost btn-sm danger-text" data-vendor-decide="${v.id}" data-decision="Rejected">Reject</button><button class="btn btn-primary btn-sm" data-vendor-decide="${v.id}" data-decision="Active">Approve</button></div></td></tr>`).join("")}
  </tbody></table></div></section>` : ""}
  <div class="grid-2 vendor-grid">
    <section class="panel">
      <div class="panel-head"><h2>Vendor directory</h2>
        <div class="filters"><input class="input" id="vf-q" type="search" placeholder="Search vendors" value="${esc(vendorFilter.q)}">
        <select class="input" id="vf-service" aria-label="Service"><option value="All">All services</option>${SERVICE_TYPES.map(s => `<option ${vendorFilter.service === s ? "selected" : ""}>${s}</option>`).join("")}</select></div></div>
      <div class="table-wrap" id="vf-table"></div>
    </section>
    <section class="panel">
      <div class="panel-head"><h2>Assign a vendor to an event</h2></div>
      <form class="panel-body assign-form" id="as-form" novalidate>
        <div class="field"><label for="as-event">Event</label><select class="input" id="as-event">${DB.all("events").filter(e => Logic.isActive(e, t)).sort((a, b) => a.date.localeCompare(b.date)).map(e => `<option value="${e.id}">${esc(e.name)} · ${fmtDate(e.date)}</option>`).join("")}</select></div>
        <div class="field"><label for="as-vendor">Vendor</label><select class="input" id="as-vendor">${active.map(v => `<option value="${v.id}">${esc(v.company)}</option>`).join("")}</select><span class="help">Only approved vendors are listed.</span></div>
        <div class="form-grid">
          <div class="field"><label for="as-service">Service</label><select class="input" id="as-service"></select></div>
          <div class="field"><label for="as-cost">Agreed cost (₹)</label><input class="input" id="as-cost" type="number" min="0" step="500" value="25000"></div>
        </div>
        <div class="field"><label for="as-notes">Notes for the vendor</label><input class="input" id="as-notes" placeholder="e.g. Lunch for 500, setup by 9 AM"></div>
        <p class="small muted" id="as-budget"></p>
        <div id="as-out"></div>
        <button class="btn btn-primary" type="submit" id="as-submit" ${active.length ? "" : "disabled"}>${icon("link")} Assign vendor</button>
      </form>
    </section>
  </div>
  <section class="panel">
    <div class="panel-head"><h2>Event assignments</h2><span class="muted small">${DB.all("assignments").length} total</span></div>
    <div class="table-wrap">${assignmentsTable(DB.all("assignments"), true)}</div>
  </section>
  ${expiring.length ? `<section class="panel"><div class="panel-head"><h2>Contracts to renew</h2></div><div class="table-wrap"><table>
    <thead><tr><th>Vendor</th><th>Contract</th><th>Ends</th><th>Status</th><th class="num">Reminder</th></tr></thead><tbody>
    ${expiring.map(v => `<tr><td class="cell-title">${esc(v.company)}</td><td class="mono">${esc(v.contractId || "—")}</td><td>${fmtDate(v.contractEnd)}</td><td>${contractPill(v)}</td>
      <td><div class="actions"><button class="btn btn-ghost btn-sm" data-renew-remind="${v.id}">${icon("send")} Send renewal reminder</button></div></td></tr>`).join("")}
  </tbody></table></div></section>` : ""}`;

  const draw = () => {
    const q = vendorFilter.q.toLowerCase();
    const list = V.filter(v => v.status !== "Pending").filter(v => (!q || [v.company, v.contact, v.email, v.id].some(x => String(x).toLowerCase().includes(q))) && (vendorFilter.service === "All" || v.services.includes(vendorFilter.service)));
    $("#vf-table").innerHTML = list.length ? `<table><thead><tr><th>Vendor</th><th>Services</th><th>Contact</th><th>Status</th><th>Contract</th><th class="num">Actions</th></tr></thead><tbody>
      ${list.map(v => `<tr><td><div class="cell-title">${esc(v.company)}</div><div class="cell-sub mono">${v.id}</div></td><td>${serviceChips(v.services)}</td>
        <td>${esc(v.contact)}<div class="cell-sub">${esc(v.email)}</div></td><td>${vendorStatusPill(v)}</td><td>${contractPill(v)}</td>
        <td><div class="actions"><button class="icon-btn" data-vendor-view="${v.id}" aria-label="View ${esc(v.company)}" title="View">${icon("eye")}</button>
        <button class="icon-btn" data-vendor-form="${v.id}" aria-label="Edit ${esc(v.company)}" title="Edit">${icon("edit")}</button></div></td></tr>`).join("")}</tbody></table>`
      : `<div class="empty">No vendors match.</div>`;
  };
  draw();
  $("#vf-q").oninput = e => { vendorFilter.q = e.target.value; draw(); };
  $("#vf-service").onchange = e => { vendorFilter.service = e.target.value; draw(); };

  const syncService = () => {
    const v = vendorOf($("#as-vendor").value);
    $("#as-service").innerHTML = v ? v.services.map(s => `<option>${esc(s)}</option>`).join("") : "";
    const ev = DB.find("events", $("#as-event").value);
    if (ev) {
      const venue = venueOf(ev) || {}, spent = (venue.costPerDay || 0) + DB.all("assignments").filter(a => a.eventId === ev.id).reduce((s, a) => s + a.cost, 0);
      $("#as-budget").textContent = `${ev.name} budget ${inr(ev.budget)} · already committed ${inr(spent)} (venue + vendors)`;
    }
    assignWarnAck = null; $("#as-out").innerHTML = ""; $("#as-submit").innerHTML = `${icon("link")} Assign vendor`;
  };
  if ($("#as-vendor").value) syncService();
  $("#as-vendor").onchange = syncService; $("#as-event").onchange = syncService;
  $("#as-form").addEventListener("submit", async e => {
    e.preventDefault();
    const a = { vendorId: $("#as-vendor").value, eventId: $("#as-event").value, service: $("#as-service").value, cost: Number($("#as-cost").value), notes: $("#as-notes").value.trim(), paymentStatus: "Pending" };
    if ($("#as-cost").value === "") a.cost = "";
    const chk = Logic.checkAssignment(DB.data, a, today());
    if (!chk.ok) { $("#as-out").innerHTML = alertBox("bad", chk.msg, chk.detail); return; }
    const key = JSON.stringify(a);
    if (chk.warnings.length && assignWarnAck !== key) {
      assignWarnAck = key;
      $("#as-out").innerHTML = chk.warnings.map(w => alertBox("warn", w)).join("");
      $("#as-submit").innerHTML = `${icon("link")} Assign anyway`; return;
    }
    try {
      await Store.insert("assignments", a);
      await Store.notify([{ toEmail: chk.vendor.email, title: `New assignment: ${chk.event.name}`, body: `You're booked for ${a.service} at ${chk.event.name} on ${fmtDate(chk.event.date)}, ${fmtTime(chk.event.start)}–${fmtTime(chk.event.end)}, ${(venueOf(chk.event) || {}).name}. Agreed cost ${inr(a.cost)}.${a.notes ? " Notes: " + a.notes : ""}`, kind: "assignment" }]);
      Store.log("vendor", `${chk.vendor.company} assigned to ${chk.event.name}`);
      toast(`${esc(chk.vendor.company)} assigned to ${esc(chk.event.name)}. Vendor notified.`);
    } catch (err) { $("#as-out").innerHTML = alertBox("bad", err.message); return; }
    render();
  });
};

function assignmentsTable(list, staff) {
  const rows = list.map(a => ({ a, e: DB.find("events", a.eventId), v: vendorOf(a.vendorId) })).filter(x => x.e)
    .sort((x, y) => x.e.date.localeCompare(y.e.date));
  if (!rows.length) return `<div class="empty">No assignments yet.</div>`;
  return `<table><thead><tr><th>Event</th><th>When</th>${staff ? "<th>Vendor</th>" : "<th>Venue</th>"}<th>Service</th><th class="num">Agreed cost</th><th>Payment</th>${staff ? `<th class="num">Actions</th>` : ""}</tr></thead><tbody>
  ${rows.map(({ a, e, v }) => `<tr><td class="cell-title">${esc(e.name)}${a.notes ? `<div class="cell-sub">${esc(a.notes)}</div>` : ""}</td>
    <td style="white-space:nowrap">${fmtDate(e.date)}<div class="cell-sub">${fmtTime(e.start)} – ${fmtTime(e.end)}</div></td>
    <td>${staff ? esc(v ? v.company : a.vendorId) : esc((venueOf(e) || {}).name || "")}</td><td>${esc(a.service)}</td><td class="num">${inr(a.cost)}</td>
    <td><span class="pill ${a.paymentStatus === "Paid" ? "ok" : "warn"}">${esc(a.paymentStatus)}</span></td>
    ${staff ? `<td><div class="actions">
      ${a.paymentStatus === "Pending" ? `<button class="btn btn-ghost btn-sm" data-pay-remind="${a.id}" title="Send payment reminder">${icon("send")} Remind</button><button class="btn btn-ghost btn-sm" data-mark-paid="${a.id}">Mark paid</button>` : ""}
      <button class="icon-btn danger" data-unassign="${a.id}" aria-label="Remove assignment" title="Remove">${icon("trash")}</button></div></td>` : ""}</tr>`).join("")}</tbody></table>`;
}

/* ---------- add / edit vendor (staff) ---------- */
function vendorForm(id) {
  const v = id ? vendorOf(id) : { company: "", contact: "", email: "", phone: "", address: "", services: [], documentUrl: "", status: "Active", contractStart: "", contractEnd: "", paymentTerms: "", contractValue: "", autoRenew: false, contractStatus: "Not started" };
  openModal({
    title: id ? `Edit ${v.company}` : "Add vendor", wide: true,
    body: `<form id="vd-form" class="form-grid" novalidate>
      <div class="field full"><h3>Business details</h3></div>
      <div class="field"><label for="vd-company">Company name <span class="req">*</span></label><input class="input" id="vd-company" value="${esc(v.company)}"></div>
      <div class="field"><label for="vd-contact">Contact person <span class="req">*</span></label><input class="input" id="vd-contact" value="${esc(v.contact)}"></div>
      <div class="field"><label for="vd-email">Email <span class="req">*</span></label><input class="input" id="vd-email" type="email" value="${esc(v.email)}" ${id ? "readonly" : ""}>${id ? `<span class="help">The vendor signs in with this email.</span>` : `<span class="help">If the vendor signs up with this email, they see this profile.</span>`}</div>
      <div class="field"><label for="vd-phone">Phone <span class="req">*</span></label><input class="input" id="vd-phone" type="tel" value="${esc(v.phone)}"></div>
      <div class="field full"><label for="vd-address">Address</label><input class="input" id="vd-address" value="${esc(v.address)}"></div>
      <div class="field full"><label>Service categories <span class="req">*</span></label><div class="chips">${SERVICE_TYPES.map(s => `<label class="chip"><input type="checkbox" name="vd-svc" value="${s}" ${v.services.includes(s) ? "checked" : ""}><span>${s}</span></label>`).join("")}</div></div>
      <div class="field"><label for="vd-status">Approval status</label><select class="input" id="vd-status">${["Pending", "Active", "Rejected", "Inactive"].map(s => `<option ${v.status === s ? "selected" : ""}>${s}</option>`).join("")}</select></div>
      <div class="field"><label for="vd-doc">Business document link</label><input class="input" id="vd-doc" type="url" value="${esc(v.documentUrl)}" placeholder="https://…"></div>
      <div class="field full"><h3>Contract ${v.contractId ? `<span class="mono muted small">${esc(v.contractId)}</span>` : ""}</h3></div>
      <div class="field"><label for="vd-cstart">Start date</label><input class="input" id="vd-cstart" type="date" value="${esc(v.contractStart || "")}"></div>
      <div class="field"><label for="vd-cend">End date</label><input class="input" id="vd-cend" type="date" value="${esc(v.contractEnd || "")}"></div>
      <div class="field"><label for="vd-cvalue">Contract value (₹)</label><input class="input" id="vd-cvalue" type="number" min="0" step="1000" value="${esc(v.contractValue || "")}"></div>
      <div class="field"><label for="vd-cstatus">Contract status</label><select class="input" id="vd-cstatus">${["Not started", "Draft", "Active", "Expired", "Terminated"].map(s => `<option ${v.contractStatus === s ? "selected" : ""}>${s}</option>`).join("")}</select></div>
      <div class="field full"><label for="vd-terms">Payment terms</label><input class="input" id="vd-terms" value="${esc(v.paymentTerms)}" placeholder="e.g. 50% advance, balance within 15 days"></div>
      <label class="chip full" style="justify-self:start"><input type="checkbox" id="vd-renew" ${v.autoRenew ? "checked" : ""}><span>Renews automatically</span></label>
      <div class="full" id="vd-err"></div></form>`,
    foot: `${id ? `<button class="btn btn-ghost danger-text" data-vendor-delete="${id}">${icon("trash")} Delete</button>` : ""}<button class="btn btn-ghost" data-act="close-modal">Cancel</button><button class="btn btn-primary" id="vd-save">${id ? "Save vendor" : "Add vendor"}</button>`
  });
  $("#vd-save").onclick = async () => {
    const f = {
      company: $("#vd-company").value.trim(), contact: $("#vd-contact").value.trim(), email: $("#vd-email").value.trim().toLowerCase(), phone: $("#vd-phone").value.trim(),
      address: $("#vd-address").value.trim(), services: $$("input[name=vd-svc]:checked").map(x => x.value), documentUrl: $("#vd-doc").value.trim(), status: $("#vd-status").value,
      contractStart: $("#vd-cstart").value || null, contractEnd: $("#vd-cend").value || null, contractValue: Number($("#vd-cvalue").value || 0),
      contractStatus: $("#vd-cstatus").value, paymentTerms: $("#vd-terms").value.trim(), autoRenew: $("#vd-renew").checked
    };
    if (f.contractStart && f.contractStatus === "Not started") f.contractStatus = "Active";
    const errs = Logic.validateVendor(f);
    if (!id && DB.all("vendors").some(x => x.email === f.email)) errs.email = "A vendor with this email already exists.";
    if (Object.keys(errs).length) { $("#vd-err").innerHTML = alertBox("bad", Object.values(errs)[0], Object.values(errs).slice(1).join(" ")); return; }
    try {
      if (id) {
        const before = { ...v };
        const saved = await Store.update("vendors", id, f);
        const notes = [];
        if (before.status !== saved.status) notes.push({ toEmail: saved.email, title: saved.status === "Active" ? "Vendor account approved" : `Vendor status: ${saved.status}`, body: saved.status === "Active" ? `${saved.company} is approved on Event X and can now be assigned to events.` : `${saved.company}'s status changed to ${saved.status}.`, kind: "vendor" });
        if (["contractStart", "contractEnd", "contractValue", "paymentTerms", "contractStatus", "autoRenew"].some(k => String(before[k] ?? "") !== String(saved[k] ?? "")))
          notes.push({ toEmail: saved.email, title: `Contract updated${saved.contractId ? " · " + saved.contractId : ""}`, body: `${fmtDate(saved.contractStart)} to ${fmtDate(saved.contractEnd)}, value ${inr(saved.contractValue)}. Terms: ${saved.paymentTerms || "—"}.`, kind: "contract" });
        await Store.notify(notes);
        Store.log("vendor", `Vendor ${saved.company} updated`); toast(`Saved ${esc(saved.company)}${notes.length ? " · vendor notified" : ""}`);
      } else {
        const saved = await Store.insert("vendors", f);
        Store.log("vendor", `Vendor ${saved.company} added`); toast(`Added ${esc(saved.company)} as ${saved.id}`);
      }
    } catch (e) { $("#vd-err").innerHTML = alertBox("bad", e.message); return; }
    closeModal(); render();
  };
}

function vendorView(id) {
  const v = vendorOf(id); if (!v) return;
  const assigns = DB.all("assignments").filter(a => a.vendorId === id);
  const sent = DB.all("notifications").filter(n => n.toEmail === v.email).slice(0, 6);
  openModal({
    title: v.company, wide: true,
    body: `<div style="display:flex;gap:8px;flex-wrap:wrap"><span class="tag mono">${v.id}</span>${vendorStatusPill(v)}${contractPill(v)}</div>
      <div class="grid-2e" style="gap:18px">
        <dl class="kv"><dt>Contact</dt><dd>${esc(v.contact)}</dd><dt>Email</dt><dd>${esc(v.email)}</dd><dt>Phone</dt><dd>${esc(v.phone)}</dd><dt>Address</dt><dd>${esc(v.address || "—")}</dd><dt>Services</dt><dd>${serviceChips(v.services)}</dd>
          ${v.documentUrl ? `<dt>Document</dt><dd><a href="${esc(v.documentUrl)}" target="_blank" rel="noopener">Open link</a></dd>` : ""}</dl>
        <dl class="kv"><dt>Contract ID</dt><dd class="mono">${esc(v.contractId || "—")}</dd><dt>Period</dt><dd>${v.contractStart ? `${fmtDate(v.contractStart)} – ${fmtDate(v.contractEnd)}` : "—"}</dd><dt>Value</dt><dd>${inr(v.contractValue)}</dd><dt>Payment terms</dt><dd>${esc(v.paymentTerms || "—")}</dd><dt>Renewal</dt><dd>${v.autoRenew ? "Automatic" : "Manual"}</dd></dl>
      </div>
      <div><h3 style="margin-bottom:8px">Assignments</h3><div class="table-wrap">${assignmentsTable(assigns, true)}</div></div>
      <div><h3 style="margin-bottom:8px">Recent notifications to this vendor</h3>${sent.length ? `<ul class="activity">${sent.map(n => `<li><span class="dot vendor"></span><div><strong>${esc(n.title)}</strong><div class="small">${esc(n.body)}</div><div class="cell-sub">${fmtDateTime(n.createdAt)}</div></div></li>`).join("")}</ul>` : `<p class="muted small">None yet.</p>`}</div>
      <form id="msg-form" class="ci-manual" novalidate><input class="input" id="msg-text" placeholder="Send a message to ${esc(v.company)}…"><button class="btn btn-primary" type="submit">${icon("send")} Send</button></form>`,
    foot: `<button class="btn btn-ghost" data-act="close-modal">Close</button><button class="btn btn-primary" data-vendor-form="${v.id}">${icon("edit")} Edit vendor &amp; contract</button>`
  });
  $("#msg-form").addEventListener("submit", async e => {
    e.preventDefault(); const t = $("#msg-text").value.trim(); if (!t) return;
    await Store.notify([{ toEmail: v.email, title: `Message from ${session.name}`, body: t, kind: "message" }]);
    toast(`Message sent to ${esc(v.company)}`); vendorView(id);
  });
}

document.addEventListener("click", async e => {
  const el = e.target.closest("[data-vendor-form],[data-vendor-view],[data-vendor-decide],[data-vendor-delete],[data-pay-remind],[data-mark-paid],[data-unassign],[data-renew-remind]");
  if (!el || el.disabled) return;
  const d = el.dataset;
  if (d.vendorForm !== undefined) { closeModal(); vendorForm(d.vendorForm || null); return; }
  if (d.vendorView) { vendorView(d.vendorView); return; }
  try {
    if (d.vendorDecide) {
      const v = vendorOf(d.vendorDecide);
      await Store.update("vendors", v.id, { status: d.decision });
      await Store.notify([{ toEmail: v.email, title: d.decision === "Active" ? "Vendor account approved" : "Vendor application not approved", body: d.decision === "Active" ? `${v.company} is approved on Event X. Organizers can now assign you to events.` : `${v.company}'s application was not approved. Contact the organizers for details.`, kind: "vendor" }]);
      Store.log("vendor", `${v.company} ${d.decision === "Active" ? "approved" : "rejected"}`);
      toast(`${esc(v.company)} ${d.decision === "Active" ? "approved" : "rejected"}`);
    }
    if (d.vendorDelete) {
      const v = vendorOf(d.vendorDelete); closeModal();
      confirmBox("Delete vendor?", `<strong>${esc(v.company)}</strong> and its ${DB.all("assignments").filter(a => a.vendorId === v.id).length} assignment(s) will be removed.`, async () => {
        try { await Store.remove("vendors", v.id); Store.log("delete", `Vendor ${v.company} deleted`); toast(`Deleted ${esc(v.company)}`); } catch (err) { toast(esc(err.message), "bad"); }
        render();
      }); return;
    }
    if (d.payRemind) {
      const a = DB.find("assignments", d.payRemind), v = vendorOf(a.vendorId), ev = DB.find("events", a.eventId);
      await Store.notify([{ toEmail: v.email, title: "Payment reminder", body: `Payment of ${inr(a.cost)} for ${a.service} at ${ev.name} (${fmtDate(ev.date)}) is pending. Terms: ${v.paymentTerms || "as agreed"}. Please send your invoice if you haven't yet.`, kind: "payment" }]);
      toast(`Payment reminder sent to ${esc(v.company)}`); return;
    }
    if (d.markPaid) {
      const a = DB.find("assignments", d.markPaid), v = vendorOf(a.vendorId), ev = DB.find("events", a.eventId);
      await Store.update("assignments", a.id, { paymentStatus: "Paid" });
      await Store.notify([{ toEmail: v.email, title: "Payment completed", body: `${inr(a.cost)} for ${a.service} at ${ev.name} has been marked as paid.`, kind: "payment" }]);
      toast("Marked as paid · vendor notified");
    }
    if (d.unassign) {
      const a = DB.find("assignments", d.unassign), v = vendorOf(a.vendorId), ev = DB.find("events", a.eventId);
      closeModal();
      confirmBox("Remove assignment?", `${esc(v ? v.company : "This vendor")} will no longer be assigned to ${esc(ev.name)}. They'll be notified.`, async () => {
        try {
          await Store.remove("assignments", a.id);
          if (v) await Store.notify([{ toEmail: v.email, title: `Assignment removed: ${ev.name}`, body: `You're no longer booked for ${a.service} at ${ev.name} on ${fmtDate(ev.date)}.`, kind: "assignment" }]);
          toast("Assignment removed");
        } catch (err) { toast(esc(err.message), "bad"); }
        render();
      }, "Remove"); return;
    }
    if (d.renewRemind) {
      const v = vendorOf(d.renewRemind), c = Logic.contractState(v, today());
      await Store.notify([{ toEmail: v.email, title: `Contract ${c.label === "Expired" ? "expired" : "expiring soon"}${v.contractId ? " · " + v.contractId : ""}`, body: `Your Event X contract ${c.label === "Expired" ? "ended" : "ends"} on ${fmtDate(v.contractEnd)}. Reply to the organizers to renew.`, kind: "contract" }]);
      toast(`Renewal reminder sent to ${esc(v.company)}`); return;
    }
  } catch (err) { toast(esc(err.message), "bad"); }
  render();
});

/* =========================================================
   VENDOR PORTAL — onboarding, profile, contract, assignments
   ========================================================= */
const myVendor = () => DB.all("vendors").find(v => v.email === session.email);

PAGES.vhome = () => {
  const v = myVendor();
  if (!v) {
    $("#view").innerHTML = `
    <div class="page-head"><div><div class="eyebrow">Welcome, ${esc(session.name.split(" ")[0])}</div><h1>Register your business</h1>
      <p class="sub">Tell the organizers what you offer. Once they approve you, they can assign you to events.</p></div></div>
    <section class="panel"><div class="panel-body">${vendorSelfForm({ company: "", contact: session.name, phone: "", address: "", services: [], documentUrl: "" })}</div></section>`;
    bindVendorSelf(null); return;
  }
  const assigns = DB.all("assignments").filter(a => a.vendorId === v.id);
  const upcoming = assigns.filter(a => { const e = DB.find("events", a.eventId); return e && Logic.isActive(e, today()); });
  const banner = { Pending: ["warn", "Waiting for approval", "The organizers are reviewing your details. You'll get a notification when you're approved."], Active: ["ok", "Approved", "Organizers can assign you to events. New assignments appear under My Assignments."], Rejected: ["bad", "Not approved", "Your application wasn't approved. Contact the organizers for details."], Inactive: ["info", "Inactive", "Your account is inactive. Contact the organizers to reactivate it."] }[v.status];
  $("#view").innerHTML = `
  <div class="page-head"><div><div class="eyebrow">Vendor · <span class="mono">${v.id}</span></div><h1>${esc(v.company)}</h1><p class="sub">${serviceChips(v.services)}</p></div></div>
  ${alertBox(banner[0], banner[1], banner[2])}
  <section class="stats">
    <div class="stat hero"><span class="label">Upcoming assignments</span><span class="value">${upcoming.length}</span><span class="hint">events booked</span></div>
    <div class="stat"><span class="label">Total booked</span><span class="value">${inr(assigns.reduce((s, a) => s + a.cost, 0))}</span><span class="hint">all assignments</span></div>
    <div class="stat"><span class="label">Payments pending</span><span class="value">${assigns.filter(a => a.paymentStatus === "Pending").length}</span><span class="hint">${inr(assigns.filter(a => a.paymentStatus === "Pending").reduce((s, a) => s + a.cost, 0))}</span></div>
    <div class="stat"><span class="label">Contract</span><span class="value" style="font-size:1.2rem;padding-top:8px">${contractPill(v)}</span><span class="hint">${v.contractEnd ? "until " + fmtDate(v.contractEnd) : "not started"}</span></div>
  </section>
  <div class="grid-2e">
    <section class="panel"><div class="panel-head"><h2>Business details</h2></div><div class="panel-body">${vendorSelfForm(v)}</div></section>
    <section class="panel"><div class="panel-head"><h2>Contract</h2><span class="muted small">Managed by the organizers</span></div>
      <div class="panel-body"><dl class="kv"><dt>Contract ID</dt><dd class="mono">${esc(v.contractId || "—")}</dd><dt>Start</dt><dd>${fmtDate(v.contractStart)}</dd><dt>End</dt><dd>${fmtDate(v.contractEnd)}</dd>
        <dt>Value</dt><dd>${inr(v.contractValue)}</dd><dt>Payment terms</dt><dd>${esc(v.paymentTerms || "—")}</dd><dt>Renewal</dt><dd>${v.autoRenew ? "Automatic" : "Manual"}</dd><dt>Status</dt><dd>${contractPill(v)}</dd></dl></div></section>
  </div>`;
  bindVendorSelf(v);
};

function vendorSelfForm(v) {
  return `<form id="vs-form" class="form-grid" novalidate>
    <div class="field"><label for="vs-company">Company name <span class="req">*</span></label><input class="input" id="vs-company" value="${esc(v.company)}"></div>
    <div class="field"><label for="vs-contact">Contact person <span class="req">*</span></label><input class="input" id="vs-contact" value="${esc(v.contact)}"></div>
    <div class="field"><label for="vs-email">Email</label><input class="input" id="vs-email" value="${esc(session.email)}" readonly></div>
    <div class="field"><label for="vs-phone">Phone <span class="req">*</span></label><input class="input" id="vs-phone" type="tel" value="${esc(v.phone)}" placeholder="98765 43210"></div>
    <div class="field full"><label for="vs-address">Address</label><input class="input" id="vs-address" value="${esc(v.address)}"></div>
    <div class="field full"><label>Services you offer <span class="req">*</span></label><div class="chips">${SERVICE_TYPES.map(s => `<label class="chip"><input type="checkbox" name="vs-svc" value="${s}" ${v.services.includes(s) ? "checked" : ""}><span>${s}</span></label>`).join("")}</div></div>
    <div class="field full"><label for="vs-doc">Business document link</label><input class="input" id="vs-doc" type="url" value="${esc(v.documentUrl)}" placeholder="Link to your GST certificate or company profile (Google Drive, etc.)"></div>
    <div class="full" id="vs-err"></div>
    <div class="full"><button class="btn btn-accent" type="submit">${v.id ? "Save details" : "Submit for approval"}</button></div>
  </form>`;
}
function bindVendorSelf(v) {
  $("#vs-form").addEventListener("submit", async e => {
    e.preventDefault();
    const f = { company: $("#vs-company").value.trim(), contact: $("#vs-contact").value.trim(), email: session.email, phone: $("#vs-phone").value.trim(), address: $("#vs-address").value.trim(), services: $$("input[name=vs-svc]:checked").map(x => x.value), documentUrl: $("#vs-doc").value.trim() };
    const errs = Logic.validateVendor(f);
    if (Object.keys(errs).length) { $("#vs-err").innerHTML = alertBox("bad", Object.values(errs)[0]); return; }
    try {
      if (v) { const { email, ...rest } = f; await Store.update("vendors", v.id, rest); toast("Details saved"); }
      else {
        const saved = await Store.insert("vendors", { ...f, userId: session.uid, status: "Pending", contractStatus: "Not started", contractValue: 0, paymentTerms: "", autoRenew: false });
        await Store.notify([{ toEmail: session.email, title: "Application received", body: `${saved.company} (${saved.id}) is waiting for approval by the Event X organizers.`, kind: "vendor" }]);
        toast("Submitted for approval");
      }
    } catch (ex) { $("#vs-err").innerHTML = alertBox("bad", ex.message); return; }
    render();
  });
}

PAGES.vjobs = () => {
  const v = myVendor();
  $("#view").innerHTML = `
  <div class="page-head"><div><div class="eyebrow">Vendor</div><h1>My assignments</h1><p class="sub">Events you're booked for, with the agreed cost and payment status.</p></div></div>
  <section class="panel"><div class="table-wrap">${v ? assignmentsTable(DB.all("assignments").filter(a => a.vendorId === v.id), false) : `<div class="empty">Register your business first under <a href="#vhome">My Business</a>.</div>`}</div></section>`;
};

/* =========================================================
   NOTIFICATIONS — everyone sees their own; staff also see what was sent
   ========================================================= */
let noteTab = "mine";
PAGES.notifications = () => {
  const mine = myNotifications().slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const all = isStaff() ? DB.all("notifications").slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))) : [];
  const list = noteTab === "sent" && isStaff() ? all : mine;
  const kindIcon = { registration: "ticket", schedule: "clock", assignment: "calendar", payment: "send", contract: "briefcase", vendor: "briefcase", message: "mail" };
  $("#view").innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Milestone 2 · Day 4 · <b>Communication</b></div><h1>Notifications</h1><p class="sub">Assignments, schedule changes, contract updates, payment reminders and tickets.</p></div>
    ${mine.some(n => !n.read) && noteTab === "mine" ? `<button class="btn btn-ghost" id="mark-all">${icon("check")} Mark all as read</button>` : ""}
  </div>
  ${isStaff() ? `<div class="tabs"><button class="${noteTab === "mine" ? "on" : ""}" data-note-tab="mine">For me (${mine.length})</button><button class="${noteTab === "sent" ? "on" : ""}" data-note-tab="sent">All sent (${all.length})</button></div>` : ""}
  <section class="panel">${list.length ? `<ul class="note-list">${list.map(n => `<li class="${n.read ? "" : "unread"}" ${noteTab === "mine" && !n.read ? `data-note-read="${n.id}"` : ""}>
      <span class="note-ic">${icon(kindIcon[n.kind] || "bell")}</span>
      <div><div class="cell-title">${esc(n.title)}</div><div class="small">${esc(n.body)}</div>
      <div class="cell-sub">${fmtDateTime(n.createdAt)}${noteTab === "sent" ? ` · to ${esc(n.toEmail)}${n.read ? " · read" : ""}` : ""}</div></div>
      ${!n.read && noteTab === "mine" ? `<span class="unread-dot" aria-label="Unread"></span>` : ""}</li>`).join("")}</ul>`
    : `<div class="empty">No notifications yet.</div>`}</section>`;
  $$("[data-note-tab]").forEach(b => b.onclick = () => { noteTab = b.dataset.noteTab; render(); });
  $$("[data-note-read]").forEach(li => li.onclick = async () => { try { await Store.update("notifications", li.dataset.noteRead, { read: true }); } catch (e) { } li.classList.remove("unread"); li.querySelector(".unread-dot")?.remove(); updateBell(); });
  const m = $("#mark-all");
  if (m) m.onclick = async () => { for (const n of mine.filter(n => !n.read)) { try { await Store.update("notifications", n.id, { read: true }); } catch (e) { } } updateBell(); render(); };
};
