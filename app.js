/* =========================================================
   Event X — user interface (Days 1–5)
   ========================================================= */

/* ---------- helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const inr = n => "₹" + Number(n || 0).toLocaleString("en-IN");
const nfmt = n => Number(n || 0).toLocaleString("en-IN");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function ymd(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
function parseYmd(s) { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }
function today() { return ymd(new Date()); }
function fmtDate(s) { if (!s) return "—"; const d = parseYmd(s); return `${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; }
function fmtTime(t) { if (!t) return ""; let [h, m] = t.split(":").map(Number); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12; return `${h}:${String(m).padStart(2, "0")} ${ap}`; }
function daysUntil(s) { return Math.round((parseYmd(s) - parseYmd(today())) / 86400000); }
function timeAgo(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return Math.floor(diff / 60) + " min ago";
  if (diff < 86400) return Math.floor(diff / 3600) + " h ago";
  const d = Math.floor(diff / 86400);
  return d === 1 ? "yesterday" : d + " days ago";
}

const ICONS = {
  home: "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z",
  calendar: "M4 5h16v16H4z M4 9.5h16 M8.5 3v4 M15.5 3v4",
  plus: "M12 5v14 M5 12h14",
  pin: "M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  box: "M12 3 3 7.5v9L12 21l9-4.5v-9z M3 7.5l9 4.5 9-4.5 M12 12v9",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2",
  chart: "M5 20V11 M11 20V5 M17 20v-6 M3 20h18",
  db: "M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3z M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6 M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
  check: "M20 6 9 17l-5-5",
  x: "M18 6 6 18 M6 6l12 12",
  edit: "M4 20h4L19 9l-4-4L4 16z M14 6l4 4",
  trash: "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M21 21l-5-5",
  users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M2 21c0-4 3-6 7-6s7 2 7 6 M16 3.5a4 4 0 0 1 0 7.5 M18 15c2.5.5 4 2.5 4 6",
  logout: "M15 4h4v16h-4 M10 8l-4 4 4 4 M6 12h10",
  flask: "M9 3h6 M10 3v6L4 19a1.5 1.5 0 0 0 1.3 2h13.4a1.5 1.5 0 0 0 1.3-2L14 9V3 M7 14h10",
  alert: "M12 3 2 20h20z M12 10v4 M12 17h.01",
  menu: "M4 6h16 M4 12h16 M4 18h16",
  arrow: "M5 12h14 M13 6l6 6-6 6",
  back: "M19 12H5 M11 6l-6 6 6 6",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  copy: "M8 8h12v12H8z M4 16V4h12",
  refresh: "M20 11a8 8 0 1 0-2.3 5.7 M20 4v7h-7",
  play: "M7 4l13 8-13 8z",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 11v6 M12 7.5h.01",
  moon: "M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z",
  chevL: "M15 6l-6 6 6 6",
  chevR: "M9 6l6 6-6 6",
  unlink: "M9 15l6-6 M7 11l-2 2a4 4 0 0 0 5.7 5.7l2-2 M17 13l2-2a4 4 0 0 0-5.7-5.7l-2 2"
};
const icon = (name, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
const LOGO = `<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true"><rect x="1" y="1" width="38" height="38" rx="9" fill="#183c45"/><path d="M12 12l16 16M28 12L12 28" stroke="#f0a417" stroke-width="5" stroke-linecap="round"/><circle cx="1" cy="20" r="4" fill="var(--ink)"/><circle cx="39" cy="20" r="4" fill="var(--ink)"/></svg>`;

const EVENT_TYPES = ["Conference", "Workshop", "Seminar", "Hackathon", "Concert", "Corporate", "Sports", "Other"];
const EVENT_STATUS = ["Planned", "Confirmed", "Completed", "Cancelled"];
const VENUE_AVAIL = ["Available", "Booked", "Maintenance"];
const RES_TYPES = ["Equipment", "Staff", "Transport", "Furniture"];
const RES_STATUS = ["Available", "Maintenance"];

function eventPill(ev) {
  const map = { Planned: "info", Confirmed: "ok", Completed: "grey", Cancelled: "bad" };
  return `<span class="pill ${map[ev.status] || "grey"}">${esc(ev.status)}</span>`;
}
function venuePill(v) {
  const map = { Available: "ok", Booked: "bad", Maintenance: "warn" };
  return `<span class="pill ${map[v.availability]}">${esc(v.availability)}</span>`;
}
function resourceState(r) {
  const avail = Logic.availableQuantity(DB.data, r.id, today());
  if (r.status !== "Available") return { avail, cls: "warn", label: r.status };
  if (avail === 0) return { avail, cls: "bad", label: "Fully allocated" };
  if (avail / r.quantity < 0.25) return { avail, cls: "warn", label: "Low stock" };
  return { avail, cls: "ok", label: "Available" };
}
const venueOf = ev => DB.find("venues", ev.venueId);
const opts = (list, sel) => list.map(o => `<option ${o === sel ? "selected" : ""}>${esc(o)}</option>`).join("");

/* ---------- accounts and roles ----------
   Sign-in and roles come from js/store.js (Supabase, or local demo mode).
   session = { uid, name, email, role: "Admin" | "Organizer" | "Attendee" | "Vendor", status, isOwner } */
let session = null;
let dataReady = false;
const okSession = () => !!session && session.status === "ok";
const isAdmin = () => okSession() && session.role === "Admin";
const isStaff = () => okSession() && (session.role === "Admin" || session.role === "Organizer");
const isAttendee = () => okSession() && session.role === "Attendee";
const isVendor = () => okSession() && session.role === "Vendor";
/* Admin: everything. Organizer: events, allocations, registrations, check-in, vendors (venues/resources view-only).
   Attendee: browse events, register, own tickets. Vendor: own business profile and assignments. */
const can = what => ({
  venues: isAdmin(), resources: isAdmin(), users: isAdmin(),
  events: isStaff(), allocate: isStaff(), registrations: isStaff(), checkin: isStaff(), vendors: isStaff()
})[what] || false;

/* ---------- toast & modal ---------- */
function toast(msg, kind = "ok") {
  const t = document.createElement("div");
  t.className = "toast " + kind;
  t.innerHTML = icon(kind === "ok" ? "check" : "alert") + `<span>${msg}</span>`;
  $("#toasts").appendChild(t);
  setTimeout(() => t.remove(), 3600);
}
function openModal({ title, body, foot = "", wide = false }) {
  closeModal();
  const back = document.createElement("div");
  back.className = "modal-back";
  back.id = "modal";
  back.innerHTML = `<div class="modal ${wide ? "wide" : ""}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="modal-head"><h2>${esc(title)}</h2><button class="icon-btn" data-act="close-modal" aria-label="Close">${icon("x")}</button></div>
    <div class="modal-body">${body}</div>
    ${foot ? `<div class="modal-foot">${foot}</div>` : ""}</div>`;
  back.addEventListener("click", e => { if (e.target === back) closeModal(); });
  document.body.appendChild(back);
  const first = back.querySelector("input, select, textarea");
  if (first) first.focus();
}
function closeModal() { const m = $("#modal"); if (m) m.remove(); }
function confirmBox(title, text, onYes, yesLabel = "Delete") {
  openModal({
    title,
    body: `<p>${text}</p>`,
    foot: `<button class="btn btn-ghost" data-act="close-modal">Cancel</button><button class="btn btn-danger" id="confirm-yes">${esc(yesLabel)}</button>`
  });
  $("#confirm-yes").onclick = () => { closeModal(); onYes(); };
}
function alertBox(kind, title, detail) {
  const ic = { ok: "check", bad: "x", warn: "alert", info: "info" }[kind];
  return `<div class="alert ${kind}">${icon(ic)}<div><strong>${esc(title)}</strong>${detail ? `<div class="detail">${esc(detail)}</div>` : ""}</div></div>`;
}

/* ---------- shell & router ---------- */
const STAFF = ["Admin", "Organizer"];
const NAV_GROUPS = [
  { label: null, roles: STAFF, items: [
    { id: "dashboard", label: "Dashboard", icon: "home", day: "M1" },
    { id: "events", label: "Events", icon: "calendar", day: "D1" },
    { id: "create", label: "Create Event", icon: "plus", day: "D5" },
    { id: "venues", label: "Venues", icon: "pin", day: "D2" },
    { id: "resources", label: "Resources", icon: "box", day: "D3" },
    { id: "schedule", label: "Scheduling", icon: "clock", day: "D4" }] },
  { label: "Milestone 2", roles: STAFF, items: [
    { id: "registrations", label: "Registrations", icon: "ticket", day: "D1" },
    { id: "checkin", label: "Check-in & Verify", icon: "qr", day: "D2" },
    { id: "attendance", label: "Attendance", icon: "users", day: "D3" },
    { id: "vendors", label: "Vendors", icon: "briefcase", day: "D4" }] },
  { label: "Records", roles: STAFF, items: [
    { id: "notifications", label: "Notifications", icon: "bell" },
    { id: "reports", label: "Reports", icon: "chart" },
    { id: "database", label: "Database", icon: "db" },
    { id: "tests", label: "Test Report", icon: "flask", day: "D5" },
    { id: "users", label: "Users & Access", icon: "key", admin: true }] },
  { label: null, roles: ["Attendee"], items: [
    { id: "browse", label: "Find Events", icon: "calendar" },
    { id: "tickets", label: "My Tickets", icon: "ticket" },
    { id: "notifications", label: "Notifications", icon: "bell" }] },
  { label: null, roles: ["Vendor"], items: [
    { id: "vhome", label: "My Business", icon: "briefcase" },
    { id: "vjobs", label: "My Assignments", icon: "calendar" },
    { id: "notifications", label: "Notifications", icon: "bell" }] }
];
/* which roles may open each page */
const ROUTE_ROLES = {
  dashboard: STAFF, events: STAFF, create: STAFF, venues: STAFF, resources: STAFF, schedule: STAFF,
  registrations: STAFF, checkin: STAFF, attendance: STAFF, vendors: STAFF, reports: STAFF, database: STAFF, tests: STAFF,
  users: ["Admin"], browse: ["Admin", "Organizer", "Attendee"], tickets: ["Attendee"],
  vhome: ["Vendor"], vjobs: ["Vendor"], notifications: ["Admin", "Organizer", "Attendee", "Vendor"]
};
const homeRoute = () => isStaff() ? "dashboard" : isVendor() ? "vhome" : "browse";
const PAGES = {};
let route = "dashboard";

const myNotifications = () => DB.all("notifications").filter(n => n.toEmail === (session && session.email));
function unreadCount() { return myNotifications().filter(n => !n.read).length; }
function updateBell() {
  const b = $("#bell-count"); if (!b) return;
  const n = unreadCount(); b.textContent = n > 9 ? "9+" : n; b.hidden = n === 0;
}

function renderShell() {
  const link = n => `<a href="#${n.id}" data-route="${n.id}">${icon(n.icon)}<span>${n.label}</span>${n.day ? `<span class="step">${n.day}</span>` : ""}</a>`;
  const groups = NAV_GROUPS.filter(g => g.roles.includes(session.role)).map(g =>
    (g.label ? `<div class="nav-label">${g.label}</div>` : "") + g.items.filter(n => !n.admin || isAdmin()).map(link).join("")).join("");
  document.getElementById("root").innerHTML = `
  <div class="app">
    <aside class="sidebar" id="sidebar">
      <a class="brand" href="#${homeRoute()}">${LOGO}<span class="brand-name">Event<b>X</b></span></a>
      <nav class="nav" aria-label="Main">${groups}</nav>
      <div class="side-foot">
        <div class="side-user"><span class="avatar">${esc(session.name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase())}</span>
          <div class="who"><div>${esc(session.name)}</div><small>${esc(session.email)}</small></div></div>
        <button class="side-btn" data-act="password">${icon("key")}<span>Change password</span></button>
        <button class="side-btn" data-act="theme">${icon("moon")}<span>Switch theme</span></button>
        <button class="side-btn" data-act="logout">${icon("logout")}<span>Log out</span></button>
      </div>
    </aside>
    <div class="main">
      <header class="topbar">
        <button class="icon-btn menu-btn" data-act="menu" aria-label="Open menu">${icon("menu")}</button>
        ${isStaff() ? `<label class="search">${icon("search")}<input id="global-search" type="search" placeholder="Search events, tickets (EVT1001), vendors…" autocomplete="off"></label>` : `<div class="search-spacer"></div>`}
        <div class="top-right">
          <span class="today-chip">${fmtDate(today())}</span>
          <a class="icon-btn bell" href="#notifications" aria-label="Notifications">${icon("bell")}<span class="bell-count" id="bell-count" hidden>0</span></a>
          <span class="role-chip">${esc(session.role)}</span>
        </div>
      </header>
      <main class="content" id="view"></main>
    </div>
  </div>`;
  updateBell();
  const gs = $("#global-search");
  if (gs) gs.addEventListener("keydown", e => {
    if (e.key !== "Enter") return;
    const q = e.target.value.trim(); e.target.value = "";
    const tid = Logic.extractTicketId(q);
    if (tid) { regFilter.q = tid; go("registrations"); return; }
    if (DB.all("vendors").some(v => v.company.toLowerCase().includes(q.toLowerCase()))) { vendorFilter.q = q; go("vendors"); return; }
    eventFilter.q = q; go("events");
  });
}

function go(r) { if (location.hash !== "#" + r) location.hash = r; else render(); }

function render() {
  if (!okSession() || !dataReady) return;
  if (!$("#view")) renderShell();
  route = (location.hash || "").slice(1);
  if (!PAGES[route] || !(ROUTE_ROLES[route] || []).includes(session.role) || (route === "users" && !isAdmin())) route = homeRoute();
  $$(".nav a").forEach(a => a.classList.toggle("active", a.dataset.route === route));
  $("#sidebar").classList.remove("open");
  closeModal();
  if (typeof stopScanner === "function") stopScanner();
  PAGES[route]();
  if (session.isOwner && session.role !== "Admin") ownerBanner();
  window.scrollTo(0, 0);
}

