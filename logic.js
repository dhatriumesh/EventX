/* =========================================================
   Event X — business rules (Days 2–4)
   ---------------------------------------------------------
   Pure functions: they take the data and return answers, and never
   touch the page. That keeps them easy to test (see the Tests page).
   ========================================================= */

const Logic = {
  /* "10:30" -> 630 minutes after midnight */
  toMinutes(t) {
    const [h, m] = String(t).split(":").map(Number);
    return h * 60 + m;
  },

  /* Two bookings clash when they are on the same date and their time
     ranges overlap. Back-to-back (one ends 13:00, next starts 13:00)
     is allowed. */
  overlaps(a, b) {
    return a.date === b.date &&
      this.toMinutes(a.start) < this.toMinutes(b.end) &&
      this.toMinutes(b.start) < this.toMinutes(a.end);
  },

  /* An event holds its venue and resources until it is completed,
     cancelled, or its date has passed. */
  isActive(ev, today) {
    return ev.status !== "Cancelled" && ev.status !== "Completed" && ev.date >= today;
  },

  isUpcoming(ev, today) { return this.isActive(ev, today); },

  /* ---------- Day 2: capacity ---------- */
  checkCapacity(venue, attendees) {
    if (!venue) return { ok: false, msg: "Select a venue." };
    if (Number(attendees) > venue.capacity) {
      return {
        ok: false,
        msg: "Selected venue does not have sufficient capacity.",
        detail: `${venue.name} holds ${venue.capacity.toLocaleString("en-IN")}; you expect ${Number(attendees).toLocaleString("en-IN")} attendees.`
      };
    }
    return { ok: true, msg: "Capacity OK", detail: `${Number(attendees).toLocaleString("en-IN")} of ${venue.capacity.toLocaleString("en-IN")} seats used.` };
  },

  /* ---------- Day 4: time validation ---------- */
  checkTimes(ev, today, isNew) {
    if (!ev.date || !ev.start || !ev.end) return { ok: false, msg: "Choose a date, start time and end time." };
    if (this.toMinutes(ev.end) <= this.toMinutes(ev.start)) return { ok: false, msg: "End time must be after the start time." };
    if (isNew && ev.date < today) return { ok: false, msg: "The event date is in the past. Pick today or a later date." };
    return { ok: true, msg: "Date and time are valid" };
  },

  /* ---------- Day 4: venue conflict ---------- */
  venueConflicts(data, ev) {
    return data.events.filter(o =>
      o.id !== ev.id &&
      o.venueId === ev.venueId &&
      o.status !== "Cancelled" &&
      this.overlaps(o, ev));
  },

  checkVenue(data, ev) {
    const venue = data.venues.find(v => v.id === ev.venueId);
    if (!venue) return { ok: false, msg: "Select a venue." };
    if (venue.availability !== "Available") {
      return { ok: false, msg: `${venue.name} is marked ${venue.availability} and cannot be reserved.` };
    }
    const clashes = this.venueConflicts(data, ev);
    if (clashes.length) {
      const c = clashes[0];
      return {
        ok: false,
        msg: `Venue Conflict: ${venue.name} is already booked during this time.`,
        detail: `${c.name} uses it on ${c.date} from ${c.start} to ${c.end}.`,
        clashes
      };
    }
    return { ok: true, msg: "Venue Available — Booking Confirmed.", detail: `${venue.name} is free on ${ev.date}, ${ev.start}–${ev.end}.` };
  },

  /* ---------- Day 3 + 4: resources ---------- */
  /* How many units of a resource are tied up, overall and in this time slot.
     Allocations belonging to `ev` itself are ignored, so editing works. */
  resourceUsage(data, resourceId, ev, today) {
    const res = data.resources.find(r => r.id === resourceId);
    let used = 0, slotUsed = 0;
    const slotEvents = [];
    data.allocations.forEach(a => {
      if (a.resourceId !== resourceId || (ev && a.eventId === ev.id)) return;
      const other = data.events.find(e => e.id === a.eventId);
      if (!other || !this.isActive(other, today)) return;
      used += a.quantity;
      if (ev && ev.date && this.overlaps(other, ev)) {
        slotUsed += a.quantity;
        slotEvents.push({ event: other, quantity: a.quantity });
      }
    });
    const total = res ? res.quantity : 0;
    return { total, used, available: Math.max(0, total - used), slotUsed, slotFree: Math.max(0, total - slotUsed), slotEvents };
  },

  availableQuantity(data, resourceId, today) {
    return this.resourceUsage(data, resourceId, null, today).available;
  },

  checkAllocation(data, resourceId, qty, ev, today) {
    const res = data.resources.find(r => r.id === resourceId);
    qty = Number(qty);
    if (!res) return { ok: false, msg: "Select a resource." };
    if (!Number.isInteger(qty) || qty < 0) return { ok: false, msg: "Quantity must be a whole number." };
    if (qty === 0) return { ok: true, msg: "Not requested" };
    if (res.status !== "Available") return { ok: false, msg: `${res.name} is under ${res.status.toLowerCase()} and cannot be allocated.` };
    const u = this.resourceUsage(data, resourceId, ev, today);
    if (qty > u.total) {
      return { ok: false, kind: "stock", msg: `Only ${u.total} ${res.name} exist in total.`, detail: `You asked for ${qty}.` };
    }
    if (qty > u.slotFree) {
      const who = u.slotEvents.map(s => `${s.event.name} (${s.quantity})`).join(", ");
      return {
        ok: false, kind: "conflict",
        msg: `${res.name} already allocated during this period.`,
        detail: `${u.slotUsed} of ${u.total} are in use by ${who} at that time; ${u.slotFree} free.`
      };
    }
    if (qty > u.available) {
      return {
        ok: false, kind: "stock",
        msg: `Only ${u.available} ${res.name} available.`,
        detail: `${u.used} of ${u.total} are reserved for other upcoming events.`
      };
    }
    return { ok: true, msg: `${qty} allocated · ${u.available - qty} left after this`, remaining: u.available - qty };
  }
};

