/* =========================================================
   Event X — Milestone 3 & 4 additions
   Demo-side persistence for finance, analytics, reports,
   optimization and attendance forecasting.
   ========================================================= */
(() => {
  const KEY = "eventx.m3m4.v1";
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } };
  const seed = {
    expenses: [
      {id:"EXP001", eventId:"E001", title:"Catering advance", category:"Catering", amount:22000, status:"Approved", date:"2026-11-01", notes:"Initial vendor advance"},
      {id:"EXP002", eventId:"E001", title:"Stage equipment", category:"Equipment", amount:12000, status:"Pending", date:"2026-11-03", notes:"Sound and lighting"},
      {id:"EXP003", eventId:"E002", title:"Workshop materials", category:"Logistics", amount:6500, status:"Approved", date:"2026-11-10", notes:"Participant kits"},
      {id:"EXP004", eventId:"E003", title:"Decor deposit", category:"Venue", amount:18000, status:"Pending", date:"2026-11-14", notes:"Decor and setup"}
    ],
    reminders: [],
    sponsors: [
      {id:"SP001", eventId:"E001", name:"TechNova", contact:"partners@technova.example", category:"Gold", amount:25000, received:true},
      {id:"SP002", eventId:"E003", name:"Campus Connect", contact:"hello@campusconnect.example", category:"Silver", amount:15000, received:false}
    ]
  };
  let state = read();
  if (!Array.isArray(state.expenses)) state.expenses = seed.expenses;
  if (!Array.isArray(state.sponsors)) state.sponsors = seed.sponsors;
  if (!Array.isArray(state.reminders)) state.reminders = seed.reminders;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {} };
  save();
  const money = n => `₹${Number(n || 0).toLocaleString("en-IN", {maximumFractionDigits:0})}`;
  const escH = s => typeof esc === "function" ? esc(String(s ?? "")) : String(s ?? "").replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const events = () => DB.all("events");
  const evName = id => events().find(e=>String(e.id)===String(id))?.name || "Unknown event";
  const expensesFor = id => state.expenses.filter(x=>!id || String(x.eventId)===String(id));
  const sponsorsFor = id => state.sponsors.filter(x=>!id || String(x.eventId)===String(id));
  const total = (arr, key="amount") => arr.reduce((s,x)=>s+Number(x[key]||0),0);
  const eventBudget = e => Number(e.budget||0);
  const expenseTotal = id => total(expensesFor(id));
  const approvedTotal = id => total(expensesFor(id).filter(x=>x.status==="Approved"));
  const sponsorTotal = id => total(sponsorsFor(id).filter(x=>x.received));
  const cats = ["Venue","Catering","Staffing","Marketing","Logistics","Equipment","Transport","Other"];
  const selectEvents = (id="") => events().map(e=>`<option value="${escH(e.id)}" ${String(e.id)===String(id)?"selected":""}>${escH(e.name)}</option>`).join("");
  const stat = (label,val,sub="") => `<div class="stat"><span class="label">${escH(label)}</span><span class="value">${val}</span><span class="hint">${escH(sub)}</span></div>`;
  const panel = (title, body, right="") => `<section class="panel"><div class="panel-head"><h2>${title}</h2>${right}</div><div class="panel-body">${body}</div></section>`;
  const empty = msg => `<div class="empty">${escH(msg)}</div>`;
  const table = (head, rows) => `<div class="table-wrap"><table><thead><tr>${head.map(h=>`<th>${escH(h)}</th>`).join("")}</tr></thead><tbody>${rows.length?rows.join(""): `<tr><td colspan="${head.length}">${empty("No records yet.")}</td></tr>`}</tbody></table></div>`;
  const pageHead = (eyebrow,title,sub,btn="") => `<div class="page-head"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p class="sub">${sub}</p></div>${btn}</div>`;
  const expenseRows = (list) => list.map(x=>`<tr><td><div class="cell-title">${escH(x.title)}</div><div class="cell-sub">${escH(evName(x.eventId))}</div></td><td>${escH(x.category)}</td><td class="num">${money(x.amount)}</td><td><span class="pill ${x.status==="Approved"?"ok":x.status==="Rejected"?"bad":"warn"}">${escH(x.status)}</span></td><td>${escH(x.date||"—")}</td><td>${x.status==="Pending"?`<button class="btn btn-sm btn-ghost" data-m3="approve" data-id="${escH(x.id)}">Approve</button> <button class="btn btn-sm btn-ghost" data-m3="reject" data-id="${escH(x.id)}">Reject</button>`:`<button class="btn btn-sm btn-ghost" data-m3="delete-exp" data-id="${escH(x.id)}">Remove</button>`}</td></tr>`);
  const sponsorRows = list => list.map(x=>`<tr><td><div class="cell-title">${escH(x.name)}</div><div class="cell-sub">${escH(x.contact||"")}</div></td><td>${escH(evName(x.eventId))}</td><td>${escH(x.category)}</td><td class="num">${money(x.amount)}</td><td><span class="pill ${x.received?"ok":"warn"}">${x.received?"Received":"Expected"}</span></td><td><button class="btn btn-sm btn-ghost" data-m3="toggle-sponsor" data-id="${escH(x.id)}">${x.received?"Mark expected":"Mark received"}</button> <button class="btn btn-sm btn-ghost" data-m3="delete-sponsor" data-id="${escH(x.id)}">Remove</button></td></tr>`);

  NAV_GROUPS.splice(2, 0,
    { label: "Milestone 3", roles: ["Admin", "Organizer"], items: [
      { id: "finance", label: "Budget & Finance", icon: "chart" },
      { id: "reminders", label: "Notifications & Reminders", icon: "clock" }
    ] },
    { label: "Milestone 4", roles: ["Admin", "Organizer"], items: [
      { id: "analytics", label: "Analytics Dashboard", icon: "chart" },
      { id: "m4reports", label: "Reports & Exports", icon: "db" },
      { id: "optimize", label: "Resource Optimization", icon: "box" },
      { id: "forecast", label: "Operational Forecast", icon: "clock" }
    ] }
  );
  Object.assign(ROUTE_ROLES, { finance: ["Admin", "Organizer"], analytics: ["Admin", "Organizer"], m4reports: ["Admin", "Organizer"], optimize: ["Admin", "Organizer"], forecast: ["Admin", "Organizer"], reminders: ["Admin", "Organizer"] });

  PAGES.finance = () => {
    const allBudget=events().filter(e=>e.status!=="Cancelled").reduce((s,e)=>s+eventBudget(e),0);
    const allSpend=total(state.expenses), approved=total(state.expenses.filter(x=>x.status==="Approved"));
    const allSponsors=sponsorTotal(), pending=state.expenses.filter(x=>x.status==="Pending").length;
    const expenseForm=`<form id="m3-exp-form" class="form-grid"><div class="field"><label>Event</label><select class="input" name="eventId" required>${selectEvents()}</select></div><div class="field"><label>Expense title</label><input class="input" name="title" placeholder="e.g. Venue deposit" required></div><div class="field"><label>Category</label><select class="input" name="category">${cats.map(c=>`<option>${c}</option>`).join("")}</select></div><div class="field"><label>Amount (₹)</label><input class="input" name="amount" type="number" min="1" step="1" required></div><div class="field"><label>Date</label><input class="input" name="date" type="date" value="${today()}" required></div><div class="field"><label>Notes</label><input class="input" name="notes" placeholder="Optional details"></div><div class="full"><button class="btn btn-primary" type="submit">Add expense request</button></div></form>`;
    const sponsorForm=`<form id="m3-sponsor-form" class="form-grid"><div class="field"><label>Event</label><select class="input" name="eventId" required>${selectEvents()}</select></div><div class="field"><label>Sponsor name</label><input class="input" name="name" required></div><div class="field"><label>Contact / email</label><input class="input" name="contact" type="text"></div><div class="field"><label>Sponsorship level</label><select class="input" name="category"><option>Platinum</option><option>Gold</option><option>Silver</option><option>Bronze</option><option>In-kind</option></select></div><div class="field"><label>Amount (₹)</label><input class="input" name="amount" type="number" min="0" required></div><div class="field"><label>Received?</label><select class="input" name="received"><option value="false">Not yet</option><option value="true">Received</option></select></div><div class="full"><button class="btn btn-primary" type="submit">Add sponsor</button></div></form>`;
    const eventBudgetRows=events().map(e=>{const spent=expenseTotal(e.id), ap=approvedTotal(e.id), remain=eventBudget(e)-ap, pct=eventBudget(e)?Math.min(100,Math.round(ap/eventBudget(e)*100)):0;return `<tr><td><div class="cell-title">${escH(e.name)}</div><div class="cell-sub">${escH(e.status)}</div></td><td class="num">${money(eventBudget(e))}</td><td class="num">${money(spent)}</td><td class="num">${money(ap)}</td><td class="num">${money(remain)}</td><td><div class="meter"><span style="width:${pct}%"></span></div><div class="cell-sub">${pct}% used (approved)</div></td></tr>`;});
    const expenses=state.expenses.slice().sort((a,b)=>(b.date||"").localeCompare(a.date||""));
    const sponsors=state.sponsors.slice().sort((a,b)=>b.amount-a.amount);
    document.querySelector("#view").innerHTML = pageHead("Milestone 3 · Finance & workflow", "Budget & Finance", "Track event budgets, expenses, approval status and sponsorship revenue.", `<button class="btn btn-ghost" data-m3="csv-finance">Export CSV</button>`) + `
      <section class="stats">${stat("Total event budgets", money(allBudget), "Across non-cancelled events")}${stat("Expenses submitted", money(allSpend), `${state.expenses.length} requests`)}${stat("Approved expenses", money(approved), "Included in budget utilization")}${stat("Sponsorship received", money(allSponsors), "Confirmed funds")}</section>
      <div class="grid-2" style="margin-top:20px"><div class="stack">
        ${panel("Budget utilization by event", table(["Event", "Budget", "Requested", "Approved", "Remaining", "Utilization"], eventBudgetRows))}
        ${panel("Expense requests", table(["Expense", "Category", "Amount", "Status", "Date", "Action"], expenseRows(expenses)), `<span class="muted small">${pending} pending approval</span>`)}
      </div><div class="stack">
        ${panel("Add expense", expenseForm)}
        ${panel("Sponsors", table(["Sponsor", "Event", "Level", "Amount", "Status", "Action"], sponsorRows(sponsors)))}
        ${panel("Add sponsorship", sponsorForm)}
      </div></div>`;
    const ef=document.getElementById("m3-exp-form"); if(ef) ef.onsubmit=e=>{e.preventDefault();const f=new FormData(ef);state.expenses.push({id:"EXP"+Date.now().toString().slice(-7),eventId:f.get("eventId"),title:f.get("title").trim(),category:f.get("category"),amount:Number(f.get("amount")),status:"Pending",date:f.get("date"),notes:f.get("notes")});save();render();toast("Expense request submitted");};
    const sf=document.getElementById("m3-sponsor-form"); if(sf) sf.onsubmit=e=>{e.preventDefault(); const f=new FormData(sf); state.sponsors.push({id:"SP"+Date.now().toString().slice(-7),eventId:f.get("eventId"),name:f.get("name").trim(),contact:f.get("contact").trim(),category:f.get("category"),amount:Number(f.get("amount")),received:f.get("received")==="true"}); save(); render(); toast("Sponsor added");};
  };

  PAGES.reminders = () => {
    const form = `<form id="m3-rem-form" class="form-grid"><div class="field"><label>Event</label><select class="input" name="eventId" required>${selectEvents()}</select></div><div class="field"><label>Reminder date</label><input class="input" name="date" type="date" min="${today()}" required></div><div class="field"><label>Time</label><input class="input" name="time" type="time" value="09:00" required></div><div class="field"><label>Message</label><input class="input" name="message" value="Your event is coming up soon!" required></div><div class="full"><button class="btn btn-primary" type="submit">Schedule reminder</button></div></form>`;
    const list = state.reminders.slice().sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).map(r=>`<tr><td><div class="cell-title">${escH(evName(r.eventId))}</div><div class="cell-sub">${escH(r.message)}</div></td><td>${escH(r.date)}</td><td>${escH(r.time)}</td><td><span class="pill ${r.sent?"ok":"warn"}">${r.sent?"Sent":"Scheduled"}</span></td><td>${!r.sent?`<button class="btn btn-sm btn-ghost" data-m3="send-reminder" data-id="${escH(r.id)}">Send now</button>`:""} <button class="btn btn-sm btn-ghost" data-m3="delete-reminder" data-id="${escH(r.id)}">Remove</button></td></tr>`);
    document.querySelector("#view").innerHTML = pageHead("Milestone 3 · Automation","Notifications & Reminders","Schedule event reminders and test browser notifications. Reminders run while this website is open; this demo does not send email/SMS.",`<button class="btn btn-ghost" data-m3="enable-notifications">Enable browser notifications</button>`) + `<div class="grid-2" style="margin-top:20px"><div class="stack">${panel("Schedule a reminder",form)}${panel("Notification delivery",`<p class="muted small">Browser notifications are optional and require permission. Due reminders are checked while Event X is open in this browser.</p><button class="btn btn-ghost" data-m3="enable-notifications">Enable browser notifications</button>` )}</div><div class="stack">${panel("Scheduled reminders",table(["Event / Message","Date","Time","Status","Actions"],list))}${panel("Notification types supported in this demo",`<ul><li>Event reminder scheduling</li><li>Attendee registration confirmation can be viewed in registrations</li><li>Expense approval/rejection status is tracked in Budget & Finance</li><li>Browser alerts for due reminders (permission-based)</li></ul>`)}</div></div>`;
    const f=document.getElementById("m3-rem-form"); if(f) f.onsubmit=e=>{e.preventDefault();const fd=new FormData(f);state.reminders.push({id:"REM"+Date.now().toString().slice(-7),eventId:fd.get("eventId"),date:fd.get("date"),time:fd.get("time"),message:fd.get("message").trim(),sent:false});save();render();toast("Reminder scheduled");};
  };

  PAGES.analytics = () => {
    const es=events(), regs=DB.all("registrations").filter(r=>r.status!=="Cancelled"), totalExpected=es.reduce((s,e)=>s+Number(e.attendees||0),0), budgets=es.reduce((s,e)=>s+Number(e.budget||0),0), spent=total(state.expenses.filter(x=>x.status==="Approved"));
    const types={};es.forEach(e=>types[e.type]=(types[e.type]||0)+1);
    const bars=(obj,max,format=(v)=>v)=>Object.entries(obj).map(([k,v])=>`<div class="m4-bar-row"><span>${escH(k)}</span><div class="meter"><span style="width:${max?Math.max(2,Math.min(100,v/max*100)):0}%"></span></div><strong>${format(v)}</strong></div>`).join("");
    const byEvent=es.map(e=>({name:e.name,n:DB.all("registrations").filter(r=>r.eventId===e.id&&r.status!=="Cancelled").length}));
    const typeChart=bars(types,Math.max(1,...Object.values(types)),v=>`${v} event${v===1?"":"s"}`), regChart=bars(Object.fromEntries(byEvent.map(x=>[x.name,x.n])),Math.max(1,...byEvent.map(x=>x.n)),v=>`${v} registered`);
    document.querySelector("#view").innerHTML=pageHead("Milestone 4 · Insights","Analytics Dashboard","Performance snapshot based on your event, registration and finance data.",`<button class="btn btn-ghost" data-m3="print">Print / Save PDF</button>`)+`<section class="stats">${stat("Events created",es.length,`${es.filter(e=>e.status==="Completed").length} completed`)}${stat("Registered attendees",regs.length,"Active registrations")}${stat("Expected attendees",nfmt(totalExpected),"Sum of event estimates")}${stat("Budget utilization",budgets?Math.round(spent/budgets*100)+"%":"0%",`${money(spent)} approved / ${money(budgets)}`)}</section><div class="grid-2e" style="margin-top:20px">${panel("Events by category",typeChart||empty("No event data"))}${panel("Registrations by event",regChart||empty("No registration data"))}${panel("Budget utilization",`<div class="m4-budget"><div class="meter"><span style="width:${budgets?Math.min(100,spent/budgets*100):0}%"></span></div><div class="meter-top"><strong>${money(spent)} approved expenses</strong><span>${money(budgets)} total event budget</span></div><p class="muted small">${budgets?Math.round(spent/budgets*100):0}% of planned budget used based on approved expense requests.</p></div>`)}${panel("Event status",bars({Upcoming:es.filter(e=>e.date>=today()&&e.status!=="Cancelled"&&e.status!=="Completed").length,Completed:es.filter(e=>e.status==="Completed").length,Cancelled:es.filter(e=>e.status==="Cancelled").length},Math.max(1,es.length),v=>`${v}`))}</div>`;
  };

  PAGES.m4reports = () => {
    const allRows = [
      ...events().map(e=>["Event",e.id,e.name,e.type,e.date,e.status,e.attendees,e.budget]),
      ...DB.all("registrations").map(r=>["Attendee",r.id,r.name,evName(r.eventId),r.email,r.status,r.checkedInAt?"Checked in":"Not checked in",r.category]),
      ...state.expenses.map(x=>["Expense",x.id,evName(x.eventId),x.category,x.date,x.status,x.amount,x.notes]),
      ...state.sponsors.map(x=>["Sponsor",x.id,x.name,x.category,x.eventId,x.received?"Received":"Expected",x.amount,x.contact]),
      ...DB.all("vendors").map(v=>["Vendor",v.id,v.company,(v.services||[]).join(" / "),v.status,DB.all("assignments").filter(a=>a.vendorId===v.id).length,DB.all("assignments").filter(a=>a.vendorId===v.id).reduce((sum,a)=>sum+Number(a.cost||0),0),v.email])
    ];
    const head = ["Record","ID","Name / Event","Type / Category","Date / Event","Status","Amount / Attendees","Notes / Budget"];
    const vendorRows = DB.all("vendors").map(v=>{
      const assignments=DB.all("assignments").filter(a=>a.vendorId===v.id), totalCost=assignments.reduce((sum,a)=>sum+Number(a.cost||0),0);
      const paid=assignments.filter(a=>a.paymentStatus==="Paid").reduce((sum,a)=>sum+Number(a.cost||0),0);
      return `<tr><td><div class="cell-title">${escH(v.company)}</div><div class="cell-sub">${escH((v.services||[]).join(", "))}</div></td><td>${escH(v.status)}</td><td class="num">${assignments.length}</td><td class="num">${money(totalCost)}</td><td class="num">${money(paid)}</td><td class="num">${money(totalCost-paid)}</td></tr>`;
    });
    document.querySelector("#view").innerHTML = pageHead("Milestone 4 · Reporting","Reports & Exports","Generate event, attendee, budget, expense, sponsorship and vendor reports.",`<div class="tools"><button class="btn btn-ghost" data-m3="csv-report">Download CSV</button><button class="btn btn-primary" data-m3="print">Print / Save PDF</button></div>`) + `
      <section class="stats">${stat("Event records",events().length,"Event list")}${stat("Attendee records",DB.all("registrations").length,"Registration data")}${stat("Expense records",state.expenses.length,"Expense requests")}${stat("Sponsor records",state.sponsors.length,"Sponsorship data")}</section>
      <section class="panel" style="margin-top:20px"><div class="panel-head"><h2>Event report</h2><span class="muted small">${events().length} events</span></div>${table(["Event","Type","Date","Status","Attendees","Budget"],events().map(e=>`<tr><td><div class="cell-title">${escH(e.name)}</div><div class="cell-sub">${escH(e.id)}</div></td><td>${escH(e.type)}</td><td>${escH(e.date)}</td><td>${escH(e.status)}</td><td class="num">${nfmt(e.attendees)}</td><td class="num">${money(e.budget)}</td></tr>`))}</section>
      <section class="panel" style="margin-top:20px"><div class="panel-head"><h2>Attendee registrations</h2><span class="muted small">${DB.all("registrations").length} records</span></div>${table(["Name","Event","Email","Category","Status","Checked in"],DB.all("registrations").map(r=>`<tr><td>${escH(r.name)}</td><td>${escH(evName(r.eventId))}</td><td>${escH(r.email)}</td><td>${escH(r.category)}</td><td>${escH(r.status)}</td><td>${r.checkedInAt?"Yes":"No"}</td></tr>`))}</section>
      <section class="panel" style="margin-top:20px"><div class="panel-head"><h2>Expense report</h2></div>${table(["Title","Event","Category","Amount","Status","Date"],state.expenses.map(x=>`<tr><td>${escH(x.title)}</td><td>${escH(evName(x.eventId))}</td><td>${escH(x.category)}</td><td class="num">${money(x.amount)}</td><td>${escH(x.status)}</td><td>${escH(x.date)}</td></tr>`))}</section>
      <section class="panel" style="margin-top:20px"><div class="panel-head"><h2>Sponsorship report</h2></div>${table(["Sponsor","Event","Level","Amount","Payment status"],state.sponsors.map(x=>`<tr><td>${escH(x.name)}</td><td>${escH(evName(x.eventId))}</td><td>${escH(x.category)}</td><td class="num">${money(x.amount)}</td><td>${x.received?"Received":"Expected"}</td></tr>`))}</section>
      <section class="panel" style="margin-top:20px"><div class="panel-head"><h2>Vendor performance</h2></div>${table(["Vendor","Status","Assignments","Total assigned","Paid","Pending"],vendorRows)}</section>`;
    window.__eventxReportCSV = () => ({head,rows:allRows});
  };

  PAGES.optimize = () => {
    const d=DB.data;
    const resourceRows=d.resources.map(r=>{const av=Logic.availableQuantity(d,r.id,today()),used=Math.max(0,r.quantity-av),pct=r.quantity?Math.round(used/r.quantity*100):0;return `<tr><td><div class="cell-title">${escH(r.name)}</div><div class="cell-sub">${escH(r.type)}</div></td><td class="num">${r.quantity}</td><td class="num">${used}</td><td class="num">${av}</td><td><div class="meter"><span style="width:${pct}%"></span></div><div class="cell-sub">${pct}% allocated</div></td><td>${r.status==="Available"?(av>0?`<span class="pill ok">Available</span>`:`<span class="pill warn">Fully allocated</span>`):`<span class="pill warn">${escH(r.status)}</span>`}</td></tr>`;});
    const venueRows=d.venues.map(v=>{const booked=d.events.filter(e=>e.venueId===v.id&&e.status!=="Cancelled").length;return `<tr><td><div class="cell-title">${escH(v.name)}</div><div class="cell-sub">${escH(v.location)}</div></td><td class="num">${nfmt(v.capacity)}</td><td class="num">${booked}</td><td class="num">${money(v.costPerDay)}</td><td>${v.availability==="Available"?`<span class="pill ok">Available</span>`:`<span class="pill warn">${escH(v.availability)}</span>`}</td></tr>`;});
    const recommendations=d.events.filter(e=>e.status!=="Cancelled").map(e=>{const v=d.venues.filter(x=>x.availability==="Available"&&x.capacity>=Number(e.attendees||0)).sort((a,b)=>a.costPerDay-b.costPerDay)[0];return `<div class="m4-reco"><strong>${escH(e.name)}</strong><span class="muted small">${nfmt(e.attendees)} expected · current venue ${escH(venueOf(e)?.name||"not assigned")}</span><p>${v?`Suggested alternate: <b>${escH(v.name)}</b> (${nfmt(v.capacity)} seats, ${money(v.costPerDay)}/day).`:`No currently available venue matches the expected capacity.`}</p></div>`;});
    document.querySelector("#view").innerHTML=pageHead("Milestone 4 · Optimization","Resource & Venue Optimization","Review allocations, identify low availability and compare venues to event capacity.")+`<section class="stats">${stat("Resources tracked",d.resources.length,"Inventory items")}${stat("Total resource units",d.resources.reduce((s,r)=>s+Number(r.quantity||0),0),"Across inventory")}${stat("Venues",d.venues.length,"Venue options")}${stat("Available venues",d.venues.filter(v=>v.availability==="Available").length,"Marked available")}</section><div class="grid-2e" style="margin-top:20px">${panel("Resource utilization",table(["Resource","Total","Allocated","Available","Utilization","State"],resourceRows))}${panel("Venue availability",table(["Venue","Capacity","Event bookings","Hire cost","Status"],venueRows))}</div>${panel("Venue suggestions based on event size",recommendations.join("")||empty("No events found"))}`;
  };

  PAGES.forecast = () => {
    const list=events().filter(e=>e.status!=="Cancelled");
    const rows=list.map(e=>{const reg=DB.all("registrations").filter(r=>r.eventId===e.id&&r.status!=="Cancelled").length;const expected=Number(e.attendees||0);const actual=reg;const predicted=actual?Math.round(actual*1.15):Math.round(expected*.7);const source=actual?"Registration count + 15% buffer":"Expected attendees · 70% planning estimate";return `<tr><td><div class="cell-title">${escH(e.name)}</div><div class="cell-sub">${escH(e.date)}</div></td><td class="num">${nfmt(expected)}</td><td class="num">${nfmt(actual)}</td><td class="num"><strong>${nfmt(predicted)}</strong></td><td>${escH(source)}</td><td>${predicted>venueOf(e)?.capacity?`<span class="pill bad">Capacity risk</span>`:`<span class="pill ok">Within capacity</span>`}</td></tr>`;});
    const totalPred=list.reduce((s,e)=>{const actual=DB.all("registrations").filter(r=>r.eventId===e.id&&r.status!=="Cancelled").length;return s+(actual?Math.round(actual*1.15):Math.round(Number(e.attendees||0)*.7));},0);
    document.querySelector("#view").innerHTML=pageHead("Milestone 4 · Forecasting","Operational Forecast","Simple planning estimates for attendee counts and venue capacity. Forecasts are indicative, not trained ML predictions.",`<button class="btn btn-ghost" data-m3="csv-forecast">Export forecast CSV</button>`)+`<section class="stats">${stat("Events included",list.length,"Cancelled events excluded")}${stat("Estimated attendance",nfmt(totalPred),"All event forecasts")}${stat("Events over capacity",list.filter(e=>{const a=DB.all("registrations").filter(r=>r.eventId===e.id&&r.status!=="Cancelled").length;const p=a?Math.round(a*1.15):Math.round(Number(e.attendees||0)*.7);return p>(venueOf(e)?.capacity||0)}).length,"Based on forecast")}${stat("Forecast method","Rule-based","Registrations + buffer or estimate")}</section><section class="panel" style="margin-top:20px"><div class="panel-head"><h2>Attendance and venue requirement</h2><span class="muted small">Planning-only estimates</span></div>${table(["Event","Expected","Registered","Forecast","Method","Capacity check"],rows)}</section><div class="alert info" style="margin-top:18px"><strong>Forecast logic:</strong> If registrations exist, forecast = registrations + 15% buffer. Otherwise forecast = expected attendees × 70%. This is a transparent heuristic; it does not claim to be a machine-learning model.</div>`;
  };

  function downloadCSV(name, rows){const csv=rows.map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\r\n");const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
  function reportRows(){return [["Type","ID","Event / Name","Category","Date / Event","Status","Amount / Attendees","Notes / Budget"],...events().map(e=>["Event",e.id,e.name,e.type,e.date,e.status,e.attendees,e.budget]),...state.expenses.map(x=>["Expense",x.id,evName(x.eventId),x.category,x.date,x.status,x.amount,x.notes]),...state.sponsors.map(x=>["Sponsor",x.id,x.name,x.category,x.eventId,x.received?"Received":"Expected",x.amount,x.contact]),...DB.all("vendors").map(v=>["Vendor",v.id,v.company,(v.services||[]).join(" / "),v.status,DB.all("assignments").filter(a=>a.vendorId===v.id).length,DB.all("assignments").filter(a=>a.vendorId===v.id).reduce((s,a)=>s+Number(a.cost||0),0),v.email])];}
  function checkDueReminders(){if(!("Notification" in window)||Notification.permission!=="granted")return;const now=new Date(),stamp=now.toISOString().slice(0,16);state.reminders.forEach(r=>{if(!r.sent&&(r.date+"T"+r.time)<=stamp){r.sent=true;new Notification("Event X Reminder",{body:`${evName(r.eventId)}: ${r.message}`});save();}});}
  checkDueReminders(); setInterval(checkDueReminders,60000);
  document.addEventListener("click",e=>{const b=e.target.closest("[data-m3]");if(!b)return;const act=b.dataset.m3,id=b.dataset.id;const x=state.expenses.find(y=>y.id===id),s=state.sponsors.find(y=>y.id===id);
    if(act==="approve"&&x){x.status="Approved";save();render();toast("Expense approved");}
    if(act==="reject"&&x){x.status="Rejected";save();render();toast("Expense rejected");}
    if(act==="delete-exp"&&x){state.expenses=state.expenses.filter(y=>y.id!==id);save();render();toast("Expense removed");}
    if(act==="toggle-sponsor"&&s){s.received=!s.received;save();render();toast(s.received?"Sponsorship marked received":"Sponsorship marked expected");}
    if(act==="delete-sponsor"&&s){state.sponsors=state.sponsors.filter(y=>y.id!==id);save();render();toast("Sponsor removed");}
    if(act==="csv-finance")downloadCSV("eventx-finance.csv",[["Type","Event","Name","Category","Amount","Status","Date"],...state.expenses.map(x=>["Expense",evName(x.eventId),x.title,x.category,x.amount,x.status,x.date]),...state.sponsors.map(x=>["Sponsor",evName(x.eventId),x.name,x.category,x.amount,x.received?"Received":"Expected",""])]);
    if(act==="csv-report")downloadCSV("eventx-complete-report.csv",reportRows());
    if(act==="csv-forecast"){const rows=[["Event","Date","Expected attendees","Registrations","Forecast","Venue capacity"]];events().filter(ev=>ev.status!=="Cancelled").forEach(ev=>{const n=DB.all("registrations").filter(r=>r.eventId===ev.id&&r.status!=="Cancelled").length;rows.push([ev.name,ev.date,ev.attendees,n,n?Math.round(n*1.15):Math.round(ev.attendees*.7),venueOf(ev)?.capacity||0]);});downloadCSV("eventx-forecast.csv",rows);}
    if(act==="send-reminder"){const r=state.reminders.find(z=>z.id===id);if(r){r.sent=true;save();const msg=`${evName(r.eventId)}: ${r.message}`;if("Notification" in window&&Notification.permission==="granted")new Notification("Event X Reminder",{body:msg});toast("Reminder marked sent");render();}}
    if(act==="delete-reminder"){state.reminders=state.reminders.filter(z=>z.id!==id);save();render();toast("Reminder removed");}
    if(act==="enable-notifications"){if(!("Notification" in window)){toast("Browser notifications are not supported","bad");}else Notification.requestPermission().then(p=>toast(p==="granted"?"Notifications enabled":"Notification permission not granted",p==="granted"?"ok":"bad"));}
    if(act==="print")window.print();
  });
})();
