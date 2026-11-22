/* =========================================================
   Event X — connection to the database and accounts
   ---------------------------------------------------------
   • Supabase mode (js/config.js filled in): Supabase Auth signs people in,
     the PostgreSQL tables hold the data, Row Level Security decides who
     sees what, and Realtime pushes changes to every open screen.
   • Local demo mode: the same functions, saved in this browser only.
   Every page calls Store.* so it doesn't need to know which mode is on.
   ========================================================= */

const ROLE_LABEL = { admin: "Admin", organizer: "Organizer", attendee: "Attendee", vendor: "Vendor", blocked: "Blocked" };
const SIGNUP_ROLES = ["organizer", "attendee", "vendor"];

const Store = (() => {
  const cfg = window.EVENTX_CONFIG || {};
  const owner = String(cfg.ownerEmail || "").toLowerCase();
  const useSupabase = !!(window.supabase && cfg.supabaseUrl && cfg.supabaseKey);
  let onSessionCb = () => { }, onRemoteCb = () => { };
  let current = null;   // current session

  /* ---------- JavaScript field ↔ database column ---------- */
  const MAP = {
    venues: { sql: "venues", cols: { id: "id", name: "name", location: "location", capacity: "capacity", availability: "availability", costPerDay: "cost_per_day" }, num: ["capacity", "costPerDay"], order: "id" },
    events: { sql: "events", cols: { id: "id", name: "name", type: "type", date: "event_date", start: "start_time", end: "end_time", venueId: "venue_id", attendees: "expected_attendees", budget: "budget", status: "status", description: "description" }, num: ["attendees", "budget"], time: ["start", "end"], order: "event_date" },
    resources: { sql: "resources", cols: { id: "id", name: "name", type: "type", quantity: "quantity", status: "status" }, num: ["quantity"], order: "id" },
    allocations: { sql: "resource_allocations", cols: { id: "id", eventId: "event_id", resourceId: "resource_id", quantity: "quantity" }, num: ["quantity"], order: "id" },
    registrations: { sql: "registrations", cols: { id: "id", ticketId: "ticket_id", eventId: "event_id", userId: "user_id", name: "full_name", email: "email", phone: "phone", category: "category", status: "status", registeredAt: "registered_at", registeredBy: "registered_by", cancelledAt: "cancelled_at", checkedInAt: "checked_in_at", checkedInBy: "checked_in_by" }, readonly: ["id", "ticketId", "registeredAt"], order: "id" },
    vendors: { sql: "vendors", cols: { id: "id", company: "company_name", contact: "contact_person", email: "email", phone: "phone", address: "address", services: "services", documentUrl: "document_url", status: "status", userId: "user_id", contractId: "contract_id", contractStart: "contract_start", contractEnd: "contract_end", paymentTerms: "payment_terms", contractValue: "contract_value", autoRenew: "auto_renew", contractStatus: "contract_status", createdAt: "created_at" }, num: ["contractValue"], readonly: ["contractId", "createdAt"], order: "id" },
    assignments: { sql: "vendor_assignments", cols: { id: "id", vendorId: "vendor_id", eventId: "event_id", service: "service", cost: "agreed_cost", paymentStatus: "payment_status", notes: "notes", createdAt: "created_at" }, num: ["cost"], readonly: ["id", "createdAt"], order: "id" },
    notifications: { sql: "notifications", cols: { id: "id", toEmail: "to_email", title: "title", body: "body", kind: "kind", read: "is_read", createdAt: "created_at", createdBy: "created_by" }, readonly: ["id", "createdAt"], order: "created_at", desc: true, limit: 200 },
    activity: { sql: "activity", cols: { id: "id", at: "at", kind: "kind", text: "text" }, readonly: ["id"], order: "at", desc: true, limit: 30 }
  };
  const SQL_TO_TABLE = Object.fromEntries(Object.entries(MAP).map(([t, m]) => [m.sql, t]));

  function fromRow(t, row) {
    const m = MAP[t], o = {};
    for (const [js, col] of Object.entries(m.cols)) o[js] = row[col] === undefined ? null : row[col];
    (m.num || []).forEach(k => { if (o[k] !== null) o[k] = Number(o[k]); });
    (m.time || []).forEach(k => { if (o[k]) o[k] = String(o[k]).slice(0, 5); });
    return o;
  }
  function toRow(t, obj, insert) {
    const m = MAP[t], row = {};
    for (const [js, col] of Object.entries(m.cols)) {
      if (obj[js] === undefined) continue;
      if ((m.readonly || []).includes(js)) continue;
      if (insert && js === "id" && (obj.id === null || obj.id === undefined)) continue;
      row[col] = obj[js] === "" && (js.startsWith("contract") && js !== "contractValue") ? null : obj[js];
    }
    if (insert) delete row.id;   // the database creates IDs (V006, EVT1013, VND006…)
    return row;
  }

  /* ---------- friendly error messages ---------- */
  function friendly(err) {
    if (!err) return new Error("Something went wrong. Try again.");
    const msg = String(err.message || err.error_description || err);
    const code = err.code || "";
    const uniques = {
      registrations_one_email: "This email is already registered for this event.",
      registrations_one_phone: "This phone number is already registered for this event.",
      vendor_assignments_vendor_id_event_id_key: "This vendor is already assigned to this event.",
      vendors_email_key: "A vendor with this email already exists.",
      events_name_key: "An event with this name already exists.",
      venues_name_key: "A venue with this name already exists.",
      resources_name_key: "A resource with this name already exists.",
      resource_allocations_event_id_resource_id_key: "This resource is already allocated to this event."
    };
    if (code === "23505") { const k = Object.keys(uniques).find(k => msg.includes(k)); return new Error(k ? uniques[k] : "That record already exists."); }
    if (code === "42501" || /row-level security|permission denied/i.test(msg)) return new Error("You don't have permission to do that.");
    if (code === "23514") {
      if (/phone/.test(msg)) return new Error("Enter a 10-digit mobile number starting with 6, 7, 8 or 9.");
      if (/email/.test(msg)) return new Error("Enter a valid email address.");
      return new Error("Some details aren't valid. Check the form and try again.");
    }
    if (code === "23503") return new Error("This record is still used elsewhere, so it can't be removed.");
    if (/Invalid login credentials/i.test(msg)) return new Error("Email or password is incorrect.");
    if (/already registered|already been registered/i.test(msg)) return new Error("An account with this email already exists. Sign in instead.");
    if (/Password should be at least/i.test(msg)) return new Error("Use a password with at least 6 characters.");
    if (/Email not confirmed/i.test(msg)) return new Error("This account's email isn't confirmed yet. Ask the admin to switch off email confirmation in Supabase (see GO-LIVE.md), or confirm it from your inbox.");
    if (/email_address_not_authorized|not authorized/i.test(msg)) return new Error("Sign-up emails can't be sent yet. The admin needs to switch off \"Confirm email\" in Supabase (see GO-LIVE.md).");
    if (/rate limit/i.test(msg)) return new Error("Too many attempts. Wait a minute and try again.");
    if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) return new Error("Can't reach the Event X server. Check your internet connection and try again.");
    return new Error(msg);
  }

  /* ======================= SUPABASE MODE ======================= */
  function supabaseMode() {
    const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true } });
    let channel = null, reloadTimers = {};

    async function resolve(user) {
      if (!user) { current = null; stopRealtime(); onSessionCb(null); return; }
      const email = (user.email || "").toLowerCase();
      let p = null;
      for (let i = 0; i < 3 && !p; i++) {   // the profile is created by a database trigger right after sign-up
        const { data } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
        p = data; if (!p) await new Promise(r => setTimeout(r, 400));
      }
      if (!p) { current = { uid: user.id, email, name: email, role: "Attendee", status: "error", error: "Your profile couldn't be loaded. Try signing in again." }; onSessionCb(current); return; }
      current = {
        uid: user.id, email, name: p.full_name || email, roleKey: p.role, role: ROLE_LABEL[p.role] || "Attendee",
        status: p.role === "blocked" ? "blocked" : "ok", isOwner: email === owner
      };
      onSessionCb(current);
    }

    function startRealtime() {
      stopRealtime();
      channel = sb.channel("eventx-live").on("postgres_changes", { event: "*", schema: "public" }, payload => {
        const t = SQL_TO_TABLE[payload.table];
        if (payload.table === "profiles" && current && payload.new && payload.new.id === current.uid && payload.new.role !== current.roleKey) {
          sb.auth.getUser().then(({ data }) => resolve(data.user));   // my role changed: reload the portal
          return;
        }
        if (!t) return;
        clearTimeout(reloadTimers[t]);
        reloadTimers[t] = setTimeout(async () => { await loadTable(t); onRemoteCb(t); }, 300);
      }).subscribe();
    }
    function stopRealtime() { if (channel) { sb.removeChannel(channel); channel = null; } }

    async function loadTable(t) {
      const m = MAP[t];
      let q = sb.from(m.sql).select("*").order(m.order, { ascending: !m.desc });
      if (m.limit) q = q.limit(m.limit);
      const { data, error } = await q;
      if (error) throw friendly(error);
      DB.data[t] = data.map(r => fromRow(t, r));
    }

    return {
      mode: "supabase",
      init(cb) {
        onSessionCb = cb;
        // don't call the database inside this callback directly (Supabase advice) — hand off first
        sb.auth.onAuthStateChange((evt, s) => {
          if (evt === "TOKEN_REFRESHED" || evt === "USER_UPDATED") return;
          setTimeout(() => resolve(s ? s.user : null), 0);
        });
      },
      async loadAll() { await Promise.all(Object.keys(MAP).map(loadTable)); startRealtime(); },
      onRemote(cb) { onRemoteCb = cb; },

      async signIn(email, pass) {
        const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password: pass });
        if (error) throw friendly(error);
      },
      async signUp({ name, email, pass, role }) {
        if (!SIGNUP_ROLES.includes(role)) role = "attendee";
        const { data, error } = await sb.auth.signUp({ email: email.trim(), password: pass, options: { data: { full_name: name, role } } });
        if (error) throw friendly(error);
        if (!data.session) return { needsConfirm: true };   // "Confirm email" is switched on in Supabase
        return { ok: true };
      },
      async signOut() { stopRealtime(); await sb.auth.signOut(); },
      async changePassword(p) { const { error } = await sb.auth.updateUser({ password: p }); if (error) throw friendly(error); },
      async claimAdmin(code) {
        const { data, error } = await sb.rpc("claim_admin", { p_code: code });
        if (error) throw friendly(error);
        if (data) { const u = (await sb.auth.getUser()).data.user; await resolve(u); }
        return !!data;
      },

      async insert(t, obj) {
        const { data, error } = await sb.from(MAP[t].sql).insert(toRow(t, obj, true)).select().single();
        if (error) throw friendly(error);
        const row = fromRow(t, data);
        if (!DB.find(t, row.id)) DB.data[t].push(row);
        return row;
      },
      async insertMany(t, list) {
        if (!list.length) return [];
        const { data, error } = await sb.from(MAP[t].sql).insert(list.map(o => toRow(t, o, true))).select();
        if (error) throw friendly(error);
        const rows = data.map(r => fromRow(t, r));
        rows.forEach(r => { if (!DB.find(t, r.id)) DB.data[t].push(r); });
        return rows;
      },
      async update(t, id, changes) {
        const { data, error } = await sb.from(MAP[t].sql).update(toRow(t, changes, false)).eq("id", id).select();
        if (error) throw friendly(error);
        if (!data.length) throw new Error("You don't have permission to change this.");
        const row = fromRow(t, data[0]);
        const i = DB.data[t].findIndex(r => String(r.id) === String(id));
        if (i >= 0) DB.data[t][i] = row; else DB.data[t].push(row);
        return row;
      },
      async remove(t, id) {
        const { data, error } = await sb.from(MAP[t].sql).delete().eq("id", id).select();
        if (error) throw friendly(error);
        if (!data.length) throw new Error("You don't have permission to remove this.");
        DB.data[t] = DB.data[t].filter(r => String(r.id) !== String(id));
        if (t === "events") ["allocations", "registrations", "assignments"].forEach(c => DB.data[c] = DB.data[c].filter(r => r.eventId !== id));
        if (t === "vendors") DB.data.assignments = DB.data.assignments.filter(r => r.vendorId !== id);
      },
      async checkIn(text, eventId, mark) {
        const ticket = Logic.extractTicketId(text) || String(text || "").trim();
        const { data, error } = await sb.rpc("check_in", { p_ticket: ticket, p_event: eventId || null, p_mark: !!mark });
        if (error) throw friendly(error);
        const r = {
          result: data.result, ticketId: data.ticket_id, name: data.full_name, email: data.email, category: data.category,
          eventId: data.event_id, eventName: data.event_name, eventDate: data.event_date, start: data.start_time ? String(data.start_time).slice(0, 5) : null,
          venue: data.venue, status: data.status, checkedInAt: data.checked_in_at, checkedInBy: data.checked_in_by, registrationId: data.registration_id
        };
        if (r.result === "checked_in") { const reg = DB.find("registrations", r.registrationId); if (reg) { reg.checkedInAt = r.checkedInAt; reg.checkedInBy = r.checkedInBy; } }
        return r;
      },

      async listUsers() {
        const { data, error } = await sb.from("profiles").select("*").order("created_at");
        if (error) throw friendly(error);
        return data.map(u => ({ uid: u.id, name: u.full_name, email: u.email, role: u.role, createdAt: u.created_at, owner: u.email === owner }));
      },
      async setRole(uid, role) {
        const { data, error } = await sb.from("profiles").update({ role }).eq("id", uid).select();
        if (error) throw friendly(error);
        if (!data.length) throw new Error("You don't have permission to change roles.");
      },
      async listInvites() {
        const { data, error } = await sb.from("invites").select("*").order("created_at");
        if (error) throw friendly(error);
        return data;
      },
      async invite(email, role) {
        const { error } = await sb.from("invites").upsert({ email: email.toLowerCase(), role });
        if (error) throw friendly(error);
      },
      async removeInvite(email) {
        const { error } = await sb.from("invites").delete().eq("email", email.toLowerCase());
        if (error) throw friendly(error);
      }
    };
  }

  /* ======================= LOCAL DEMO MODE ======================= */
  function localMode() {
    const K_ACC = "eventx.accounts.v2", K_INV = "eventx.invites.v2", K_CUR = "eventx.current.v2";
    const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
    const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
    async function hash(text) {
      try {
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("eventx:" + text));
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
      } catch (e) { let h = 0; for (const c of "eventx:" + text) h = (h * 31 + c.charCodeAt(0)) | 0; return "x" + h; }
    }
    const accounts = () => read(K_ACC, []);
    function emit() {
      const a = accounts().find(x => x.uid === read(K_CUR, null));
      if (!a) { current = null; onSessionCb(null); return; }
      const role = a.email === owner ? "admin" : a.role;   // demo mode: the owner email is admin straight away
      current = { uid: a.uid, email: a.email, name: a.name, roleKey: role, role: ROLE_LABEL[role] || "Attendee", status: role === "blocked" ? "blocked" : "ok", isOwner: a.email === owner };
      onSessionCb(current);
    }
    const PREFIX = { venues: "V", events: "E", resources: "R", allocations: "A", vendors: "VND" };
    const me = () => (current ? current.email : "");

    return {
      mode: "local",
      init(cb) { onSessionCb = cb; DB.load(); setTimeout(emit, 0); },
      async loadAll() { },
      onRemote(cb) { onRemoteCb = cb; window.addEventListener("storage", e => { if (e.key === DB_KEY) { DB.load(); onRemoteCb("all"); } }); },

      async signIn(email, pass) {
        email = email.trim().toLowerCase();
        const a = accounts().find(x => x.email === email);
        if (!a || a.hash !== await hash(pass)) throw new Error("Email or password is incorrect.");
        write(K_CUR, a.uid); emit();
      },
      async signUp({ name, email, pass, role }) {
        email = email.trim().toLowerCase();
        if (!EMAIL_RE.test(email)) throw new Error("Enter a valid email address.");
        if (pass.length < 6) throw new Error("Use a password with at least 6 characters.");
        const list = accounts();
        if (list.some(x => x.email === email)) throw new Error("An account with this email already exists. Sign in instead.");
        const inv = read(K_INV, {});
        let r = SIGNUP_ROLES.includes(role) ? role : "attendee";
        if (inv[email]) { r = inv[email]; delete inv[email]; write(K_INV, inv); }
        const a = { uid: "u" + Date.now(), name, email, role: r, hash: await hash(pass), createdAt: new Date().toISOString() };
        list.push(a); write(K_ACC, list); write(K_CUR, a.uid); emit();
        return { ok: true };
      },
      async signOut() { write(K_CUR, null); emit(); },
      async changePassword(p) {
        if (p.length < 6) throw new Error("Use a password with at least 6 characters.");
        const list = accounts(); const a = list.find(x => x.uid === current.uid); a.hash = await hash(p); write(K_ACC, list);
      },
      async claimAdmin() { return false; },

      async insert(t, obj) {
        const row = { ...obj };
        if (PREFIX[t]) row.id = DB.nextId(t, PREFIX[t]); else row.id = DB.nextNumber(t);
        if (t === "registrations") {
          const ev = DB.find("events", row.eventId);
          const chk = Logic.checkRegistration(DB.data, row, today());
          if (!chk.ok) throw new Error(chk.msg);
          if (ev) { /* ticket numbers continue from the highest one */ }
          row.ticketId = "EVT" + (DB.data.registrations.reduce((m, r) => Math.max(m, parseInt(r.ticketId.slice(3), 10) || 0), 1000) + 1);
          Object.assign(row, { email: row.email.trim().toLowerCase(), phone: Logic.normalizePhone(row.phone), status: "Registered", registeredAt: new Date().toISOString(), cancelledAt: null, checkedInAt: null, checkedInBy: null });
        }
        if (t === "vendors") {
          row.email = row.email.trim().toLowerCase();
          if (DB.data.vendors.some(v => v.email === row.email)) throw new Error("A vendor with this email already exists.");
          row.createdAt = new Date().toISOString();
          if (row.contractStart && !row.contractId) row.contractId = `CNT-${row.contractStart.slice(0, 4)}-${String(DB.data.vendors.filter(v => v.contractId).length + 1).padStart(3, "0")}`;
        }
        if (t === "assignments") { const c = Logic.checkAssignment(DB.data, row, today()); if (!c.ok) throw new Error(c.msg); row.createdAt = new Date().toISOString(); }
        if (t === "notifications") { row.createdAt = new Date().toISOString(); row.read = false; }
        if (t === "activity") { row.at = new Date().toISOString(); DB.data.activity.unshift(row); DB.data.activity = DB.data.activity.slice(0, 30); DB.save(); return row; }
        DB.data[t].push(row); DB.save();
        return row;
      },
      async insertMany(t, list) { const out = []; for (const o of list) out.push(await this.insert(t, o)); return out; },
      async update(t, id, changes) {
        const row = DB.find(t, id); if (!row) throw new Error("That record no longer exists.");
        if (t === "vendors" && changes.contractStart && !row.contractId && !changes.contractId) changes.contractId = `CNT-${changes.contractStart.slice(0, 4)}-${String(DB.data.vendors.filter(v => v.contractId).length + 1).padStart(3, "0")}`;
        if (t === "registrations" && changes.status === "Cancelled" && row.status !== "Cancelled") changes.cancelledAt = new Date().toISOString();
        if (t === "registrations" && changes.status === "Registered" && row.status === "Cancelled") {
          const dup = Logic.findDuplicate(DB.data, row.eventId, row.email, row.phone, row.id);
          if (dup) throw new Error(`This person already has another active ticket (${dup.ticketId}) for this event.`);
          changes.cancelledAt = null;
        }
        Object.assign(row, changes); DB.save(); return row;
      },
      async remove(t, id) {
        DB.data[t] = DB.data[t].filter(r => String(r.id) !== String(id));
        if (t === "events") ["allocations", "registrations", "assignments"].forEach(c => DB.data[c] = DB.data[c].filter(r => r.eventId !== id));
        if (t === "vendors") DB.data.assignments = DB.data.assignments.filter(r => r.vendorId !== id);
        DB.save();
      },
      async checkIn(text, eventId, mark) {
        const r = Logic.checkInDecision(DB.data, text, eventId, mark);
        if (r.result === "checked_in") {
          const reg = DB.find("registrations", r.registrationId);
          reg.checkedInAt = new Date().toISOString(); reg.checkedInBy = me(); DB.save();
          r.checkedInAt = reg.checkedInAt; r.checkedInBy = reg.checkedInBy;
        }
        return r;
      },

      async listUsers() { return accounts().map(({ hash, ...u }) => u.email === owner ? { ...u, role: "admin", owner: true } : u); },
      async setRole(uid, role) { const list = accounts(); const a = list.find(x => x.uid === uid); if (a) a.role = role; write(K_ACC, list); },
      async listInvites() { return Object.entries(read(K_INV, {})).map(([email, role]) => ({ email, role })); },
      async invite(email, role) { const inv = read(K_INV, {}); inv[email.toLowerCase()] = role; write(K_INV, inv); },
      async removeInvite(email) { const inv = read(K_INV, {}); delete inv[email.toLowerCase()]; write(K_INV, inv); }
    };
  }

  const impl = useSupabase ? supabaseMode() : localMode();

  /* ---------- shared helpers built on top of either mode ---------- */
  impl.session = () => current;
  impl.ownerEmail = owner;
  impl.log = async (kind, text) => { try { await impl.insert("activity", { kind, text }); } catch (e) { /* activity log is best-effort */ } };
  impl.notify = async (list) => {
    const rows = list.filter(n => n.toEmail).map(n => ({ toEmail: n.toEmail.toLowerCase(), title: n.title, body: n.body || "", kind: n.kind || "info", createdBy: current ? current.email : "" }));
    try { await impl.insertMany("notifications", rows); } catch (e) { console.warn("notify failed", e); }
  };
  return impl;
})();