/* The owner turns their account into the admin account with the private setup code */
function ownerBanner() {
  const box = document.createElement("section");
  box.className = "panel owner-claim";
  box.innerHTML = `<div class="panel-body" style="display:flex;gap:14px;align-items:flex-end;flex-wrap:wrap">
    <div style="flex:1;min-width:220px"><h2>Activate your admin account</h2><p class="muted small">This email is the Event X owner. Enter your private admin setup code once to unlock admin access.</p></div>
    <div class="field" style="min-width:200px"><label for="claim-code">Admin setup code</label><input class="input mono" id="claim-code" placeholder="EVX-XXXX-XXXX" autocomplete="off"></div>
    <button class="btn btn-accent" id="claim-btn">${icon("key")} Unlock admin</button>
    <div id="claim-msg" style="flex-basis:100%"></div></div>`;
  $("#view").prepend(box);
  $("#claim-btn").onclick = async () => {
    const code = $("#claim-code").value.trim();
    if (!code) { $("#claim-msg").innerHTML = alertBox("bad", "Enter the code first."); return; }
    try {
      const ok = await Store.claimAdmin(code);
      if (!ok) $("#claim-msg").innerHTML = alertBox("bad", "That code isn't right.", "Check it and try again. It looks like EVX-XXXX-XXXX.");
    } catch (e) { $("#claim-msg").innerHTML = alertBox("bad", e.message); }
  };
}

/* ---------- Login & sign-up (Day 5 flow: Login → Dashboard) ---------- */
let loginTab = "signin";
let signupRole = "attendee";

function authLayout(inner) {
  const steps = ["Sign in", "Create event", "Book venue", "Allocate resources", "Register attendees", "Issue QR tickets", "Check in", "Assign vendors", "Track attendance"];
  document.getElementById("root").innerHTML = `
  <div class="login">
    <section class="login-art">
      <a class="brand" href="#">${LOGO}<span class="brand-name">Event<b>X</b></span></a>
      <div style="display:flex;flex-direction:column;gap:16px">
        <h1>Plan the event. <em>Not the spreadsheet.</em></h1>
        <p>Events, venues, resources, registrations, QR tickets, check-in and vendors, in one place.</p>
      </div>
      <ol class="login-flow">${steps.map((s, i) => `<li><span class="mono">${String(i + 1).padStart(2, "0")}</span>${s}</li>`).join("")}</ol>
      <svg class="login-x" viewBox="0 0 40 40" aria-hidden="true"><path d="M8 8l24 24M32 8L8 32" stroke="#f0a417" stroke-width="6" stroke-linecap="round"/></svg>
    </section>
    <section class="login-form-wrap"><div class="login-card">${inner}</div></section>
  </div>`;
}

function renderLogin() {
  const local = Store.mode === "local";
  const tabs = `<div class="seg" role="tablist">
      <button type="button" role="tab" aria-selected="${loginTab === "signin"}" class="${loginTab === "signin" ? "on" : ""}" data-ltab="signin">Sign in</button>
      <button type="button" role="tab" aria-selected="${loginTab === "signup"}" class="${loginTab === "signup" ? "on" : ""}" data-ltab="signup">Create account</button></div>`;
  const demoNote = local ? `<p class="demo-creds">Demo mode: accounts and data are saved in this browser only.</p>` : "";
  const signin = `
    <div><div class="eyebrow">Event X · <b>Welcome back</b></div><h2>Sign in</h2></div>
    ${tabs}
    <form id="auth-form" class="auth-form" novalidate>
      <div class="field"><label for="login-email">Email</label><input class="input" id="login-email" type="email" autocomplete="username" placeholder="you@example.com"></div>
      <div class="field"><label for="login-pass">Password</label><input class="input" id="login-pass" type="password" autocomplete="current-password"></div>
      <div id="login-err"></div>
      <button class="btn btn-primary" type="submit" id="auth-submit">Sign in ${icon("arrow")}</button>
    </form>
    <p class="small muted">New here? <button type="button" class="link-btn" data-ltab="signup">Create an account</button> as an attendee, organizer or vendor.</p>
    ${demoNote}`;
  const roleOpt = (r, title, text) => `<button type="button" class="role-opt ${signupRole === r ? "sel" : ""}" data-role="${r}" aria-pressed="${signupRole === r}">
      <span class="ro-title">${title}</span><span class="ro-text">${text}</span></button>`;
  const signup = `
    <div><div class="eyebrow">Event X · <b>New account</b></div><h2>Create an account</h2></div>
    ${tabs}
    <form id="auth-form" class="auth-form" novalidate>
      <div class="field"><label>I am joining as</label><div class="role-pick three">
        ${roleOpt("attendee", "Attendee", "Register for events and get QR tickets")}
        ${roleOpt("organizer", "Organizer", "Run events, check in guests, manage vendors")}
        ${roleOpt("vendor", "Vendor", "Offer services and get assigned to events")}</div></div>
      <div class="field"><label for="su-name">Full name</label><input class="input" id="su-name" autocomplete="name" placeholder="Your name"></div>
      <div class="field"><label for="login-email">Email</label><input class="input" id="login-email" type="email" autocomplete="email" placeholder="you@example.com"></div>
      <div class="field"><label for="login-pass">Password</label><input class="input" id="login-pass" type="password" autocomplete="new-password" placeholder="At least 6 characters"></div>
      <div id="login-err"></div>
      <button class="btn btn-primary" type="submit" id="auth-submit">Create account ${icon("arrow")}</button>
    </form>
    ${demoNote}`;
  authLayout(loginTab === "signin" ? signin : signup);

  const err = (msg, detail, kind = "bad") => { $("#login-err").innerHTML = msg ? alertBox(kind, msg, detail) : ""; };
  const busy = on => { const b = $("#auth-submit"); if (b) b.disabled = on; };
  $$("[data-ltab]").forEach(b => b.onclick = () => { loginTab = b.dataset.ltab; renderLogin(); });
  $$("[data-role]").forEach(b => b.onclick = () => {
    signupRole = b.dataset.role;
    $$("[data-role]").forEach(x => { x.classList.toggle("sel", x === b); x.setAttribute("aria-pressed", x === b); });
  });
  $("#auth-form").addEventListener("submit", async e => {
    e.preventDefault();
    const email = $("#login-email").value.trim(), pass = $("#login-pass").value;
    if (!email || !pass) { err("Enter your email and password."); return; }
    if (!EMAIL_RE.test(email)) { err("Enter a valid email address."); return; }
    busy(true); err("");
    try {
      if (loginTab === "signin") await Store.signIn(email, pass);
      else {
        const name = $("#su-name").value.trim();
        if (name.length < 2) { err("Enter your full name."); busy(false); return; }
        if (pass.length < 6) { err("Use a password with at least 6 characters."); busy(false); return; }
        const r = await Store.signUp({ name, email, pass, role: signupRole });
        if (r && r.needsConfirm) { err("Account created. Check your email to confirm it, then sign in.", "If no email arrives, ask the admin to switch off email confirmation (see GO-LIVE.md).", "ok"); busy(false); loginTab = "signin"; }
      }
    } catch (ex) { err(ex.message); busy(false); }
  });
}

/* Screens shown instead of the app: loading, blocked, error */
function renderGate(kind, detail) {
  const out = `<div class="gate-actions"><button class="btn btn-ghost" data-act="logout">${icon("logout")} Sign out</button></div>`;
  const views = {
    loading: `<div class="gate"><div class="spinner" aria-hidden="true"></div><h2>Loading Event X…</h2><p class="muted">Getting the latest events, tickets and vendors.</p></div>`,
    blocked: `<div class="gate"><h2>Your access has been removed</h2><p class="muted">The account <strong>${esc(session && session.email)}</strong> can't use Event X right now. Ask the admin to restore your access.</p>${out}</div>`,
    error: `<div class="gate"><h2>Couldn't load Event X</h2><p class="muted">${esc(detail || (session && session.error) || "Something went wrong.")}</p>
      <div class="gate-actions"><button class="btn btn-primary" onclick="location.reload()">Try again</button></div>${out}</div>`
  };
  authLayout(views[kind]);
}

/* Called by Store whenever someone signs in, signs out or their role changes */
let lastUid = null;
async function onSession(s) {
  const roleChanged = session && s && session.uid === s.uid && session.role !== s.role;
  session = s;
  dataReady = false;
  if (!s) { lastUid = null; W = null; closeModal(); if (typeof stopScanner === "function") stopScanner(); renderLogin(); return; }
  if (s.status !== "ok") { renderGate(s.status); return; }
  renderGate("loading");
  try { await Store.loadAll(); }
  catch (e) { renderGate("error", e.message); return; }
  dataReady = true;
  if (roleChanged) toast(`Your role is now ${esc(s.role)}`);
  if (lastUid !== s.uid || roleChanged) location.hash = homeRoute();
  lastUid = s.uid;
  renderShell();
  render();
}

/* Someone else changed the data: redraw the page unless the user is in the middle of something */
function refreshAfterRemote() {
  if (!okSession() || !dataReady || !$("#view")) return;
  updateBell();
  if ($("#modal") || route === "create" || route === "checkin") return;
  const a = document.activeElement;
  if (a && $("#view").contains(a) && /INPUT|SELECT|TEXTAREA/.test(a.tagName)) return;
  const y = window.scrollY;
  PAGES[route]();
  if (session.isOwner && session.role !== "Admin") ownerBanner();
  window.scrollTo(0, y);
}

/* =========================================================
   DASHBOARD (Day 5)
   ========================================================= */
