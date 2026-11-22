/* =========================================================
   Event X — data held in the page
   ---------------------------------------------------------
   DB.data keeps one array per database table. With Supabase connected,
   js/store.js fills these arrays from the real PostgreSQL tables
   (only the rows the signed-in person is allowed to see) and keeps them
   up to date. In local demo mode they are saved in this browser instead.

   Tables (see database/schema.sql):
     Milestone 1: venues, events, resources, allocations, activity
     Milestone 2: registrations (tickets), vendors, assignments, notifications
   ========================================================= */

const DB_KEY = "eventx.db.v2";

function seedData() {
  const reg = (n, eventId, name, email, phone, category, extra = {}) => ({
    id: n, ticketId: "EVT" + (1000 + n), eventId, userId: null, name, email, phone, category,
    status: "Registered", registeredAt: "2026-10-2" + (n % 9) + "T10:00:00+05:30", registeredBy: "sample",
    cancelledAt: null, checkedInAt: null, checkedInBy: null, ...extra
  });
  const checked = { checkedInAt: "2026-11-15T10:05:00+05:30", checkedInBy: "sample" };
  return {
    venues: [
      { id: "V001", name: "Main Auditorium", location: "Chennai", capacity: 1500, availability: "Available", costPerDay: 75000 },
      { id: "V002", name: "Seminar Hall A", location: "Chennai", capacity: 200, availability: "Available", costPerDay: 20000 },
      { id: "V003", name: "Convention Hall", location: "Chennai", capacity: 800, availability: "Booked", costPerDay: 60000 },
      { id: "V004", name: "Open Air Arena", location: "Coimbatore", capacity: 2500, availability: "Available", costPerDay: 90000 },
      { id: "V005", name: "Innovation Lab", location: "Bengaluru", capacity: 120, availability: "Available", costPerDay: 15000 }
    ],
    resources: [
      { id: "R001", name: "Projector", type: "Equipment", quantity: 10, status: "Available" },
      { id: "R002", name: "Microphone", type: "Equipment", quantity: 20, status: "Available" },
      { id: "R003", name: "Security Staff", type: "Staff", quantity: 30, status: "Available" },
      { id: "R004", name: "Bus", type: "Transport", quantity: 5, status: "Available" },
      { id: "R005", name: "Laptop", type: "Equipment", quantity: 25, status: "Available" },
      { id: "R006", name: "Chairs", type: "Furniture", quantity: 600, status: "Available" },
      { id: "R007", name: "Volunteers", type: "Staff", quantity: 40, status: "Available" },
      { id: "R008", name: "Sound System", type: "Equipment", quantity: 4, status: "Maintenance" }
    ],
    events: [
      { id: "E001", name: "TechFest 2026", type: "Conference", date: "2026-11-15", start: "10:00", end: "13:00", venueId: "V001", attendees: 500, budget: 50000, status: "Planned", description: "Annual technical fest with workshops, competitions and keynote sessions." },
      { id: "E002", name: "AI Workshop", type: "Workshop", date: "2026-11-20", start: "14:00", end: "17:00", venueId: "V002", attendees: 150, budget: 30000, status: "Confirmed", description: "Hands-on session on building with large language models." },
      { id: "E003", name: "Cultural Fest", type: "Concert", date: "2026-12-05", start: "17:00", end: "22:00", venueId: "V004", attendees: 2000, budget: 75000, status: "Planned", description: "Music, dance and drama night for all departments." },
      { id: "E004", name: "Business Summit", type: "Corporate", date: "2026-12-12", start: "09:30", end: "16:00", venueId: "V001", attendees: 500, budget: 40000, status: "Planned", description: "Founders and recruiters panel with the placement cell." },
      { id: "E005", name: "Research Symposium", type: "Seminar", date: "2026-10-02", start: "10:00", end: "15:00", venueId: "V002", attendees: 150, budget: 20000, status: "Completed", description: "Paper presentations from final-year students." }
    ],
    allocations: [
      { id: "A001", eventId: "E002", resourceId: "R002", quantity: 5 },
      { id: "A002", eventId: "E002", resourceId: "R005", quantity: 20 },
      { id: "A003", eventId: "E003", resourceId: "R006", quantity: 300 },
      { id: "A004", eventId: "E003", resourceId: "R007", quantity: 15 }
    ],
    registrations: [
      reg(1, "E001", "Priya Sharma", "priya.sharma@example.com", "9876543210", "General", checked),
      reg(2, "E001", "Rahul Kumar", "rahul.kumar@example.com", "9876543211", "VIP", checked),
      reg(3, "E001", "Ananya Iyer", "ananya.iyer@example.com", "9876543212", "Speaker", checked),
      reg(4, "E001", "Vikram Singh", "vikram.singh@example.com", "9876543213", "General"),
      reg(5, "E001", "Sneha Reddy", "sneha.reddy@example.com", "9876543214", "Volunteer", checked),
      reg(6, "E001", "Karthik Raja", "karthik.raja@example.com", "9876543215", "Sponsor"),
      reg(7, "E001", "Divya Menon", "divya.menon@example.com", "9876543216", "General"),
      reg(8, "E001", "Arjun Das", "arjun.das@example.com", "9876543217", "Guest", { status: "Cancelled", cancelledAt: "2026-10-30T12:00:00+05:30" }),
      reg(9, "E002", "Meera Krishnan", "meera.k@example.com", "9876543218", "General"),
      reg(10, "E002", "Aditya Rao", "aditya.rao@example.com", "9876543219", "General"),
      reg(11, "E002", "Lakshmi Venkat", "lakshmi.v@example.com", "9876543220", "Speaker"),
      reg(12, "E003", "Farhan Ali", "farhan.ali@example.com", "9876543221", "General")
    ],
    vendors: [
      { id: "VND001", company: "Spice Route Caterers", contact: "Ramesh Nair", email: "orders@spiceroute.example", phone: "9840012345", address: "Adyar, Chennai", services: ["Catering"], documentUrl: "", status: "Active", userId: null, contractId: "CNT-2026-001", contractStart: "2026-04-01", contractEnd: "2027-03-31", paymentTerms: "50% advance, 50% within 15 days of the event", contractValue: 240000, autoRenew: true, contractStatus: "Active", createdAt: "2026-03-20T10:00:00+05:30" },
      { id: "VND002", company: "SoundWave AV Pvt Ltd", contact: "Neha Kapoor", email: "bookings@soundwave.example", phone: "9884011122", address: "T. Nagar, Chennai", services: ["Sound & Lighting", "IT Support"], documentUrl: "", status: "Active", userId: null, contractId: "CNT-2026-002", contractStart: "2026-01-15", contractEnd: "2026-11-20", paymentTerms: "Net 30 days", contractValue: 180000, autoRenew: false, contractStatus: "Active", createdAt: "2026-01-10T10:00:00+05:30" },
      { id: "VND003", company: "Petal & Frame Decor", contact: "Arjun Mehta", email: "hello@petalframe.example", phone: "9790033344", address: "Anna Nagar, Chennai", services: ["Decoration"], documentUrl: "", status: "Active", userId: null, contractId: "CNT-2026-003", contractStart: "2026-06-01", contractEnd: "2027-05-31", paymentTerms: "30% advance, balance on completion", contractValue: 120000, autoRenew: false, contractStatus: "Active", createdAt: "2026-05-25T10:00:00+05:30" },
      { id: "VND004", company: "ClearShot Studios", contact: "Pooja Sharma", email: "studio@clearshot.example", phone: "9962055566", address: "Velachery, Chennai", services: ["Photography"], documentUrl: "", status: "Pending", userId: null, contractId: null, contractStart: null, contractEnd: null, paymentTerms: "", contractValue: 0, autoRenew: false, contractStatus: "Not started", createdAt: "2026-10-29T10:00:00+05:30" },
      { id: "VND005", company: "SafeGuard Security", contact: "Suresh Kumar", email: "ops@safeguard.example", phone: "9500077788", address: "Guindy, Chennai", services: ["Security"], documentUrl: "", status: "Active", userId: null, contractId: "CNT-2025-004", contractStart: "2025-11-01", contractEnd: "2026-10-31", paymentTerms: "Monthly invoice, net 15", contractValue: 96000, autoRenew: false, contractStatus: "Expired", createdAt: "2025-10-20T10:00:00+05:30" }
    ],
    assignments: [
      { id: 1, vendorId: "VND001", eventId: "E001", service: "Catering", cost: 85000, paymentStatus: "Pending", notes: "Lunch and two tea breaks for 500", createdAt: "2026-10-28T16:05:00+05:30" },
      { id: 2, vendorId: "VND002", eventId: "E001", service: "Sound & Lighting", cost: 40000, paymentStatus: "Paid", notes: "Main stage audio + 4 wireless mics", createdAt: "2026-10-28T16:10:00+05:30" },
      { id: 3, vendorId: "VND003", eventId: "E003", service: "Decoration", cost: 55000, paymentStatus: "Pending", notes: "Stage backdrop and entrance arch", createdAt: "2026-10-29T11:00:00+05:30" },
      { id: 4, vendorId: "VND002", eventId: "E002", service: "IT Support", cost: 12000, paymentStatus: "Pending", notes: "Wi-Fi boost and projector support", createdAt: "2026-10-29T11:30:00+05:30" }
    ],
    notifications: [],
    activity: [
      { id: 4, at: "2026-10-30T10:20:00+05:30", kind: "resource", text: "20 Laptops allocated to AI Workshop" },
      { id: 3, at: "2026-10-28T16:05:00+05:30", kind: "vendor", text: "Spice Route Caterers assigned to TechFest 2026" },
      { id: 2, at: "2026-10-25T11:40:00+05:30", kind: "event", text: "Business Summit scheduled at Main Auditorium" },
      { id: 1, at: "2026-10-02T18:00:00+05:30", kind: "event", text: "Research Symposium marked completed" }
    ]
  };
}