/* =========================================================
   MILESTONE 2 rules (registration, tickets, check-in, vendors)
   The same rules also run inside the database (schema.sql), so they
   hold even if someone bypasses the website.
   ========================================================= */
const ATTENDEE_CATEGORIES = ["General", "VIP", "Guest", "Speaker", "Sponsor", "Volunteer"];
const SELF_CATEGORIES = ["General", "Guest", "Volunteer"];      // attendees pick these themselves; staff can give any
const SERVICE_TYPES = ["Catering", "Decoration", "Photography", "Sound & Lighting", "Security", "Transport", "Printing", "IT Support"];
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

Object.assign(Logic, {
  /* "+91 98765 43210" → "9876543210" */
  normalizePhone(p) {
    let d = String(p || "").replace(/\D/g, "");
    if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
    if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
    return d;
  },

  /* ---------- Day 1: registration form validation ---------- */
  validateRegistration(f) {
    const err = {};
    if (!f.name || f.name.trim().length < 2) err.name = "Enter the attendee's full name.";
    else if (!/^[A-Za-z][A-Za-z .'-]*$/.test(f.name.trim())) err.name = "Use letters, spaces, dots or hyphens only.";
    if (!f.email || !f.email.trim()) err.email = "Enter an email address.";
    else if (!EMAIL_RE.test(f.email.trim())) err.email = "Enter a valid email address, like name@example.com.";
    const ph = this.normalizePhone(f.phone);
    if (!f.phone || !String(f.phone).trim()) err.phone = "Enter a phone number.";
    else if (!/^[6-9]\d{9}$/.test(ph)) err.phone = "Enter a 10-digit Indian mobile number starting with 6, 7, 8 or 9.";
    if (!f.eventId) err.eventId = "Choose an event.";
    if (!f.category) err.category = "Choose an attendee category.";
    else if (!ATTENDEE_CATEGORIES.includes(f.category)) err.category = "Choose a category from the list.";
    return err;
  },

  registrationOpen(ev, today) {
    if (!ev) return { ok: false, msg: "Choose an event." };
    if (ev.status === "Cancelled") return { ok: false, msg: "This event has been cancelled." };
    if (ev.status === "Completed" || ev.date < today) return { ok: false, msg: "Registration is closed for this event." };
    return { ok: true };
  },

  activeRegistrations(data, eventId) {
    return data.registrations.filter(r => r.eventId === eventId && r.status === "Registered");
  },

  /* Day 1: the same email or phone can't hold two active registrations for one event */
  findDuplicate(data, eventId, email, phone, excludeId) {
    const e = String(email || "").trim().toLowerCase(), p = this.normalizePhone(phone);
    return data.registrations.find(r => r.eventId === eventId && r.status === "Registered" && r.id !== excludeId &&
      (r.email.toLowerCase() === e || r.phone === p)) || null;
  },

  checkRegistration(data, f, today) {
    const errors = this.validateRegistration(f);
    if (Object.keys(errors).length) return { ok: false, errors, msg: "Please fix the highlighted fields." };
    const ev = data.events.find(e => e.id === f.eventId);
    const open = this.registrationOpen(ev, today);
    if (!open.ok) return { ok: false, errors: { eventId: open.msg }, msg: open.msg };
    const dup = this.findDuplicate(data, f.eventId, f.email, f.phone);
    if (dup) {
      const by = dup.email.toLowerCase() === f.email.trim().toLowerCase() ? "email" : "phone number";
      return { ok: false, errors: { [by === "email" ? "email" : "phone"]: `Already registered (${dup.ticketId}).` },
        msg: `This ${by} is already registered for ${ev.name}.`, detail: `Existing ticket: ${dup.ticketId} for ${dup.name}.`, duplicate: dup };
    }
    const venue = data.venues.find(v => v.id === ev.venueId);
    if (venue && this.activeRegistrations(data, ev.id).length >= venue.capacity) {
      return { ok: false, errors: { eventId: "Event is full." }, msg: `This event is full (${venue.capacity} seats).` };
    }
    return { ok: true, event: ev };
  },

  /* ---------- Day 2: tickets ---------- */
  isTicketId(s) { return /^EVT\d{3,}$/i.test(String(s || "").trim()); },
  /* Pulls the ticket ID out of whatever a QR code or text box gives us */
  extractTicketId(text) {
    const m = String(text || "").toUpperCase().match(/EVT\d{3,}/);
    return m ? m[0] : null;
  },
  ticketState(r) {
    if (r.status === "Cancelled") return { label: "Cancelled", cls: "bad" };
    if (r.checkedInAt) return { label: "Checked in", cls: "ok" };
    return { label: "Registered", cls: "info" };
  },

  /* ---------- Day 3: verify / check in (same answers as the database's check_in function) ---------- */
  checkInDecision(data, text, eventId, mark) {
    const id = this.extractTicketId(text) || String(text || "").trim().toUpperCase();
    const r = data.registrations.find(x => x.ticketId.toUpperCase() === id);
    if (!r) return { result: "invalid", ticketId: id };
    const ev = data.events.find(e => e.id === r.eventId) || {};
    const venue = data.venues.find(v => v.id === ev.venueId) || {};
    const info = { ticketId: r.ticketId, name: r.name, email: r.email, category: r.category, eventId: ev.id, eventName: ev.name,
      eventDate: ev.date, start: ev.start, venue: venue.name, status: r.status, checkedInAt: r.checkedInAt, checkedInBy: r.checkedInBy, registrationId: r.id };
    if (r.status === "Cancelled") return { ...info, result: "cancelled" };
    if (eventId && r.eventId !== eventId) return { ...info, result: "wrong_event" };
    if (r.checkedInAt) return { ...info, result: "already" };
    return { ...info, result: mark ? "checked_in" : "valid" };
  },

  /* Day 3: attendance statistics */
  attendanceStats(regs) {
    const registered = regs.length;
    const cancelled = regs.filter(r => r.status === "Cancelled").length;
    const active = registered - cancelled;
    const present = regs.filter(r => r.status === "Registered" && r.checkedInAt).length;
    const absent = active - present;
    const rate = active ? Math.round(present / active * 1000) / 10 : 0;
    return { registered, cancelled, active, present, absent, rate };
  },

  /* ---------- Day 4: vendors ---------- */
  validateVendor(v) {
    const err = {};
    if (!v.company || v.company.trim().length < 2) err.company = "Enter the company name.";
    if (!v.contact || v.contact.trim().length < 2) err.contact = "Enter a contact person.";
    if (!v.email || !EMAIL_RE.test(v.email.trim())) err.email = "Enter a valid email address.";
    if (!/^[6-9]\d{9}$/.test(this.normalizePhone(v.phone)) && !/^\d{10,12}$/.test(String(v.phone || "").replace(/\D/g, ""))) err.phone = "Enter a valid phone number.";
    if (!v.services || !v.services.length) err.services = "Pick at least one service.";
    if (v.contractStart && v.contractEnd && v.contractEnd < v.contractStart) err.contractEnd = "End date must be on or after the start date.";
    if (v.contractValue !== undefined && v.contractValue !== "" && Number(v.contractValue) < 0) err.contractValue = "Value can't be negative.";
    return err;
  },

  /* Contract status shown to people: expired and expiring are worked out from the dates */
  contractState(v, today) {
    if (v.contractStatus === "Terminated") return { label: "Terminated", cls: "bad" };
    if (!v.contractStart || v.contractStatus === "Not started") return { label: "No contract", cls: "grey" };
    if (v.contractStatus === "Draft") return { label: "Draft", cls: "grey" };
    if (v.contractEnd && v.contractEnd < today) return { label: "Expired", cls: "bad" };
    if (v.contractEnd) {
      const days = Math.round((parseYmdLocal(v.contractEnd) - parseYmdLocal(today)) / 86400000);
      if (days <= 30) return { label: `Expires in ${days} day${days === 1 ? "" : "s"}`, cls: "warn", days };
    }
    return { label: "Active", cls: "ok" };
  },

  checkAssignment(data, a, today) {
    const vendor = data.vendors.find(v => v.id === a.vendorId);
    const ev = data.events.find(e => e.id === a.eventId);
    if (!vendor) return { ok: false, msg: "Choose a vendor." };
    if (!ev) return { ok: false, msg: "Choose an event." };
    if (vendor.status !== "Active") return { ok: false, msg: `${vendor.company} isn't approved yet (status: ${vendor.status}).`, detail: "Only approved (Active) vendors can be assigned to events." };
    if (!this.isActive(ev, today)) return { ok: false, msg: `${ev.name} is ${ev.date < today ? "already over" : ev.status.toLowerCase()}.` };
    if (!a.service) return { ok: false, msg: "Choose the service they will provide." };
    if (Number(a.cost) < 0 || a.cost === "" || isNaN(Number(a.cost))) return { ok: false, msg: "Enter the agreed cost (₹0 or more)." };
    if (data.assignments.some(x => x.vendorId === a.vendorId && x.eventId === a.eventId && x.id !== a.id)) {
      return { ok: false, msg: `${vendor.company} is already assigned to ${ev.name}.` };
    }
    const clash = data.assignments.map(x => ({ x, e: data.events.find(e => e.id === x.eventId) }))
      .find(({ x, e }) => x.vendorId === a.vendorId && x.id !== a.id && e && e.id !== ev.id && e.status !== "Cancelled" && this.overlaps(e, ev));
    if (clash) return { ok: false, msg: `${vendor.company} is busy at that time.`, detail: `Already assigned to ${clash.e.name} (${clash.e.date}, ${clash.e.start}–${clash.e.end}).` };
    const st = this.contractState(vendor, today);
    const venue = data.venues.find(v => v.id === ev.venueId);
    const spent = (venue ? venue.costPerDay : 0) + data.assignments.filter(x => x.eventId === ev.id && x.id !== a.id).reduce((s, x) => s + Number(x.cost), 0);
    const warnings = [];
    if (st.label === "Expired" || st.label === "No contract") warnings.push(`${vendor.company} has no active contract (${st.label.toLowerCase()}).`);
    if (!vendor.services.includes(a.service)) warnings.push(`${a.service} isn't one of ${vendor.company}'s listed services.`);
    if (spent + Number(a.cost) > ev.budget) warnings.push(`This takes ${ev.name} over budget: ₹${(spent + Number(a.cost)).toLocaleString("en-IN")} of ₹${Number(ev.budget).toLocaleString("en-IN")}.`);
    return { ok: true, warnings, vendor, event: ev };
  }
});

function parseYmdLocal(s) { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d); }