PAGES.dashboard = () => {
  const t = today(), d = DB.data;
  const upcoming = d.events.filter(e => Logic.isUpcoming(e, t)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const availVenues = d.venues.filter(v => v.availability === "Available").length;
  const units = d.resources.reduce((s, r) => s + r.quantity, 0);
  const freeUnits = d.resources.reduce((s, r) => s + Logic.availableQuantity(d, r.id, t), 0);
  const next = upcoming[0];
  const hr = new Date().getHours();
  const greet = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";

  $("#view").innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Dashboard</div><h1>${greet}, ${esc(session.name.split(" ")[0])}</h1>
    <p class="sub">${upcoming.length} upcoming event${upcoming.length === 1 ? "" : "s"}${next ? ` · next one in ${daysUntil(next.date)} day${daysUntil(next.date) === 1 ? "" : "s"}` : ""}</p></div>
    ${can("events") ? `<button class="btn btn-accent" data-act="new-event">${icon("plus")} Create event</button>` : ""}
  </div>

  <section class="stats" aria-label="Summary">
    <a class="stat hero" href="#events"><span class="label">${icon("calendar", "i-sm")} Total Events</span><span class="value">${d.events.length}</span><span class="hint">${d.events.filter(e => e.status === "Completed").length} completed</span></a>
    <a class="stat" href="#schedule"><span class="label">${icon("clock", "i-sm")} Upcoming Events</span><span class="value">${upcoming.length}</span><span class="hint">from ${fmtDate(t)}</span></a>
    <a class="stat" href="#venues"><span class="label">${icon("pin", "i-sm")} Available Venues</span><span class="value">${availVenues}</span><span class="hint">of ${d.venues.length} venues</span></a>
    <a class="stat" href="#resources"><span class="label">${icon("box", "i-sm")} Resources</span><span class="value">${d.resources.length}</span><span class="hint">${nfmt(freeUnits)} of ${nfmt(units)} units free</span></a>
  </section>
  ${(() => { const st = Logic.attendanceStats(d.registrations); const act = d.vendors.filter(v => v.status === "Active").length; const pend = d.vendors.filter(v => v.status === "Pending").length; return `
  <section class="stats m2" aria-label="Milestone 2 summary">
    <a class="stat" href="#registrations"><span class="label">${icon("users", "i-sm")} Registrations</span><span class="value">${st.active}</span><span class="hint">${st.cancelled} cancelled</span></a>
    <a class="stat" href="#registrations"><span class="label">${icon("ticket", "i-sm")} Tickets issued</span><span class="value">${st.registered}</span><span class="hint">QR tickets</span></a>
    <a class="stat" href="#attendance"><span class="label">${icon("check", "i-sm")} Checked in</span><span class="value">${st.present}</span><span class="hint">${st.rate}% attendance</span></a>
    <a class="stat" href="#vendors"><span class="label">${icon("briefcase", "i-sm")} Active vendors</span><span class="value">${act}</span><span class="hint">${pend ? pend + " waiting for approval" : d.assignments.length + " assignments"}</span></a>
  </section>`; })()}

  <div class="grid-2">
    <div class="stack">
      <section class="panel">
        <div class="panel-head"><h2>Upcoming events</h2><a class="btn btn-ghost btn-sm" href="#events">All events ${icon("arrow", "i-sm")}</a></div>
        <div class="table-wrap">${upcoming.length ? `<table>
          <thead><tr><th>Event</th><th>Date &amp; time</th><th>Venue</th><th class="num">Registered</th><th>Status</th></tr></thead>
          <tbody>${upcoming.slice(0, 6).map(e => `<tr class="clickable" data-view="${e.id}">
            <td><div class="cell-title">${esc(e.name)}</div><div class="cell-sub">${esc(e.type)}</div></td>
            <td class="num" style="text-align:left">${fmtDate(e.date)}<div class="cell-sub">${fmtTime(e.start)} – ${fmtTime(e.end)}</div></td>
            <td>${esc(venueOf(e)?.name || "—")}</td><td class="num">${nfmt(Logic.activeRegistrations(d, e.id).length)} <span class="cell-sub">/ ${nfmt(e.attendees)}</span></td><td>${eventPill(e)}</td></tr>`).join("")}</tbody></table>`
      : `<div class="empty">No upcoming events. Create one to get started.</div>`}</div>
      </section>

      <section class="panel">
        <div class="panel-head"><h2>Resource availability</h2><a class="btn btn-ghost btn-sm" href="#resources">Manage ${icon("arrow", "i-sm")}</a></div>
        <div class="panel-body"><div class="meter-list">${d.resources.map(r => {
        const s = resourceState(r); const pct = r.quantity ? Math.round(s.avail / r.quantity * 100) : 0;
        return `<div class="meter-row"><div class="meter-top"><span><strong>${esc(r.name)}</strong> <span class="muted small">${esc(r.type)}</span></span>
            <span class="num">${s.avail} / ${r.quantity} <span class="pill ${s.cls}" style="margin-left:6px">${s.label}</span></span></div>
            <div class="meter ${r.status !== "Available" ? "off" : pct < 25 ? "low" : pct < 60 ? "mid" : ""}" role="img" aria-label="${pct}% available"><span style="width:${pct}%"></span></div></div>`;
      }).join("")}</div></div>
      </section>
    </div>

    <div class="stack">
      <section class="panel">
        <div class="panel-head"><h2>Next event</h2>${next ? `<span class="countdown">${daysUntil(next.date) === 0 ? "Today" : "in " + daysUntil(next.date) + " days"}</span>` : ""}</div>
        <div class="panel-body next">${next ? `
          <div class="ticket"><div class="date"><span class="d">${parseYmd(next.date).getDate()}</span><span class="m">${MONTHS[parseYmd(next.date).getMonth()]}</span></div>
          <div class="body"><strong>${esc(next.name)}</strong><span class="muted small">${esc(next.type)} · ${nfmt(next.attendees)} attendees</span>
          <span class="small">${icon("clock", "i-sm")} ${fmtTime(next.start)} – ${fmtTime(next.end)}</span>
          <span class="small">${icon("pin", "i-sm")} ${esc(venueOf(next)?.name || "—")}, ${esc(venueOf(next)?.location || "")}</span></div></div>
          <button class="btn btn-ghost" data-view="${next.id}">View details</button>` : `<p class="muted">Nothing scheduled.</p>`}</div>
      </section>

      <section class="panel">
        <div class="panel-head"><h2>Quick actions</h2></div>
        <div class="panel-body"><div class="quick">
          ${can("events") ? `<button data-act="new-event">${icon("plus")} New event</button>` : ""}
          ${can("venues") ? `<button data-act="add-venue">${icon("pin")} Add venue</button>` : ""}
          ${can("resources") ? `<button data-act="add-resource">${icon("box")} Add resource</button>` : ""}
          <button data-route-btn="schedule">${icon("clock")} Check availability</button>
          <button data-route-btn="resources">${icon("link")} Allocate resources</button>
          <button data-route-btn="reports">${icon("chart")} View reports</button>
        </div></div>
      </section>

      <section class="panel">
        <div class="panel-head"><h2>Recent activity</h2></div>
        <div class="panel-body"><ul class="activity">${d.activity.slice(0, 6).map(a => `<li><span class="dot ${a.kind}"></span><div>${esc(a.text)}<div class="cell-sub">${timeAgo(a.at)}</div></div></li>`).join("")}</ul></div>
      </section>
    </div>
  </div>`;
};

/* =========================================================
   EVENTS (Day 1: CRUD)
   ========================================================= */
const eventFilter = { q: "", status: "All", type: "All" };

PAGES.events = () => {
  $("#view").innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Day 1 · <b>Event management</b></div><h1>Events</h1><p class="sub">Create, view, edit and delete events.</p></div>
    ${can("events") ? `<button class="btn btn-accent" data-act="new-event">${icon("plus")} Create event</button>` : ""}
  </div>
  <section class="panel">
    <div class="panel-head">
      <div class="filters">
        <input class="input" id="ev-q" type="search" placeholder="Search by name or ID" value="${esc(eventFilter.q)}">
        <select class="input" id="ev-status" aria-label="Status"><option>All</option>${opts(EVENT_STATUS, eventFilter.status)}</select>
        <select class="input" id="ev-type" aria-label="Type"><option>All</option>${opts(EVENT_TYPES, eventFilter.type)}</select>
      </div>
      <span class="muted small" id="ev-count"></span>
    </div>
    <div class="table-wrap" id="ev-table"></div>
  </section>`;
  const draw = () => {
    const q = eventFilter.q.toLowerCase();
    const list = DB.all("events")
      .filter(e => (!q || e.name.toLowerCase().includes(q) || e.id.toLowerCase().includes(q) || (venueOf(e)?.name || "").toLowerCase().includes(q)))
      .filter(e => eventFilter.status === "All" || e.status === eventFilter.status)
      .filter(e => eventFilter.type === "All" || e.type === eventFilter.type)
      .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    $("#ev-count").textContent = `Showing ${list.length} of ${DB.all("events").length} events`;
    $("#ev-table").innerHTML = list.length ? `<table>
      <thead><tr><th>ID</th><th>Event</th><th>Date &amp; time</th><th>Venue</th><th class="num">Attendees</th><th class="num">Budget</th><th>Status</th><th class="num">Actions</th></tr></thead>
      <tbody>${list.map(e => `<tr>
        <td class="mono">${e.id}</td>
        <td><div class="cell-title">${esc(e.name)}</div><div class="cell-sub">${esc(e.type)}</div></td>
        <td style="white-space:nowrap">${fmtDate(e.date)}<div class="cell-sub">${fmtTime(e.start)} – ${fmtTime(e.end)}</div></td>
        <td>${esc(venueOf(e)?.name || "—")}<div class="cell-sub">${esc(venueOf(e)?.location || "")}</div></td>
        <td class="num">${nfmt(e.attendees)}</td><td class="num">${inr(e.budget)}</td><td>${eventPill(e)}</td>
        <td><div class="actions">
          <button class="icon-btn" data-view="${e.id}" aria-label="View ${esc(e.name)}" title="View">${icon("eye")}</button>
          ${can("events") ? `<button class="icon-btn" data-edit-event="${e.id}" aria-label="Edit ${esc(e.name)}" title="Edit">${icon("edit")}</button>
          <button class="icon-btn danger" data-del-event="${e.id}" aria-label="Delete ${esc(e.name)}" title="Delete">${icon("trash")}</button>` : ""}
        </div></td></tr>`).join("")}</tbody></table>`
      : `<div class="empty">No events match these filters.</div>`;
  };
  $("#ev-q").oninput = e => { eventFilter.q = e.target.value; draw(); };
  $("#ev-status").onchange = e => { eventFilter.status = e.target.value; draw(); };
  $("#ev-type").onchange = e => { eventFilter.type = e.target.value; draw(); };
  draw();
};

function viewEvent(id) {
  const e = DB.find("events", id); if (!e) return;
  const v = venueOf(e);
  const allocs = DB.all("allocations").filter(a => a.eventId === id);
  openModal({
    title: e.name, wide: true,
    body: `
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="tag mono">${e.id}</span><span class="tag">${esc(e.type)}</span>${eventPill(e)}</div>
      ${e.description ? `<p>${esc(e.description)}</p>` : ""}
      <dl class="kv">
        <dt>Date</dt><dd>${fmtDate(e.date)}</dd>
        <dt>Time</dt><dd>${fmtTime(e.start)} – ${fmtTime(e.end)}</dd>
        <dt>Venue</dt><dd>${esc(v?.name || "—")} <span class="mono muted">${esc(e.venueId)}</span>, ${esc(v?.location || "")}</dd>
        <dt>Attendees</dt><dd class="num">${nfmt(e.attendees)} expected · capacity ${nfmt(v?.capacity)}</dd>
        <dt>Budget</dt><dd class="num">${inr(e.budget)} <span class="muted">(venue hire ${inr(v?.costPerDay)} / day)</span></dd>
      </dl>
      <div><h3 style="margin-bottom:8px">Allocated resources</h3>
      ${allocs.length ? `<div class="table-wrap"><table><thead><tr><th>Resource</th><th>Type</th><th class="num">Quantity</th></tr></thead><tbody>
        ${allocs.map(a => { const r = DB.find("resources", a.resourceId); return `<tr><td>${esc(r?.name)} <span class="mono muted">${a.resourceId}</span></td><td>${esc(r?.type)}</td><td class="num">${a.quantity}</td></tr>`; }).join("")}
      </tbody></table></div>` : `<p class="muted">No resources allocated yet.</p>`}</div>
      ${(() => { const st = Logic.attendanceStats(DB.all("registrations").filter(r => r.eventId === id)); const as = DB.all("assignments").filter(a => a.eventId === id);
        return `<div class="grid-2e" style="gap:18px"><div><h3 style="margin-bottom:8px">Registrations</h3><dl class="kv"><dt>Registered</dt><dd class="num">${st.active} active · ${st.cancelled} cancelled</dd><dt>Checked in</dt><dd class="num">${st.present} (${st.rate}%)</dd></dl>
          <div class="gate-actions" style="margin-top:10px"><button class="btn btn-ghost btn-sm" data-goto-reg="${id}">${icon("ticket")} Registrations</button><button class="btn btn-ghost btn-sm" data-goto-att="${id}">${icon("users")} Attendance</button></div></div>
        <div><h3 style="margin-bottom:8px">Vendors</h3>${as.length ? `<ul class="plain">${as.map(a => { const v = DB.find("vendors", a.vendorId); return `<li>${esc(v ? v.company : a.vendorId)} · ${esc(a.service)} · ${inr(a.cost)} <span class="pill ${a.paymentStatus === "Paid" ? "ok" : "warn"}">${a.paymentStatus}</span></li>`; }).join("")}</ul>` : `<p class="muted small">No vendors assigned.</p>`}</div></div>`; })()}`,
    foot: can("events") ? `<button class="btn btn-ghost" data-del-event="${e.id}">${icon("trash")} Delete</button><button class="btn btn-primary" data-edit-event="${e.id}">${icon("edit")} Edit event</button>` : `<button class="btn btn-ghost" data-act="close-modal">Close</button>`
  });
}

function deleteEvent(id) {
  const e = DB.find("events", id); if (!e) return;
  const n = DB.all("allocations").filter(a => a.eventId === id).length;
  const regs = DB.all("registrations").filter(r => r.eventId === id && r.status === "Registered").length;
  const vend = DB.all("assignments").filter(a => a.eventId === id).length;
  const parts = [n && `${n} resource allocation${n > 1 ? "s" : ""} released`, regs && `${regs} ticket${regs > 1 ? "s" : ""} removed`, vend && `${vend} vendor assignment${vend > 1 ? "s" : ""} removed`].filter(Boolean);
  confirmBox("Delete event?", `<strong>${esc(e.name)}</strong> will be removed${parts.length ? `, with ${parts.join(", ")}` : ""}. This cannot be undone.`, async () => {
    try {
      await Store.remove("events", id);           // the database also removes its allocations, tickets and assignments (ON DELETE CASCADE)
      Store.log("delete", `Event ${e.name} deleted`);
      toast(`Deleted ${esc(e.name)}`);
    } catch (err) { toast(esc(err.message), "bad"); }
    render();
  });
}

/* =========================================================
   CREATE / EDIT EVENT WIZARD (Day 5 flow)
   Create → Select venue → Check capacity → Schedule → Venue conflict
   → Allocate resources → Resource availability → Confirm → Details
   ========================================================= */
let W = null;
const WSTEPS = [
  { t: "Event details", s: "Name, type, budget" },
  { t: "Venue & schedule", s: "Capacity + conflicts" },
  { t: "Resources", s: "Availability check" },
  { t: "Confirm", s: "Review and save" }
];

function startWizard(editId) {
  if (editId) {
    const e = DB.find("events", editId);
    const allocs = {};
    DB.all("allocations").filter(a => a.eventId === editId).forEach(a => allocs[a.resourceId] = a.quantity);
    W = { step: 1, editId, draft: { ...e, allocs }, errors: {} };
  } else {
    const d = new Date(); d.setDate(d.getDate() + 14);
    W = { step: 1, editId: null, errors: {}, draft: { id: null, name: "", type: "Conference", attendees: "", budget: "", status: "Planned", description: "", date: ymd(d), start: "10:00", end: "13:00", venueId: "", allocs: {} } };
  }
  go("create");
}

PAGES.create = () => {
  if (!can("events")) { go("events"); return; }
  if (!W) startWizard(null);
  const st = W.step;
  $("#view").innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Day 5 · <b>${W.editId ? "Edit event " + W.editId : "New event"}</b></div><h1>${W.editId ? esc(W.draft.name) : "Create an event"}</h1>
    <p class="sub">Each step is checked before you can move on, so nothing gets double-booked.</p></div>
    <button class="btn btn-ghost" data-act="cancel-wizard">Cancel</button>
  </div>
  <nav class="flow" aria-label="Steps">${WSTEPS.map((s, i) => `<button class="flow-step ${i + 1 < st ? "done" : ""} ${i + 1 === st ? "current" : ""}" data-wstep="${i + 1}" ${i + 1 > st ? "disabled" : ""}>
    <span class="n">${i + 1 < st ? icon("check", "i-sm") : i + 1}</span><span class="t">${s.t}<small>${s.s}</small></span></button>`).join("")}</nav>
  <section class="panel" id="wiz"></section>`;
  ({ 1: wizStep1, 2: wizStep2, 3: wizStep3, 4: wizStep4 })[st]();
};

function wizFoot(nextLabel = "Continue", nextId = "wiz-next", disabled = false) {
  return `<div class="wizard-foot">
    ${W.step > 1 ? `<button class="btn btn-ghost" data-wstep="${W.step - 1}">${icon("back")} Back</button>` : "<span></span>"}
    <button class="btn ${W.step === 4 ? "btn-accent" : "btn-primary"}" id="${nextId}" ${disabled ? "disabled" : ""}>${nextLabel} ${W.step < 4 ? icon("arrow") : icon("check")}</button></div>`;
}

function wizStep1() {
  const d = W.draft, e = W.errors;
  const fe = k => e[k] ? `<span class="err">${esc(e[k])}</span>` : "";
  $("#wiz").innerHTML = `
  <div class="panel-head"><h2>Event details</h2><span class="muted small">Fields marked * are required</span></div>
  <div class="panel-body"><div class="form-grid">
    <div class="field full"><label for="f-name">Event name <span class="req">*</span></label><input class="input ${e.name ? "invalid" : ""}" id="f-name" value="${esc(d.name)}" placeholder="e.g. TechFest 2026">${fe("name")}</div>
    <div class="field"><label for="f-type">Event type <span class="req">*</span></label><select class="input" id="f-type">${opts(EVENT_TYPES, d.type)}</select></div>
    <div class="field"><label for="f-status">Status</label><select class="input" id="f-status">${opts(EVENT_STATUS, d.status)}</select></div>
    <div class="field"><label for="f-att">Expected attendees <span class="req">*</span></label><input class="input ${e.attendees ? "invalid" : ""}" id="f-att" type="number" min="1" step="1" value="${esc(d.attendees)}" placeholder="500">${fe("attendees")}<span class="help">Used to check venue capacity in the next step.</span></div>
    <div class="field"><label for="f-budget">Budget (₹) <span class="req">*</span></label><input class="input ${e.budget ? "invalid" : ""}" id="f-budget" type="number" min="0" step="500" value="${esc(d.budget)}" placeholder="50000">${fe("budget")}</div>
    <div class="field full"><label for="f-desc">Description</label><textarea class="input" id="f-desc" placeholder="What is this event about?">${esc(d.description)}</textarea></div>
  </div></div>${wizFoot()}`;
  $("#wiz-next").onclick = () => {
    d.name = $("#f-name").value.trim(); d.type = $("#f-type").value; d.status = $("#f-status").value;
    d.attendees = $("#f-att").value; d.budget = $("#f-budget").value; d.description = $("#f-desc").value.trim();
    const err = {};
    if (d.name.length < 3) err.name = "Enter an event name of at least 3 characters.";
    else if (DB.all("events").some(x => x.name.toLowerCase() === d.name.toLowerCase() && x.id !== W.editId)) err.name = "An event with this name already exists.";
    if (!(Number(d.attendees) >= 1 && Number.isInteger(Number(d.attendees)))) err.attendees = "Enter a whole number of 1 or more.";
    if (d.budget === "" || Number(d.budget) < 0) err.budget = "Enter a budget of ₹0 or more.";
    W.errors = err;
    if (Object.keys(err).length) { wizStep1(); return; }
    d.attendees = Number(d.attendees); d.budget = Number(d.budget);
    W.step = 2; PAGES.create();
  };
}

function scheduleChecks(d) {
  const t = today();
  const venue = DB.find("venues", d.venueId);
  const times = Logic.checkTimes(d, t, !W.editId);
  const cap = venue ? Logic.checkCapacity(venue, d.attendees) : { ok: false, msg: "Select a venue." };
  const ven = times.ok && venue ? Logic.checkVenue(DB.data, { ...d, id: W.editId }) : { ok: false, msg: venue ? "Fix the date and time first." : "Select a venue." };
  return { times, cap, ven, ok: times.ok && cap.ok && ven.ok };
}

function wizStep2() {
  const d = W.draft;
  $("#wiz").innerHTML = `
  <div class="panel-head"><h2>Venue &amp; schedule</h2><span class="muted small">${nfmt(d.attendees)} expected attendees</span></div>
  <div class="panel-body" style="display:flex;flex-direction:column;gap:18px">
    <div class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr))">
      <div class="field"><label for="f-date">Date <span class="req">*</span></label><input class="input" id="f-date" type="date" value="${esc(d.date)}"></div>
      <div class="field"><label for="f-start">Start time <span class="req">*</span></label><input class="input" id="f-start" type="time" value="${esc(d.start)}"></div>
      <div class="field"><label for="f-end">End time <span class="req">*</span></label><input class="input" id="f-end" type="time" value="${esc(d.end)}"></div>
    </div>
    <div class="field"><label>Venue <span class="req">*</span></label><div class="venue-pick" id="venue-pick"></div></div>
    <div><h3 style="margin-bottom:8px">Checks</h3><div class="checklist" id="sched-checks"></div></div>
  </div>
  <div id="wiz-foot2"></div>`;
  const refresh = () => {
    d.date = $("#f-date").value; d.start = $("#f-start").value; d.end = $("#f-end").value;
    $("#venue-pick").innerHTML = DB.all("venues").map(v => {
      const off = v.availability !== "Available";
      const small = v.capacity < d.attendees;
      return `<button type="button" class="venue-opt ${d.venueId === v.id ? "sel" : ""} ${off ? "off" : ""}" data-venue="${v.id}" ${off ? "disabled" : ""} aria-pressed="${d.venueId === v.id}">
        <span class="vn">${esc(v.name)}</span>
        <span class="vm"><span>${esc(v.location)}</span><span class="num">${nfmt(v.capacity)} seats</span><span class="num">${inr(v.costPerDay)}/day</span></span>
        <span>${off ? venuePill(v) : small ? `<span class="pill bad">Too small</span>` : `<span class="pill ok">Fits</span>`}</span></button>`;
    }).join("");
    const c = scheduleChecks(d);
    const row = (r, okTitle) => alertBox(r.ok ? "ok" : "bad", r.ok ? (okTitle || r.msg) : r.msg, r.detail);
    $("#sched-checks").innerHTML = row(c.times, "Date and time are valid") + row(c.cap) + row(c.ven);
    $("#wiz-foot2").innerHTML = wizFoot("Continue", "wiz-next", !c.ok);
    $("#wiz-next").onclick = () => { if (scheduleChecks(d).ok) { W.step = 3; PAGES.create(); } };
  };
  ["#f-date", "#f-start", "#f-end"].forEach(s => $(s).addEventListener("input", refresh));
  $("#venue-pick").addEventListener("click", e => { const b = e.target.closest("[data-venue]"); if (b && !b.disabled) { d.venueId = b.dataset.venue; refresh(); } });
  refresh();
}

function wizStep3() {
  const d = W.draft, t = today();
  const ev = { ...d, id: W.editId };
  $("#wiz").innerHTML = `
  <div class="panel-head"><h2>Allocate resources</h2><span class="muted small">${fmtDate(d.date)} · ${fmtTime(d.start)} – ${fmtTime(d.end)}</span></div>
  <div id="res-rows">${DB.all("resources").map(r => `
    <div class="res-row">
      <div><div class="cell-title">${esc(r.name)} <span class="mono muted">${r.id}</span></div><div class="cell-sub">${esc(r.type)} · <span id="avail-${r.id}"></span></div></div>
      <input class="input num" type="number" min="0" step="1" id="q-${r.id}" data-res="${r.id}" value="${d.allocs[r.id] || 0}" aria-label="Quantity of ${esc(r.name)}" ${r.status !== "Available" ? "disabled" : ""}>
      <div class="res-msg" id="m-${r.id}"></div>
    </div>`).join("")}</div>
  <div id="wiz-foot3"></div>`;
  const refresh = () => {
    let ok = true;
    DB.all("resources").forEach(r => {
      const q = Number($("#q-" + r.id).value || 0);
      d.allocs[r.id] = q;
      const u = Logic.resourceUsage(DB.data, r.id, ev, t);
      $("#avail-" + r.id).textContent = r.status !== "Available" ? r.status : `${u.available} of ${u.total} available · ${u.slotFree} free in this slot`;
      const res = Logic.checkAllocation(DB.data, r.id, q, ev, t);
      const m = $("#m-" + r.id);
      if (q === 0) { m.className = "res-msg muted"; m.textContent = r.status !== "Available" ? "Unavailable" : "Not requested"; }
      else { m.className = "res-msg " + (res.ok ? "ok" : "bad"); m.innerHTML = `${res.ok ? "✓ " : "✕ "}${esc(res.msg)}${res.detail ? `<div class="muted small">${esc(res.detail)}</div>` : ""}`; }
      if (!res.ok) ok = false;
    });
    $("#wiz-foot3").innerHTML = wizFoot("Review", "wiz-next", !ok);
    $("#wiz-next").onclick = () => { W.step = 4; PAGES.create(); };
  };
  $("#res-rows").addEventListener("input", refresh);
  refresh();
}

function wizStep4() {
  const d = W.draft, v = DB.find("venues", d.venueId);
  const allocs = Object.entries(d.allocs).filter(([, q]) => q > 0);
  $("#wiz").innerHTML = `
  <div class="panel-head"><h2>Review and confirm</h2>${alertBox("ok", "All checks passed")}</div>
  <div class="review">
    <div><h3 style="margin-bottom:10px">Event</h3><dl class="kv"><dt>Name</dt><dd>${esc(d.name)}</dd><dt>Type</dt><dd>${esc(d.type)}</dd><dt>Status</dt><dd>${esc(d.status)}</dd><dt>Attendees</dt><dd>${nfmt(d.attendees)}</dd><dt>Budget</dt><dd>${inr(d.budget)}</dd></dl></div>
    <div><h3 style="margin-bottom:10px">Schedule</h3><dl class="kv"><dt>Date</dt><dd>${fmtDate(d.date)}</dd><dt>Time</dt><dd>${fmtTime(d.start)} – ${fmtTime(d.end)}</dd><dt>Venue</dt><dd>${esc(v.name)}, ${esc(v.location)}</dd><dt>Capacity</dt><dd>${nfmt(v.capacity)} seats</dd><dt>Venue hire</dt><dd>${inr(v.costPerDay)}</dd></dl></div>
    <div><h3 style="margin-bottom:10px">Resources</h3>${allocs.length ? `<dl class="kv">${allocs.map(([id, q]) => `<dt>${esc(DB.find("resources", id).name)}</dt><dd class="num">${q}</dd>`).join("")}</dl>` : `<p class="muted">None</p>`}</div>
  </div>
  ${wizFoot(W.editId ? "Save changes" : "Confirm event", "wiz-save")}`;
  $("#wiz-save").onclick = saveWizard;
}

async function saveWizard() {
  const d = W.draft, t = today();
  // final re-validation (data may have changed in another tab)
  const ev = { ...d, id: W.editId };
  const c = scheduleChecks(d);
  const badRes = Object.entries(d.allocs).find(([id, q]) => q > 0 && !Logic.checkAllocation(DB.data, id, q, ev, t).ok);
  if (!c.ok || badRes) { toast("Something changed since you started. Please re-check the schedule and resources.", "bad"); W.step = 2; PAGES.create(); return; }
  const row = { name: d.name, type: d.type, date: d.date, start: d.start, end: d.end, venueId: d.venueId, attendees: d.attendees, budget: d.budget, status: d.status, description: d.description };
  let id = W.editId;
  const before = id ? { ...DB.find("events", id) } : null;
  const btn = $("#wiz-save"); if (btn) btn.disabled = true;
  try {
    if (id) { await Store.update("events", id, row); Store.log("event", `Event ${d.name} updated`); }
    else { id = (await Store.insert("events", row)).id; Store.log("event", `Event ${d.name} created at ${DB.find("venues", d.venueId).name}`); }
    // resources: bring the event's allocations in line with the wizard
    const old = DB.all("allocations").filter(a => a.eventId === id);
    for (const a of old) {
      const q = d.allocs[a.resourceId] || 0;
      if (q === 0) await Store.remove("allocations", a.id);
      else if (q !== a.quantity) await Store.update("allocations", a.id, { quantity: q });
    }
    for (const [rid, q] of Object.entries(d.allocs)) {
      if (q > 0 && !old.some(a => a.resourceId === rid)) await Store.insert("allocations", { eventId: id, resourceId: rid, quantity: q });
    }
    // Milestone 2 · Day 4: tell attendees and vendors when the schedule changes
    if (before && (before.date !== row.date || before.start !== row.start || before.end !== row.end || before.venueId !== row.venueId || (row.status === "Cancelled" && before.status !== "Cancelled"))) {
      const v = DB.find("venues", row.venueId);
      const what = row.status === "Cancelled" ? `${row.name} has been cancelled.` : `${row.name} is now on ${fmtDate(row.date)}, ${fmtTime(row.start)}–${fmtTime(row.end)} at ${v.name}.`;
      const people = DB.all("registrations").filter(r => r.eventId === id && r.status === "Registered").map(r => ({ toEmail: r.email, title: row.status === "Cancelled" ? "Event cancelled" : "Schedule change", body: what, kind: "schedule" }));
      const vendors = DB.all("assignments").filter(a => a.eventId === id).map(a => DB.find("vendors", a.vendorId)).filter(Boolean)
        .map(vd => ({ toEmail: vd.email, title: row.status === "Cancelled" ? "Event cancelled" : "Schedule change", body: what, kind: "schedule" }));
      if (people.length + vendors.length) { await Store.notify([...people, ...vendors]); toast(`Notified ${people.length} attendee${people.length === 1 ? "" : "s"} and ${vendors.length} vendor${vendors.length === 1 ? "" : "s"} of the change`); }
    }
  } catch (err) {
    if (btn) btn.disabled = false;
    toast(esc(err.message), "bad"); return;
  }
  const wasEdit = !!W.editId;
  W = null;
  toast(wasEdit ? `Saved changes to ${esc(d.name)}` : `${esc(d.name)} is confirmed`);
  go("events");
  setTimeout(() => viewEvent(id), 80);
}

/* =========================================================
   VENUES (Day 2)
   ========================================================= */
PAGES.venues = () => {
  const t = today();
  const venues = DB.all("venues");
  $("#view").innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Day 2 · <b>Venue management</b></div><h1>Venues</h1><p class="sub">Add venues and track capacity, cost and availability.</p></div>
    ${can("venues") ? `<button class="btn btn-accent" data-act="add-venue">${icon("plus")} Add venue</button>` : `<span class="tag">View only</span>`}
  </div>
  <div class="grid-2">
    <section class="panel">
      <div class="panel-head"><h2>All venues</h2><span class="muted small">${venues.length} venues</span></div>
      <div class="table-wrap"><table>
        <thead><tr><th>Venue ID</th><th>Venue name</th><th>Location</th><th class="num">Capacity</th><th>Availability</th><th class="num">Cost / day</th><th class="num">Upcoming</th>${can("venues") ? `<th class="num">Actions</th>` : ""}</tr></thead>
        <tbody>${venues.map(v => {
        const n = DB.all("events").filter(e => e.venueId === v.id && Logic.isUpcoming(e, t)).length;
        return `<tr><td class="mono">${v.id}</td><td class="cell-title">${esc(v.name)}</td><td>${esc(v.location)}</td><td class="num">${nfmt(v.capacity)}</td><td>${venuePill(v)}</td><td class="num">${inr(v.costPerDay)}</td><td class="num">${n}</td>
          ${can("venues") ? `<td><div class="actions"><button class="icon-btn" data-edit-venue="${v.id}" aria-label="Edit ${esc(v.name)}">${icon("edit")}</button><button class="icon-btn danger" data-del-venue="${v.id}" aria-label="Delete ${esc(v.name)}">${icon("trash")}</button></div></td>` : ""}</tr>`;
      }).join("")}</tbody></table></div>
    </section>
    <section class="panel">
      <div class="panel-head"><h2>Check availability</h2></div>
      <form class="panel-body" id="va-form" style="display:flex;flex-direction:column;gap:14px" novalidate>
        <div class="field"><label for="va-venue">Venue</label><select class="input" id="va-venue">${venues.map(v => `<option value="${v.id}">${esc(v.name)} (${nfmt(v.capacity)})</option>`).join("")}</select></div>
        <div class="field"><label for="va-date">Date</label><input class="input" id="va-date" type="date" value="2026-11-15"></div>
        <div class="form-grid"><div class="field"><label for="va-start">From</label><input class="input" id="va-start" type="time" value="12:00"></div>
        <div class="field"><label for="va-end">To</label><input class="input" id="va-end" type="time" value="15:00"></div></div>
        <div class="field"><label for="va-att">Expected attendees</label><input class="input" id="va-att" type="number" min="1" value="300"></div>
        <button class="btn btn-primary" type="submit">${icon("search")} Check</button>
        <div id="va-result" class="checklist"></div>
      </form>
    </section>
  </div>`;
  $("#va-form").addEventListener("submit", e => {
    e.preventDefault();
    const probe = { id: null, venueId: $("#va-venue").value, date: $("#va-date").value, start: $("#va-start").value, end: $("#va-end").value };
    const times = Logic.checkTimes(probe, t, false);
    const out = [];
    if (!times.ok) out.push(alertBox("bad", times.msg));
    else {
      const cap = Logic.checkCapacity(DB.find("venues", probe.venueId), $("#va-att").value || 1);
      out.push(alertBox(cap.ok ? "ok" : "bad", cap.msg, cap.detail));
      const r = Logic.checkVenue(DB.data, probe);
      out.push(alertBox(r.ok ? "ok" : "bad", r.ok ? "Venue Available" : r.msg, r.detail));
    }
    $("#va-result").innerHTML = out.join("");
  });
};