const TABLES = ["venues", "events", "resources", "allocations", "registrations", "vendors", "assignments", "notifications", "activity"];

function emptyData() { const d = {}; TABLES.forEach(t => d[t] = []); return d; }

const DB = {
  data: emptyData(),

  /* local demo mode: read the browser copy (or start from the sample data) */
  load() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(DB_KEY)); } catch (e) { saved = null; }
    this.data = saved && saved.events ? saved : seedData();
    TABLES.forEach(t => { if (!Array.isArray(this.data[t])) this.data[t] = []; });
    this.save();
  },
  save() {
    if (Store.mode !== "local") return;           // with Supabase, the database is the source of truth
    try { localStorage.setItem(DB_KEY, JSON.stringify(this.data)); } catch (e) { /* storage blocked: keep in memory */ }
  },
  reset() { this.data = seedData(); this.save(); },

  /* Next primary key with the same prefix, e.g. V005 → V006, VND004 → VND005 */
  nextId(table, prefix) {
    const max = this.data[table].reduce((m, r) => {
      const n = parseInt(String(r.id).slice(prefix.length), 10);
      return String(r.id).startsWith(prefix) && n > m ? n : m;
    }, 0);
    return prefix + String(max + 1).padStart(3, "0");
  },
  nextNumber(table) { return this.data[table].reduce((m, r) => Math.max(m, Number(r.id) || 0), 0) + 1; },

  all(table) { return this.data[table]; },
  find(table, id) { return this.data[table].find(r => String(r.id) === String(id)) || null; }
};
