/* Sokil Winter Cup — таблиці, матчі, бомбардири й склади на сайті клубу.
 * Дані: data.json поруч із цим файлом (публікує бот турніру).
 * Вставка на сторінку (блок «Власний HTML» / вкладка «Текст»):
 *   <div class="sokil-wc"></div>
 *   <script src="https://smir-artem.github.io/sokil-miniapp/wintercup/wc.js"></script>
 * Необов'язково: data-season="2025-2026" — лише архівний сезон; data-category="2015-2016" — лише одна категорія; data-view="table|matches|scorers|teams" — вкладка за замовчуванням;
 * data-view="schedule" — окремий блок «Розклад вікенду» (необов'язково data-day="sat|sun", data-category);
 * data-view="sidebar" — вузька версія для сайдбару (необов'язково data-day, data-category; посилання «Увесь розклад» прибрано — data-link ігнорується).
 */
(function () {
  "use strict";
  var me = document.currentScript;
  var BASE = (me && me.src ? me.src : "").replace(/[^\/]*(\?.*)?$/, "");
  var FOLD = false, DATA = null, CUR = null, ARCH = {}, SEASONS = [], LOADING = null;
  var LVD = null, LVAT = 0, LVFAIL = 0, LVSKIP = 0, LVKEY = "";   // швидкий канал: поточний рахунок матчу, що триває
  var VIEWS = [["table", "Турнір"], ["matches", "Матчі"], ["scorers", "Бомбардири"], ["teams", "Команди"]];
  var MONTHS = ["січня", "лютого", "березня", "квітня", "травня", "червня", "липня", "серпня", "вересня", "жовтня", "листопада", "грудня"];
  var DAYS = ["неділя", "понеділок", "вівторок", "середа", "четвер", "пʼятниця", "субота"];

  var CSS = [
    ".swc{--y:#FDE100;--k:#111;--g:#f4f4f4;--m:#6b6b6b;font:15px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:var(--k);max-width:980px;margin:0 auto;text-align:left}",
    ".swc *{box-sizing:border-box}.swc button{font:inherit;cursor:pointer}",
    ".swc-head{background:var(--k);color:#fff;padding:14px 16px;border-radius:10px 10px 0 0;border-bottom:4px solid var(--y)}",
    ".swc-head b{color:var(--y);font-size:20px;display:block}.swc-head small{color:#bbb}",
    ".swc-cats,.swc-tabs{display:flex;gap:6px;flex-wrap:wrap;padding:10px 0}",
    ".swc-cats button{border:1px solid var(--k);background:#fff;color:var(--k);border-radius:18px;padding:5px 12px}",
    ".swc-cats button.on{background:var(--k);color:var(--y)}.swc-seasons{padding-bottom:0}.swc-phases{padding:0 0 10px}.swc-phases button{border-color:#bbb;font-size:13px;padding:4px 10px}.swc-phases button.on{background:var(--y);color:var(--k);border-color:var(--y)}.swc-seasons button{border-radius:6px;font-size:13px;padding:4px 10px}",
    ".swc-tabs{border-bottom:2px solid var(--k);padding-bottom:0;flex-wrap:nowrap;overflow-x:auto;gap:4px}",
    ".swc-tabs button{border:0;background:var(--g);color:var(--k);padding:8px 14px;border-radius:8px 8px 0 0;white-space:nowrap}",
    ".swc-tabs button.on{background:var(--k);color:var(--y);font-weight:600}",
    ".swc h3{font-size:16px;margin:16px 0 6px;padding-left:8px;border-left:4px solid var(--y)}",
    ".swc table{border-collapse:collapse;width:100%;margin:0 0 8px}",
    ".swc th{background:var(--k);color:#fff;font-weight:500;font-size:13px;padding:6px 4px}",
    ".swc td{padding:6px 4px;border-bottom:1px solid #e5e5e5;text-align:center}",
    ".swc td.l,.swc th.l{text-align:left}.swc tr:nth-child(even) td{background:#fafafa}",
    ".swc table.st tr.z0 td:first-child{box-shadow:inset 4px 0 0 #FFEC02}.swc table.st tr.z1 td:first-child{box-shadow:inset 4px 0 0 #9aa0a6}.swc table.st tr.z2 td:first-child{box-shadow:inset 4px 0 0 #d9dce0}" +
    ".swc-zones{display:flex;flex-wrap:wrap;gap:6px 14px;margin:6px 0;font-size:12px;color:#555}.swc-zones span:before{content:'';display:inline-block;width:10px;height:10px;margin-right:5px;vertical-align:-1px;border-radius:2px}.swc-zones .z0:before{background:#FFEC02}.swc-zones .z1:before{background:#9aa0a6}.swc-zones .z2:before{background:#d9dce0}" +
    ".swc table.st{table-layout:fixed}.swc table.st th,.swc table.st td{width:38px}.swc table.st th:first-child,.swc table.st td:first-child{width:42px;white-space:nowrap}.swc table.st .l{width:auto;overflow:hidden;text-overflow:ellipsis}.swc table.st th.m,.swc table.st td.m{width:58px}",
    ".swc td.pts{font-weight:700;background:#fff8c4!important}",
    ".swc .lg{width:22px;height:22px;object-fit:contain;vertical-align:middle;margin-right:6px}",
    ".swc .lnk{color:var(--k);text-decoration:none;border-bottom:1px dotted #999;cursor:pointer}",
    ".swc-day{margin:14px 0 4px;font-weight:600}.swc-fold{cursor:pointer;color:#555;font-weight:500}.swc-day::first-letter{text-transform:uppercase}",
    ".swc-m{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center;padding:8px;border:1px solid #e5e5e5;border-radius:8px;margin:4px 0;cursor:pointer;background:#fff}",
    ".swc-m .h{text-align:right}.swc-m .s{min-width:70px;text-align:center;font-weight:700;font-size:17px;background:var(--k);color:var(--y);border-radius:6px;padding:3px 8px}",
    ".swc-m .s.t{background:var(--g);color:var(--k);font-weight:500;font-size:14px}.swc-m .s.none{background:none;color:var(--m);font-weight:400}.swc-m .s.live{background:#2e7d32;color:#fff;font-size:13px}",
    ".swc-meta{grid-column:1/4;font-size:12px;color:var(--m);text-align:center}",
    ".swc-wm.clk,.swc-sm.clk{cursor:pointer}.swc-wm.clk:hover,.swc-sm.clk:hover{background:#fafafa}.swc-wm .swc-ev,.swc-sm .swc-ev{grid-column:1/-1;margin-top:6px;cursor:default}.swc-wm.open .swc-ev,.swc-sm.open .swc-ev{display:block}",
    ".swc-ev{grid-column:1/4;display:none;font-size:13px;border-top:1px dashed #ddd;padding-top:6px}.swc-m.open .swc-ev{display:block}",
    ".swc-ev div{display:grid;grid-template-columns:1fr 40px 1fr;gap:6px}.swc-ev .h{text-align:right}",
    ".swc-ev .swc-lu{display:block;margin-top:8px;border-top:1px dashed #ddd;padding-top:6px}.swc-lu .t{display:block;font-weight:700;font-size:12px;color:var(--m);margin-bottom:4px}.swc-lu .c{display:grid;grid-template-columns:1fr 1fr;gap:10px}.swc-lu .c>div{display:block}.swc-lu .p{display:block;font-size:13px;line-height:1.5}.swc-lu .c>div:first-child .p{text-align:right}",
    ".swc-badge{display:inline-block;background:#fff3cd;color:#7a5b00;border-radius:4px;padding:0 5px;font-size:11px}",
    ".swc-alert{display:flex;align-items:center;gap:12px;background:linear-gradient(90deg,#b71c1c,#e53935);color:#fff;padding:14px 16px;border-radius:10px 10px 0 0;border-bottom:4px solid #ffec02}.swc-alert.off{background:linear-gradient(90deg,#1b5e20,#43a047)}.swc-alert+.swc-head,.swc-alert+.swc-wk-h{border-radius:0}.swc-al-i{flex:none;font-size:30px;line-height:1;animation:swc-bl 1.3s ease-in-out infinite}.swc-alert.off .swc-al-i{animation:none}.swc-al-t{display:block;font-size:20px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;line-height:1.15}.swc-al-s{display:block;font-size:14px;line-height:1.3;margin-top:3px;opacity:.96}.swc-side .swc-alert{padding:10px 12px;gap:9px}.swc-side .swc-al-i{font-size:22px}.swc-side .swc-al-t{font-size:15px}.swc-side .swc-al-s{font-size:12px}@keyframes swc-bl{50%{opacity:.3}}@media(prefers-reduced-motion:reduce){.swc-al-i{animation:none}}@media(max-width:560px){.swc-al-t{font-size:17px}.swc-al-s{font-size:13px}}",
    ".swc-dly3{display:none}@media(min-width:561px){.swc-wm .swc-dly2{display:none}.swc-wm .swc-dly3{display:block;color:#b26a00;font-weight:600;font-size:12px;margin-top:2px}}",
    ".swc-dly{color:#b26a00;font-weight:600}.swc-m .s.paused,.swc-wm .ws.paused,.swc-sm .ws.paused{background:#ffe600;color:#111;font-weight:700;font-size:11px;border-radius:5px;padding:2px 4px}.swc-dly2{display:block;color:#b26a00;font-weight:600;font-size:11px;line-height:1.25;margin-top:2px}.swc-wm .wt.dl,.swc-sm .wt.dl{align-items:stretch}.swc-wm .wt.dl i,.swc-sm .wt.dl i{height:auto;min-height:16px}",
    ".swc-teams{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;margin-top:10px}",
    ".swc-team{border:1px solid #e5e5e5;border-radius:8px;padding:10px;background:#fff;cursor:pointer;display:flex;align-items:center;gap:8px}",
    ".swc-team img{width:36px;height:36px;object-fit:contain}",
    ".swc-pl{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-top:10px}",
    ".swc-p{border:1px solid #e5e5e5;border-radius:8px;overflow:hidden;background:#fff;cursor:pointer;text-align:center}",
    ".swc-ph{width:100%;aspect-ratio:3/4;object-fit:cover;background:var(--g);display:flex;align-items:center;justify-content:center;font-size:40px;color:#ccc}",
    ".swc-ph.none{aspect-ratio:auto;height:64px;font-size:22px;font-weight:700;color:var(--y);background:var(--k)}.swc-card .swc-ph.none{height:110px;aspect-ratio:auto;font-size:36px}",
    ".swc-p .n{padding:6px 6px 0;font-weight:600;font-size:14px}.swc-p .d{padding:0 6px 8px;font-size:12px;color:var(--m)}",
    ".swc-num{display:inline-block;min-width:24px;background:var(--y);color:var(--k);border-radius:4px;font-weight:700;margin-right:4px}",
    ".swc-back{border:0;background:none;color:var(--k);padding:10px 0;font-weight:600}",
    ".swc-modal{position:fixed;inset:0;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;z-index:99999;padding:16px}",
    ".swc-card{background:#fff;border-radius:12px;max-width:340px;width:100%;overflow:hidden;position:relative}",
    ".swc-card{max-height:92vh;overflow:auto}.swc-card .car-t{margin-top:8px;font-size:13px}.swc-card .car-t th{font-size:12px}.swc-card .car-t td{padding:4px 3px}.swc-card .car-t .tot td{font-weight:700;background:#fff8c4}.swc-card .swc-ph{aspect-ratio:1/1;max-height:260px}.swc-card .car-t td.l:first-child{white-space:nowrap}.swc-card .b{padding:12px 14px;border-top:4px solid var(--y)}",
    ".swc-card .x{position:absolute;top:6px;right:8px;border:0;background:rgba(0,0,0,.6);color:#fff;border-radius:50%;width:30px;height:30px}",
    ".swc-when{font-weight:400;color:var(--m);font-size:13px;margin-left:6px}.swc-fest{background:#fff8c4;border-radius:8px;padding:8px 12px;margin:10px 0;font-size:14px}.swc-round{font-size:13px;font-weight:600;color:var(--m);margin:10px 0 2px;text-transform:uppercase;letter-spacing:.3px}.swc-note{font-size:12px;color:var(--m);margin:-4px 0 10px}.swc-empty{color:var(--m);padding:16px 0}.swc-foot{font-size:12px;color:var(--m);padding:10px 0}",
    ".swc-wk-h{background:var(--k);color:var(--y);padding:12px 14px;border-radius:10px 10px 0 0;border-bottom:4px solid var(--y)}.swc-wk-h b{font-size:14px;font-weight:600;color:#fff;display:block}.swc-wk-h small{color:#ddd}.swc-wk-t{display:block;font-size:19px;font-weight:800;color:var(--y);margin-bottom:3px;line-height:1.2}.swc-wkday{color:#000;font-weight:800;font-size:16px}",
    ".swc-dfold{display:flex;align-items:center;gap:10px;background:var(--g);border-radius:10px;padding:10px 12px;margin:12px 0 4px;cursor:pointer;user-select:none}.swc-dfold:hover{background:#ececec}.swc-dfold .ic{font-size:18px;line-height:1}.swc-dfold b{display:block;font-weight:800;font-size:15px;color:#000}.swc-dfold b::first-letter{text-transform:uppercase}.swc-dfold small{display:block;color:var(--m);font-size:12px}.swc-dfold .tg{margin-left:auto;font-size:13px;font-weight:600;white-space:nowrap}.swc-side .swc-dfold{margin:6px 8px 2px;padding:7px 10px}.swc-side .swc-dfold b{font-size:13px}",
    ".swc-wm{display:grid;grid-template-columns:78px minmax(0,1fr) 56px 215px;gap:0 10px;align-items:center;padding:8px 4px;border-bottom:1px solid #e5e5e5;background:none}",
    ".swc-wm .wt{display:flex;align-items:center;gap:6px;color:var(--m);font-size:13px}.swc-wm .n{font-size:15px;line-height:1.3}.swc-wm .n .d{color:var(--m);padding:0 6px}",
    ".swc-wm .wt.big{color:var(--k);font-size:19px;font-weight:800}.swc-wm .wt.big i{flex:none;display:block;width:3px;height:20px;background:var(--y)}",
    ".swc-wm .ws{text-align:center;font-weight:700;font-size:14px;background:var(--k);color:var(--y);border-radius:6px;padding:2px 6px}",
    ".swc-wm .ws.none{background:none;color:var(--m);font-weight:400}.swc-wm .ws.live{background:#2e7d32;color:#fff;font-size:11px;font-weight:600}",
    ".swc-wm .ws small{display:block;font-weight:400;font-size:10px}.swc-wmeta{grid-column:1/-1;text-align:center;font-size:12px;color:var(--m)}.swc-wm .swc-wmeta{grid-column:auto;text-align:right;white-space:nowrap}",
    ".swc-side{max-width:340px;font-size:13px}.swc-side .swc-wk-h{padding:9px 12px;border-radius:10px 10px 0 0}.swc-side .swc-wk-h b{font-size:13px}.swc-side .swc-wk-t{font-size:16px}.swc-side .swc-day{margin:0;padding:8px 12px 3px;font-size:12px;color:var(--m)}.swc-side .swc-wkday{font-size:14px;color:#000}",
    ".swc-sm{display:grid;grid-template-columns:84px 1fr 42px;gap:2px 8px;align-items:center;padding:6px 12px;border-bottom:1px solid #eee}",
    ".swc-sm .wt{display:flex;align-items:center;gap:5px;color:var(--m);font-size:11px}.swc-sm .wt.big{color:var(--k);font-size:16px;font-weight:700}.swc-sm .wt.big i{flex:none;display:block;width:3px;height:16px;background:var(--y)}",
    ".swc-sm .n{line-height:1.3;font-size:13px}.swc-sm .ws{text-align:center;font-weight:700;font-size:12px;background:var(--k);color:var(--y);border-radius:5px;padding:2px 0}",
    ".swc-sm .ws.none{background:none;color:var(--m);font-weight:400}.swc-sm .ws.live{background:#2e7d32;color:#fff;font-size:10px;font-weight:600}.swc-sm .ws small{display:block;font-weight:400;font-size:10px}",
    ".swc-sm .swc-wmeta{grid-column:2/4;text-align:left;font-size:11px}.swc-more{padding:9px 12px;text-align:center;font-size:13px}.swc-more a{color:var(--k);text-decoration:underline}",
    "@media(max-width:560px){.swc{font-size:14px}.swc .hide-s{display:none}.swc-wm{grid-template-columns:84px minmax(0,1fr) 54px;padding:7px 2px}.swc-wm .n span{display:block}.swc-wm .n .d{display:none}.swc-wm .n{font-size:14px}.swc-wm .wt.big{font-size:17px}.swc-wm .swc-wmeta{grid-column:2/4;text-align:left;font-size:11px;white-space:normal}.swc-wkday{font-size:15px}.swc-m .s{min-width:56px;font-size:15px}.swc-tabs button{padding:8px 10px}}",
    ".swc .lv-l{display:none}.swc .lv-s{display:inline}@media(min-width:561px){.swc-wm .lv-l{display:inline}.swc-wm .lv-s{display:none}}",
    ".swc .ws small,.swc-m .s small{display:block;font-weight:400;font-size:10px;line-height:1.25;margin-top:1px;white-space:nowrap}",
    ".swc .ws.rd,.swc-m .s.rd{background:#fff;color:#111;box-shadow:inset 0 0 0 1.5px #111}.swc .ws.rd small,.swc-m .s.rd small{color:#555}",
    ".swc .ws.lv,.swc-m .s.lv{background:#1f7a2e;color:#fff}.swc .ws.lv small,.swc-m .s.lv small{color:#fff}",
    ".swc .ws.pz,.swc-m .s.pz{background:#ffe600;color:#111}.swc .ws.pz small,.swc-m .s.pz small{color:#111}",
    ".swc .ws.pr small,.swc-m .s.pr small{color:#fff}",
    ".swc-wm.lvr{grid-template-columns:78px minmax(0,1fr) 150px 215px}.swc-sm.lvr{grid-template-columns:84px 1fr 66px}",
    ".swc-lev{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:2px 14px;font-size:12px;color:var(--m);margin:4px 0 0 88px}.swc-lev b{font-weight:600;color:var(--k)}.swc-sm .swc-lev{margin-left:0;font-size:11px}.swc-m .swc-lev{margin-left:0;justify-content:center}",
    "@media(max-width:560px){.swc-wm.lvr{grid-template-columns:84px minmax(0,1fr) 78px}.swc-lev{margin-left:0}}"
  ].join("\n");

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function url(p) { return !p ? "" : /^https?:/.test(p) ? p : BASE + p; }
  // Ім'я гравця без по батькові: «Прізвище Ім'я По-батькові» → «Прізвище Ім'я» (останнє слово відкидаємо, лише якщо це по батькові).
  function pn(n) {
    var w = String(n || "").trim().split(/\s+/);
    while (w.length > 2 && /(ович|евич|йович|ьович|ич|івна|ївна|овна|евна|ічна|инична)$/i.test(w[w.length - 1])) w.pop();
    return w.join(" ");
  }
  function team(id) { return (DATA.teams && DATA.teams[id]) || { id: id, name: id || "—", logo: "", players: [] }; }
  var HIDE = ' onerror="this.style.display=\'none\'"';
  function logo(t) { return t.logo ? '<img class="lg" src="' + esc(url(t.logo)) + '" alt=""' + HIDE + ">" : ""; }
  function tname(id, link) {
    var t = team(id);
    return logo(t) + (link && DATA.teams[id] ? '<a class="lnk" data-team="' + esc(id) + '">' + esc(t.name) + "</a>" : esc(t.name));
  }
  function dayTitle(iso) {
    if (!iso) return "Дата уточнюється";
    var d = new Date(iso + "T12:00:00");
    return DAYS[d.getDay()] + ", " + d.getDate() + " " + MONTHS[d.getMonth()];
  }
  function phaseOf(stage) {
    stage = String(stage || "");
    if (/товариськ/i.test(stage)) return "Товариські матчі";
    var p = stage.split(" · ")[0].replace(/\s*(груповий етап|плей[- ]?офф)\s*$/i, "").trim();
    return p || "";
  }
  function phases(c) {
    var out = [];
    (c.stages || []).forEach(function (s) { var p = phaseOf(s.name); if (p && out.indexOf(p) < 0) out.push(p); });
    c.matches.forEach(function (m) { var p = phaseOf(m.stage); if (p && out.indexOf(p) < 0) out.push(p); });
    var fr = out.indexOf("Товариські матчі");
    if (fr >= 0) out.push(out.splice(fr, 1)[0]);  // товариські — в кінці
    return out.length > 1 ? out : [];
  }
  function inPhase(stage, ph) { return !ph || phaseOf(stage) === ph; }
  function shortDay(iso) {
    var d = new Date(iso + "T12:00:00");
    return d.getDate() + " " + MONTHS[d.getMonth()];
  }
  function isFest(catName) {
    return (DATA.categories || []).some(function (c) { return c.name === catName && c.festival; });
  }
  function findPlayer(pid) {
    for (var k in DATA.teams) {
      var ps = DATA.teams[k].players || [];
      for (var i = 0; i < ps.length; i++) if (ps[i].id === pid) return { p: ps[i], t: DATA.teams[k] };
    }
    return null;
  }

  function getJSON(path) {
    return fetch(BASE + path + "?t=" + Math.floor(Date.now() / 60000), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function alertBar(d) {  // повітряна тривога (дані сайту: alert = {on, since, clear})
    var a = d && d.alert;
    if (!a) return "";
    return '<div class="swc-alert' + (a.on ? "" : " off") + '"><span class="swc-al-i">' + (a.on ? "🚨" : "✅") + "</span><div>" + (a.on
      ? '<b class="swc-al-t">Повітряна тривога</b><span class="swc-al-s">Червоний рівень. Матчі призупинено до відбою · з ' + esc(a.since) + "</span>"
      : '<b class="swc-al-t">Відбій тривоги</b><span class="swc-al-s">Відбій о ' + esc(a.clear || "") + ". Матчі відновляться за кілька хвилин, розклад може зсунутися.</span>") + "</div></div>";
  }
  function load(force) {
    if (CUR && !force) return Promise.resolve(CUR);
    if (LOADING) return LOADING;
    var idx = SEASONS.length && !force ? Promise.resolve(SEASONS) : getJSON("archive/index.json").catch(function () { return []; });
    LOADING = Promise.all([getJSON("data.json"), idx])
      .then(function (r) { CUR = r[0]; SEASONS = r[1] || []; LOADING = null; return CUR; })
      .catch(function (e) { LOADING = null; throw e; });
    return LOADING;
  }
  function loadSeason(s) {
    if (!s) return Promise.resolve(CUR);
    if (ARCH[s]) return Promise.resolve(ARCH[s]);
    var it = SEASONS.filter(function (x) { return x.season === s; })[0];
    if (!it) return Promise.resolve(CUR);
    return getJSON(it.file).then(function (d) { ARCH[s] = d; return d; });
  }

  // ───────────── розділи ─────────────
  function viewTable(c, ph) {
    var order = phases(c);
    var st = (c.stages || []).filter(function (s) { return inPhase(s.name, ph); });
    if (order.length) st = st.slice().sort(function (a, b) {
      var pa = order.indexOf(phaseOf(a.name)), pb = order.indexOf(phaseOf(b.name));
      return pa !== pb ? pa - pb : (a.kind === "table" ? 0 : 1) - (b.kind === "table" ? 0 : 1);
    });
    if (!st.filter(function (s) { return s.kind === "table" || c.matches.some(function (m) { return m.stage.indexOf(s.name) === 0; }); }).length)
      return '<div class="swc-empty">Таблиця з’явиться після перших матчів.</div>';
    return st.map(function (s) {
      if (s.kind !== "table") return viewRounds(c, s);
      var zoneOf = function (pos) {  // 0.56.0: зони місць (жирна смужка + легенда)
        var n = parseInt(String(pos), 10), z = s.zones || [];
        for (var i = 0; i < z.length; i++) if (n >= z[i].from && n <= z[i].to) return i;
        return -1;
      };
      var rows = s.table.map(function (r) {
        var zi = zoneOf(r.pos);
        return '<tr' + (zi >= 0 ? ' class="z' + (zi % 3) + '"' : "") + "><td>" + r.pos + '</td><td class="l">' + tname(r.team, true) + "</td><td>" + r.p + '</td><td class="hide-s">' + r.w +
          '</td><td class="hide-s">' + r.d + '</td><td class="hide-s">' + r.l + '</td><td class="m">' + r.gf + "–" + r.ga + '</td><td class="hide-s">' +
          (r.gd > 0 ? "+" : "") + r.gd + "</td>" + (s.ksc ? '<td title="Коефіцієнт сили суперників">' + (r.ksc || 0) + "</td>" : "") +
          '<td class="pts">' + r.pts + (r.adj ? "*" : "") + "</td></tr>";
      }).join("");
      var note = s.note ? '<div class="swc-note">* ' + esc(s.note) + "</div>" : "";
      if (s.zones && s.zones.length) note = '<div class="swc-zones">' + s.zones.map(function (z, i) {
        return '<span class="z' + (i % 3) + '">' + (z.from === z.to ? z.from : z.from + "–" + z.to) + " місце" + (z.label ? " — " + esc(z.label) : "") + "</span>";
      }).join("") + "</div>" + note;
      if (s.fixed) note += '<div class="swc-note">Таблицю зафіксовано ' + esc(s.fixed.split("-").reverse().join(".")) + ".</div>";
      return (s.name || st.length > 1 ? "<h3>" + esc(s.name || "Таблиця") + "</h3>" : "") +
        '<table class="st"><tr><th>#</th><th class="l">Команда</th><th title="Ігри">І</th><th class="hide-s" title="Виграші">В</th><th class="hide-s" title="Нічиї">Н</th>' +
        '<th class="hide-s" title="Поразки">П</th><th class="m" title="Голи">М</th><th class="hide-s" title="Різниця">±</th>' + (s.ksc ? '<th title="Коефіцієнт сили суперників">КСС</th>' : "") + '<th title="Очки">О</th></tr>' + rows + "</table>" + note;
    }).join("");
  }

  function viewRounds(c, s) {  // плей-офф і товариські: матчі за раундами
    var ms = c.matches.filter(function (m) { return m.stage === s.name || m.stage.indexOf(s.name + " · ") === 0; });
    if (!ms.length) return "";
    var rounds = [], by = {};
    ms.forEach(function (m) {
      var r = m.stage.length > s.name.length ? m.stage.slice(s.name.length + 3) : "";
      if (!by[r]) { by[r] = []; rounds.push(r); }
      by[r].push(m);
    });
    return "<h3>" + esc(s.name) + "</h3>" + rounds.map(function (r) {
      return (r ? '<div class="swc-round">' + esc(r) + "</div>" : "") + by[r].map(function (m) { return matchRow(m, "round"); }).join("");
    }).join("");
  }

  function evBlock(m, always, full) {  // події протоколу; full (блок змагань) — голи, картки, заміни + склади; інакше (розклад) — лише голи
    var evs = (m.events || []).filter(function (e) { return full || e.type === "goal" || e.type === "own"; });
    var lu = full && m.lu ? m.lu : null;
    if (!evs.length && !lu) {
      return always ? '<div class="swc-ev"><div style="display:block;text-align:center;color:var(--m)">' + esc(m.tech ? m.tech : full ? "Подій немає" : "Голів немає") + "</div></div>" : "";
    }
    var h = evs.length ? evs.map(function (e) {
      var ic = { goal: "⚽", own: "⚽ (авт.)", yellow: "🟨", red: "🟥", sub: "🔄" }[e.type] || "";
      var nm = e.player ? (e.pid ? '<a class="lnk" data-player="' + esc(e.pid) + '">' + esc(pn(e.player)) + "</a>" : esc(pn(e.player))) : "";
      var who = e.type === "sub" ? "🔄 " + esc(pn(e.player)) + (e.out ? " ← " + esc(pn(e.out)) : "") : nm + " " + ic + (e.pen ? " (пен.)" : "");
      var mn = e.min != null ? e.min + "’" : "";
      return e.side === "h" ? '<div><span class="h">' + who + "</span><span>" + mn + "</span><span></span></div>"
        : '<div><span></span><span>' + mn + "</span><span>" + who + "</span></div>";
    }).join("") : "";
    if (lu) {
      var col = function (a) {
        return (a || []).map(function (p) { return '<div class="p">' + (p.num ? '<b>' + esc(p.num) + "</b> " : "") + esc(pn(p.name)) + (p.gk ? " 🧤" : "") + "</div>"; }).join("");
      };
      h += '<div class="swc-lu"><div class="t">Склади</div><div class="c"><div>' + col(lu.h) + "</div><div>" + col(lu.a) + "</div></div></div>";
    }
    return '<div class="swc-ev">' + h + "</div>";
  }
  // Оцінка затримки розкладу (0.47.2, до оновлення системи): поле одне, тож беремо всі категорії разом; лише сьогодні, київський час.
  // Перший ще не розпочатий матч дня, час якого минув на 15+ хв → «затримка ≈N хв» (крок 5 хв), понад 30 хв — «уточнюємо»; та сама оцінка — решті матчів дня.
  function kyivNow() {
    try {
      var o = {};
      new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
        .formatToParts(new Date()).forEach(function (x) { o[x.type] = x.value; });
      return { date: o.year + "-" + o.month + "-" + o.day, min: (+o.hour) * 60 + (+o.minute) };
    } catch (e) { var d = new Date(); return { date: isoDate(d), min: d.getHours() * 60 + d.getMinutes() }; }
  }
  function delayEst() {
    if (!DATA || DATA.archive || !DATA.categories || DATA.fc) return null;   // з 0.48.0 прогноз дає система (поля delay / exp)
    var n = kyivNow(), un = [];
    DATA.categories.forEach(function (c) { (c.matches || []).forEach(function (m) { if (m.date === n.date && m.time && m.status === "planned") un.push(m); }); });
    if (!un.length) return null;
    un.sort(function (a, b) { return a.time < b.time ? -1 : a.time > b.time ? 1 : 0; });
    var p = un[0].time.split(":"), d = n.min - ((+p[0]) * 60 + (+p[1]));
    if (d < 15 || d > 150) return null;   // понад 2,5 год — матч, схоже, не відбувся: не показуємо
    d = Math.floor(d / 5) * 5;
    return { date: n.date, d: d };
  }
  function dur(d) { return d < 60 ? d + " хв" : Math.floor(d / 60) + " год" + (d % 60 ? " " + (d % 60) + " хв" : ""); }
  function delayText(m) {
    if (!m || m.status !== "planned") return "";
    if (DATA && DATA.fc) return m.delay ? "Початок із затримкою ≈" + dur(m.delay) : "";
    var e = delayEst();
    if (!e || m.date !== e.date) return "";
    return "Початок із затримкою ≈" + dur(e.d);
  }
  function delayTag(m) {
    var t = delayText(m);
    return t ? '<span class="swc-dly">⏱ ' + t + (m && m.exp ? ", очікується о " + m.exp : "") + "</span>" : "";
  }
  // ───────────── поточний рахунок (0.63.0) ─────────────
  // Джерела: швидкий канал (DATA.live → LVD, раз на кілька секунд) або запасний — m.lv з data.json (без хвилини).
  function lvOf(m) {
    if (LVD && LVD.id && LVD.id === m.id && Date.now() - LVAT < 90000) return LVD;
    return m.lv && (m.status === "live" || m.status === "paused") ? m.lv : null;
  }
  function lvMin(lv) {
    if (lv !== LVD || !lv.mx || (lv.st !== "live" && lv.st !== "pause" && lv.st !== "break")) return 0;
    if (lv.st === "break") return 0;
    var s = (+lv.s || 0) + (lv.run ? (Date.now() - LVAT) / 1000 : 0);
    return Math.max(1, Math.min(+lv.mx, Math.floor(s / 60) + 1));
  }
  function lvView(m) {   // → { cls, html } для плашки рахунку; null — матч не в «живому» стані
    var lv = lvOf(m);
    if (!lv || !lv.st) return null;
    var sc = (lv.sc || [0, 0]).join(":"), mn = lvMin(lv), mt = mn ? " · " + mn + "’" : "";
    function two(l, sh) { return '<span class="lv-l">' + esc(l) + '</span><span class="lv-s">' + esc(sh) + "</span>"; }
    var cls = "pr", sub = "";
    if (lv.st === "wait") { cls = "rd"; sub = two("Матч скоро розпочнеться", "скоро початок"); }
    else if (lv.st === "live") { cls = "lv"; sub = two("Матч триває" + mt, "триває" + mt); }
    else if (lv.st === "break") { cls = "lv"; sub = two("Перерва", "перерва"); }
    else if (lv.st === "pause") {
      var why = lv.pz === "повітряна тривога" ? "тривога" : lv.pz === "інша причина" ? "" : lv.pz || "";
      cls = "pz"; sub = two("Пауза" + (why ? ": " + why : "") + mt, "пауза" + mt);
    }
    else if (lv.st === "end") { sub = two("Завершено", "завершено"); }
    return { cls: cls, html: esc(sc) + (sub ? "<small>" + sub + "</small>" : "") };
  }
  function lvEv(m) {   // голи під рядком; гол без автора (з табло) — «гол (команда)»
    var lv = lvOf(m);
    if (!lv || !lv.ev || !lv.ev.length || lv.st === "wait") return "";
    return '<div class="swc-lev">' + lv.ev.map(function (e) {
      var tm = esc(team(e.side === "h" ? m.home : m.away).name);
      var who = e.type === "own" ? esc(pn(e.who)) + " (авт.)" : e.who ? esc(pn(e.who)) + " (" + tm + ")" : "гол (" + tm + ")";
      return "<span>⚽ <b>" + (e.min != null ? esc(e.min) + "’" : "") + "</b> " + who + (e.pen ? " (пен.)" : "") + "</span>";
    }).join("") + "</div>";
  }
  function lvNeeded() {   // опитуємо лише в «матчеве вікно»: матч іде або починається найближчим часом
    if (!CUR || !CUR.live) return false;
    var n = kyivNow(), need = false;
    (CUR.categories || []).forEach(function (c) {
      (c.matches || []).forEach(function (m) {
        if (m.date !== n.date || m.status === "played") return;
        if (m.status === "live" || m.status === "paused") { need = true; return; }
        var p = String(m.time || "").split(":");
        if (p.length < 2) return;
        var d = (+p[0]) * 60 + (+p[1]) - n.min;
        if (d <= 40 && d >= -180) need = true;
      });
    });
    return need;
  }
  function pollLive(redraw) {
    if (document.hidden || LVSKIP > Date.now() || !lvNeeded()) return;
    fetch(CUR.live + "?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) {
        LVFAIL = 0;
        LVD = j; LVAT = Date.now();
        var key = JSON.stringify([j.id, j.st, j.sc, j.ev, j.pz, lvMin(j)]);
        if (key !== LVKEY) { LVKEY = key; redraw(); }
      })
      .catch(function () { if (++LVFAIL >= 3) { LVFAIL = 0; LVSKIP = Date.now() + 120000; } });   // швидкий канал недоступний — спокійно лишаємось на data.json
  }
  function matchRow(m, mode) {  // mode: "" — за датами; "round" — у раунді плей-офф; "tour" — у турі
    var inRound = mode === "round";
    var s, cls = "s";
    if (m.status === "played") s = esc(m.score) + (m.pens ? '<div style="font-size:11px;font-weight:400">пен. ' + esc(m.pens) + "</div>" : "");
    else if (lvView(m)) { var vm = lvView(m); s = vm.html; cls += " " + vm.cls; }
    else if (m.status === "live") { s = "триває"; cls += " live"; }
    else if (m.status === "paused") { s = "⏸ призупинено"; cls += " paused"; }
    else { s = "–"; cls += " none"; }   // ще не зіграно: прочерк (час — у підписі), як у віджеті розкладу
    var meta = [];
    if (m.stage && !inRound) meta.push(esc(m.stage));
    if (mode && m.date) meta.push(esc(dayTitle(m.date)) + (m.time && (mode === "tour" || mode === "round") ? ", " + esc(m.time) : ""));
    if (m.time && !mode) meta.push(esc(m.time));
    if (m.status === "played" && !m.approved) meta.push('<span class="swc-badge">протокол на погодженні</span>');
    if (m.tech) meta.push(esc(m.tech));
    var dly = delayTag(m);
    if (dly) meta.push(dly);
    var ev = (m.events && m.events.length) || m.lu ? evBlock(m, false, true) : "";
    if (lvOf(m) && m.status !== "played") ev = lvEv(m) + ev;
    return '<div class="swc-m"><div class="h">' + esc(team(m.home).name) + " " + logo(team(m.home)) + '</div><div class="' + cls + '">' + s +
      "</div><div>" + logo(team(m.away)) + esc(team(m.away).name) + "</div>" + (meta.length ? '<div class="swc-meta">' + meta.join(" · ") + "</div>" : "") + ev + "</div>";
  }

  function viewMatches(c, ph) {
    var ms = c.matches.filter(function (m) { return inPhase(m.stage, ph); });
    if (!ms.length) return '<div class="swc-empty">Розклад матчів ще не опубліковано.</div>';
    var cups = (c.stages || []).filter(function (s) { return s.kind === "cup"; }).map(function (s) { return s.name; });
    var hasTours = ms.some(function (m) { return m.tour != null; });
    if (!hasTours) {
      var out = "", last = null;
      ms.forEach(function (m) {
        if (m.date !== last) { out += '<div class="swc-day">' + dayTitle(m.date) + "</div>"; last = m.date; }
        out += matchRow(m);
      });
      return out;
    }
    var keys = [], by = {};
    ms.forEach(function (m) {
      var cup = cups.some(function (n) { return m.stage === n || m.stage.indexOf(n + " · ") === 0; });
      var k = m.tour != null ? "t" + m.tour : cup ? "s" + m.stage : "d" + m.date;
      if (!by[k]) { by[k] = []; keys.push(k); }
      by[k].push(m);
    });
    function block(k) {
      var list = by[k], dates = list.map(function (m) { return m.date; }).filter(Boolean).sort();
      var d1 = dates[0], d2 = dates[dates.length - 1];
      var when = !d1 ? "" : d1 === d2 ? shortDay(d1) : d1.slice(0, 7) === d2.slice(0, 7) ? +d1.slice(8) + "–" + shortDay(d2) : shortDay(d1) + " – " + shortDay(d2);
      var title = k[0] === "t" ? list[0].tour + " тур" : k[0] === "s" ? list[0].stage : dayTitle(list[0].date);
      return '<div class="swc-day">' + esc(title) + (k[0] !== "d" && when ? ' <span class="swc-when">' + esc(when) + "</span>" : "") + "</div>" +
        list.map(function (m) { return matchRow(m, k[0] === "d" ? "" : "tour"); }).join("");
    }
    // Поточний сезон: зверху актуальний тур (перший із не зіграними матчами), далі наступні за зростанням,
    // завершені тури внизу згорнутим розділом (найсвіжіший першим). Усередині туру — за часом. Архіви — як були.
    if (DATA && DATA.archive) return keys.map(block).join("");
    keys.forEach(function (k) {
      by[k].sort(function (a, b) { return ((a.date || "") + " " + (a.time || "")) < ((b.date || "") + " " + (b.time || "")) ? -1 : 1; });
    });
    var done = function (k) { return by[k].every(function (m) { return m.status === "played"; }); };
    var open = keys.filter(function (k) { return !done(k); }), fin = keys.filter(done).reverse();
    if (!open.length && fin.length) open = [fin.shift()];
    var out2 = open.map(block).join("");
    if (fin.length) {
      out2 += '<div class="swc-day swc-fold" data-fold="1">' + (FOLD ? "▾" : "▸") + " Завершені тури · " + fin.length + "</div>" + (FOLD ? fin.map(block).join("") : "");
    }
    return out2;
  }

  function viewScorers(c) {
    if (c.scorer_lists) {     // 0.64.0: категорія з лігами — окремий залік кожної ліги
      return c.scorer_lists.map(function (z) {
        return '<div class="swc-day">' + esc(z.name) + "</div>" + scorerTable(z.rows);
      }).join("") || '<div class="swc-empty">Голів ще немає.</div>';
    }
    return scorerTable(c.scorers);
  }

  function scorerTable(rows) {
    if (!rows.length) return '<div class="swc-empty">Голів ще немає.</div>';
    return '<table><tr><th>#</th><th class="l">Гравець</th><th class="l hide-s">Команда</th><th title="Голи">⚽</th><th class="hide-s" title="Ігри">І</th></tr>' +
      rows.map(function (r) {
        return "<tr><td>" + r.rank + '</td><td class="l"><a class="lnk" data-player="' + esc(r.pid) + '">' + esc(pn(r.name)) + '</a></td><td class="l hide-s">' +
          tname(r.team, true) + "</td><td><b>" + r.goals + "</b>" + (r.pen ? ' <small title="з пенальті">(' + r.pen + " пен.)</small>" : "") +
          '</td><td class="hide-s">' + r.games + "</td></tr>";
      }).join("") + "</table>";
  }

  function viewTeams(c) {
    if (!c.teams.length) return '<div class="swc-empty">Команди ще не заявлені.</div>';
    return '<div class="swc-teams">' + c.teams.map(function (id) {
      var t = team(id);
      return '<div class="swc-team" data-team="' + esc(id) + '">' + (t.logo ? '<img src="' + esc(url(t.logo)) + '" alt=""' + HIDE + ">" : "") +
        "<div><b>" + esc(t.name) + '</b><div style="font-size:12px;color:#6b6b6b">' + esc(t.club || "") + " · гравців: " + (t.players || []).length + "</div></div></div>";
    }).join("") + "</div>";
  }

  function photo(p, cls) {
    if (p.photo) return '<img class="swc-ph ' + (cls || "") + '" src="' + esc(url(p.photo)) + '" alt="" loading="lazy">';
    var ini = String(p.name || "").split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join("");
    return '<div class="swc-ph none">' + esc(ini || "⚽") + "</div>";
  }

  function viewTeam(id) {
    var t = team(id);
    var ps = t.players || [], fest = isFest(t.category);
    return '<button class="swc-back" data-back="1">← Назад</button><h3>' + logo(t) + esc(t.name) + (t.club && t.club !== t.name ? " · " + esc(t.club) : "") + "</h3>" +
      (ps.length ? '<div class="swc-pl">' + ps.map(function (p) {
        return '<div class="swc-p" data-player="' + esc(p.id) + '">' + photo(p) + '<div class="n">' + (p.num !== "" ? '<span class="swc-num">' + esc(p.num) + "</span>" : "") +
          esc(pn(p.name)) + '</div><div class="d">' + esc(p.dob) + (p.games ? " · ігор " + p.games : "") + (p.goals && !fest ? " · ⚽ " + p.goals : "") + "</div></div>";
      }).join("") + "</div>" : '<div class="swc-empty">Склад ще не подано.</div>');
  }

  function keyOf(pid) {  // гравець архіву (S + ID сайту) → гравець системи, якщо зв'язаний
    var links = (CUR && CUR.links) || {};
    return pid.charAt(0) === "S" && links[pid.slice(1)] ? links[pid.slice(1)] : pid;
  }
  function careerRows(key) {  // усі виступи гравця в поточному й архівних сезонах
    var sets = [CUR].concat(SEASONS.map(function (x) { return ARCH[x.season]; })).filter(Boolean), rows = [];
    sets.forEach(function (d) {
      for (var k in d.teams) {
        var t = d.teams[k];
        (t.players || []).forEach(function (p) {
          if (keyOf(p.id) !== key) return;
          var fest = (d.categories || []).some(function (c) { return c.name === t.category && c.festival; });
          rows.push({ season: d.season, cat: t.category, team: t.name, games: p.games || 0, goals: fest ? null : p.goals || 0, photo: p.photo });
        });
      }
    });
    rows.sort(function (a, b) { return a.season < b.season ? 1 : a.season > b.season ? -1 : 0; });
    return rows;
  }
  function showPlayer(pid) {
    var f = findPlayer(pid);
    if (!f) return;
    var p = f.p, box = document.createElement("div"), key = keyOf(p.id);
    box.className = "swc swc-modal";
    box.innerHTML = '<div class="swc-card"><button class="x" aria-label="Закрити">✕</button><div class="ph">' + photo(p) + '</div><div class="b"><b style="font-size:17px">' +
      (p.num !== "" ? '<span class="swc-num">' + esc(p.num) + "</span>" : "") + esc(p.name) + "</b><div>" + logo(f.t) + esc(f.t.name) + "</div>" +
      (p.dob ? "<div>Народження: " + esc(p.dob) + "</div>" : "") + '<div class="car"><div class="swc-note">Завантаження виступів…</div></div></div></div>';
    box.addEventListener("click", function (e) { if (e.target === box || e.target.className === "x") box.remove(); });
    document.body.appendChild(box);
    Promise.all(SEASONS.map(function (x) { return loadSeason(x.season).catch(function () { return null; }); })).then(function () {
      var rows = careerRows(key), car = box.querySelector(".car");
      if (!rows.length) rows = [{ season: (DATA && DATA.season) || "", cat: f.t.category, team: f.t.name, games: p.games || 0, goals: isFest(f.t.category) ? null : p.goals || 0 }];
      if (!p.photo) {
        var ph = rows.filter(function (r) { return r.photo; })[0];
        if (ph) box.querySelector(".ph").innerHTML = photo({ photo: ph.photo, name: p.name });
      }
      var tg = 0, tgl = 0;
      rows.forEach(function (r) { tg += r.games; tgl += r.goals || 0; });
      car.innerHTML = '<table class="car-t"><tr><th class="l">Сезон</th><th class="l">Команда</th><th title="Ігри">І</th><th title="Голи">⚽</th></tr>' +
        rows.map(function (r) {
          return '<tr><td class="l">' + esc(r.season) + '</td><td class="l">' + esc(r.team) + "</td><td>" + r.games + "</td><td>" + (r.goals == null ? "—" : r.goals) + "</td></tr>";
        }).join("") + (rows.length > 1 ? '<tr class="tot"><td class="l" colspan="2">Усього</td><td>' + tg + "</td><td>" + tgl + "</td></tr>" : "") + "</table>";
    });
  }

  // ───────────── віджет ─────────────
  function Widget(el) {
    this.el = el;
    this.cat = el.getAttribute("data-category") || "";
    this.fixedCat = !!this.cat;
    this.view = el.getAttribute("data-view") || "table";
    this.team = "";
    this.phase = "";
    this.season = el.getAttribute("data-season") || "";
    this.fixedSeason = !!this.season;
    this.ds = null;
    var self = this;
    el.addEventListener("click", function (e) { self.click(e); });
  }
  Widget.prototype.render = function () {
    var self = this;
    var d = DATA = this.ds || CUR;
    var cats = d.categories.filter(function (c) { return c.matches.length || c.teams.length; });
    if (!cats.length) cats = [{ name: "", matches: [], teams: [], stages: [], scorers: [], empty: true }];
    var c = cats.filter(function (x) { return x.name === self.cat; })[0] || cats[0];
    this.cat = c.name;
    var h = '<div class="swc">' + alertBar(d) + '<div class="swc-head"><b>' + esc(d.name) + "</b><small>" + esc([d.season + (d.archive ? " · архів" : ""), this.fixedCat ? c.name : ""].filter(Boolean).join(" · ")) + "</small></div>";
    if (!this.fixedSeason && SEASONS.length) {
      var opts = [["", (CUR.season || "Поточний") + " · поточний"]].concat(SEASONS.map(function (x) { return [x.season, x.season]; }));
      h += '<div class="swc-cats swc-seasons">' + opts.map(function (o) { return '<button data-season="' + esc(o[0]) + '"' + (o[0] === self.season ? ' class="on"' : "") + ">" + esc(o[1]) + "</button>"; }).join("") + "</div>";
    }
    if (!this.fixedCat && cats.length > 1)
      h += '<div class="swc-cats">' + cats.map(function (x) { return '<button data-cat="' + esc(x.name) + '"' + (x.name === c.name ? ' class="on"' : "") + ">" + esc(x.name) + "</button>"; }).join("") + "</div>";
    var phs = phases(c);
    if (phs.indexOf(this.phase) < 0) this.phase = "";
    if (phs.length && !this.team && (this.view === "table" || this.view === "matches"))
      h += '<div class="swc-cats swc-phases">' + [["", "Усі етапи"]].concat(phs.map(function (p) { return [p, p]; })).map(function (o) {
        return '<button data-phase="' + esc(o[0]) + '"' + (o[0] === self.phase ? ' class="on"' : "") + ">" + esc(o[1]) + "</button>"; }).join("") + "</div>";
    var views = c.festival ? VIEWS.filter(function (v) { return v[0] !== "scorers"; }) : VIEWS;
    if (c.festival && this.view === "scorers") this.view = "table";
    h += '<div class="swc-tabs">' + views.map(function (v) { return '<button data-view="' + v[0] + '"' + (v[0] === self.view && !self.team ? ' class="on"' : "") + ">" + v[1] + "</button>"; }).join("") + "</div>";
    if (c.empty) h += '<div class="swc-empty">Дані турніру з’являться незабаром.</div>';
    else if (c.festival && this.view === "table" && !this.team)
      h += '<div class="swc-fest">🎪 Фестивальний формат: команди грають без турнірної таблиці й бомбардирів.</div>' + viewMatches(c, this.phase);
    else if (this.team) h += viewTeam(this.team);
    else h += { table: viewTable, matches: viewMatches, scorers: viewScorers, teams: viewTeams }[this.view](c, this.phase);
    if (c.empty) { h = h.replace('<div class="swc-tabs">', '<div class="swc-tabs" style="display:none">'); }
    h += '<div class="swc-foot">' + (d.updated ? "Останні зміни: " + esc(d.updated) + ". " : "") + "Дані — система турніру Sokil Winter Cup.</div></div>";
    this.el.innerHTML = h;
  };
  Widget.prototype.click = function (e) {
    var t = e.target.closest ? e.target.closest("[data-season],[data-phase],[data-cat],[data-view],[data-team],[data-player],[data-back],[data-fold],.swc-m") : null;
    if (!t || !this.el.contains(t)) return;
    DATA = this.ds || CUR;
    if (t.hasAttribute("data-player")) { showPlayer(t.getAttribute("data-player")); e.stopPropagation(); return; }
    if (t.hasAttribute("data-season")) {
      var self = this, s = t.getAttribute("data-season");
      loadSeason(s).then(function (d) { self.season = s; self.ds = s ? d : null; self.team = ""; self.phase = ""; self.render(); });
      return;
    }
    if (t.hasAttribute("data-fold")) { FOLD = !FOLD; }
    else if (t.hasAttribute("data-phase")) { this.phase = t.getAttribute("data-phase"); }
    else if (t.hasAttribute("data-cat")) { this.cat = t.getAttribute("data-cat"); this.team = ""; this.phase = ""; }
    else if (t.hasAttribute("data-view")) { this.view = t.getAttribute("data-view"); this.team = ""; }
    else if (t.hasAttribute("data-team")) { this.team = t.getAttribute("data-team"); }
    else if (t.hasAttribute("data-back")) { this.team = ""; }
    else if (t.classList.contains("swc-m")) { t.classList.toggle("open"); return; }
    this.render();
  };

  // ───────────── «Розклад вікенду» (data-view="schedule") ─────────────
  // Вікенд-блок = вівторок–понеділок за датою матчу (пн — ще минулий вікенд, з вівторка — наступний).
  function isoDate(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function blockStart(iso) { var d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() - ((d.getDay() + 5) % 7)); return isoDate(d); }
  function WeekWidget(el) {
    this.el = el;
    this.cat = el.getAttribute("data-category") || "";
    this.fixedCat = !!this.cat;
    this.day = el.getAttribute("data-day") || "";  // sat | sun — лише субота чи неділя
    this.side = el.getAttribute("data-view") === "sidebar";  // вузька версія для сайдбару
    this.link = el.getAttribute("data-link") || "";
    var self = this;
    this.days = {};   // розгорнуті минулі дні (дата) — лишаються розгорнутими після автооновлення
    this.open = {};   // розкриті протоколи (id матчу) — лишаються розкритими після автооновлення
    el.addEventListener("click", function (e) {
      var pl = e.target.closest ? e.target.closest("[data-player]") : null;
      if (pl && el.contains(pl)) { DATA = CUR; showPlayer(pl.getAttribute("data-player")); e.stopPropagation(); return; }
      var fd = e.target.closest ? e.target.closest("[data-wday]") : null;
      if (fd && el.contains(fd)) {
        var dd = fd.getAttribute("data-wday");
        if (self.days[dd]) delete self.days[dd]; else self.days[dd] = 1;
        self.render();
        return;
      }
      var row = e.target.closest ? e.target.closest("[data-mid]") : null;
      if (row && el.contains(row)) {
        var id = row.getAttribute("data-mid");
        if (self.open[id]) delete self.open[id]; else self.open[id] = 1;
        row.classList.toggle("open", !!self.open[id]);
        return;
      }
      var t = e.target.closest ? e.target.closest("[data-wcat]") : null;
      if (!t || !el.contains(t)) return;
      self.cat = t.getAttribute("data-wcat");
      self.render();
    });
  }
  WeekWidget.prototype.render = function () {
    var d = DATA = CUR, self = this, all = [];
    d.categories.forEach(function (c) {
      c.matches.forEach(function (m) { if (m.date) all.push({ m: m, cat: c.name }); });
    });
    if (this.day) all = all.filter(function (x) { return new Date(x.m.date + "T12:00:00").getDay() === (self.day === "sun" ? 0 : 6); });
    var ttl = ((d.name || "Sokil Winter Cup") + " " + (d.season || "")).trim();
    var h = '<div class="swc' + (this.side ? " swc-side" : "") + '">' + alertBar(d) + '<div class="swc-wk-h"><span class="swc-wk-t">' + esc(ttl) + "</span><b>" + (this.side ? "Матчі вікенду" : "Розклад вікенду") + "</b>";
    if (!all.length) { this.el.innerHTML = h + '<small>' + esc(d.name || "Sokil Winter Cup") + '</small></div><div class="swc-empty">Розклад матчів ще не опубліковано.</div></div>'; return; }
    var blocks = {};
    all.forEach(function (x) { var k = blockStart(x.m.date); (blocks[k] = blocks[k] || []).push(x); });
    var keys = Object.keys(blocks).sort(), tb = blockStart(isoDate(new Date()));
    var key = blocks[tb] ? tb : (keys.filter(function (k) { return k > tb; })[0] || keys[keys.length - 1]);
    var list = blocks[key], dates = list.map(function (x) { return x.m.date; }).sort();
    var d1 = dates[0], d2 = dates[dates.length - 1];
    var when = d1 === d2 ? shortDay(d1) : d1.slice(0, 7) === d2.slice(0, 7) ? +d1.slice(8) + "–" + shortDay(d2) : shortDay(d1) + " – " + shortDay(d2);
    h += "<small>" + esc(this.side ? when : when + " " + d2.slice(0, 4) + " · оновлюється автоматично") + "</small></div>";
    var cats = [];
    list.forEach(function (x) { if (cats.indexOf(x.cat) < 0) cats.push(x.cat); });
    var order = d.categories.map(function (c) { return c.name; });
    cats.sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
    if (!this.side && !this.fixedCat && cats.length > 1) {
      h += '<div class="swc-cats"><button data-wcat=""' + (!this.cat ? ' class="on"' : "") + ">Усі</button>" +
        cats.map(function (c) { return '<button data-wcat="' + esc(c) + '"' + (c === self.cat ? ' class="on"' : "") + ">" + esc(c) + "</button>"; }).join("") + "</div>";
    }
    var shown = list.filter(function (x) { return !self.cat || x.cat === self.cat; });
    if (!shown.length) h += '<div class="swc-empty">У цій категорії матчів немає.</div>';
    shown.sort(function (a, b) { return (a.m.date + " " + (a.m.time || "99:99") + a.m.id) < (b.m.date + " " + (b.m.time || "99:99") + b.m.id) ? -1 : 1; });
    // Минулі дні вікенду (дата раніше за сьогодні) згорнуто в плашку «День · N ігор», розгортається натиском.
    var today = isoDate(new Date()), udates = dates.filter(function (x, i) { return dates.indexOf(x) === i; }), last = null, hide = false;
    shown.forEach(function (x) {
      var m = x.m;
      if (m.date !== last) {
        last = m.date;
        hide = false;
        if (m.date < today) {
          var dm = shown.filter(function (y) { return y.m.date === m.date; }), n = dm.length, op = !!self.days[m.date];
          var allp = dm.every(function (y) { return y.m.status === "played"; });
          var w = n % 10 === 1 && n % 100 !== 11 ? "гра" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "гри" : "ігор";
          var dn = udates.length > 1 ? " · " + (udates.indexOf(m.date) + 1) + "-й день" : "";
          h += '<div class="swc-dfold" data-wday="' + esc(m.date) + '" role="button" aria-expanded="' + op + '"><span class="ic">' + (allp ? "✓" : "•") + "</span><div><b>" + esc(dayTitle(m.date)) + (dn ? '<span style="white-space:nowrap">' + esc(dn) + "</span>" : "") +
            "</b><small>" + (allp ? "Завершено · " : "") + n + " " + w + '</small></div><span class="tg">' + (op ? "Сховати ▴" : "Показати ▾") + "</span></div>";
          hide = !op;
        } else h += '<div class="swc-day swc-wkday">' + esc(dayTitle(m.date)) + "</div>";
      }
      if (hide) return;
      var played = m.status === "played", live = m.status === "live" || m.status === "paused", time = esc(m.time || "—");
      var vw = played ? null : lvView(m);
      var dt = vw ? "" : delayText(m);
      var left = (played || live) && !vw ? '<div class="wt">' + time + "</div>" : '<div class="wt big' + (dt ? " dl" : "") + '"><i></i><span>' + time + (dt ? '<span class="swc-dly2">' + esc(dt) + (m.exp ? "<br>очікується о " + esc(m.exp) : "") + "</span>" : "") + "</span></div>";
      var mid = played ? '<div class="ws">' + esc(m.score) + (m.pens ? "<small>пен. " + esc(m.pens) + "</small>" : "") + "</div>"
        : vw ? '<div class="ws ' + vw.cls + '">' + vw.html + "</div>"
        : m.status === "paused" ? '<div class="ws paused">⏸ пауза</div>' : live ? '<div class="ws live">триває</div>' : '<div class="ws none">–</div>';
      var meta = [x.cat];
      if (m.tour != null) meta.push(m.tour + " тур");
      if (m.stage && !self.side) meta.push(m.stage);
      if (m.tech) meta.push(m.tech);
      var clk = played ? " clk" + (self.open[m.id] ? " open" : "") : "", at = played ? ' data-mid="' + esc(m.id) + '"' : "", pv = played ? evBlock(m, true) : "";
      if (vw) { clk += " lvr"; pv = lvEv(m); }
      if (self.side) {
        h += '<div class="swc-sm' + clk + '"' + at + ">" + left + '<div class="n">' + esc(team(m.home).name) + "<br>" + esc(team(m.away).name) + "</div>" + mid +
          '<div class="swc-wmeta">' + esc(meta.join(" · ")) + "</div>" + pv + "</div>";
        return;
      }
      var dl3 = dt && !played && !live ? '<div class="swc-dly3">' + esc(dt) + (m.exp ? ", очікується о " + esc(m.exp) : "") + "</div>" : "";  // широкий екран: підпис у рядок під командами
      h += '<div class="swc-wm' + clk + '"' + at + ">" + left + '<div class="n"><span>' + esc(team(m.home).name) + '</span><span class="d"> — </span><span>' + esc(team(m.away).name) +
        "</span>" + dl3 + "</div>" + mid + '<div class="swc-wmeta">' + esc(meta.join(" · ")) + "</div>" + pv + "</div>";
    });
    if (this.side) h += "</div>";
    else h += '<div class="swc-foot">' + (d.updated ? "Останні зміни: " + esc(d.updated) + ". " : "") + "Дані — система турніру Sokil Winter Cup.</div></div>";
    this.el.innerHTML = h;
  };

  function start() {
    if (!document.getElementById("swc-css")) {
      var st = document.createElement("style");
      st.id = "swc-css";
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    var els = [].slice.call(document.querySelectorAll(".sokil-wc"));
    if (!els.length) return;
    var weeks = [];
    var ws = els.filter(function (el) { return (el.getAttribute("data-view") !== "schedule" && el.getAttribute("data-view") !== "sidebar") || (weeks.push(new WeekWidget(el)), false); })
      .map(function (el) { el.innerHTML = '<div class="swc"><div class="swc-empty">Завантаження…</div></div>'; return new Widget(el); });
    weeks.forEach(function (w) { w.el.innerHTML = '<div class="swc"><div class="swc-empty">Завантаження…</div></div>'; });
    function draw() { ws.forEach(function (w) { w.render(); }); weeks.forEach(function (w) { w.render(); }); }
    function redrawLive() {   // 0.63.0: перемальовуємо лише коли змінився рахунок, стан чи хвилина; не чіпаємо відкриту картку чи вікно
      if (document.querySelector(".swc-modal")) return;
      ws.forEach(function (w) { if (!w.ds && !w.el.querySelector(".swc-m.open")) w.render(); });
      weeks.forEach(function (w) { w.render(); });
    }
    load().then(function () {
      return Promise.all(ws.map(function (w) { return w.season ? loadSeason(w.season).then(function (d) { w.ds = d === CUR ? null : d; }) : null; }));
    }).then(function () { draw(); pollLive(redrawLive); }).catch(function () {
      els.forEach(function (el) { el.innerHTML = '<div class="swc"><div class="swc-empty">Не вдалося завантажити дані турніру. Спробуйте оновити сторінку.</div></div>'; });
    });
    if (weeks.length) setInterval(function () {  // розклад вікенду — раз на хвилину
      load(true).then(function () { weeks.forEach(function (w) { w.render(); }); }).catch(function () {});
    }, 60000);
    setInterval(function () { if (CUR) pollLive(redrawLive); }, 12000);   // швидкий канал: поточний рахунок і голи, лише у «матчеве вікно»
    setInterval(function () {  // оновлення раз на 2 хвилини, якщо відкрито не картку гравця
      if (document.querySelector(".swc-modal")) return;
      load(true).then(function () { ws.forEach(function (w) { if (!w.ds && !w.el.querySelector(".swc-m.open")) w.render(); }); }).catch(function () {});
    }, 120000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