function venueForm(id) {
  const v = id ? DB.find("venues", id) : { name: "", location: "Chennai", capacity: "", availability: "Available", costPerDay: "" };
  openModal({
    title: id ? `Edit venue ${id}` : "Add venue",
    body: `<form id="venue-form" class="form-grid" novalidate>
      <div class="field full"><label for="v-name">Venue name <span class="req">*</span></label><input class="input" id="v-name" value="${esc(v.name)}" placeholder="e.g. Seminar Hall B"></div>
      <div class="field"><label for="v-loc">Location <span class="req">*</span></label><input class="input" id="v-loc" value="${esc(v.location)}"></div>
      <div class="field"><label for="v-cap">Capacity <span class="req">*</span></label><input class="input" id="v-cap" type="number" min="1" value="${esc(v.capacity)}"></div>
      <div class="field"><label for="v-avail">Availability</label><select class="input" id="v-avail">${opts(VENUE_AVAIL, v.availability)}</select></div>
      <div class="field"><label for="v-cost">Cost per day (₹) <span class="req">*</span></label><input class="input" id="v-cost" type="number" min="0" step="500" value="${esc(v.costPerDay)}"></div>
      <div class="full" id="v-err"></div></form>`,
    foot: `<button class="btn btn-ghost" data-act="close-modal">Cancel</button><button class="btn btn-primary" id="v-save">${id ? "Save venue" : "Add venue"}</button>`
  });
  $("#v-save").onclick = async () => {
    const row = { name: $("#v-name").value.trim(), location: $("#v-loc").value.trim(), capacity: Number($("#v-cap").value), availability: $("#v-avail").value, costPerDay: Number($("#v-cost").value) };
    const errs = [];
    if (row.name.length < 2) errs.push("Enter a venue name.");
    if (DB.all("venues").some(x => x.name.toLowerCase() === row.name.toLowerCase() && x.id !== id)) errs.push("A venue with this name already exists.");
    if (!row.location) errs.push("Enter a location.");
    if (!(row.capacity > 0 && Number.isInteger(row.capacity))) errs.push("Capacity must be a whole number above 0.");
    if ($("#v-cost").value === "" || row.costPerDay < 0) errs.push("Enter a cost per day of ₹0 or more.");
    if (id) {
      const tooBig = DB.all("events").find(e => e.venueId === id && Logic.isUpcoming(e, today()) && e.attendees > row.capacity);
      if (tooBig) errs.push(`${tooBig.name} expects ${nfmt(tooBig.attendees)} people here, so capacity cannot go below that.`);
    }
    if (errs.length) { $("#v-err").innerHTML = alertBox("bad", errs[0], errs.slice(1).join(" ")); return; }
    try {
      if (id) { await Store.update("venues", id, row); Store.log("venue", `Venue ${row.name} updated`); toast(`Saved ${esc(row.name)}`); }
      else { const v = await Store.insert("venues", row); Store.log("venue", `Venue ${row.name} added`); toast(`Added ${esc(row.name)} as ${v.id}`); }
    } catch (err) { $("#v-err").innerHTML = alertBox("bad", err.message); return; }
    closeModal(); render();
  };
}

