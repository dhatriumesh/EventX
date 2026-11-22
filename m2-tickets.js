/* =========================================================
   Event X — Milestone 2 · Day 2 and Day 3 building blocks
   QR codes, digital tickets (download / print) and the camera scanner.
   Libraries (in js/vendor): qrcode-generator makes QR codes,
   jsQR reads them from the camera when the browser has no built-in reader.
   ========================================================= */

Object.assign(ICONS, {
  ticket: "M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z M14 6v2 M14 11v2 M14 16v2",
  qr: "M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h2v2h-2z M18 14h2 M14 18h2v2 M18 18h2v2h-2",
  briefcase: "M3 8h18v12H3z M8 8V5h8v3 M3 13h18",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4z M10 20a2 2 0 0 0 4 0",
  key: "M15 9a4 4 0 1 1-3.9 4.9L4 21H3v-3l1-1h2v-2h2l1.1-1.1A4 4 0 0 1 15 9z M16.5 7.5h.01",
  camera: "M4 8h3l2-3h6l2 3h3v11H4z M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  download: "M12 4v11 M7 10l5 5 5-5 M5 20h14",
  printer: "M7 9V4h10v5 M5 9h14v7H5z M7 14h10v6H7z",
  upload: "M12 20V9 M7 13l5-5 5 5 M5 4h14",
  send: "M4 12l16-8-6 16-3-7z M11 13l9-9",
  mail: "M3 6h18v12H3z M3 6l9 7 9-7",
  phone: "M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z",
  stop: "M7 7h10v10H7z"
});

function fmtDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${fmtTime(`${d.getHours()}:${d.getMinutes()}`)}`;
}
function ticketPill(r) { const s = Logic.ticketState(r); return `<span class="pill ${s.cls}">${s.label}</span>`; }

/* ---------- QR code (black on white so every scanner can read it, in light or dark mode) ---------- */
function makeQR(text) { const qr = qrcode(0, "M"); qr.addData(text); qr.make(); return qr; }
function qrSvg(text, size = 168) {
  const qr = makeQR(text), n = qr.getModuleCount(), m = 4, total = n + m * 2;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg class="qr" viewBox="0 0 ${total} ${total}" width="${size}" height="${size}" role="img" aria-label="QR code for ticket ${esc(text)}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
function drawQR(ctx, text, x, y, size) {
  const qr = makeQR(text), n = qr.getModuleCount(), m = 4, cell = size / (n + m * 2);
  ctx.fillStyle = "#fff"; ctx.fillRect(x, y, size, size);
  ctx.fillStyle = "#000";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) ctx.fillRect(Math.floor(x + (c + m) * cell), Math.floor(y + (r + m) * cell), Math.ceil(cell), Math.ceil(cell));
}

/* ---------- Day 2: the digital ticket ---------- */
function ticketHTML(r) {
  const ev = DB.find("events", r.eventId) || { name: "Event", type: "", date: "", start: "", end: "" };
  const v = venueOf(ev) || { name: "—", location: "" };
  const st = Logic.ticketState(r);
  const foot = r.status === "Cancelled"
    ? `<span class="tk-state bad">${icon("x")} Registration cancelled · this QR code is no longer valid</span>`
    : r.checkedInAt ? `<span class="tk-state ok">${icon("check")} Checked in · ${fmtDateTime(r.checkedInAt)}</span>`
      : `<span class="tk-state ok">${icon("check")} Registration confirmed</span><span class="muted small">Valid for 1 person</span>`;
  return `<article class="ticket-card ${r.status === "Cancelled" ? "void" : ""}" data-ticket-card="${esc(r.ticketId)}">
    <header class="tk-head">
      <div class="tk-brand">${LOGO}<span>Event<b>X</b></span></div>
      <div class="tk-event"><h3>${esc(ev.name)}</h3><span>${esc(ev.type)}</span></div>
    </header>
    <div class="tk-body">
      <div class="tk-info">
        <div><span class="tk-label">Attendee</span><span class="tk-name">${esc(r.name)}</span></div>
        <div class="tk-grid">
          <div><span class="tk-label">Date</span>${fmtDate(ev.date)}</div>
          <div><span class="tk-label">Time</span>${fmtTime(ev.start)} – ${fmtTime(ev.end)}</div>
          <div><span class="tk-label">Venue</span>${esc(v.name)}${v.location ? `, ${esc(v.location)}` : ""}</div>
          <div><span class="tk-label">Category</span>${esc(r.category)}</div>
        </div>
        <div><span class="tk-label">Ticket ID</span><span class="tk-id mono">${esc(r.ticketId)}</span></div>
      </div>
      <div class="tk-qr">${qrSvg(r.ticketId)}<span>Scan at the entrance</span></div>
    </div>
    <footer class="tk-foot">${foot}</footer>
  </article>`;
}

function showTicket(id, extra = "") {
  const r = DB.all("registrations").find(x => x.ticketId === id || String(x.id) === String(id));
  if (!r) { toast("That ticket couldn't be found.", "bad"); return; }
  const mine = session && r.email === session.email;
  const canCancel = r.status === "Registered" && !r.checkedInAt && (isStaff() || mine);
  openModal({
    title: `Ticket ${r.ticketId}`, wide: true,
    body: `${extra}${ticketHTML(r)}`,
    foot: `${canCancel ? `<button class="btn btn-ghost danger-text" data-cancel-reg="${r.id}">Cancel registration</button>` : ""}
      <button class="btn btn-ghost" data-print-ticket="${esc(r.ticketId)}">${icon("printer")} Print</button>
      <button class="btn btn-primary" data-download-ticket="${esc(r.ticketId)}">${icon("download")} Download ticket</button>`
  });
}

/* Draws the ticket onto a canvas so it can be saved as a PNG image */
function ticketCanvas(r) {
  const ev = DB.find("events", r.eventId) || {}, v = venueOf(ev) || {};
  const W = 1000, H = 440, c = document.createElement("canvas");
  c.width = W * 2; c.height = H * 2;
  const x = c.getContext("2d"); x.scale(2, 2);
  const font = (w, s) => `${w} ${s}px Figtree, "Segoe UI", Arial, sans-serif`;
  x.fillStyle = "#f2f5f4"; x.fillRect(0, 0, W, H);
  // card
  x.fillStyle = "#ffffff"; roundRect(x, 20, 20, W - 40, H - 40, 18); x.fill();
  x.fillStyle = "#0f2a31"; roundRectTop(x, 20, 20, W - 40, 96, 18); x.fill();
  x.fillStyle = "#f0a417"; x.font = font(800, 26); x.fillText("Event", 48, 76); const ew = x.measureText("Event").width;
  x.fillText("X", 48 + ew, 76);
  x.fillStyle = "#ffffff"; x.font = font(700, 26); x.textAlign = "right"; x.fillText(ev.name || "", W - 48, 66);
  x.fillStyle = "#8fb0aa"; x.font = font(500, 15); x.fillText(ev.type || "", W - 48, 90); x.textAlign = "left";
  // details
  const label = (t, X, Y) => { x.fillStyle = "#5a6b68"; x.font = font(600, 12); x.fillText(t.toUpperCase(), X, Y); };
  const value = (t, X, Y, s = 18, w = 600) => { x.fillStyle = "#12211f"; x.font = font(w, s); x.fillText(t, X, Y); };
  label("Attendee", 48, 150); value(r.name, 48, 180, 28, 700);
  label("Date", 48, 222); value(fmtDate(ev.date), 48, 246);
  label("Time", 260, 222); value(`${fmtTime(ev.start)} – ${fmtTime(ev.end)}`, 260, 246);
  label("Venue", 48, 284); value(`${v.name || ""}${v.location ? ", " + v.location : ""}`, 48, 308);
  label("Category", 460, 222); value(r.category, 460, 246);
  label("Ticket ID", 48, 346); x.fillStyle = "#7a4d00"; x.font = `700 30px "JetBrains Mono", Consolas, monospace`; x.fillText(r.ticketId, 48, 380);
  // dashed tear line + QR
  x.strokeStyle = "#d9e2e0"; x.setLineDash([6, 6]); x.beginPath(); x.moveTo(690, 130); x.lineTo(690, H - 40); x.stroke(); x.setLineDash([]);
  drawQR(x, r.ticketId, 730, 140, 220);
  x.fillStyle = "#5a6b68"; x.font = font(500, 13); x.textAlign = "center"; x.fillText("Scan at the entrance", 840, 382);
  x.textAlign = "left";
  const st = r.status === "Cancelled" ? "CANCELLED · not valid" : r.checkedInAt ? "Checked in" : "Registration confirmed";
  x.fillStyle = r.status === "Cancelled" ? "#b8392a" : "#1d7f55"; x.font = font(700, 14); x.fillText(st, 460, 380);
  return c;
}
function roundRect(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
function roundRectTop(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X, Y + h); x.lineTo(X, Y + r); x.arcTo(X, Y, X + r, Y, r); x.lineTo(X + w - r, Y); x.arcTo(X + w, Y, X + w, Y + r, r); x.lineTo(X + w, Y + h); x.closePath(); }

function downloadTicket(id) {
  const r = DB.all("registrations").find(x => x.ticketId === id); if (!r) return;
  ticketCanvas(r).toBlob(blob => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `EventX-${r.ticketId}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast(`Saved EventX-${r.ticketId}.png`);
  }, "image/png");
}
function printTicket(id) {
  const r = DB.all("registrations").find(x => x.ticketId === id); if (!r) return;
  let area = $("#print-area");
  if (!area) { area = document.createElement("div"); area.id = "print-area"; document.body.appendChild(area); }
  area.innerHTML = ticketHTML(r);
  document.body.classList.add("printing");
  setTimeout(() => { window.print(); setTimeout(() => document.body.classList.remove("printing"), 500); }, 50);
}

