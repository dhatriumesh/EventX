/* =========================================================
   Event X — start-up (loaded last, after every page is defined)
   ========================================================= */
(function boot() {
  try { const th = localStorage.getItem("eventx.theme"); if (th) document.documentElement.dataset.theme = th; } catch (e) { }
  if (Store.mode !== "local") renderGate("loading");
  Store.onRemote(() => refreshAfterRemote());
  Store.init(onSession);                       // Supabase (or demo mode) tells us who is signed in
})();