function deleteVenue(id) {
  const v = DB.find("venues", id);
  const used = DB.all("events").filter(e => e.venueId === id);
  if (used.length) {
    openModal({ title: "Can't delete this venue", body: alertBox("bad", `${used.length} event${used.length > 1 ? "s use" : " uses"} ${v.name}.`, `Foreign key: events.venue_id → venues.venue_id. Move or delete ${used.map(e => e.name).join(", ")} first.`), foot: `<button class="btn btn-primary" data-act="close-modal">OK</button>` });
    return;
  }
  confirmBox("Delete venue?", `<strong>${esc(v.name)}</strong> (${id}) will be removed.`, async () => { try { await Store.remove("venues", id); Store.log("delete", `Venue ${v.name} deleted`); toast(`Deleted ${esc(v.name)}`); } catch (err) { toast(esc(err.message), "bad"); } render(); });
}

/* =========================================================
   RESOURCES (Day 3)
   ========================================================= */
let lastAllocation = null;
PAGES.resources = () => {
  const t = today();
  const active = DB.all("events").filter(e => Logic.isActive(e, t)).sort((a, b) => a.date.localeCompare(b.date));
  const allocs = DB.all("allocations").map(a => ({ a, e: DB.find("events", a.eventId), r: DB.find("resources", a.resourceId) })).filter(x => x.e && x.r && Logic.isActive(x.e, t));
  $("#view").innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Day 3 · <b>Resource management</b></div><h1>Resources</h1><p class="sub">Track equipment, staff and transport, and allocate them to events.</p></div>
    ${can("resources") ? `<button class="btn btn-accent" data-act="add-resource">${icon("plus")} Add resource</button>` : `<span class="tag">View only</span>`}
  </div>
  <div class="grid-2">
    <section class="panel">
      <div class="panel-head"><h2>Inventory</h2><span class="muted small">Available = quantity − units reserved for upcoming events</span></div>
      <div class="table-wrap"><table>
        <thead><tr><th>Resource ID</th><th>Resource name</th><th>Type</th><th class="num">Quantity</th><th class="num">Available</th><th>Status</th>${can("resources") ? `<th class="num">Actions</th>` : ""}</tr></thead>
        <tbody>${DB.all("resources").map(r => {
        const s = resourceState(r);
        return `<tr><td class="mono">${r.id}</td><td class="cell-title">${esc(r.name)}</td><td>${esc(r.type)}</td><td class="num">${r.quantity}</td><td class="num"><strong>${s.avail}</strong></td><td><span class="pill ${s.cls}">${s.label}</span></td>
          ${can("resources") ? `<td><div class="actions"><button class="icon-btn" data-edit-res="${r.id}" aria-label="Edit ${esc(r.name)}">${icon("edit")}</button><button class="icon-btn danger" data-del-res="${r.id}" aria-label="Delete ${esc(r.name)}">${icon("trash")}</button></div></td>` : ""}</tr>`;
      }).join("")}</tbody></table></div>
    </section>
    <section class="panel">
      <div class="panel-head"><h2>Allocate to an event</h2></div>
      <form class="panel-body" id="al-form" style="display:flex;flex-direction:column;gap:14px" novalidate>
        <div class="field"><label for="al-event">Event</label><select class="input" id="al-event">${active.map(e => `<option value="${e.id}">${esc(e.name)} · ${fmtDate(e.date)}</option>`).join("")}</select></div>
        <div class="form-grid">
          <div class="field"><label for="al-res">Resource</label><select class="input" id="al-res">${DB.all("resources").map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join("")}</select></div>
          <div class="field"><label for="al-qty">Quantity</label><input class="input" id="al-qty" type="number" min="1" step="1" value="5"></div>
        </div>
        <p class="small muted" id="al-hint"></p>
        <button class="btn btn-primary" type="submit" ${active.length && can("allocate") ? "" : "disabled"}>${icon("link")} Allocate</button>
        ${can("allocate") ? "" : `<p class="small muted">Only organizers can allocate resources.</p>`}
        <div id="al-result">${lastAllocation || ""}</div>
      </form>
    </section>
  </div>
  <section class="panel">
    <div class="panel-head"><h2>Current allocations</h2><span class="muted small">${allocs.length} active</span></div>
    <div class="table-wrap">${allocs.length ? `<table><thead><tr><th>ID</th><th>Event</th><th>When</th><th>Resource</th><th class="num">Quantity</th><th class="num">Release</th></tr></thead><tbody>
      ${allocs.map(({ a, e, r }) => `<tr><td class="mono">${a.id}</td><td class="cell-title">${esc(e.name)}</td><td>${fmtDate(e.date)} <span class="cell-sub">${fmtTime(e.start)}–${fmtTime(e.end)}</span></td><td>${esc(r.name)}</td><td class="num">${a.quantity}</td>
      <td><div class="actions"><button class="icon-btn danger" data-release="${a.id}" ${can("allocate") ? "" : "disabled"} aria-label="Release ${esc(r.name)} from ${esc(e.name)}" title="Release">${icon("unlink")}</button></div></td></tr>`).join("")}
    </tbody></table>` : `<div class="empty">No resources are allocated to upcoming events.</div>`}</div>
  </section>`;
  lastAllocation = null;
  const hint = () => {
    const ev = DB.find("events", $("#al-event").value), rid = $("#al-res").value;
    if (!ev) { $("#al-hint").textContent = "There are no upcoming events to allocate to."; return; }
    const u = Logic.resourceUsage(DB.data, rid, { ...ev, id: "__probe__" }, t);
    const already = DB.all("allocations").find(a => a.eventId === ev.id && a.resourceId === rid);
    $("#al-hint").textContent = `${u.available} available overall · ${u.slotFree} free during ${fmtTime(ev.start)}–${fmtTime(ev.end)} on ${fmtDate(ev.date)}${already ? ` · this event already has ${already.quantity}` : ""}`;
  };
  ["#al-event", "#al-res"].forEach(s => $(s).addEventListener("change", hint));
  hint();
  $("#al-form").addEventListener("submit", async e => {
    e.preventDefault();
    if (!can("allocate")) return;
    const ev = DB.find("events", $("#al-event").value), rid = $("#al-res").value, qty = Number($("#al-qty").value);
    const r = DB.find("resources", rid);
    if (!(qty >= 1 && Number.isInteger(qty))) { $("#al-result").innerHTML = alertBox("bad", "Enter a whole number of 1 or more."); return; }
    // Check against everything EXCEPT this event's existing allocation, then add on top of it
    const existing = DB.all("allocations").find(a => a.eventId === ev.id && a.resourceId === rid);
    const total = qty + (existing ? existing.quantity : 0);
    const before = Logic.availableQuantity(DB.data, rid, t);
    const res = Logic.checkAllocation(DB.data, rid, total, ev, t);
    if (!res.ok) { $("#al-result").innerHTML = alertBox("bad", res.msg, res.detail); return; }
    try {
      if (existing) await Store.update("allocations", existing.id, { quantity: total });
      else await Store.insert("allocations", { eventId: ev.id, resourceId: rid, quantity: qty });
    } catch (err) { $("#al-result").innerHTML = alertBox("bad", err.message); return; }
    Store.log("resource", `${qty} ${r.name} allocated to ${ev.name}`);
    const after = Logic.availableQuantity(DB.data, rid, t);
    lastAllocation = alertBox("ok", `${qty} ${r.name} allocated to ${ev.name}`, `Before: ${before} available → After: ${after} available`);
    render();
  });
};

function resourceForm(id) {
  const r = id ? DB.find("resources", id) : { name: "", type: "Equipment", quantity: "", status: "Available" };
  const reserved = id ? Logic.resourceUsage(DB.data, id, null, today()).used : 0;
  openModal({
    title: id ? `Edit resource ${id}` : "Add resource",
    body: `<form id="res-form" class="form-grid" novalidate>
      <div class="field full"><label for="r-name">Resource name <span class="req">*</span></label><input class="input" id="r-name" value="${esc(r.name)}" placeholder="e.g. Wireless Microphone"></div>
      <div class="field"><label for="r-type">Resource type</label><select class="input" id="r-type">${opts(RES_TYPES, r.type)}</select></div>
      <div class="field"><label for="r-qty">Total quantity <span class="req">*</span></label><input class="input" id="r-qty" type="number" min="0" value="${esc(r.quantity)}">${reserved ? `<span class="help">${reserved} currently reserved for events</span>` : ""}</div>
      <div class="field"><label for="r-status">Status</label><select class="input" id="r-status">${opts(RES_STATUS, r.status)}</select></div>
      <div class="full" id="r-err"></div></form>`,
    foot: `<button class="btn btn-ghost" data-act="close-modal">Cancel</button><button class="btn btn-primary" id="r-save">${id ? "Save resource" : "Add resource"}</button>`
  });
  $("#r-save").onclick = async () => {
    const row = { name: $("#r-name").value.trim(), type: $("#r-type").value, quantity: Number($("#r-qty").value), status: $("#r-status").value };
    const errs = [];
    if (row.name.length < 2) errs.push("Enter a resource name.");
    if (DB.all("resources").some(x => x.name.toLowerCase() === row.name.toLowerCase() && x.id !== id)) errs.push("A resource with this name already exists.");
    if ($("#r-qty").value === "" || !(row.quantity >= 0 && Number.isInteger(row.quantity))) errs.push("Quantity must be a whole number.");
    if (row.quantity < reserved) errs.push(`${reserved} units are reserved for events, so quantity cannot go below ${reserved}.`);
    if (errs.length) { $("#r-err").innerHTML = alertBox("bad", errs[0], errs.slice(1).join(" ")); return; }
    try {
      if (id) { await Store.update("resources", id, row); Store.log("resource", `Resource ${row.name} updated`); toast(`Saved ${esc(row.name)}`); }
      else { const r = await Store.insert("resources", row); Store.log("resource", `Resource ${row.name} added`); toast(`Added ${esc(row.name)} as ${r.id}`); }
    } catch (err) { $("#r-err").innerHTML = alertBox("bad", err.message); return; }
    closeModal(); render();
  };
}

function deleteResource(id) {
  const r = DB.find("resources", id);
  const used = DB.all("allocations").filter(a => a.resourceId === id);
  if (used.length) {
    openModal({ title: "Can't delete this resource", body: alertBox("bad", `${r.name} is allocated to ${used.length} event${used.length > 1 ? "s" : ""}.`, "Foreign key: resource_allocations.resource_id → resources.resource_id. Release those allocations first."), foot: `<button class="btn btn-primary" data-act="close-modal">OK</button>` });
    return;
  }
  confirmBox("Delete resource?", `<strong>${esc(r.name)}</strong> (${id}) will be removed.`, async () => { try { await Store.remove("resources", id); Store.log("delete", `Resource ${r.name} deleted`); toast(`Deleted ${esc(r.name)}`); } catch (err) { toast(esc(err.message), "bad"); } render(); });
}

/* =========================================================
   SCHEDULING + CONFLICT DETECTION (Day 4)
   ========================================================= */
const sched = { date: "2026-11-15", month: null, probe: null };
const TL_START = 7 * 60, TL_END = 23 * 60;

PAGES.schedule = () => {
  if (!sched.month) sched.month = sched.date.slice(0, 7);
  $("#view").innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Day 4 · <b>Scheduling &amp; conflict detection</b></div><h1>Scheduling</h1><p class="sub">See every venue's bookings for a day and test a new slot before you book it.</p></div>
  </div>
  <section class="panel">
    <div class="panel-head">
      <h2 id="tl-title"></h2>
      <div class="tools"><button class="icon-btn" data-day="-1" aria-label="Previous day">${icon("chevL")}</button>
        <input class="input" type="date" id="tl-date" value="${sched.date}" style="width:auto">
        <button class="icon-btn" data-day="1" aria-label="Next day">${icon("chevR")}</button></div>
    </div>
    <div class="table-wrap"><div class="timeline" id="timeline"></div></div>
  </section>
  <div class="grid-2e">
    <section class="panel">
      <div class="panel-head"><h2>Check a time slot</h2><span class="muted small">Venue and resource conflicts</span></div>
      <form class="panel-body" id="probe-form" style="display:flex;flex-direction:column;gap:14px" novalidate>
        <div class="form-grid">
          <div class="field full"><label for="p-name">Event name</label><input class="input" id="p-name" value="AI Conference"></div>
          <div class="field"><label for="p-venue">Venue</label><select class="input" id="p-venue">${DB.all("venues").map(v => `<option value="${v.id}">${esc(v.name)}</option>`).join("")}</select></div>
          <div class="field"><label for="p-date">Date</label><input class="input" id="p-date" type="date" value="${sched.date}"></div>
          <div class="field"><label for="p-start">Start</label><input class="input" id="p-start" type="time" value="12:00"></div>
          <div class="field"><label for="p-end">End</label><input class="input" id="p-end" type="time" value="15:00"></div>
          <div class="field"><label for="p-res">Resource (optional)</label><select class="input" id="p-res"><option value="">None</option>${DB.all("resources").map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join("")}</select></div>
          <div class="field"><label for="p-qty">Quantity</label><input class="input" id="p-qty" type="number" min="1" value="1"></div>
        </div>
        <button class="btn btn-primary" type="submit">${icon("search")} Check availability</button>
        <div class="checklist" id="probe-out"></div>
      </form>
    </section>
    <section class="panel">
      <div class="panel-head"><h2>Calendar</h2></div>
      <div class="panel-body" id="cal"></div>
    </section>
  </div>`;
  drawTimeline(); drawCalendar();
  $("#tl-date").addEventListener("change", e => { if (e.target.value) { sched.date = e.target.value; sched.month = sched.date.slice(0, 7); drawTimeline(); drawCalendar(); } });
  $$("[data-day]").forEach(b => b.onclick = () => { const d = parseYmd(sched.date); d.setDate(d.getDate() + Number(b.dataset.day)); sched.date = ymd(d); sched.month = sched.date.slice(0, 7); $("#tl-date").value = sched.date; drawTimeline(); drawCalendar(); });
  $("#probe-form").addEventListener("submit", e => {
    e.preventDefault();
    const p = { id: "__probe__", name: $("#p-name").value.trim() || "New event", venueId: $("#p-venue").value, date: $("#p-date").value, start: $("#p-start").value, end: $("#p-end").value };
    const out = [], t = today();
    const times = Logic.checkTimes(p, t, false);
    let clash = false;
    if (!times.ok) { out.push(alertBox("bad", times.msg)); }
    else {
      const v = Logic.checkVenue(DB.data, p);
      clash = !v.ok;
      out.push(alertBox(v.ok ? "ok" : "bad", v.msg, v.detail));
      const rid = $("#p-res").value;
      if (rid) {
        const r = Logic.checkAllocation(DB.data, rid, Number($("#p-qty").value), p, t);
        out.push(alertBox(r.ok ? "ok" : "bad", r.ok ? `${DB.find("resources", rid).name} available for this slot` : r.msg, r.ok ? r.msg : r.detail));
      }
      sched.date = p.date; sched.month = p.date.slice(0, 7); $("#tl-date").value = p.date;
      sched.probe = { ...p, clash };
      drawTimeline(); drawCalendar();
    }
    $("#probe-out").innerHTML = out.join("");
  });
};