/* ---------- Day 3: QR scanner (camera, or a photo of the QR code) ---------- */
let scanState = null;
async function startScanner(video, onCode) {
  stopScanner();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("This browser can't open the camera here. Type the ticket ID or upload a photo of the QR code instead.");
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false }); }
  catch (e) {
    throw new Error(e && e.name === "NotAllowedError" ? "Camera permission was refused. Allow the camera in the browser's address bar, or type the ticket ID instead."
      : "No camera was found. Type the ticket ID or upload a photo of the QR code instead.");
  }
  video.srcObject = stream; video.setAttribute("playsinline", ""); video.muted = true;
  await video.play().catch(() => { });
  let detector = null;
  try { if ("BarcodeDetector" in window) detector = new BarcodeDetector({ formats: ["qr_code"] }); } catch (e) { detector = null; }
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d", { willReadFrequently: true });
  scanState = { stream, timer: null, last: "", lastAt: 0, paused: false };
  const tick = async () => {
    if (!scanState) return;
    if (!scanState.paused && video.readyState >= 2 && video.videoWidth) {
      let text = null;
      try {
        if (detector) { const codes = await detector.detect(video); if (codes.length) text = codes[0].rawValue; }
        else {
          const scale = Math.min(1, 640 / video.videoWidth);
          canvas.width = Math.round(video.videoWidth * scale); canvas.height = Math.round(video.videoHeight * scale);
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
          if (code) text = code.data;
        }
      } catch (e) { /* keep scanning */ }
      if (text && !(text === scanState.last && Date.now() - scanState.lastAt < 10000)) {   // ignore the same code for 10 s
        scanState.last = text; scanState.lastAt = Date.now();
        try { navigator.vibrate && navigator.vibrate(60); } catch (e) { }
        onCode(text);
      }
    }
    if (scanState) scanState.timer = setTimeout(tick, 180);
  };
  tick();
}
function stopScanner() {
  if (!scanState) return;
  clearTimeout(scanState.timer);
  scanState.stream.getTracks().forEach(t => t.stop());
  scanState = null;
}
async function decodeImageFile(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    try { if ("BarcodeDetector" in window) { const codes = await new BarcodeDetector({ formats: ["qr_code"] }).detect(img); if (codes.length) return codes[0].rawValue; } } catch (e) { }
    const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
    const c = document.createElement("canvas"); c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    const ctx = c.getContext("2d"); ctx.drawImage(img, 0, 0, c.width, c.height);
    const data = ctx.getImageData(0, 0, c.width, c.height);
    const code = jsQR(data.data, data.width, data.height, { inversionAttempts: "attemptBoth" });
    return code ? code.data : null;
  } finally { URL.revokeObjectURL(url); }
}

/* cancel / restore a registration (attendee: own ticket; staff: any) */
async function cancelRegistration(id) {
  const r = DB.find("registrations", id); if (!r) return;
  const ev = DB.find("events", r.eventId) || {};
  confirmBox("Cancel registration?", `Ticket <strong>${esc(r.ticketId)}</strong> for ${esc(ev.name)} will be cancelled and its QR code rejected at check-in.`, async () => {
    try {
      await Store.update("registrations", r.id, { status: "Cancelled" });
      await Store.notify([{ toEmail: r.email, title: "Registration cancelled", body: `Your ticket ${r.ticketId} for ${ev.name} has been cancelled.`, kind: "registration" }]);
      if (isStaff()) Store.log("registration", `${r.ticketId} (${r.name}) cancelled`);
      toast(`Cancelled ${esc(r.ticketId)}`);
    } catch (e) { toast(esc(e.message), "bad"); }
    render();
  }, "Cancel registration");
}

document.addEventListener("click", e => {
  const el = e.target.closest("[data-show-ticket],[data-cancel-reg],[data-download-ticket],[data-print-ticket]");
  if (!el || el.disabled) return;
  if (el.dataset.showTicket) showTicket(el.dataset.showTicket);
  else if (el.dataset.cancelReg) { closeModal(); cancelRegistration(el.dataset.cancelReg); }
  else if (el.dataset.downloadTicket) downloadTicket(el.dataset.downloadTicket);
  else if (el.dataset.printTicket) printTicket(el.dataset.printTicket);
});
