# Event X: Smart Event Planning & Resource Management

Milestones 1–4: events, venues, resources and scheduling; attendee registration, QR tickets, check-in, attendance and vendor management; budgets, expenses, sponsorships and approval workflow; analytics, reporting, resource/venue suggestions and attendance forecasting.

**To put it online, follow `GO-LIVE.md` (about 5 minutes).**

## Tech stack

| Layer | What it uses |
|---|---|
| Front end | HTML5, CSS3 (variables, Grid, Flexbox, media queries, dark mode), vanilla JavaScript. No framework. |
| Back end | **Supabase**: Auth (email and password sign-in), PostgreSQL functions and triggers for the business rules, Realtime for live updates |
| Database | **PostgreSQL** with primary and foreign keys, unique and check constraints, and Row Level Security for each role (`database/schema.sql`) |
| QR codes | `qrcode-generator` makes the ticket QR codes. `jsQR` (or the browser's own BarcodeDetector) reads them from the camera or a photo. |
| Hosting | Any static host (Netlify, GitHub Pages). The libraries are bundled in `js/vendor`, so there are no outside script downloads. |

## Folder structure

```
event-x/
├── index.html
├── GO-LIVE.md               the 3 steps to launch
├── css/style.css
├── database/schema.sql      every table, rule and function (as applied to Supabase)
└── js/
    ├── config.js            Supabase address + public key, admin email
    ├── logic.js             business rules for Milestones 1 + 2 (capacity, conflicts, duplicates, check-in, vendors)
    ├── db.js                in-page copy of the tables (+ sample data for demo mode)
    ├── store.js             talks to Supabase (or the browser in demo mode): accounts, data, realtime
    ├── app.js               layout, sign-in, roles, Milestone 1 pages, users page
    ├── m2-tickets.js        QR codes, digital ticket (download/print), camera scanner
    ├── m2-attendees.js      registration, check-in & verify, attendance, attendee portal
    ├── m2-vendors.js        vendors, contracts, assignments, vendor portal, notifications
    ├── m2-tests.js          Day 5 test report
    ├── m3m4.js              Milestones 3–4: finance, reminders, analytics, exports, optimization and forecasting
    ├── main.js              start-up
    └── vendor/              supabase.js, qrcode.js, jsQR.js
```

## Milestone 2 brief → where it is

| Day | Task | In Event X |
|---|---|---|
| 1 | Registration form (name, email, phone, event, category). Validation, duplicate prevention, saved in the database | **Registrations** page (staff) and **Find Events → Register** (attendees). Six categories: General, VIP, Guest, Speaker, Sponsor, Volunteer. One active ticket per email and per phone per event, enforced by unique indexes. |
| 2 | Unique ticket ID, QR code, digital ticket, verification page | Ticket IDs EVT1001, EVT1002… from a database sequence. Each ticket has a scannable QR code, **Download** (PNG) and **Print**. **Check-in & Verify → Verify only** checks a ticket without using it. |
| 3 | QR check-in, attendance records, duplicate check-in prevention, cancellation, statistics | **Check-in & Verify**: camera scanning, photo upload or typed ID. Repeat, cancelled, invalid and wrong-event tickets are refused. **Attendance**: registered, present, absent, cancelled, rate, by category and by event, plus CSV. |
| 4 | Vendor onboarding, service categories, contracts, assignment to events, notifications | **Vendors** (approve, add or edit, contract ID CNT-2026-001…, assign with availability and budget checks, payment reminders, renewal reminders). Vendors sign up and manage their profile in **My Business**. **Notifications** cover assignments, schedule changes, contract updates and payments. |
| 5 | Integration, functional testing, error handling, demo | Everything shares one database. **Test Report** runs 38 functional tests (13 M1 + 25 M2, including a real QR make-and-read). It also lists 38 database security checks that were run on Supabase. |

## Business rules (also enforced by the database)

- **Venue conflict:** same venue, same date, overlapping times means rejected. Capacity is checked too.
- **Registration:** valid email; 10-digit Indian mobile; open (not past, completed or cancelled) events only; venue capacity; one active ticket per email or phone per event.
- **Attendees** can only choose General, Guest or Volunteer. Staff can give any category.
- **Check-in** runs in one database function (`check_in`) that locks the ticket row, so two scanners can't admit the same person twice.
- **Vendors** start as *Pending* and only *Active* vendors can be assigned. A vendor can't be booked for two overlapping events or twice for the same event. Vendors can't change their own approval or contract.
- **Roles** can only be changed by the admin. The owner email is always admin, unlocked once with a private setup code.

## Demo mode

If `supabaseUrl` in `js/config.js` is empty, or Supabase can't be reached, the site runs in demo mode with the same screens. Accounts and data are then kept only in that browser, which is useful for practising the presentation offline.

## Milestones 3 and 4 (new)

- **Budget & Finance:** per-event budget comparison, expense requests with categories and pending/approved/rejected states, approval/rejection actions, sponsorship tracking and CSV export.
- **Notifications & Reminders:** schedule local event reminders and send them manually; optional browser notifications. Reminder checking runs while the site is open. This static demo does not send email or SMS.
- **Analytics Dashboard:** event categories, registrations per event, approved spending and budget-utilization indicators.
- **Reports & Exports:** event, attendee, expense and sponsor reports; CSV download and browser Print / Save as PDF.
- **Resource & Venue Optimization:** inventory utilization and available resource counts, venue comparison, and capacity-based venue suggestions.
- **Operational Forecast:** transparent planning heuristic. If an event has registrations, forecast = registrations + 15%; otherwise forecast = expected attendees × 70%. This is not a trained ML model.

Milestone 3–4 demo data is stored in this browser's localStorage (`eventx.m3m4.v1`), including in Supabase-connected mode; it is not yet written to Supabase tables. For real multi-user persistence, add database tables/RLS policies and connect the finance/reminder modules to the API.