function drawTimeline() {
  const date = sched.date;
  $("#tl-title").textContent = parseYmd(date).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const pct = m => ((Math.min(Math.max(m, TL_START), TL_END) - TL_START) / (TL_END - TL_START)) * 100;
  let hours = "";
  for (let h = 8; h <= 22; h += 2) hours += `<span style="left:${pct(h * 60)}%">${String(h).padStart(2, "0")}:00</span>`;
  const probe = sched.probe && sched.probe.date === date ? sched.probe : null;
  $("#timeline").innerHTML = `<div class="tl-head"><div></div><div class="hours">${hours}</div></div>` + DB.all("venues").map(v => {
    const evs = DB.all("events").filter(e => e.venueId === v.id && e.date === date && e.status !== "Cancelled");
    const bars = evs.map(e => { const a = pct(Logic.toMinutes(e.start)), b = pct(Logic.toMinutes(e.end)); return `<button class="tl-bar ${probe && probe.venueId === v.id ? "top" : ""}" style="left:${a}%;width:${b - a}%" data-view="${e.id}" title="${esc(e.name)} ${e.start}–${e.end}">${esc(e.name)}<small>${e.start}–${e.end}</small></button>`; }).join("");
    let pb = "";
    if (probe && probe.venueId === v.id) { const a = pct(Logic.toMinutes(probe.start)), b = pct(Logic.toMinutes(probe.end)); pb = `<div class="tl-bar probe ${probe.clash ? "clash" : ""}" style="left:${a}%;width:${b - a}%">${esc(probe.name)} (test)<small>${probe.start}–${probe.end}</small></div>`; }
    return `<div class="tl-row"><div class="vname">${esc(v.name)}<small>${nfmt(v.capacity)} seats · ${esc(v.availability)}</small></div><div class="track">${bars}${pb}</div></div>`;
  }).join("");
}

function drawCalendar() {
  const [y, m] = sched.month.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7)); // Monday start
  const byDate = {};
  DB.all("events").forEach(e => { if (e.status !== "Cancelled") (byDate[e.date] = byDate[e.date] || []).push(e); });
  let cells = "";
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const k = ymd(d), n = (byDate[k] || []).length;
    cells += `<button type="button" class="${d.getMonth() !== m - 1 ? "out" : ""} ${k === today() ? "today" : ""} ${k === sched.date ? "sel" : ""}" data-cal="${k}" aria-label="${fmtDate(k)}${n ? `, ${n} event${n > 1 ? "s" : ""}` : ""}">${d.getDate()}<span class="dots">${"<i></i>".repeat(Math.min(n, 3))}</span></button>`;
  }
  const dayEvents = (byDate[sched.date] || []).sort((a, b) => a.start.localeCompare(b.start));
  $("#cal").innerHTML = `<div class="cal-head"><button class="icon-btn" data-mon="-1" aria-label="Previous month">${icon("chevL")}</button><strong>${MONTHS_LONG[m - 1]} ${y}</strong><button class="icon-btn" data-mon="1" aria-label="Next month">${icon("chevR")}</button></div>
    <div class="cal">${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => `<span class="dow">${d}</span>`).join("")}${cells}</div>
    <div style="margin-top:14px;display:flex;flex-direction:column;gap:8px">${dayEvents.length ? dayEvents.map(e => `<button class="btn btn-ghost" style="justify-content:space-between" data-view="${e.id}"><span>${esc(e.name)}</span><span class="muted small">${fmtTime(e.start)} · ${esc(venueOf(e)?.name)}</span></button>`).join("") : `<p class="muted small">No events on ${fmtDate(sched.date)}.</p>`}</div>`;
  $$("[data-mon]", $("#cal")).forEach(b => b.onclick = () => { const d = new Date(y, m - 1 + Number(b.dataset.mon), 1); sched.month = ymd(d).slice(0, 7); drawCalendar(); });
  $$("[data-cal]", $("#cal")).forEach(b => b.onclick = () => { sched.date = b.dataset.cal; sched.month = sched.date.slice(0, 7); $("#tl-date").value = sched.date; drawTimeline(); drawCalendar(); });
}

/* =========================================================
   REPORTS
   ========================================================= */
let reportTab = "events";
PAGES.reports = () => {
  const t = today(), d = DB.data;
  const tabs = { events: "Event schedule", venues: "Venue utilisation", resources: "Resource availability", budget: "Budget summary" };
  const reports = {
    events: () => {
      const rows = [...d.events].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
      return { head: ["ID", "Event", "Type", "Date", "Time", "Venue", "Attendees", "Budget (₹)", "Resources", "Status"],
        rows: rows.map(e => [e.id, e.name, e.type, fmtDate(e.date), `${fmtTime(e.start)} – ${fmtTime(e.end)}`, venueOf(e)?.name || "—", e.attendees, e.budget, d.allocations.filter(a => a.eventId === e.id).reduce((s, a) => s + a.quantity, 0), e.status]), num: [6, 7, 8], money: [7] };
    },
    venues: () => ({ head: ["ID", "Venue", "Location", "Capacity", "Upcoming bookings", "Peak use", "Status"],
      rows: d.venues.map(v => { const evs = d.events.filter(e => e.venueId === v.id && Logic.isUpcoming(e, t)); const peak = evs.reduce((m, e) => Math.max(m, e.attendees), 0); return [v.id, v.name, v.location, v.capacity, evs.length, evs.length ? Math.round(peak / v.capacity * 100) + "%" : "—", v.availability]; }), num: [3, 4, 5] }),
    resources: () => ({ head: ["ID", "Resource", "Type", "Quantity", "Reserved", "Available", "Status"],
      rows: d.resources.map(r => { const s = resourceState(r); return [r.id, r.name, r.type, r.quantity, r.quantity - s.avail, s.avail, s.label]; }), num: [3, 4, 5] }),
    budget: () => ({ head: ["Event", "Status", "Budget (₹)", "Venue hire (₹)", "Remaining (₹)"],
      rows: d.events.map(e => { const v = venueOf(e); return [e.name, e.status, e.budget, v?.costPerDay || 0, e.budget - (v?.costPerDay || 0)]; }), num: [2, 3, 4], money: [2, 3, 4] })
  };
  const r = reports[reportTab]();
  const totalBudget = d.events.filter(e => e.status !== "Cancelled").reduce((s, e) => s + e.budget, 0);
  $("#view").innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Basic reports</div><h1>Reports</h1><p class="sub">${d.events.length} events · ${inr(totalBudget)} total planned budget</p></div>
    <button class="btn btn-ghost" id="copy-csv">${icon("copy")} Copy as CSV</button>
  </div>
  <section class="panel">
    <div class="panel-head"><div class="tabs" role="tablist">${Object.entries(tabs).map(([k, l]) => `<button role="tab" aria-selected="${k === reportTab}" class="${k === reportTab ? "on" : ""}" data-rtab="${k}">${l}</button>`).join("")}</div>
    <span class="muted small">Generated ${fmtDate(t)}</span></div>
    <div class="table-wrap"><table><thead><tr>${r.head.map((h, i) => `<th class="${r.num.includes(i) ? "num" : ""}">${h}</th>`).join("")}</tr></thead>
    <tbody>${r.rows.map(row => `<tr>${row.map((c, i) => `<td class="${r.num.includes(i) ? "num" : ""} ${i === 0 && reportTab !== "budget" ? "mono" : ""}">${(r.money || []).includes(i) ? (Number(c) < 0 ? `<span style="color:var(--bad)">${inr(c)}</span>` : inr(c)) : typeof c === "number" ? nfmt(c) : esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
  </section>`;
  $$("[data-rtab]").forEach(b => b.onclick = () => { reportTab = b.dataset.rtab; render(); });
  $("#copy-csv").onclick = () => {
    const csv = [r.head, ...r.rows].map(row => row.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    navigator.clipboard.writeText(csv).then(() => toast("Report copied as CSV"), () => toast("Copy was blocked by the browser. Select the table and copy it instead.", "bad"));
  };
};

/* =========================================================
   DATABASE (Day 2)
   ========================================================= */
let dbTab = "events";
PAGES.database = () => {
  const d = DB.data;
  const ER = [
    { t: "venues", cols: [["id", "TEXT", "pk"], ["name", "TEXT"], ["location", "TEXT"], ["capacity", "INT"], ["availability", "TEXT"], ["cost_per_day", "NUMERIC"]], rows: d.venues.length },
    { t: "events", cols: [["id", "TEXT", "pk"], ["name", "TEXT"], ["type", "TEXT"], ["event_date", "DATE"], ["start_time", "TIME"], ["end_time", "TIME"], ["venue_id", "TEXT", "fk"], ["expected_attendees", "INT"], ["budget", "NUMERIC"], ["status", "TEXT"]], rows: d.events.length },
    { t: "resources", cols: [["id", "TEXT", "pk"], ["name", "TEXT"], ["type", "TEXT"], ["quantity", "INT"], ["status", "TEXT"]], rows: d.resources.length },
    { t: "resource_allocations", cols: [["id", "TEXT", "pk"], ["event_id", "TEXT", "fk"], ["resource_id", "TEXT", "fk"], ["quantity", "INT"]], rows: d.allocations.length },
    { t: "registrations", m2: true, cols: [["id", "BIGINT", "pk"], ["ticket_id", "TEXT · unique"], ["event_id", "TEXT", "fk"], ["user_id", "UUID", "fk"], ["full_name", "TEXT"], ["email", "TEXT"], ["phone", "TEXT"], ["category", "TEXT"], ["status", "TEXT"], ["checked_in_at", "TIMESTAMPTZ"]], rows: d.registrations.length },
    { t: "vendors", m2: true, cols: [["id", "TEXT", "pk"], ["company_name", "TEXT"], ["contact_person", "TEXT"], ["email", "TEXT · unique"], ["services", "TEXT[]"], ["status", "TEXT"], ["contract_id", "TEXT"], ["contract_start / end", "DATE"], ["payment_terms", "TEXT"], ["contract_value", "NUMERIC"]], rows: d.vendors.length },
    { t: "vendor_assignments", m2: true, cols: [["id", "BIGINT", "pk"], ["vendor_id", "TEXT", "fk"], ["event_id", "TEXT", "fk"], ["service", "TEXT"], ["agreed_cost", "NUMERIC"], ["payment_status", "TEXT"]], rows: d.assignments.length },
    { t: "notifications", m2: true, cols: [["id", "BIGINT", "pk"], ["to_email", "TEXT"], ["title", "TEXT"], ["body", "TEXT"], ["kind", "TEXT"], ["is_read", "BOOLEAN"]], rows: d.notifications.length },
    { t: "profiles", m2: true, cols: [["id", "UUID", "pk"], ["full_name", "TEXT"], ["email", "TEXT · unique"], ["role", "TEXT"]], rows: "—" }
  ];
  const rows = d[dbTab] || [];
  const cols = rows.length ? Object.keys(rows[0]) : [];
  $("#view").innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Day 2 · <b>Database design</b></div><h1>Database</h1><p class="sub">${Store.mode === "supabase" ? "PostgreSQL on Supabase" : "Demo mode (this browser)"} · tables linked by primary and foreign keys, protected by Row Level Security. Rows below are what your account can see.</p></div>
    ${isAdmin() && Store.mode === "local" ? `<button class="btn btn-ghost" data-act="reset-db">${icon("refresh")} Reset demo data</button>` : ""}
  </div>
  <section class="panel">
    <div class="panel-head"><h2>Entity relationship diagram</h2><span class="muted small"><span class="pill warn" style="padding:1px 8px">PK</span> primary key · <span class="pill info" style="padding:1px 8px">FK</span> foreign key</span></div>
    <div class="panel-body" style="display:flex;flex-direction:column;gap:18px">
      <div class="er">${ER.map(tb => `<div class="er-table ${tb.m2 ? "m2" : ""}"><h3>${tb.t}<small>${tb.rows} rows${tb.m2 ? " · M2" : ""}</small></h3><ul>${tb.cols.map(([n, ty, k]) => `<li><span>${n} ${k ? `<span class="k ${k}">${k.toUpperCase()}</span>` : ""}</span><span class="ty">${ty}</span></li>`).join("")}</ul></div>`).join("")}</div>
      <div class="rel-list">
        <div><code>venues 1 ── * events</code> one venue hosts many events (<code>events.venue_id</code>)</div>
        <div><code>events * ── * resources</code> through <code>resource_allocations</code> (event_id, resource_id, quantity)</div>
        <div><code>events 1 ── * registrations</code> each registration is one QR ticket (<code>ticket_id</code> EVT1001…); one active ticket per email/phone per event</div>
        <div><code>events * ── * vendors</code> through <code>vendor_assignments</code> (service, agreed cost, payment status)</div>
        <div><code>profiles</code> one per account, with its role (admin, organizer, attendee, vendor); <code>notifications</code> go to an email address</div>
      </div>
    </div>
  </section>
  <section class="panel">
    <div class="panel-head"><div class="tabs">${["events", "venues", "resources", "allocations", "registrations", "vendors", "assignments"].map(k => `<button class="${k === dbTab ? "on" : ""}" data-dbtab="${k}">${k}</button>`).join("")}</div><span class="muted small">${rows.length} rows</span></div>
    <div class="table-wrap"><table class="mono"><thead><tr>${cols.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${cols.map(c => `<td style="white-space:nowrap;max-width:280px;overflow:hidden;text-overflow:ellipsis">${esc(r[c])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
  </section>
  <section class="panel">
    <div class="panel-head"><h2>SQL schema</h2><button class="btn btn-ghost btn-sm" id="copy-sql">${icon("copy")} Copy SQL</button></div>
    <div class="panel-body"><pre class="code">${esc(SCHEMA_SQL)}</pre></div>
  </section>`;
  $$("[data-dbtab]").forEach(b => b.onclick = () => { dbTab = b.dataset.dbtab; render(); });
  $("#copy-sql").onclick = () => navigator.clipboard.writeText(SCHEMA_SQL).then(() => toast("SQL copied"), () => toast("Copy was blocked by the browser. Select the text and copy it instead.", "bad"));
};

/* =========================================================
   TEST CASES (Testing & documentation)
   Every scenario from the brief, run against a fresh copy of the demo data.
   ========================================================= */
function runTests() {
  const T = "2026-10-14"; // fixed "today" so the scenarios behave the same on any date
  const fresh = () => JSON.parse(JSON.stringify(seedData()));
  const results = [];
  const test = (id, day, name, fn) => { try { const r = fn(); results.push({ id, day, name, ...r }); } catch (e) { results.push({ id, day, name, pass: false, out: "Error: " + e.message }); } };

  test("TC01", "Day 1", "Create, read, update and delete an event", () => {
    const d = fresh(); const n = d.events.length;
    d.events.push({ id: "E006", name: "Hackathon", type: "Hackathon", date: "2026-11-25", start: "09:00", end: "18:00", venueId: "V005", attendees: 100, budget: 25000, status: "Planned" });
    const read = d.events.find(e => e.id === "E006");
    read.budget = 30000;
    const updated = d.events.find(e => e.id === "E006").budget === 30000;
    d.events = d.events.filter(e => e.id !== "E006");
    return { pass: !!read && updated && d.events.length === n, out: `created E006 → read OK → budget updated to ₹30,000 → deleted; ${d.events.length} events remain` };
  });
  test("TC02", "Day 2", "500 attendees in Seminar Hall A (capacity 200) is rejected", () => {
    const d = fresh(); const r = Logic.checkCapacity(d.venues.find(v => v.id === "V002"), 500);
    return { pass: !r.ok && r.msg === "Selected venue does not have sufficient capacity.", out: "❌ " + r.msg };
  });
  test("TC03", "Day 2", "500 attendees in Main Auditorium (capacity 1500) is accepted", () => {
    const d = fresh(); const r = Logic.checkCapacity(d.venues.find(v => v.id === "V001"), 500);
    return { pass: r.ok, out: "✅ " + r.detail };
  });
  test("TC04", "Day 3", "Allocate 5 Projectors to TechFest: 10 available → 5", () => {
    const d = fresh(); const before = Logic.availableQuantity(d, "R001", T);
    const chk = Logic.checkAllocation(d, "R001", 5, d.events[0], T);
    d.allocations.push({ id: "A100", eventId: "E001", resourceId: "R001", quantity: 5 });
    const after = Logic.availableQuantity(d, "R001", T);
    return { pass: chk.ok && before === 10 && after === 5, out: `Before: ${before} available → After: ${after} available` };
  });
  test("TC05", "Day 3", "Allocate the full TechFest kit (Projector 5, Mic 10, Security 20, Bus 2)", () => {
    const d = fresh(); const kit = { R001: 5, R002: 10, R003: 20, R004: 2 }; const ev = d.events[0];
    const ok = Object.entries(kit).every(([id, q]) => { const c = Logic.checkAllocation(d, id, q, ev, T); if (c.ok) d.allocations.push({ id: "X" + id, eventId: ev.id, resourceId: id, quantity: q }); return c.ok; });
    const left = Object.keys(kit).map(id => `${d.resources.find(r => r.id === id).name} ${Logic.availableQuantity(d, id, T)}`).join(", ");
    return { pass: ok && Logic.availableQuantity(d, "R002", T) === 5, out: "Remaining: " + left };
  });
  test("TC06", "Day 3", "Requesting 6 Buses when 5 exist is rejected", () => {
    const d = fresh(); const r = Logic.checkAllocation(d, "R004", 6, d.events[0], T);
    return { pass: !r.ok, out: "❌ " + r.msg + " " + (r.detail || "") };
  });
  test("TC07", "Day 4", "AI Conference, Main Auditorium, 15-Nov 12 PM–3 PM clashes with TechFest", () => {
    const d = fresh(); const r = Logic.checkVenue(d, { id: null, venueId: "V001", date: "2026-11-15", start: "12:00", end: "15:00" });
    return { pass: !r.ok && r.msg === "Venue Conflict: Main Auditorium is already booked during this time.", out: "❌ " + r.msg };
  });
  test("TC08", "Day 4", "AI Conference, Main Auditorium, 16-Nov 10 AM–1 PM is free", () => {
    const d = fresh(); const r = Logic.checkVenue(d, { id: null, venueId: "V001", date: "2026-11-16", start: "10:00", end: "13:00" });
    return { pass: r.ok, out: "✅ " + r.msg };
  });
  test("TC09", "Day 4", "Back-to-back booking (1 PM–3 PM right after TechFest) is allowed", () => {
    const d = fresh(); const r = Logic.checkVenue(d, { id: null, venueId: "V001", date: "2026-11-15", start: "13:00", end: "15:00" });
    return { pass: r.ok, out: (r.ok ? "✅ " : "❌ ") + r.msg };
  });
  test("TC10", "Day 4", "Projector 1 for TechFest 10–1, then Workshop 11–12 asks for it", () => {
    const d = fresh();
    d.resources.push({ id: "R099", name: "Projector 1", type: "Equipment", quantity: 1, status: "Available" });
    d.allocations.push({ id: "A099", eventId: "E001", resourceId: "R099", quantity: 1 });
    const workshop = { id: "E099", name: "Workshop", date: "2026-11-15", start: "11:00", end: "12:00" };
    const r = Logic.checkAllocation(d, "R099", 1, workshop, T);
    return { pass: !r.ok && r.kind === "conflict" && r.msg === "Projector 1 already allocated during this period.", out: "❌ " + r.msg };
  });
  test("TC11", "Day 4", "End time before start time is rejected", () => {
    const r = Logic.checkTimes({ date: "2026-11-20", start: "15:00", end: "11:00" }, T, true);
    return { pass: !r.ok, out: "❌ " + r.msg };
  });
  test("TC12", "Day 2", "A venue marked Booked (Convention Hall) cannot be reserved", () => {
    const d = fresh(); const r = Logic.checkVenue(d, { id: null, venueId: "V003", date: "2026-11-30", start: "10:00", end: "12:00" });
    return { pass: !r.ok, out: "❌ " + r.msg };
  });
  test("TC13", "Day 3", "Completed events release their resources", () => {
    const d = fresh(); d.allocations.push({ id: "A098", eventId: "E005", resourceId: "R004", quantity: 3 });
    const a = Logic.availableQuantity(d, "R004", T);
    return { pass: a === 5, out: `Research Symposium (completed) holds 3 Buses; available still ${a} of 5` };
  });
  return results;
}

PAGES.tests = () => {
  const res = runTests();
  const passed = res.filter(r => r.pass).length;
  $("#view").innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Testing &amp; documentation</div><h1>Test cases</h1><p class="sub">Every scenario from the brief, run against a fresh copy of the demo data. Your own data is not touched.</p></div>
    <button class="btn btn-primary" data-act="rerun">${icon("play")} Run again</button>
  </div>
  <section class="panel">
    <div class="panel-body test-summary">
      <div><div class="big" style="color:${passed === res.length ? "var(--ok)" : "var(--bad)"}">${passed} / ${res.length}</div><div class="muted small">tests passed</div></div>
      <div class="meter" style="flex:1;min-width:160px"><span style="width:${passed / res.length * 100}%;background:var(--ok)"></span></div>
    </div>
  </section>
  <section class="panel"><ul class="test-list">${res.map(r => `<li>
    <span class="tid">${r.id}<br>${r.day}</span>
    <div><div class="cell-title">${esc(r.name)}</div><div class="out">${esc(r.out)}</div></div>
    <span class="pill ${r.pass ? "ok" : "bad"}">${r.pass ? "Pass" : "Fail"}</span></li>`).join("")}</ul></section>`;
};

/* =========================================================
   USERS & ACCESS (admin only)
   ========================================================= */
const ROLE_OPTIONS = [["admin", "Admin"], ["organizer", "Organizer"], ["attendee", "Attendee"], ["vendor", "Vendor"]];
const INVITE_ROLES = [["organizer", "Organizer"], ["attendee", "Attendee"], ["vendor", "Vendor"]];

PAGES.users = () => {
  if (!isAdmin()) { go(homeRoute()); return; }
  $("#view").innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Admin</div><h1>Users &amp; access</h1><p class="sub">Everyone with an Event X account. Change a role or remove access.</p></div>
  </div>
  <section class="panel">
    <div class="panel-head"><h2>Accounts</h2><span class="muted small" id="u-count">Loading…</span></div>
    <div class="table-wrap" id="u-table"><div class="empty">Loading accounts…</div></div>
  </section>
  <div class="grid-2e">
    <section class="panel">
      <div class="panel-head"><h2>Give a role before sign-up</h2></div>
      <form class="panel-body" id="inv-form" style="display:flex;flex-direction:column;gap:14px" novalidate>
        <div class="field"><label for="inv-email">Email</label><input class="input" id="inv-email" type="email" placeholder="friend@gmail.com"></div>
        <div class="field"><label for="inv-role">Role</label><select class="input" id="inv-role">${INVITE_ROLES.map(([v, l]) => `<option value="${v}" ${v === "organizer" ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        <button class="btn btn-primary" type="submit">${icon("plus")} Give access</button>
        <p class="small muted">If they already have an account, their role changes straight away. If not, they get this role when they sign up with this email. To make someone an admin, let them sign up first, then change their role in the table.</p>
        <div id="inv-out"></div>
      </form>
    </section>
    <section class="panel">
      <div class="panel-head"><h2>Waiting to sign up</h2></div>
      <div id="inv-list"><div class="empty">Loading…</div></div>
    </section>
  </div>`;

  const roleSel = u => {
    if (u.owner || u.uid === session.uid) return `<span class="pill warn">${ROLE_LABEL[u.role] || u.role}${u.owner ? " · owner" : " · you"}</span>`;
    if (u.role === "blocked") return `<span class="pill bad">No access</span>`;
    return `<select class="input input-sm" data-setrole="${u.uid}" data-email="${esc(u.email)}" aria-label="Role for ${esc(u.email)}">${ROLE_OPTIONS.map(([v, l]) => `<option value="${v}" ${u.role === v ? "selected" : ""}>${l}</option>`).join("")}</select>`;
  };
  const draw = async () => {
    let list, invites;
    try { [list, invites] = await Promise.all([Store.listUsers(), Store.listInvites()]); }
    catch (e) { $("#u-table").innerHTML = `<div class="panel-body">${alertBox("bad", "Couldn't load accounts.", e.message)}</div>`; $("#u-count").textContent = ""; return; }
    if (route !== "users") return;
    list.sort((a, b) => (a.owner ? -1 : b.owner ? 1 : 0) || String(a.name).localeCompare(String(b.name)));
    const counts = list.reduce((m, u) => (m[u.role] = (m[u.role] || 0) + 1, m), {});
    $("#u-count").textContent = `${list.length} accounts · ${counts.admin || 0} admin · ${counts.organizer || 0} organizer · ${counts.attendee || 0} attendee · ${counts.vendor || 0} vendor${counts.blocked ? ` · ${counts.blocked} no access` : ""}`;
    $("#u-table").innerHTML = list.length ? `<table>
      <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th class="num">Access</th></tr></thead>
      <tbody>${list.map(u => `<tr>
        <td class="cell-title">${esc(u.name)}</td><td>${esc(u.email)}</td><td>${roleSel(u)}</td>
        <td class="small muted" style="white-space:nowrap">${u.createdAt ? fmtDate(ymd(new Date(u.createdAt))) : "—"}</td>
        <td><div class="actions">${u.owner || u.uid === session.uid ? "" : u.role === "blocked"
          ? `<button class="btn btn-ghost btn-sm" data-restore="${u.uid}" data-email="${esc(u.email)}">Restore</button>`
          : `<button class="btn btn-ghost btn-sm danger-text" data-block="${u.uid}" data-email="${esc(u.email)}" data-name="${esc(u.name)}">Remove access</button>`}</div></td></tr>`).join("")}</tbody></table>`
      : `<div class="empty">No accounts yet.</div>`;
    $("#inv-list").innerHTML = invites.length ? `<div class="table-wrap"><table><thead><tr><th>Email</th><th>Role</th><th class="num">Cancel</th></tr></thead><tbody>
      ${invites.map(i => `<tr><td>${esc(i.email)}</td><td>${esc(ROLE_LABEL[i.role] || i.role)}</td><td><div class="actions"><button class="icon-btn danger" data-uninvite="${esc(i.email)}" aria-label="Cancel access for ${esc(i.email)}">${icon("x")}</button></div></td></tr>`).join("")}
      </tbody></table></div>` : `<div class="empty">Nobody is waiting. Roles you give before sign-up appear here.</div>`;

    $$("[data-setrole]").forEach(sel => sel.onchange = async () => {
      sel.disabled = true;
      try { await Store.setRole(sel.dataset.setrole, sel.value); toast(`${esc(sel.dataset.email)} is now ${ROLE_LABEL[sel.value]}`); }
      catch (e) { toast(esc(e.message), "bad"); }
      draw();
    });
    $$("[data-block]").forEach(b => b.onclick = () => confirmBox("Remove access?", `<strong>${esc(b.dataset.name)}</strong> (${esc(b.dataset.email)}) will no longer be able to use Event X. You can restore access later.`, async () => {
      try { await Store.setRole(b.dataset.block, "blocked"); toast(`Removed access for ${esc(b.dataset.email)}`); } catch (e) { toast(esc(e.message), "bad"); }
      draw();
    }, "Remove access"));
    $$("[data-restore]").forEach(b => b.onclick = async () => {
      try { await Store.setRole(b.dataset.restore, "attendee"); toast(`Restored ${esc(b.dataset.email)} as Attendee`); } catch (e) { toast(esc(e.message), "bad"); }
      draw();
    });
    $$("[data-uninvite]").forEach(b => b.onclick = async () => {
      try { await Store.removeInvite(b.dataset.uninvite); toast("Access cancelled"); } catch (e) { toast(esc(e.message), "bad"); }
      draw();
    });
  };
  $("#inv-form").addEventListener("submit", async e => {
    e.preventDefault();
    const email = $("#inv-email").value.trim().toLowerCase(), role = $("#inv-role").value;
    if (!EMAIL_RE.test(email)) { $("#inv-out").innerHTML = alertBox("bad", "Enter a valid email address."); return; }
    try {
      const existing = (await Store.listUsers()).find(u => String(u.email).toLowerCase() === email);
      if (existing && (existing.owner || existing.uid === session.uid)) { $("#inv-out").innerHTML = alertBox("info", "That's the admin account."); return; }
      if (existing) { await Store.setRole(existing.uid, role); $("#inv-out").innerHTML = alertBox("ok", `${email} is now ${ROLE_LABEL[role]}.`); }
      else { await Store.invite(email, role); $("#inv-out").innerHTML = alertBox("ok", `${email} will be ${ROLE_LABEL[role]} when they sign up.`); }
      $("#inv-email").value = "";
    } catch (ex) { $("#inv-out").innerHTML = alertBox("bad", ex.message); }
    draw();
  });
  draw();
};

document.addEventListener("click", e => {
  const g = e.target.closest("[data-goto-reg],[data-goto-att]"); if (!g) return;
  closeModal();
  if (g.dataset.gotoReg) { regFilter.eventId = g.dataset.gotoReg; go("registrations"); }
  else { att.eventId = g.dataset.gotoAtt; go("attendance"); }
});

/* ---------- global click handling ---------- */
document.addEventListener("click", e => {
  const el = e.target.closest("[data-act],[data-view],[data-edit-event],[data-del-event],[data-edit-venue],[data-del-venue],[data-edit-res],[data-del-res],[data-release],[data-wstep],[data-route-btn]");
  if (!el || el.disabled) return;
  const ds = el.dataset;
  if (ds.view) { viewEvent(ds.view); return; }
  if (ds.editEvent) { closeModal(); startWizard(ds.editEvent); return; }
  if (ds.delEvent) { closeModal(); deleteEvent(ds.delEvent); return; }
  if (ds.editVenue) { venueForm(ds.editVenue); return; }
  if (ds.delVenue) { deleteVenue(ds.delVenue); return; }
  if (ds.editRes) { resourceForm(ds.editRes); return; }
  if (ds.delRes) { deleteResource(ds.delRes); return; }
  if (ds.routeBtn) { go(ds.routeBtn); return; }
  if (ds.wstep) { const s = Number(ds.wstep); if (W && s < W.step) { W.step = s; PAGES.create(); } return; }
  if (ds.release) {
    const a = DB.find("allocations", ds.release), r = DB.find("resources", a.resourceId), ev = DB.find("events", a.eventId);
    confirmBox("Release allocation?", `${a.quantity} ${esc(r.name)} will go back to the pool and ${esc(ev.name)} will no longer have them.`, () => {
      Store.remove("allocations", a.id).then(() => { Store.log("resource", `${a.quantity} ${r.name} released from ${ev.name}`); toast(`Released ${a.quantity} ${esc(r.name)}`); }, err => toast(esc(err.message), "bad")).then(render);
    }, "Release");
    return;
  }
  switch (ds.act) {
    case "close-modal": closeModal(); break;
    case "new-event": startWizard(null); break;
    case "cancel-wizard": W = null; go("events"); break;
    case "add-venue": venueForm(null); break;
    case "add-resource": resourceForm(null); break;
    case "menu": $("#sidebar").classList.toggle("open"); break;
    case "rerun": PAGES.tests(); toast("Tests run again"); break;
    case "logout": W = null; loginTab = "signin"; location.hash = ""; if (typeof stopScanner === "function") stopScanner(); Store.signOut(); break;
    case "password": changePasswordModal(); break;
    case "theme": {
      const cur = document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      const next = cur === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("eventx.theme", next); } catch (err) { }
      break;
    }
    case "reset-db":
      if (Store.mode !== "local") return;
      confirmBox("Reset demo data?", "All events, venues, resources, tickets and vendors in this browser go back to the original sample data.", () => { DB.reset(); W = null; toast("Demo data restored"); render(); }, "Reset");
      break;
  }
});
document.addEventListener("keydown", e => { if (e.key === "Escape") { closeModal(); $("#sidebar")?.classList.remove("open"); } });
window.addEventListener("hashchange", () => { if (session && session.status === "ok" && dataReady) render(); });

/* ---------- start ---------- */
function changePasswordModal() {
  openModal({
    title: "Change password",
    body: `<form id="pw-form" class="auth-form" novalidate>
      <div class="field"><label for="pw-new">New password</label><input class="input" id="pw-new" type="password" autocomplete="new-password" placeholder="At least 6 characters"></div>
      <div class="field"><label for="pw-again">Type it again</label><input class="input" id="pw-again" type="password" autocomplete="new-password"></div>
      <div id="pw-err"></div></form>`,
    foot: `<button class="btn btn-ghost" data-act="close-modal">Cancel</button><button class="btn btn-primary" id="pw-save">Change password</button>`
  });
  $("#pw-save").onclick = async () => {
    const a = $("#pw-new").value, b = $("#pw-again").value;
    if (a.length < 6) { $("#pw-err").innerHTML = alertBox("bad", "Use at least 6 characters."); return; }
    if (a !== b) { $("#pw-err").innerHTML = alertBox("bad", "The two passwords don't match."); return; }
    try { await Store.changePassword(a); closeModal(); toast("Password changed"); }
    catch (e) { $("#pw-err").innerHTML = alertBox("bad", e.message); }
  };
}

