window.__GAS_API = "https://script.google.com/macros/s/AKfycbzvM0xQbG5rCua7cbI0r4VsSvZK0yjfPbBYRh3tSZAkIQJAEB5lN4D4_7S1pETciLaS/exec";

/* === js_core === */
/* 音樂、狀態與工具、頂欄、啟動、登入、目錄。本檔是純 JavaScript，由 Index.html 的 include() 併入同一個 <script>。 */
/* ================= 古琴音樂（Web Audio 即時合成，無外部音檔） ================= */
var Qin = (function () {
  var ctx = null, master, sfxGain, musicGain, verb, playing = false, timer = null, nextT = 0, idx = 4;
  var sfxOn = true;
  // D 宮五聲音階：宮 商 角 徵 羽
  var base = 146.83, steps = [0, 2, 4, 7, 9];
  function f(i) { var o = Math.floor(i / 5), s = steps[((i % 5) + 5) % 5]; return base * Math.pow(2, o + s / 12); }
  function init() {
    if (ctx) return;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = .9; master.connect(ctx.destination);
    verb = ctx.createConvolver();
    var len = ctx.sampleRate * 3.2, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var c = 0; c < 2; c++) { var d = buf.getChannelData(c); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    verb.buffer = buf;
    var wet = ctx.createGain(); wet.gain.value = .32; verb.connect(wet); wet.connect(master);
    musicGain = ctx.createGain(); musicGain.gain.value = 0; musicGain.connect(master); musicGain.connect(verb);
    sfxGain = ctx.createGain(); sfxGain.gain.value = .55; sfxGain.connect(master); sfxGain.connect(verb);
  }
  function pluck(freq, t, dur, vel, dest) {
    var o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), o3 = ctx.createOscillator();
    var g = ctx.createGain(), lp = ctx.createBiquadFilter();
    o1.type = 'triangle'; o2.type = 'sine'; o3.type = 'sine';
    o1.frequency.setValueAtTime(freq * 1.006, t); o1.frequency.exponentialRampToValueAtTime(freq, t + .08);
    o2.frequency.value = freq * 2; o3.frequency.value = freq * 3.01;
    var g2 = ctx.createGain(); g2.gain.value = .22; var g3 = ctx.createGain(); g3.gain.value = .07;
    // 吟猱：輕微顫音
    var lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(freq * .006, t + Math.min(dur, 1.2)); lfo.connect(lg); lg.connect(o1.frequency);
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(520, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vel, t + .006);
    g.gain.exponentialRampToValueAtTime(vel * .35, t + .25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o1.connect(lp); o2.connect(g2); g2.connect(lp); o3.connect(g3); g3.connect(lp); lp.connect(g); g.connect(dest);
    [o1, o2, o3, lfo].forEach(function (o) { o.start(t); o.stop(t + dur + .05); });
  }
  function phrase(t) {
    var beat = .62, n = 5 + Math.floor(Math.random() * 5);
    pluck(f(0) / 2, t, 6, .09, musicGain);           // 低音散聲
    if (Math.random() < .6) pluck(f(3) / 2, t + .02, 5.5, .05, musicGain);
    for (var k = 0; k < n; k++) {
      idx += [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)];
      idx = Math.max(2, Math.min(12, idx));
      var dur = [1, 1, 1.5, .75, 2, .5][Math.floor(Math.random() * 6)] * beat;
      var last = k === n - 1;
      if (last) { idx = [5, 8, 10][Math.floor(Math.random() * 3)]; dur = beat * 3; }
      pluck(f(idx), t, last ? 4.5 : 2.6, .13 + Math.random() * .05, musicGain);
      if (Math.random() < .12) pluck(f(idx) * 2, t + .01, 2, .04, musicGain); // 泛音
      t += dur;
    }
    return t + 1.6 + Math.random() * 2;
  }
  function loop() {
    if (!playing) return;
    while (nextT < ctx.currentTime + 2) nextT = phrase(Math.max(nextT, ctx.currentTime + .1));
    timer = setTimeout(loop, 500);
  }
  function wood() {
    var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(1150, t); o.frequency.exponentialRampToValueAtTime(620, t + .06);
    g.gain.setValueAtTime(.32, t); g.gain.exponentialRampToValueAtTime(.0001, t + .11);
    o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + .12);
  }
  function bell() {
    var t = ctx.currentTime;
    [[784, .2], [784 * 2.76, .07], [784 * 5.4, .03], [1175, .1]].forEach(function (p, i) {
      var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = p[0];
      g.gain.setValueAtTime(.0001, t + i * .002); g.gain.exponentialRampToValueAtTime(p[1], t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + 2.2);
      o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 2.3);
    });
  }
  function gong() {
    var t = ctx.currentTime;
    [[98, .35], [98 * 2.02, .12], [98 * 2.9, .06]].forEach(function (p) {
      var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(p[0] * 1.02, t); o.frequency.exponentialRampToValueAtTime(p[0], t + 1.5);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p[1], t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + 3.5);
      o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 3.6);
    });
  }
  /** 戰鼓：低頻悶響兩聲＋鼓皮雜音（戰況轉為佔優／潰敗時） */
  function drum() {
    var t0 = ctx.currentTime;
    [0, .22].forEach(function (dt, i) {
      var t = t0 + dt, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(i ? 92 : 110, t); o.frequency.exponentialRampToValueAtTime(48, t + .35);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(i ? .5 : .7, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + .5);
      o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + .55);
      var len = ctx.sampleRate * .08, nb = ctx.createBuffer(1, len, ctx.sampleRate), d = nb.getChannelData(0);
      for (var k = 0; k < len; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / len, 3);
      var ns = ctx.createBufferSource(), ng = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
      ns.buffer = nb; ng.gain.value = .25; ns.connect(lp); lp.connect(ng); ng.connect(sfxGain); ns.start(t);
    });
  }
  return {
    toggle: function () {
      init(); if (!ctx) return false; ctx.resume();
      playing = !playing;
      musicGain.gain.cancelScheduledValues(ctx.currentTime);
      musicGain.gain.linearRampToValueAtTime(playing ? .75 : 0, ctx.currentTime + 1.2);
      if (playing) { nextT = ctx.currentTime + .2; loop(); } else clearTimeout(timer);
      return playing;
    },
    isOn: function () { return playing; },
    setSfx: function (v) { sfxOn = v; },
    sfx: function (kind) {
      if (!sfxOn) return; init(); if (!ctx) return; ctx.resume();
      ({ wood: wood, bell: bell, gong: gong, drum: drum }[kind] || wood)();
    }
  };
})();

/* ================= 狀態與工具 ================= */
var S = { token: null, user: null, home: null, chap: null, teacher: null, tdata: null, draftTimer: null, vert: false };
var FONTS = {
  serif: { label: '明體', css: "'Noto Serif TC','PMingLiU','新細明體',serif" },
  kai: { label: '楷體', css: "'LXGW WenKai TC','標楷體',serif" },
  dfkai: { label: '標楷體', css: "'BiauKai','DFKai-SB','標楷體','TW-Kai','Kaiti TC','LXGW WenKai TC',serif" },
  sans: { label: '黑體', css: "'Noto Sans TC','Microsoft JhengHei','微軟正黑體','PingFang TC',sans-serif" }
};
var PREF = (function () { var p = {}; try { p = JSON.parse(localStorage.getItem('sg_pref') || '{}'); } catch (e) { } return { font: p.font || 'serif', fs: p.fs || 18, lh: p.lh || 2.05, vert: !!p.vert, pn: p.pn !== false, bfMini: !!p.bfMini, view: { txt: !p.view || p.view.txt !== false, bf: !p.view || p.view.bf !== false, quiz: !p.view || p.view.quiz !== false } }; })();
S.vert = PREF.vert;
function applyPref() {
  var r = document.documentElement.style;
  r.setProperty('--fs', PREF.fs + 'px'); r.setProperty('--lh', PREF.lh); r.setProperty('--read-font', (FONTS[PREF.font] || FONTS.serif).css);
  document.documentElement.classList.toggle('pnoff', !PREF.pn);
  try { localStorage.setItem('sg_pref', JSON.stringify(PREF)); } catch (e) { }
}
applyPref();
var CN = '〇一二三四五六七八九十';
function cnum(n) { if (n <= 10) return CN[n]; if (n < 20) return '十' + (n % 10 ? CN[n % 10] : ''); var t = Math.floor(n / 10), u = n % 10; if (n < 100) return CN[t] + '十' + (u ? CN[u] : ''); return String(n); }
var SANGUO_ARCS = [
  { id: 'hero', n: '一', title: '群雄逐鹿', sub: '桃園結義・討董呂布', from: 1, to: 20, seal: '逐鹿' },
  { id: 'guandu', n: '二', title: '官渡爭鋒', sub: '煮酒英雄・掃平河北', from: 21, to: 33, seal: '官渡' },
  { id: 'chibi', n: '三', title: '三顧赤壁', sub: '臥龍出山・火燒連環', from: 34, to: 50, seal: '赤壁' },
  { id: 'tripod', n: '四', title: '鼎足稱尊', sub: '取川漢中・魏蜀並立', from: 51, to: 80, seal: '鼎足' },
  { id: 'north', n: '五', title: '征吳北伐', sub: '夷陵託孤・星落五丈', from: 81, to: 104, seal: '北伐' },
  { id: 'jin', n: '六', title: '三分歸晉', sub: '高平陵變・天下歸一', from: 105, to: 120, seal: '歸晉' }
];
function arcOf(ch) { for (var i = 0; i < SANGUO_ARCS.length; i++) if (ch >= SANGUO_ARCS[i].from && ch <= SANGUO_ARCS[i].to) return SANGUO_ARCS[i]; return SANGUO_ARCS[SANGUO_ARCS.length - 1]; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function $(s, el) { return (el || document).querySelector(s); }
function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
function toast(msg, ms) { var t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, ms || 2200); }
function view(html) { var rp = $('#rprog'); if (rp) rp.remove(); if (S.ev) evStop(); var v = $('#view'); v.classList.remove('wide-map'); v.innerHTML = html; window.scrollTo(0, 0); }
function loading(msg) { view('<div class="loading">' + esc(msg || '展卷中') + '</div>'); }
var _stCache = {};
function fetchStatic(path) {
  if (_stCache[path]) return Promise.resolve(_stCache[path]);
  return fetch(path, { cache: 'default' }).then(function (r) {
    if (!r.ok) throw new Error('靜態資料載入失敗：' + path);
    return r.json();
  }).then(function (j) { _stCache[path] = j; return j; });
}
function call(fn) {
  var args = Array.prototype.slice.call(arguments, 1);
  // GitHub Pages 靜態高速模式（無 google.script.run）
  if (window.__GAS_API && !(window.google && google.script && google.script.run)) {
    if (fn === 'apiImage' && args[0] && String(args[0]).indexOf('embed:') === 0) {
      return Promise.resolve('https://raw.githubusercontent.com/s90194yeu-collab/sanguo-reading-quiz/main/assets/illus/' + String(args[0]).slice(6) + '.jpg');
    }
    if (fn === 'apiGuestHome') {
      return fetchStatic('data/catalog.json').then(function (c) {
        return { chapters: c.chapters.map(function (x) { return Object.assign({ guest: true }, x); }), progress: {}, ann: [], board: null };
      });
    }
    if (fn === 'apiGuestChapter') {
      return Promise.all([fetchStatic('data/ch/' + Number(args[0]) + '.json'), fetchStatic('data/art.json')]).then(function (arr) {
        return Object.assign({ art: arr[1] }, arr[0]);
      });
    }
    if (fn === 'apiGuestCodex') return fetchStatic('data/codex.json');
    if (fn === 'apiGuestAtlas') return fetchStatic('data/atlas.json');
    if (fn === 'apiCodex' && (S.teacher || (S.user && S.user.allUnlocked))) {
      return fetchStatic('data/codex.json').then(function (d) { return Object.assign({ allUnlocked: true }, d); });
    }
    if (fn === 'apiAtlas' && (S.teacher || (S.user && S.user.allUnlocked))) {
      return fetchStatic('data/atlas.json').then(function (d) { return Object.assign({ allUnlocked: true }, d); });
    }
    if (fn === 'apiInit' && !args[0]) {
      return fetchStatic('data/catalog.json').then(function (c) {
        return {
          title: c.title, subtitle: c.subtitle, allowRegister: true, googleClientId: c.googleClientId || '',
          googleOAuthUrl: '', user: null, token: null, guest: true, guestAll: true,
          guestChapters: c.chapters.map(function (x) { return x.ch; }), about: c.about || {},
          home: { chapters: c.chapters.map(function (x) { return Object.assign({ guest: true }, x); }), progress: {}, ann: [], board: null }
        };
      });
    }
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var tm = setTimeout(function () { if (ctrl) ctrl.abort(); }, 25000);
    return fetch(window.__GAS_API, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ fn: fn, args: args }),
      redirect: 'follow',
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { clearTimeout(tm); return r.json(); }).then(function (j) {
      if (!j || !j.ok) throw new Error((j && j.error) || '伺服器回應異常');
      return j.data;
    }, function (err) {
      clearTimeout(tm);
      if (err && err.name === 'AbortError') throw new Error('伺服器連線逾時，請稍後再試。');
      throw err;
    });
  }
  return new Promise(function (res, rej) {
    var done = false;
    var timer = setTimeout(function () {
      if (done) return; done = true;
      rej(new Error('伺服器回應逾時。若您在同一瀏覽器同時登入多個 Google 帳號（如私人 Gmail 與學校信箱），Apps Script 可能攔截背景連線，建議改用單一 Google 帳號分頁或無痕視窗開啟。'));
    }, 22000);
    var r = google.script.run.withSuccessHandler(function (v) {
      if (done) return; done = true; clearTimeout(timer); res(v);
    }).withFailureHandler(function (e) {
      if (done) return; done = true; clearTimeout(timer); rej(e && e.message ? e : new Error(String(e)));
    });
    r[fn].apply(r, args);
  });
}
function fail(e) {
  var m = (e && e.message) || String(e);
  if (/重新登入|逾時/.test(m)) { logout(true); toast(m, 3000); return; }
  modal('<h3>出了點狀況</h3><p>' + esc(m) + '</p><div class="mbtns"><button class="btn" onclick="closeModal()">知道了</button></div>');
}
function modal(html, cls) { var m = $('#modal'); m.innerHTML = '<div class="mbox scrollpanel ' + (cls || '') + '">' + html + '</div>'; m.classList.add('show'); }
function closeModal() { $('#modal').classList.remove('show'); }
$('#modal').addEventListener('click', function (e) { if (e.target.id === 'modal') closeModal(); });
function typeCls(t) { return { '劇情': 't1', '文意理解': 't1', '人物': 't2', '意象': 't3', '概念': 't3', '修辭': 't4' }[t] || 't1'; }

/* ================= 頂欄 ================= */
$('#btnMusic').onclick = function () { var on = Qin.toggle(); this.classList.toggle('on', on); store('sg_music', on ? '1' : '0'); };
$('#btnSfx').onclick = function () { var on = !this.classList.contains('on'); this.classList.toggle('on', on); Qin.setSfx(on); store('sg_sfx', on ? '1' : '0'); };
if (store('sg_sfx') === '0') { $('#btnSfx').classList.remove('on'); Qin.setSfx(false); }
// 瀏覽器規定須先互動才能出聲：記得上次開著琴音，就在第一次點擊時接續
document.addEventListener('pointerdown', function first(e) {
  document.removeEventListener('pointerdown', first, true);
  if (e && e.target && e.target.closest && e.target.closest('#btnMusic')) return;   // 直接點「琴音」鈕時交給按鈕自己切換，避免先開後關
  if (store('sg_music') === '1' && !Qin.isOn()) { Qin.toggle(); $('#btnMusic').classList.add('on'); }
}, true);
$('#btnHome').onclick = function () { if (S.demo) stopDemo(); if (S.chap && S.chap.preview) { S.guest = !!S.guestBak; S.chap = null; S.tTab = 'rv'; S.rv = null; return renderTeacher(); } goHome(); };
$('#btnTeacher').onclick = function () { if (!S.teacher) return; if (S.demo) stopDemo(); if (S.chap && S.chap.preview) { S.guest = !!S.guestBak; S.chap = null; } S.tTab = S.tTab || 'ov'; renderTeacher(); };
$('#brand').onclick = function () { if (S.teacher) renderTeacher(); else if (S.user || S.guest) goHome(); };
$('#btnLogout').onclick = function () { logout(); };
function setTop() {
  var logged = !!(S.user || S.teacher || S.guest);
  $('#btnTeacher').classList.toggle('hidden', !S.teacher);
  $('#btnHome').classList.toggle('hidden', !logged);
  $('#btnLogout').classList.toggle('hidden', !logged);
  $('#btnHome').textContent = '目錄';
  $('#btnLogout').textContent = S.guest ? '登入' : '登出';
  $('#who').textContent = S.teacher ? ((S.teacherSchool ? S.teacherSchool + '・' : '') + '教師' + (S.teacherEmail ? '（' + S.teacherEmail + '）' : '後台')) : S.guest ? '免登入閱讀（不記成績）' : S.user ? ((S.user.school ? S.user.school + ' ' : '') + S.user.cls + ' ' + (S.user.seat ? S.user.seat + '號 ' : '') + S.user.name) : '';
}
function logout(silent) {
  if (typeof TTS !== 'undefined') TTS.stop();
  flushDraft();
  var wasGuest = S.guest;
  S.token = S.user = S.teacher = S.teacherEmail = S.teacherSchool = S.tSch = S.home = S.chap = S.tdata = S._tqAll = S._tqP = S._fullParas = null; S.guest = false; store('sg_token', null); store('sg_snap', null); setTop(); renderLogin();
  if (!silent && !wasGuest) toast('已登出，後會有期');
}

/* ================= 啟動 ================= */
var __bootAuth = window.__BOOT_AUTH || null;
var __bootInit = window.__BOOT_INIT || null;
if (__bootAuth && __bootAuth.token) store('sg_token', __bootAuth.token);

function applyInitPayload(d, fromSnap) {
  if (!d) return false;
  if (d.title) { $('#siteTitle').textContent = d.title; document.title = d.title; }
  if (d.subtitle !== undefined) $('#siteSub').textContent = d.subtitle;
  if (d.allowRegister !== undefined) S.allowRegister = d.allowRegister;
  S.googleClientId = d.googleClientId || S.googleClientId || '';
  S.googleOAuthUrl = d.googleOAuthUrl || S.googleOAuthUrl || '';
  S.guestChapters = d.guestChapters || S.guestChapters || [];
  if (d.guestAll !== undefined) S.guestAll = !!d.guestAll;
  if (d.about) S.about = d.about;
  if (d.teacher) {
    S.teacher = d.token; S.token = d.token; S.user = null; S.guest = false;
    S.teacherEmail = d.email || ''; S.teacherSchool = d.teacherSchool || '';
    if (d.home) S.home = d.home;
    store('sg_token', d.token); setTop();
    if (!fromSnap) {
      if (__bootAuth && __bootAuth.notice) toast(__bootAuth.notice);
      else if (d.auto && d.email) toast('已以' + (S.teacherSchool ? ' ' + S.teacherSchool : '') + ' 教師信箱 ' + d.email + ' 自動登入');
    }
    if (d.tdata) { S.tdata = d.tdata; S._tqAll = !d.tdata.lite; S._tqP = null; drawTeacher(); }
    else renderTeacher();
    return true;
  }
  if (d.user) {
    S.token = d.token; S.user = d.user; S.guest = false; S.home = d.home;
    store('sg_token', d.token);
    if (!fromSnap) {
      try { store('sg_snap', JSON.stringify({ token: d.token, user: d.user, home: d.home, title: d.title, subtitle: d.subtitle })); } catch (e) { }
      if (__bootAuth && __bootAuth.notice) toast(__bootAuth.notice);
      else if (d.auto) toast('已用 ' + d.email + ' 自動登入');
    }
    setTop(); renderHome();
    return true;
  }
  if (__bootAuth && __bootAuth.error) { renderLogin(); var er = $('#err'); if (er) er.textContent = __bootAuth.error; return true; }
  if (d.guest && d.home) {
    S.guest = true; S.home = d.home; setTop(); renderHome();
    return true;
  }
  return false;
}

(function bootApp() {
  var savedTok = store('sg_token');
  // 1. 若伺服器 doGet 已直接認出教師或學生，或本機無舊 token（訪客／登入頁），直接 0 秒渲染免二次連線！
  if (__bootInit) {
    if (__bootInit.teacher || __bootInit.user || !savedTok || savedTok === __bootInit.token) {
      if (!applyInitPayload(__bootInit, false)) renderLogin();
      return;
    }
    // 預先套用標題與公開設定
    $('#siteTitle').textContent = __bootInit.title || '三國演義・閱讀試煉';
    $('#siteSub').textContent = __bootInit.subtitle || '';
    S.allowRegister = __bootInit.allowRegister; S.googleClientId = __bootInit.googleClientId || '';
    S.googleOAuthUrl = __bootInit.googleOAuthUrl || ''; S.guestChapters = __bootInit.guestChapters || [];
    S.guestAll = !!__bootInit.guestAll; S.about = __bootInit.about || {};
  }
  // 2. 若本機有上次學生的快取快照，先 0 秒顯示目錄，背景靜默更新最新成績
  var paintedSnap = false;
  if (savedTok) {
    try {
      var snap = JSON.parse(store('sg_snap') || 'null');
      if (snap && snap.token === savedTok && snap.user && snap.home) {
        paintedSnap = applyInitPayload(snap, true);
      }
    } catch (e) { }
  }
  var tryInit = function (attempt) {
    call('apiInit', savedTok).then(function (d) {
      if (!applyInitPayload(d, false)) { store('sg_snap', null); renderLogin(); }
    }).catch(function (e) {
      if (attempt < 1) return tryInit(attempt + 1);
      if (paintedSnap) return;
      if (__bootInit && __bootInit.guest && __bootInit.home) {
        store('sg_token', null); store('sg_snap', null);
        applyInitPayload(__bootInit, false);
        toast('原登入連線逾時，已先切換為目錄瀏覽模式', 3500);
        return;
      }
      view('<div class="scrollpanel" style="max-width:560px;margin:30px auto;text-align:center"><h3>連線較慢或被瀏覽器攔截</h3><p style="line-height:1.8">' + esc(e.message) + '</p>' +
        '<div class="mbtns" style="justify-content:center"><button class="btn" id="btnRetryBoot">重新連線</button>' +
        (__bootInit && __bootInit.home ? '<button class="btn ghost" id="btnGuestFallback">先看章回目錄</button>' : '') + '</div></div>');
      if ($('#btnRetryBoot')) $('#btnRetryBoot').onclick = function () { loading('重新展卷中'); tryInit(1); };
      if ($('#btnGuestFallback')) $('#btnGuestFallback').onclick = function () { store('sg_token', null); applyInitPayload(__bootInit, false); };
    });
  };
  tryInit(0);
})();

/* ================= 登入／註冊 ================= */
function onGoogleCredential(resp) {
  if (!resp || !resp.credential) return;
  loading('驗證 Google 身分');
  call('apiGoogleLogin', resp.credential).then(function (d) {
    if (d.teacher) {
      S.teacher = d.token; S.token = d.token; S.user = null; S.teacherEmail = d.email || ''; S.teacherSchool = d.teacherSchool || '';
      store('sg_token', d.token); setTop(); Qin.sfx('gong');
      toast('歡迎' + (S.teacherSchool ? ' ' + S.teacherSchool : '') + ' 教師 ' + (d.email || '') + '（全內容已解鎖）');
      if (d.tdata) { S.tdata = d.tdata; S._tqAll = !d.tdata.lite; S._tqP = null; drawTeacher(); }
      else renderTeacher();
      return;
    }
    afterLogin(d);
  }).catch(function (e) { renderLogin(); var er = $('#err'); if (er) er.textContent = e.message; else fail(e); });
}
function renderGsiBtn(tries) {
  var el = $('#gSignIn'); if (!el || !S.googleClientId) return;
  if (!(window.google && google.accounts && google.accounts.id)) {
    if ((tries || 0) < 25) setTimeout(function () { renderGsiBtn((tries || 0) + 1); }, 160);
    return;
  }
  if (S._gsiCid !== S.googleClientId) {
    google.accounts.id.initialize({ client_id: S.googleClientId, callback: onGoogleCredential });
    S._gsiCid = S.googleClientId;
  }
  el.innerHTML = '';
  google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', width: 320, text: 'signin_with', locale: 'zh-TW' });
}
function renderLogin(tab) {
  tab = tab || 'stu';
  var tabs = '<div class="tabs"><button class="tab ' + (tab === 'stu' ? 'on' : '') + '" data-t="stu">學生登入</button>' +
    (S.allowRegister ? '<button class="tab ' + (tab === 'reg' ? 'on' : '') + '" data-t="reg">自行註冊</button>' : '') +
    '<button class="tab ' + (tab === 'tea' ? 'on' : '') + '" data-t="tea">教師後台</button></div>';
  var body = '';
  if (tab === 'stu') body =
    '<form id="fLogin"><div class="field"><label>帳號（學號）</label><input name="account" autocomplete="username" required></div>' +
    '<div class="field"><label id="pwLabel">密碼（第一次登入可先留空，直接按「入卷」）</label><input name="password" type="password" autocomplete="current-password" placeholder="首次登入可先不填"></div>' +
    '<div class="field hidden" id="nameRow"><label>第一次登入：請輸入名單上的姓名以確認身分</label><input name="name" placeholder="請輸入真實姓名"></div>' +
    '<div class="err" id="err"></div><button class="btn wide">入　卷</button></form>' +
    '<p class="note">名單內的同學：第一次登入只要輸入學號按「入卷」，即可接著驗證姓名並自訂一組新密碼（至少 4 字）。忘記密碼請找老師清空後重設。</p>';
  if (tab === 'reg') body =
    '<form id="fReg"><div class="row2"><div class="field"><label>帳號（英數字）</label><input name="account" required></div>' +
    '<div class="field"><label>密碼（至少4字）</label><input name="password" type="password" required></div></div>' +
    '<div class="row2"><div class="field"><label>姓名</label><input name="name" required></div><div class="field"><label>學校</label><input name="school" placeholder="預設：南山高中"></div></div>' +
    '<div class="row2"><div class="field"><label>班級</label><input name="cls" placeholder="例：301"></div><div class="field"><label>座號</label><input name="seat"></div></div>' +
    '<div class="err" id="err"></div><button class="btn wide jade">建　檔</button></form>' +
    '<p class="note">不在老師名單上的讀者可以在這裡建立帳號，作答紀錄一樣會保存。</p>';
  if (tab === 'tea') body =
    '<form id="fTea"><div class="field"><label>教師密碼</label><input name="pw" type="password" required></div>' +
    '<div class="err" id="err"></div><button class="btn wide">升　帳</button></form>' +
    '<p class="note">' + (S.googleOAuthUrl || S.googleClientId ? '授權教師信箱（如 @gm.nssh.ntpc.edu.tw 南山高中、@tea.chjhs.tp.edu.tw 靜心高中）可直接點上方 Google 帳號登入，或用密碼進入。' : '若需在公開網址使用各校 Google 帳號一鍵登入，請於試算表「設定」填入「Google登入ClientID」與「Google登入ClientSecret」。') + '</p>';
  var gbox = S.googleOAuthUrl
    ? '<div class="gbox"><a class="btn wide ghost" id="btnGoogleOAuth" target="_top" href="' + esc(S.googleOAuthUrl) + '">使用學校／個人 Google 帳號登入</a><p class="note">南山（@gm.nssh.ntpc.edu.tw）、靜心（@tea.chjhs.tp.edu.tw）教師或名單內同學可直接點此登入</p></div>'
    : S.googleClientId
      ? '<div class="gbox"><div id="gSignIn" class="gsign"></div><p class="note">教師（授權信箱）或名單內同學可直接用 Google 帳號登入</p></div>'
      : '';
  var gLabel = (S.guestAll || (S.guestChapters && S.guestChapters.length > 5))
    ? '免註冊、免登入　直接進入全書目錄閱讀'
    : ('免註冊、免登入　直接試閱' + (S.guestChapters || []).map(function (n) { return '第' + cnum(n) + '回'; }).join('、'));
  var guest = S.guestChapters && S.guestChapters.length ? '<div class="guestbox"><button class="btn wide jade" id="btnGuest">' + gLabel +
    '</button><button class="btn wide ghost demo-start" id="btnDemo">▶ 展示模式（電腦自動示範）</button><p class="note">免登入即可閱讀並作答；作答成績不寫入雲端紀錄，答案與書籤暫存在這台裝置。要累積成績請在下方登入。</p></div>' : '';
  view('<div class="loginwrap scrollpanel"><p class="poemline">滾滾長江東逝水　浪花淘盡英雄</p>' + guest + gbox + tabs + body + '</div>');
  renderGsiBtn(0);
  if ($('#btnGuest')) $('#btnGuest').onclick = function () { Qin.sfx('wood'); S.guest = true; setTop(); goHome(); };
  if ($('#btnDemo')) $('#btnDemo').onclick = function () { startDemo(); };
  $$('.tab').forEach(function (b) { b.onclick = function () { Qin.sfx('wood'); renderLogin(b.dataset.t); }; });
  var fL = $('#fLogin'), fR = $('#fReg'), fT = $('#fTea');
  if (fL) (function (f) { f.onsubmit = function (e) {
    e.preventDefault(); var b = $('button', f); b.disabled = true; $('#err').textContent = '';
    call('apiLogin', f.account.value, f.password.value, f.elements['name'].value).then(function (d) {
      b.disabled = false;
      if (d.needSetup) {
        $('#nameRow').classList.remove('hidden');
        var pl = $('#pwLabel'); if (pl) pl.textContent = '請設定你的新密碼（至少 4 字，以後都用這組）';
        f.password.placeholder = '請輸入 4 字以上的新密碼';
        if (!f.password.value) {
          $('#err').textContent = '這是你第一次登入！請填寫「新密碼（至少 4 字）」與「姓名」，再按一次「入卷」。';
          f.password.focus();
        } else {
          $('#err').textContent = '這是你第一次登入，請輸入姓名以確認身分。';
          f.elements['name'].focus();
        }
        return;
      }
      afterLogin(d);
    }).catch(function (e) { b.disabled = false; $('#err').textContent = e.message; });
  }; })(fL);
  if (fR) (function (f) { f.onsubmit = function (e) {
    e.preventDefault(); var b = $('button', f); b.disabled = true; $('#err').textContent = '';
    call('apiRegister', { account: f.account.value, password: f.password.value, name: f.elements['name'].value, school: f.school.value, cls: f.cls.value, seat: f.seat.value })
      .then(afterLogin).catch(function (e) { b.disabled = false; $('#err').textContent = e.message; });
  }; })(fR);
  if (fT) (function (f) { f.onsubmit = function (e) {
    e.preventDefault(); var b = $('button', f); b.disabled = true; $('#err').textContent = '';
    call('apiTeacherLogin', f.pw.value).then(function (d) {
      S.teacher = d.token; S.token = d.token; S.teacherEmail = ''; S.teacherSchool = ''; S.tSch = null; store('sg_token', d.token); setTop(); Qin.sfx('gong');
      if (d.tdata) { S.tdata = d.tdata; S._tqAll = !d.tdata.lite; S._tqP = null; drawTeacher(); }
      else renderTeacher();
    }).catch(function (e) { b.disabled = false; $('#err').textContent = e.message; });
  }; })(fT);
}
function afterLogin(d) {
  S.teacher = null; S.teacherEmail = ''; S.token = d.token; S.user = d.user; S.home = d.home; store('sg_token', d.token); setTop(); Qin.sfx('gong');
  toast('歡迎，' + d.user.name); renderHome();
}

/* ================= 目錄 ================= */
function goHome() {
  if (typeof TTS !== 'undefined') TTS.stop();
  if (S.chap && S.chap.preview) { S.guest = !!S.guestBak; S.chap = null; S.tTab = 'rv'; S.rv = null; return renderTeacher(); }
  flushDraft();
  if (S.guest) {
    if (S.home) return renderHome();
    loading('翻回目錄'); return call('apiGuestHome').then(function (h) { S.home = h; renderHome(); }).catch(fail);
  }
  if (!S.token) return renderLogin();
  if (S.teacher && S.home && S.home.teacher) return renderHome();
  if (S.home) {
    renderHome();
    call('apiHome', S.token).then(function (h) { S.home = h; if (!$('#txt') && !S.chap) renderHome(); }).catch(function () { });
    return;
  }
  loading('翻回目錄');
  call('apiHome', S.token).then(function (h) { S.home = h; renderHome(); }).catch(fail);
}
function cardHTML(c, h, isT, mustMap) {
  var p = h.progress[c.ch] || {}, stamp = '', st = '未讀';
  if (isT) {
    var unpub = c.status && c.status !== '上架';
    if (unpub || c.open === false) stamp = '<div class="stamp tea">' + esc(unpub ? c.status : '未開放') + '</div>';
    st = '共 ' + c.qn + ' 題・全解鎖';
  } else {
    if (p.submitted) { stamp = '<div class="stamp">' + p.best + '/' + c.qn + '<br>已閱</div>'; st = '作答 ' + p.tries + ' 次'; }
    else if (p.hasDraft) { stamp = '<div class="stamp draft">存檔<br>中</div>'; st = '尚未交卷'; }
  }
  var lock = S.guest && !c.guest;
  if (S.guest) {
    var allG = S.guestAll || (h.chapters && h.chapters.every(function (x) { return x.guest; }));
    stamp = (!allG && c.guest) ? '<div class="stamp draft">試讀</div>' : '';
    st = c.guest ? (allG ? '免登入閱讀' : '免登入') : '登入後閱讀';
  }
  var t = c.title.split(/\s+/), must = !S.guest && !isT && mustMap[c.ch] && !p.submitted;
  return '<div class="card' + (lock ? ' locked' : '') + '" data-ch="' + c.ch + '">' + (must ? '<div class="must">必讀</div>' : '') + '<div class="no">' + esc(c.num) + '</div><div class="vt"><span>' + esc(t[0] || '') +
    '</span><span>' + esc(t[1] || '') + '</span></div>' + stamp + '<div class="st' + (stamp ? '' : ' c') + '">' + st + '</div></div>';
}
function catalogHTML(h, isT) {
  var chs = h.chapters || [];
  if (!chs.length) return '<div class="cards"><p>老師尚未開放任何回目。</p></div>';
  var mustMap = mustSet(h), byArc = {}, nextCh = 0;
  SANGUO_ARCS.forEach(function (a) { byArc[a.id] = []; });
  chs.forEach(function (c) {
    byArc[arcOf(c.ch).id].push(c);
    var p = h.progress[c.ch];
    if (!nextCh && (!isT && (!p || !p.submitted) && (!S.guest || c.guest))) nextCh = c.ch;
  });
  var cur = S.homeArc || 'all';
  if (cur !== 'all' && !(byArc[cur] && byArc[cur].length)) cur = 'all';
  var tabs = '<button type="button" class="chip' + (cur === 'all' ? ' on' : '') + '" data-arc-filter="all">全書回目（' + chs.length + '）</button>' +
    SANGUO_ARCS.filter(function (a) { return byArc[a.id].length > 0; }).map(function (a) {
      return '<button type="button" class="chip' + (cur === a.id ? ' on' : '') + '" data-arc-filter="' + a.id + '">' + esc(a.n + '・' + a.title) + '（' + byArc[a.id].length + '）</button>';
    }).join('');
  var resumeBtn = nextCh ? '<button type="button" class="chip on" data-goch="' + nextCh + '">' + (S.guest ? (S.guestAll ? '開始閱讀' : '試讀') : '續讀') + '：' + esc(chName(h, nextCh)) + ' →</button>' : '';
  var fold = S.arcFold || (S.arcFold = {});
  var secs = SANGUO_ARCS.filter(function (a) { return byArc[a.id].length && (cur === 'all' || cur === a.id); }).map(function (a) {
    var list = byArc[a.id], doneN = 0, pubN = 0;
    list.forEach(function (c) {
      if (h.progress[c.ch] && h.progress[c.ch].submitted) doneN++;
      if (!(c.status && c.status !== '上架') && c.open !== false) pubN++;
    });
    var folded = cur === 'all' && !!fold[a.id];
    var statTxt = isT ? ('開放 ' + pubN + '／建置 ' + list.length + ' 回') : (S.guest ? ('本卷 ' + list.length + ' 回') : ('已讀 ' + doneN + '／' + list.length + ' 回'));
    var ctrl = (cur === 'all'
      ? '<button type="button" class="pg-more" data-arc-filter="' + a.id + '">只看本卷</button><button type="button" class="pg-more" data-arc-fold="' + a.id + '">' + (folded ? '展開 ▾' : '收合 ▴') + '</button>'
      : '<button type="button" class="pg-more" data-arc-filter="all">← 返回全書</button>');
    return '<section class="arc-sec"><div class="arc-head"><div><h3>第' + esc(a.n) + '卷・' + esc(a.title) + '<span>第 ' + a.from + '–' + a.to + ' 回｜' + esc(a.sub) + '</span></h3></div>' +
      '<div class="arc-meta"><span>' + statTxt + '</span>' + ctrl + '</div></div>' +
      (folded ? '' : '<div class="cards">' + list.map(function (c) { return cardHTML(c, h, isT, mustMap); }).join('') + '</div>') + '</section>';
  }).join('');
  var missing = SANGUO_ARCS.filter(function (a) { return byArc[a.id].length < (a.to - a.from + 1); });
  var tail = (cur === 'all' && missing.length)
    ? '<div class="arc-tail">全書百二十回大劇本・後續建置：' + missing.map(function (a) {
      var have = byArc[a.id].length, full = a.to - a.from + 1;
      return '第' + a.n + '卷《' + a.title + '》（' + (have ? '尚缺 ' + (full - have) + ' 回' : '第 ' + a.from + '–' + a.to + ' 回待開放') + '）';
    }).join('・') + '</div>' : '';
  return '<div class="arc-bar"><div class="arc-tabs">' + tabs + '</div>' + (resumeBtn ? '<div>' + resumeBtn + '</div>' : '') + '</div>' +
    '<div class="arc-groups">' + secs + '</div>' + tail;
}
function bindGoch(root) { $$('[data-goch]', root).forEach(function (b) { b.onclick = function () { Qin.sfx('wood'); openChapter(+b.dataset.goch); }; }); }
function bindProgress(h) {
  var wrap = $('#pgWrap'); if (!wrap) return;
  bindGoch(wrap);
  $$('[data-pg-arc]', wrap).forEach(function (b) {
    b.onclick = function () {
      S.pgArc = b.dataset.pgArc; Qin.sfx('wood');
      wrap.innerHTML = progressHTML(h); bindProgress(h);
    };
  });
  $$('[data-arc-filter]', wrap).forEach(function (b) {
    b.onclick = function () {
      S.homeArc = b.dataset.arcFilter; if (S.arcFold) S.arcFold[S.homeArc] = false;
      Qin.sfx('wood');
      var cat = $('#catWrap'); if (cat) { cat.innerHTML = catalogHTML(h, !!S.teacher); bindCatalog(h); cat.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    };
  });
  if ($('#btnAchToggle', wrap)) $('#btnAchToggle', wrap).onclick = function () { S.achAll = !S.achAll; Qin.sfx('wood'); wrap.innerHTML = progressHTML(h); bindProgress(h); };
  $$('.ach[data-tip]', wrap).forEach(function (a) { a.onclick = function () { toast(a.dataset.tip, 2600); }; });
}
function bindCatalog(h) {
  var wrap = $('#catWrap'); if (!wrap) return;
  bindGoch(wrap);
  $$('[data-arc-filter]', wrap).forEach(function (b) {
    b.onclick = function () {
      S.homeArc = b.dataset.arcFilter; if (S.arcFold) S.arcFold[S.homeArc] = false;
      Qin.sfx('wood'); wrap.innerHTML = catalogHTML(h, !!S.teacher); bindCatalog(h);
    };
  });
  $$('[data-arc-fold]', wrap).forEach(function (b) {
    b.onclick = function () {
      var id = b.dataset.arcFold; S.arcFold = S.arcFold || {}; S.arcFold[id] = !S.arcFold[id];
      Qin.sfx('wood'); wrap.innerHTML = catalogHTML(h, !!S.teacher); bindCatalog(h);
    };
  });
  $$('.card', wrap).forEach(function (c) {
    c.onclick = function () {
      if (c.classList.contains('locked')) { toast('本回需登入才能閱讀'); return; }
      Qin.sfx('wood'); openChapter(+c.dataset.ch);
    };
  });
}
function renderHome() {
  var h = S.home, done = 0, sum = 0, tot = 0, isT = !!S.teacher;
  h.chapters.forEach(function (c) {
    var p = h.progress[c.ch] || {};
    if (!isT && p.submitted) { done++; sum += p.best; tot += c.qn; }
  });
  var allG = S.guest && (S.guestAll || (h.chapters && h.chapters.every(function (c) { return c.guest; })));
  var subDesc = isT ? '教師全解鎖模式：已開啟所有回目（含未上架與未開放）、完整圖鑑與輿圖；閱讀與測驗不記入學生統計。'
    : S.guest ? (allG ? '免登入即可閱讀全書並作答測驗；作答成績不寫入紀錄（登入後才會累積成績與成就）。' : '免登入可試讀標有「試讀」的回目；其餘回目請登入後閱讀。') : '依全書六大卷展開閱讀並作答，答案會自動存檔。';
  var statHTML = isT
    ? '<div class="stat"><div><button class="btn" id="btnToTea">教師後台</button></div><div><button class="btn ghost" id="btnAtlas">人物・地圖</button></div><div><button class="btn ghost" id="btnCodex">圖鑑</button></div></div>'
    : S.guest
      ? '<div class="stat"><div><button class="btn ghost demo-start" id="btnDemo">▶ 展示模式</button></div><div><button class="btn ghost" id="btnAtlas">人物・地圖</button></div><div><button class="btn ghost" id="btnCodex">圖鑑</button></div></div>'
      : '<div class="stat"><div><b>' + done + '</b>已完成回數</div><div><b>' + (tot ? Math.round(sum / tot * 100) : 0) + '%</b>最佳答對率</div>' +
        '<div><button class="btn ghost" id="btnMist">錯題本</button></div><div><button class="btn ghost" id="btnAtlas">人物・地圖</button></div><div><button class="btn ghost" id="btnCodex">圖鑑</button></div></div>';
  view('<div class="homehead"><div><h2>回目</h2><p>' + subDesc + '</p></div>' + statHTML + '</div>' +
    annHTML(h) + '<div id="pgWrap">' + progressHTML(h) + '</div>' + boardHTML(h) + '<div id="catWrap">' + catalogHTML(h, isT) + '</div>');
  if ($('#btnToTea')) $('#btnToTea').onclick = function () { Qin.sfx('wood'); renderTeacher(); };
  if ($('#btnDemo')) $('#btnDemo').onclick = function () { startDemo(); };
  if ($('#btnMist')) $('#btnMist').onclick = function () { Qin.sfx('wood'); openMistakes(); };
  if ($('#btnAtlas')) $('#btnAtlas').onclick = function () { Qin.sfx('wood'); openAtlas(); };
  if ($('#btnCodex')) $('#btnCodex').onclick = function () { Qin.sfx('wood'); openCodex(); };
  bindGoch(document);
  bindProgress(h);
  bindCatalog(h);
  if (S.user && !isT) checkNewAch(h);
}


/* === js_reader === */
/* 閱讀頁、註釋與人物小卡、進度成就、錯題本、公告、跳段與草稿存檔。本檔是純 JavaScript，由 Index.html 的 include() 併入同一個 <script>。 */
/* ================= 閱讀＋作答 ================= */
function openChapter(ch) {
  if (typeof TTS !== 'undefined') TTS.stop();
  S.bt = null; S.tTryQuiz = false; S.tReveal = {};
  loading('展開第' + cnum(ch) + '回');
  if (S.guest) return call('apiGuestChapter', ch).then(function (d) {
    S.chap = d; var g = null; try { g = JSON.parse(store('sg_guest_' + ch) || 'null'); } catch (e) { }
    S.ans = (g && g.ans) || {}; if (g) d.save = { draft: g }; renderChapter();
  }).catch(fail);
  call('apiChapter', S.token, ch).then(function (d) {
    S.chap = d; S.ans = (d.save && d.save.draft && d.save.draft.ans) || {}; renderChapter();
    if (S.pendingJump) { var j = S.pendingJump; S.pendingJump = null; setTimeout(function () { jumpPara(j); }, 300); }
  }).catch(fail);
}
function placeholderSVG(title) {
  return '<svg viewBox="0 0 1600 900" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="畫卷待展">' +
    '<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efe3c6"/><stop offset="1" stop-color="#e2d2ad"/></linearGradient>' +
    '<filter id="bl"><feGaussianBlur stdDeviation="6"/></filter></defs>' +
    '<rect width="1600" height="900" fill="url(#sk)"/><circle cx="1180" cy="230" r="90" fill="#b5463a" opacity=".75"/>' +
    '<path d="M0 560 Q200 360 380 520 T760 470 Q900 330 1080 500 T1600 430 V900 H0Z" fill="#6f6658" opacity=".35" filter="url(#bl)"/>' +
    '<path d="M0 650 Q180 480 360 620 T700 600 Q860 470 1020 610 T1380 560 Q1500 520 1600 600 V900 H0Z" fill="#4b443b" opacity=".55" filter="url(#bl)"/>' +
    '<path d="M0 760 Q240 640 520 740 T1100 720 Q1350 660 1600 740 V900 H0Z" fill="#2c2722" opacity=".7"/>' +
    '<text x="800" y="410" text-anchor="middle" font-family="LXGW WenKai TC, serif" font-size="84" fill="#3a3129" letter-spacing="20">' + esc(title) + '</text>' +
    '<text x="800" y="500" text-anchor="middle" font-family="LXGW WenKai TC, serif" font-size="40" fill="#7a6b5a" letter-spacing="16">畫卷待展</text></svg>';
}
function renderChapter() {
  var d = S.chap, t = d.title.split(/\s+/), ill = {};
  d.ill.forEach(function (x) { (ill[x.after] = ill[x.after] || []).push(x); });
  var mk = buildMarkup(d);
  var text = d.paras.map(function (p, k) {
    var txt = p.t, cls = '', h = '';
    var isPoem = function (x) { return x && x.t.indexOf('〔詩〕') === 0 && x.t.length <= 63; };
    if (txt.indexOf('〔詩〕') === 0) { txt = txt.slice(3); cls = txt.length > 60 ? ' class="quote"' : ' class="poem"'; }
    var body = markup(esc(txt), mk);
    if (cls === ' class="poem"') body = body.replace(/([。！？；])(?=[^<])/g, '$1<br>');
    if (isPoem(p) && !isPoem(d.paras[k - 1])) h += '<div class="poemgrp">';
    h += '<p data-i="' + p.i + '"' + cls + '>' + body + '</p>';
    if (isPoem(p) && !isPoem(d.paras[k + 1])) h += '</div>';
    (ill[p.i] || []).forEach(function (x) {
      var cm = x.talk && x.talk.length;
      h += '<figure class="painting' + (cm ? ' comic' : '') + '"><div class="mount" data-src="' + esc(x.url) + '">' +
        (cm ? '<div class="panel"><svg class="tails" viewBox="0 0 100 100" preserveAspectRatio="none"></svg>' : '') +
        (x.url && x.url.indexOf('embed:') === 0 ? '<img data-embed="' + esc(x.url) + '" alt="' + esc(x.title) + '" style="opacity:0;transition:opacity .8s">'
          : x.url ? '<img loading="lazy" src="' + esc(x.url) + '" alt="' + esc(x.title) + '">' : placeholderSVG(x.title)) +
        (cm ? x.talk.map(function (b) {
          return '<div class="bub k-' + esc(b.k) + '" style="left:' + b.x + '%;top:' + b.y + '%;width:' + b.w + '%" data-tx="' + b.tx + '" data-ty="' + b.ty + '">' +
            (b.who ? '<span class="who">' + esc(b.who) + '</span><br>' : '') + esc(b.t) + '</div>';
        }).join('') + '<span class="no">' + esc(x.no) + '</span></div>' : '') +
        '</div><figcaption><b>' + esc(x.title) + '</b>' + esc(x.caption) + '<span class="ai-tag">AI 繪製示意，非歷史實景</span></figcaption></figure>';
    });
    return h;
  }).join('') + '<p class="endnote">— 本回完 —</p>' + sourceHTML(d.source);
  view('<div class="reader"><div class="rhead"><div class="chno">' + esc(d.num) + '</div><h2 class="couplet"><span>' + esc(t[0] || '') + '</span><span>' + esc(t[1] || '') + '</span></h2>' +
    '<div class="rtools"><span class="vgrp" role="group" aria-label="顯示內容"><b>顯示</b><button class="chip" data-v="txt">原文</button><button class="chip" data-v="bf">戰況畫面</button><button class="chip" data-v="quiz">閱讀檢測</button><button class="chip" id="btnLayout" title="一鍵版面">版面▾</button></span><button class="chip" id="btnTTS" title="說書人語音朗讀">🔊 朗讀</button><button class="chip ' + (S.vert ? 'on' : '') + '" id="tgVert">直排</button><button class="chip" id="btnPref">字型・字級</button><button class="chip" id="btnBm">書籤</button><button class="chip" id="btnChAtlas">本回人物・地圖</button><button class="chip" id="toHome">回目錄</button></div>' +
    '<div class="pop hidden" id="popPref"></div><div class="pop hidden" id="popBm"></div><div class="pop hidden" id="popLayout"></div></div>' +
    (d.preview ? '<div class="pvbar">教師預覽・本回狀態：<b>' + esc(d.preview) + '</b>（學生' + (d.preview === '上架' ? '看得到' : '看不到') + '；預覽不存檔、不作答）</div>'
      : d.teacherRead ? '<div class="pvbar">教師全解鎖模式・本回狀態：<b>' + esc(d.status || '上架') + '</b>（學生端' + (d.open ? '已開放' : '未開放') + '）— 戰況、解析與測驗皆已開放，不記入學生紀錄</div>' : '') +
    '<div class="mtabs"><button class="chip on" data-p="txt">原文</button><button class="chip" data-p="quiz">試題</button></div>' +
    '<div class="cols"><div id="bf" class="bf pane on" style="display:none"></div><article class="scrollpanel text pane on' + (S.vert ? ' vert' : '') + '" id="txt">' + text + '</article>' +
    '<aside class="scrollpanel quiz pane" id="quiz"></aside></div></div>');
  renderQuiz();
  S.mobTab = 'txt';
  var tx = $('#txt');
  bfInit(d);
  viewBind(); applyView();
  if (!$('#rprog')) $('.top').insertAdjacentHTML('beforeend', '<div id="rprog"><i></i></div>'); readTick();
  $('#tgVert').onclick = function () { S.vert = PREF.vert = !S.vert; applyPref(); this.classList.toggle('on', S.vert); tx.classList.toggle('vert', S.vert); if (S.vert) tx.scrollLeft = tx.scrollWidth; setTimeout(bfUpdate, 60); };
  $('#btnPref').onclick = function (e) { e.stopPropagation(); togglePop('popPref', drawPref); };
  $('#btnBm').onclick = function (e) { e.stopPropagation(); togglePop('popBm', drawBm); };
  S.bm = (d.save && d.save.draft && d.save.draft.bm) || [];
  S.spent = (d.save && d.save.spent) || 0; S.spentSaved = S.spent; S.lastAct = Date.now();
  if (S.guest || d.teacherRead) { try { S.bm = JSON.parse(store('sg_bm_guest_' + d.ch) || '[]'); } catch (e) { S.bm = []; } }
  markBm();
  bindTextTips(tx);
  $('#toHome').onclick = goHome;
  if ($('#btnTTS')) $('#btnTTS').onclick = function () { if (typeof TTS !== 'undefined') TTS.toggle(); };
  if ($('#btnChAtlas')) $('#btnChAtlas').onclick = function () { if (typeof TTS !== 'undefined') TTS.stop(); Qin.sfx('wood'); openAtlas({ ch: d.ch, fromReader: true }); };
  $$('.mtabs .chip').forEach(function (b) { b.onclick = function () { S.mobTab = b.dataset.p; applyView(); window.scrollTo(0, 0); }; });
  $$('img[data-embed]').forEach(function (im) {
    var key = im.dataset.embed;
    var hit = S.imgCache && S.imgCache[key];
    var show = function (src) { im.src = src; im.parentNode.dataset.src = src; im.style.opacity = 1; };
    if (hit) return show(hit);
    call('apiImage', key).then(function (src) { (S.imgCache = S.imgCache || {})[key] = src; show(src); }).catch(function () { im.parentNode.innerHTML = placeholderSVG(im.alt); });
  });
  var relayout = function () { layoutBubbles(tx); };
  if (window.ResizeObserver) { var ro = new ResizeObserver(relayout); $$('.panel').forEach(function (p) { ro.observe(p); }); }
  setTimeout(relayout, 300);
  $$('.mount').forEach(function (m) {
    m.onclick = function () {
      var src = m.dataset.src, pn = m.querySelector('.panel');
      if (pn) { modal('<div class="lightbox comic"><div class="mount" style="cursor:default">' + pn.outerHTML.replace(/ style="opacity:0[^"]*"/, '') + '</div></div><p class="ai-note" style="text-align:center">※ 本插畫由 AI 繪製示意，僅供閱讀輔助，並非歷史實景。</p><div class="mbtns"><button class="btn" onclick="closeModal()">收起</button></div>'); setTimeout(function () { layoutBubbles(document.querySelector('.lightbox')); }, 50); return; }
      if (src) modal('<div class="lightbox"><img src="' + esc(src) + '"></div><p class="ai-note" style="text-align:center">※ 本插畫由 AI 繪製示意，僅供閱讀輔助，並非歷史實景。</p><div class="mbtns"><button class="btn" onclick="closeModal()">收起</button></div>');
    };
  });
  // 回到上次閱讀位置
  var pos = d.save && d.save.draft && d.save.draft.pos;
  if (pos && !S.vert) setTimeout(function () { tx.scrollTop = pos * (tx.scrollHeight - tx.clientHeight); if (window.innerWidth <= 900) window.scrollTo(0, pos * (document.body.scrollHeight - innerHeight)); }, 60);
  tx.addEventListener('scroll', function () { S.posDirty = true; });
}

/* 氣泡尾巴：依氣泡實際大小，從最近的邊畫向指定位置（百分比座標） */
function layoutBubbles(root) {
  (root || document).querySelectorAll('.panel').forEach(function (p) {
    var W = p.clientWidth, H = p.clientHeight; if (!W || !H) return;
    var svg = p.querySelector('.tails'), out = '';
    p.querySelectorAll('.bub').forEach(function (b) {
      b.style.top = b.dataset.y0 || (b.dataset.y0 = b.style.top); b.style.left = b.dataset.x0 || (b.dataset.x0 = b.style.left);
      if (b.offsetTop + b.offsetHeight > H - 2) b.style.top = Math.max(2, H - 2 - b.offsetHeight) + 'px';
      if (b.offsetLeft + b.offsetWidth > W - 2) b.style.left = Math.max(2, W - 2 - b.offsetWidth) + 'px';
    });
    p.querySelectorAll('.bub').forEach(function (b) {
      var tx = +b.dataset.tx, ty = +b.dataset.ty;
      if (b.classList.contains('k-白') || (!tx && !ty)) return;
      var L = b.offsetLeft / W * 100, T = b.offsetTop / H * 100, w = b.offsetWidth / W * 100, h = b.offsetHeight / H * 100;
      var cx = L + w / 2, cy = T + h / 2, bx, by, ax, ay, bw = Math.min(4.2, w * 0.28);
      var below = ty > T + h, above = ty < T;
      if (below || above) { by = below ? T + h - 1.2 : T + 1.2; bx = Math.max(L + bw + 2, Math.min(L + w - bw - 2, (cx + tx) / 2)); ax = bx - bw; ay = by; var cxp = bx + bw, cyp = by; out += pathT(ax, ay, cxp, cyp, tx, ty, b); }
      else { bx = tx < L ? L + 1.2 : L + w - 1.2; by = Math.max(T + 3, Math.min(T + h - 3, ty)); out += pathT(bx, by - 2.2, bx, by + 2.2, tx, ty, b); }
    });
    svg.innerHTML = out;
  });
}
function pathT(x1, y1, x2, y2, tx, ty, b) {
  if (b.classList.contains('k-想')) {
    var mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    return [[.62, 1.5], [.34, 1.0], [.12, .6]].map(function (q) { return '<ellipse cx="' + (mx + (tx - mx) * q[0]) + '" cy="' + (my + (ty - my) * q[0]) + '" rx="' + q[1] + '" ry="' + (q[1] * 1.7) + '" fill="#f6f1ff" stroke="#2a1d12" stroke-width=".35"/>'; }).join('');
  }
  return '<polygon points="' + x1 + ',' + y1 + ' ' + x2 + ',' + y2 + ' ' + tx + ',' + ty + '" fill="#fffaf0" stroke="#2a1d12" stroke-width=".4" stroke-linejoin="round"/>';
}
function sourceHTML(s) {
  if (!s) return '';
  function lk(x) { return !x ? '' : x.url ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.text) + '</a>' : esc(x.text); }
  var parts = [];
  if (s.base) parts.push('底本：' + lk(s.base));
  if (s.ref) parts.push('參校：' + lk(s.ref));
  if (s.note) parts.push(esc(s.note));
  return parts.length ? '<div class="source">【出處】' + parts.join('；') + '</div>' : '';
}
/* ================= 註釋與人物小卡 ================= */
function buildMarkup(d) {
  var map = {}, put = function (k, t, v) { if (!k) return; (map[k] = map[k] || {})[t] = v; };
  (d.names || []).forEach(function (n) { if (n.w && n.w.length >= 2) put(n.w, 'k', n); });
  (d.people || []).forEach(function (p) { [p.name].concat(p.alias || []).forEach(function (k) { if (k && !(map[k] && map[k].p)) put(k, 'p', p); }); });
  (d.notes || []).forEach(function (n) { put(n.w, 'n', n); });
  var keys = Object.keys(map).sort(function (a, b) { return b.length - a.length; });
  S.noteMap = {}; S.peopleMap = {}; S.nameMap = {};
  (d.notes || []).forEach(function (n) { S.noteMap[n.w] = n; });
  (d.people || []).forEach(function (p) { S.peopleMap[p.name] = p; });
  (d.names || []).forEach(function (n) { S.nameMap[n.w] = n; });
  return { re: keys.length ? new RegExp(keys.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|'), 'g') : null, map: map, used: {} };
}
function markup(html, mk) {
  if (!mk || !mk.re) return html;
  return html.replace(mk.re, function (m) {
    var x = mk.map[m];
    if (x.n && !mk.used[m]) { mk.used[m] = 1; return '<span class="nt" data-w="' + m + '">' + m + '</span>'; }
    if (x.p) return '<span class="ps zm" data-n="' + esc(x.p.name) + '">' + m + '</span>';
    if (x.k) return '<span class="zm' + (x.k.k === '書名' ? ' bk' : '') + (x.k.note ? ' pk' : '') + '" data-k="' + m + '">' + m + '</span>';
    return m;
  });
}
function showTip(el, html) {
  var tip = $('#tip'); if (!tip) { tip = document.createElement('div'); tip.id = 'tip'; document.body.appendChild(tip); }
  tip.innerHTML = html + '<button class="tipx" aria-label="關閉">×</button>'; tip.className = 'show';
  var r = el.getBoundingClientRect(), w = Math.min(340, innerWidth - 20);
  tip.style.width = w + 'px';
  var left = Math.min(Math.max(10, r.left + r.width / 2 - w / 2), innerWidth - w - 10);
  tip.style.left = left + 'px'; tip.style.top = '0px';
  var h = tip.offsetHeight, top = r.bottom + 8;
  if (top + h > innerHeight - 10) top = Math.max(10, r.top - h - 8);
  tip.style.top = top + 'px';
  $('.tipx', tip).onclick = hideTip;
}
function hideTip() { var t = $('#tip'); if (t) t.className = ''; }
document.addEventListener('click', function (e) { if (!e.target.closest('#tip') && !e.target.closest('.nt,.ps,.pk')) hideTip(); });
var DICT_URL = 'https://dict.revised.moe.edu.tw/search.jsp?md=1&word=';
function selInfo(tx) {
  var sel = window.getSelection && window.getSelection(); if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
  var r = sel.getRangeAt(0); if (!tx.contains(r.commonAncestorContainer)) return null;
  var w = sel.toString().replace(/[\s，。、；：？！「」『』（）—…]/g, '');
  if (!w || w.length > 12) return null;
  var node = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentNode, p = node.closest && node.closest('p[data-i]');
  return { w: w, para: p ? +p.dataset.i : 0, rect: r.getBoundingClientRect() };
}
function bindSelection(tx) {
  var bar = $('#selbar'); if (!bar) { bar = document.createElement('div'); bar.id = 'selbar'; document.body.appendChild(bar); }
  var show = function () {
    var x = selInfo(tx); if (!x) { bar.className = ''; return; }
    bar.innerHTML = '<a href="' + DICT_URL + encodeURIComponent(x.w) + '" target="_blank" rel="noopener">查教育部辭典「' + esc(x.w) + '」</a>' +
      (S.token && !S.guest && !S.teacher ? '<button type="button" id="selAsk">看不懂，告訴老師</button>' : '');
    bar.className = 'show';
    var bw = bar.offsetWidth, left = Math.min(Math.max(8, x.rect.left + x.rect.width / 2 - bw / 2), innerWidth - bw - 8);
    var top = x.rect.top - bar.offsetHeight - 10; if (top < 8) top = x.rect.bottom + 10;
    bar.style.left = left + 'px'; bar.style.top = top + 'px';
    var ask = $('#selAsk', bar);
    if (ask) ask.onmousedown = ask.ontouchstart = function (e) {
      e.preventDefault(); e.stopPropagation();
      call('apiAskWord', S.token, S.chap.ch, x.para, x.w).then(function (r) { toast(r.dup ? '這個詞你已經告訴老師了' : '已告訴老師「' + x.w + '」看不懂'); }).catch(fail);
      bar.className = ''; try { window.getSelection().removeAllRanges(); } catch (er) { }
    };
  };
  var t = null, later = function () { clearTimeout(t); t = setTimeout(show, 260); };
  document.onselectionchange = later;
  tx.addEventListener('scroll', function () { bar.className = ''; });
}
function bindTextTips(tx) {
  bindSelection(tx);
  tx.addEventListener('click', function (e) {
    var n = e.target.closest('.nt'), p = e.target.closest('.ps'), k = e.target.closest('.pk');
    if (k && !n && !p) {
      var z = S.nameMap[k.dataset.k]; if (!z || !z.note) return;
      Qin.sfx('wood');
      showTip(k, '<div class="tiph"><b>' + esc(z.w) + '</b><span class="camp">' + esc(z.k) + '</span></div><div class="tipb">' + esc(z.note) + '</div>');
      return;
    }
    if (n) {
      var x = S.noteMap[n.dataset.w]; if (!x) return;
      Qin.sfx('wood');
      showTip(n, '<div class="tiph"><b>' + esc(x.w) + '</b><span class="zy">' + esc(x.zy) + '</span></div><div class="tipb">' + esc(x.exp) + '</div>');
    } else if (p) {
      var c = S.peopleMap[p.dataset.n]; if (!c) return;
      Qin.sfx('wood');
      var al = (c.alias || []).filter(function (a) { return a !== c.name; });
      showTip(p, (c.avatar ? '<img class="tip-av" src="' + esc(c.avatar) + '" alt="' + esc(c.name) + '">' : '') +
        '<div class="tiph"><b>' + esc(c.name) + '</b>' + (c.camp ? '<span class="camp">' + esc(c.camp) + '</span>' : '') + '</div>' +
        (c.avatar ? '<div class="tipa">※ AI 繪製示意頭像，非歷史實貌</div>' : '') +
        (al.length ? '<div class="tipa">又稱：' + esc(al.join('、')) + '</div>' : '') +
        '<div class="tipb">' + esc(c.intro) + '</div>' +
        (c.deeds && c.deeds.length ? '<div class="tipd"><b>到目前為止</b>' + c.deeds.map(function (d) { return '<p><span>第' + cnum(d.ch) + '回</span>' + esc(d.t) + '</p>'; }).join('') + '</div>' : ''));
    }
  });
  tx.addEventListener('scroll', hideTip);
}

/* ================= 進度與成就 ================= */
var ACH = [
  { id: 'first', name: '初出茅廬', seal: '初出', tip: '完成任一回', test: function (c) { return c.done >= 1; } },
  { id: 'peach', name: '桃園之義', seal: '桃園', tip: '第一回全對', test: function (c) { return !!c.perfect[1]; } },
  { id: 'ace', name: '百步穿楊', seal: '穿楊', tip: '任一回全對', test: function (c) { return c.nPerfect >= 1; } },
  { id: 'three', name: '三英聚首', seal: '三英', tip: '累計三回全對', test: function (c) { return c.nPerfect >= 3; } },
  { id: 'wine', name: '溫酒斬將', seal: '斬將', tip: '第五回全對', test: function (c) { return !!c.perfect[5]; } },
  { id: 'five', name: '過關斬將', seal: '過關', tip: '連續完成第 1 至 5 回', test: function (c) { return c.streak >= 5; } },
  { id: 'fix', name: '知錯能改', seal: '能改', tip: '在錯題本訂正三題', test: function (c) { return c.fixed >= 3; } },
  { id: 'tenpf', name: '錦囊妙計', seal: '錦囊', tip: '累計十回全對', test: function (c) { return c.nPerfect >= 10; } },
  { id: 'arc_hero', name: '群雄逐鹿', seal: '逐鹿', tip: '讀完第一卷《群雄逐鹿》（1–20 回）', test: function (c) { return c.arc.hero.open >= 20 && c.arc.hero.done >= c.arc.hero.open; } },
  { id: 'arc_guandu', name: '官渡破敵', seal: '官渡', tip: '讀完第二卷《官渡爭鋒》（21–33 回）', test: function (c) { return c.arc.guandu.open >= 13 && c.arc.guandu.done >= c.arc.guandu.open; } },
  { id: 'arc_chibi', name: '赤壁借風', seal: '赤壁', tip: '讀完第三卷《三顧赤壁》（34–50 回）', test: function (c) { return c.arc.chibi.open >= 17 && c.arc.chibi.done >= c.arc.chibi.open; } },
  { id: 'arc_tripod', name: '三分鼎足', seal: '鼎足', tip: '讀完第四卷《鼎足稱尊》（51–80 回）', test: function (c) { return c.arc.tripod.open >= 30 && c.arc.tripod.done >= c.arc.tripod.open; } },
  { id: 'arc_north', name: '秋風五丈', seal: '北伐', tip: '讀完第五卷《征吳北伐》（81–104 回）', test: function (c) { return c.arc.north.open >= 24 && c.arc.north.done >= c.arc.north.open; } },
  { id: 'arc_jin', name: '三分歸晉', seal: '歸晉', tip: '讀完第六卷《三分歸晉》（105–120 回）', test: function (c) { return c.arc.jin.open >= 16 && c.arc.jin.done >= c.arc.jin.open; } },
  { id: 'halfbook', name: '縱橫半壁', seal: '半壁', tip: '累計完成六十回', test: function (c) { return c.done >= 60; } },
  { id: 'all', name: '手不釋卷', seal: '釋卷', tip: '完成目前所有開放的回目', test: function (c) { return c.total > 0 && c.done >= c.total; } }
];
function fixedKey() { return 'sg_fixed_' + (S.user ? S.user.account : 'guest'); }
function fixedSet() { try { return JSON.parse(store(fixedKey()) || '{}'); } catch (e) { return {}; } }
function achCtx(h) {
  var c = { done: 0, perfect: {}, nPerfect: 0, streak: 0, fixed: Object.keys(fixedSet()).length, total: (h.chapters || []).length, arc: {}, pubTotal: 0 };
  SANGUO_ARCS.forEach(function (a) { c.arc[a.id] = { open: 0, done: 0, perfect: 0, draft: 0, pub: 0, full: a.to - a.from + 1, list: [] }; });
  (h.chapters || []).forEach(function (ch) {
    var a = c.arc[arcOf(ch.ch).id], p = h.progress[ch.ch];
    a.open++; a.list.push(ch);
    if (!(ch.status && ch.status !== '上架') && ch.open !== false) { a.pub++; c.pubTotal++; }
    if (p && p.submitted) {
      c.done++; a.done++;
      if (p.best >= ch.qn && ch.qn) { c.perfect[ch.ch] = true; c.nPerfect++; a.perfect++; }
    } else if (p && p.hasDraft) a.draft++;
  });
  for (var i = 1; h.progress[i] && h.progress[i].submitted; i++) c.streak = i;
  return c;
}
function pickPgArc(c, isT) {
  if (S.pgArc && c.arc[S.pgArc] && c.arc[S.pgArc].open > 0) return S.pgArc;
  var i, st;
  if (!isT) {
    for (i = 0; i < SANGUO_ARCS.length; i++) {
      st = c.arc[SANGUO_ARCS[i].id];
      if (st.open > 0 && st.done < st.open) return SANGUO_ARCS[i].id;
    }
  }
  for (i = 0; i < SANGUO_ARCS.length; i++) if (c.arc[SANGUO_ARCS[i].id].open > 0) return SANGUO_ARCS[i].id;
  return 'hero';
}
function arcRailHTML(c, curId, isT) {
  return '<div class="arc-rail">' + SANGUO_ARCS.map(function (a) {
    var st = c.arc[a.id], empty = st.open === 0, active = a.id === curId;
    var pct = isT ? Math.min(100, st.open / st.full * 100) : (st.open ? Math.min(100, st.done / st.open * 100) : 0);
    var complete = !isT && st.open >= st.full && st.done >= st.open;
    var sub = empty ? ('第' + a.from + '–' + a.to + '回・未開放')
      : isT ? ('建置 ' + st.open + '/' + st.full + ' 回')
      : (complete ? ('✓ 全卷 ' + st.done + '/' + st.open) : ('已讀 ' + st.done + '/' + st.open + ' 回'));
    return '<button type="button" class="arc-pill' + (active ? ' on' : '') + (complete ? ' done' : '') + (empty ? ' empty' : '') + '"' +
      (empty ? ' disabled' : ' data-pg-arc="' + a.id + '"') + '><b>' + esc(a.n + '・' + a.title) + '</b><span>' + esc(sub) + '</span><i><u style="width:' + pct.toFixed(0) + '%"></u></i></button>';
  }).join('') + '</div>';
}
function progressHTML(h) {
  if (S.guest) return '<div class="progress scrollpanel"><p class="note" style="margin:0">目前為免登入模式，可自由閱讀全書與作答（作答成績不會寫入雲端紀錄）；點右上角「登入」可記錄個人閱讀進度、收集全書十六枚成就印章，並使用錯題本。</p></div>';
  var c = achCtx(h), TOTAL = 120, isT = !!(S.teacher || h.teacher);
  var curId = pickPgArc(c, isT), curArc = SANGUO_ARCS.filter(function (a) { return a.id === curId; })[0] || SANGUO_ARCS[0];
  var curList = c.arc[curId].list;
  var rail = arcRailHTML(c, curId, isT);
  if (isT) {
    var draftN = c.total - c.pubTotal;
    var tNodes = curList.map(function (ch) {
      var unpub = ch.status && ch.status !== '上架', closed = unpub || ch.open === false;
      var cls = closed ? 'tea-draft' : 'done';
      var tip = ch.num + ' ' + ch.title + '（' + (unpub ? ch.status : ch.open === false ? '未開放' : '已上架開放') + '）';
      return '<button type="button" class="node ' + cls + '" data-goch="' + ch.ch + '" title="' + esc(tip) + '">' + ch.ch + '</button>';
    }).join('');
    return '<div class="progress scrollpanel">' +
      '<div class="pg-top"><b>百二十回大劇本・課程總覽</b><span>已建置 ' + c.total + '／' + TOTAL + ' 回（開放 ' + c.pubTotal + ' 回' + (draftN ? '・草稿／未開放 ' + draftN + ' 回' : '') + '）</span></div>' +
      '<div class="pg-bar"><div style="width:' + Math.min(100, c.total / TOTAL * 100).toFixed(2) + '%;background:linear-gradient(90deg,var(--jade),var(--gold))"></div></div>' +
      rail +
      '<div class="pg-focus"><div class="pg-fhead"><div><b>第' + esc(curArc.n) + '卷・' + esc(curArc.title) + '</b><small>第 ' + curArc.from + '–' + curArc.to + ' 回｜' + esc(curArc.sub) + '（點回次可預覽）</small></div>' +
      '<button type="button" class="pg-more" data-arc-filter="' + curArc.id + '">篩選本卷回目 ↓</button></div>' +
      '<div class="pg-nodes">' + (tNodes || '<span class="note">本卷尚未建置回目。</span>') + '</div></div></div>';
  }
  var nextUnread = curList.filter(function (ch) { return !(h.progress[ch.ch] && h.progress[ch.ch].submitted); })[0];
  var nodes = curList.map(function (ch) {
    var p = h.progress[ch.ch] || {}, cls = p.submitted ? (c.perfect[ch.ch] ? 'done perfect' : 'done') : p.hasDraft ? 'draft' : '';
    var st = p.submitted ? '已讀（最佳 ' + p.best + '/' + ch.qn + '）' : p.hasDraft ? '作答存檔中' : '未讀（點擊展卷）';
    return '<button type="button" class="node ' + cls + '" data-goch="' + ch.ch + '" title="' + esc(ch.num + ' ' + ch.title + '・' + st) + '">' + ch.ch + '</button>';
  }).join('');
  var gotList = [], todoList = [];
  ACH.forEach(function (a) { if (a.test(c)) gotList.push(a); else todoList.push(a); });
  var showList = S.achAll ? ACH : (gotList.length >= 8 ? gotList : gotList.concat(todoList).slice(0, 8));
  var achs = showList.map(function (a) {
    var ok = a.test(c);
    return '<div class="ach' + (ok ? ' got' : '') + '" data-tip="' + esc(a.name + '：' + a.tip + (ok ? '（已獲得）' : '（尚未獲得）')) + '"><span class="seal2">' + a.seal + '</span><small>' + a.name + '</small></div>';
  }).join('');
  return '<div class="progress scrollpanel"><div class="pg-top"><b>閱讀進度</b><span>已讀 ' + c.done + ' 回／開放 ' + c.total + ' 回・全書 ' + TOTAL + ' 回</span></div>' +
    '<div class="pg-bar"><div style="width:' + Math.min(100, c.done / TOTAL * 100).toFixed(2) + '%"></div></div>' +
    rail +
    '<div class="pg-focus"><div class="pg-fhead"><div><b>第' + esc(curArc.n) + '卷・' + esc(curArc.title) + '</b><small>第 ' + curArc.from + '–' + curArc.to + ' 回｜' + esc(curArc.sub) + '</small></div>' +
    '<div class="pg-topr">' + (nextUnread ? '<button type="button" class="chip on" data-goch="' + nextUnread.ch + '">續讀第 ' + nextUnread.ch + ' 回 →</button>' : '') +
    '<button type="button" class="pg-more" data-arc-filter="' + curArc.id + '">只看本卷卡片 ↓</button></div></div>' +
    '<div class="pg-nodes">' + (nodes || '<span class="note">本卷尚未開放回目。</span>') + '</div></div>' +
    '<div class="pg-top" style="margin-top:14px"><b>成就印章</b><div class="pg-topr"><span>已獲 ' + gotList.length + '／' + ACH.length + '</span>' +
    (ACH.length > 8 ? '<button type="button" class="pg-more" id="btnAchToggle">' + (S.achAll ? '精簡顯示 ▴' : '展開全部 ' + ACH.length + ' 枚 ▾') + '</button>' : '') +
    '</div></div><div class="achs">' + achs + '</div></div>';
}
function checkNewAch(h) {
  if (S.guest || !S.user || S.teacher || h.teacher) return;
  var key = 'sg_ach_' + S.user.account, c = achCtx(h), now = ACH.filter(function (a) { return a.test(c); }).map(function (a) { return a.id; });
  var old = store(key);
  store(key, JSON.stringify(now));
  if (old === null) return;
  try { old = JSON.parse(old); } catch (e) { old = []; }
  var fresh = ACH.filter(function (a) { return now.indexOf(a.id) >= 0 && old.indexOf(a.id) < 0; });
  if (fresh.length) { Qin.sfx('bell'); toast('獲得印章：' + fresh.map(function (a) { return a.name; }).join('、'), 3200); }
}

/* ================= 錯題本 ================= */
function openMistakes() {
  flushDraft();
  loading('翻開錯題本');
  call('apiMistakes', S.token).then(function (list) { S.mist = list; var f = fixedSet(), add = []; list.forEach(function (m) { var k = m.ch + '-' + m.no; if (m.fixed) f[k] = 1; else if (f[k]) add.push(m); }); store(fixedKey(), JSON.stringify(f)); if (add.length) markFixed(add); S.mistFilter = S.mistFilter || 'todo'; renderMistakes(); }).catch(fail);
}
function renderMistakes() {
  var fx = fixedSet(), all = S.mist || [];
  var list = all.filter(function (m) { return S.mistFilter === 'all' || !fx[m.ch + '-' + m.no]; });
  var nFixed = all.filter(function (m) { return fx[m.ch + '-' + m.no]; }).length;
  var body = list.length ? list.map(function (m) {
    var k = m.ch + '-' + m.no, done = !!fx[k];
    return '<div class="mq scrollpanel' + (done ? ' fixed' : '') + '" data-k="' + k + '"><div class="qh"><span class="chno sm">' + esc(m.num) + '</span><span class="qn">第' + cnum(m.no) + '題</span>' +
      '<span class="tag ' + typeCls(m.type) + '">' + esc(m.type) + '</span>' + (done ? '<span class="okmark">已訂正</span>' : '') + '</div>' +
      '<p class="stem">' + esc(m.stem) + '</p><div class="opts">' + m.opts.map(function (o, i) {
        return '<label class="opt" data-l="' + 'ABCD'[i] + '"><span class="L">' + 'ABCD'[i] + '</span><span>' + esc(o) + '</span></label>'; }).join('') + '</div>' +
      '<div class="fb"></div><div class="mbar"><span class="note">上次你選 ' + (m.mine || '—') + '</span><button class="link" data-go="' + m.ch + '" data-para="' + m.para + '">回原文第 ' + m.para + ' 段</button></div></div>';
  }).join('') : '<div class="scrollpanel" style="text-align:center;padding:40px"><p style="font:20px var(--f-title)">' + (all.length ? '錯題都訂正完了，了不起！' : '目前沒有錯題。交卷後答錯的題目會收進這裡。') + '</p></div>';
  view('<div class="homehead"><div><h2>錯題本</h2><p>重新作答答錯過的題目，答對就算訂正。共 ' + all.length + ' 題，已訂正 ' + nFixed + ' 題。</p></div>' +
    '<div class="rtools">' + (all.length - nFixed ? '<button class="btn" id="mDrill" style="padding:6px 16px;font-size:16px">錯題重練（' + Math.min(10, all.length - nFixed) + ' 題）</button>' : '') + '<button class="chip' + (S.mistFilter === 'todo' ? ' on' : '') + '" data-f="todo">未訂正</button><button class="chip' + (S.mistFilter === 'all' ? ' on' : '') + '" data-f="all">全部</button><button class="chip" id="mBack">回目錄</button></div></div>' +
    '<div class="mlist">' + body + '</div>');
  $$('[data-f]').forEach(function (b) { b.onclick = function () { S.mistFilter = b.dataset.f; renderMistakes(); }; });
  $('#mBack').onclick = goHome;
  if ($('#mDrill')) $('#mDrill').onclick = function () { Qin.sfx('wood'); startDrill(); };
  $$('.mq').forEach(function (box) {
    var m = all.filter(function (x) { return x.ch + '-' + x.no === box.dataset.k; })[0], tries = 0;
    $$('.opt', box).forEach(function (o) {
      o.onclick = function () {
        if (box.classList.contains('solved')) return;
        var L = o.dataset.l, fb = $('.fb', box);
        if (L === m.ans) {
          box.classList.add('solved'); o.classList.add('right'); Qin.sfx('bell');
          markFixed([m]);
          fb.className = 'fb show'; fb.innerHTML = '<span class="verdict ok">✓ 訂正成功</span>' + (m.exp ? '<div>' + esc(m.exp) + '</div>' : '');
          if (!$('.okmark', box)) $('.qh', box).insertAdjacentHTML('beforeend', '<span class="okmark">已訂正</span>');
        } else {
          tries++; o.classList.add('wrong'); Qin.sfx('wood');
          fb.className = 'fb show';
          if (tries >= 2) {
            box.classList.add('solved'); $('.opt[data-l="' + m.ans + '"]', box).classList.add('right');
            fb.innerHTML = '<span class="verdict no">正解是 ' + m.ans + '</span>' + (m.exp ? '<div>' + esc(m.exp) + '</div>' : '') + '<div class="note">建議回原文再讀一次，下次再來訂正。</div>';
          } else fb.innerHTML = '<span class="verdict no">再想想</span><div class="note">提示：回原文第 ' + m.para + ' 段找找線索。</div>';
        }
      };
    });
  });
  $$('[data-go]').forEach(function (b) { b.onclick = function () { S.pendingJump = +b.dataset.para; openChapter(+b.dataset.go); }; });
}


/* ================= 公告・必讀・班級挑戰 ================= */
function mustSet(h) { var o = {}; (h.ann || []).forEach(function (a) { a.chs.forEach(function (c) { o[c] = 1; }); }); return o; }
function chName(h, ch) { var c = (h.chapters || []).filter(function (x) { return x.ch === ch; })[0]; return c ? c.num : '第' + cnum(ch) + '回'; }
function annHTML(h) {
  if (S.guest || !h.ann || !h.ann.length) return '';
  return h.ann.map(function (a) {
    var chs = a.chs.map(function (c) {
      var done = h.progress[c] && h.progress[c].submitted;
      return '<button class="chip' + (done ? ' on' : '') + '" data-goch="' + c + '">' + esc(chName(h, c)) + (done ? '　✓ 已完成' : '') + '</button>';
    }).join('');
    return '<div class="ann scrollpanel' + (a.pin ? ' pin' : '') + '"><div class="ah"><b>' + (a.pin ? '<small>置頂</small>' : '') + esc(a.title) + '</b><span>' +
      (a.due ? '截止 ' + esc(a.due) : '') + '</span></div>' + (a.body ? '<p>' + esc(a.body).replace(/\n/g, '<br>') + '</p>' : '') +
      (chs ? '<div class="anch">必讀：' + chs + '</div>' : '') + '</div>';
  }).join('');
}
function boardHTML(h) {
  var b = h.board; if (S.guest || !b) return '';
  var c = b.challenge, pct = c.goal ? Math.min(100, c.done / c.goal * 100) : 0;
  var row = function (m) {
    return '<div class="rk' + (m.me ? ' me' : '') + '"><span class="no">' + m.rank + '</span><span class="nm">' + esc(m.name) + (m.me ? '（你）' : '') + '</span>' +
      '<span>完成 ' + m.done + ' 回</span><span>答對 ' + m.best + ' 題</span><span class="pf">' + (m.perfect ? '全對 ' + m.perfect + ' 回' : '') + '</span></div>';
  };
  var inTop = b.top.some(function (m) { return m.me; });
  return '<div class="board scrollpanel"><div class="pg-top"><b>班級挑戰・' + esc((b.school ? b.school + ' ' : '') + b.cls) + '</b><span>全班已完成 ' + c.done + ' 回次／目標 ' + c.goal + ' 回次（' + b.n + ' 人，完成率 ' + c.target + '%）</span></div>' +
    '<div class="pg-bar"><div style="width:' + pct.toFixed(1) + '%;background:linear-gradient(90deg,var(--jade),var(--gold))"></div></div>' +
    (c.goal && c.done >= c.goal ? '<p class="goal">全班達標！再接再厲，挑戰全員讀完。</p>' : '<p class="goal" style="color:var(--mute)">還差 ' + Math.max(0, c.goal - c.done) + ' 回次達標，一起讀吧。</p>') +
    '<div class="pg-top" style="margin-top:14px"><b>排行榜</b><span>依完成回數、答對題數排序</span></div>' +
    '<div class="rank">' + (b.top.length ? b.top.map(row).join('') : '<p class="note">還沒有人交卷，搶頭香吧！</p>') +
    (!inTop && b.me ? '<div class="rk gap">⋯</div>' + row(b.me) : '') + '</div></div>';
}


function jumpPara(i) {
  var p = $('#txt p[data-i="' + i + '"]'); if (!p) return; if (p.parentNode.classList.contains('poemgrp')) p = p.parentNode;
  if (window.innerWidth <= 900) $('.mtabs .chip[data-p="txt"]').click();
  var tx = $('#txt');
  if (window.innerWidth > 900 && !tx.classList.contains('vert')) tx.scrollTo({ top: p.offsetTop - tx.clientHeight / 3, behavior: 'smooth' });
  else p.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
  p.classList.add('flash'); setTimeout(function () { p.classList.remove('flash'); }, 2200);
}
function queueDraft() { clearTimeout(S.draftTimer); $('#savest') && ($('#savest').textContent = '研墨中…'); S.draftTimer = setTimeout(function () { saveDraft(false); }, 1200); }
function saveDraft(manual) {
  clearTimeout(S.draftTimer); S.draftTimer = null;
  if (!S.chap || S.teacher || S.chap.teacherRead || S.chap.preview) return Promise.resolve();
  if (S.chap.result && (S.guest || S.spent === S.spentSaved)) return Promise.resolve();
  var ch = S.chap.ch;
  if (S.guest) {
    store('sg_guest_' + ch, JSON.stringify({ ans: S.ans, pos: readPos() })); S.posDirty = false;
    if ($('#savest')) $('#savest').textContent = '訪客模式：答案暫存在這台裝置';
    if (manual) toast('已暫存在這台裝置');
    return Promise.resolve();
  }
  var sp = S.spent || 0; S.saving = true;
  return call('apiSaveDraft', S.token, ch, S.ans, readPos(), S.bm || [], sp).then(function (r) {
    S.saving = false; if (S.chap && S.chap.ch === ch) S.spentSaved = sp;
    if (S.chap && S.chap.ch === ch && $('#savest')) $('#savest').textContent = '墨跡已乾・已存檔 ' + r.time.slice(11, 16);
    if (manual) toast('已存檔');
    S.posDirty = false;
  }).catch(function (e) { S.saving = false; if ($('#savest')) $('#savest').textContent = '存檔失敗，請檢查網路'; if (manual) fail(e); });
}
function flushDraft() {
  if (S.teacher || (S.chap && (S.chap.teacherRead || S.chap.preview))) return;
  if (S.chap && (S.token || S.guest) && ((!S.chap.result && (S.draftTimer || S.posDirty)) || (S.token && S.spent !== S.spentSaved))) saveDraft(false);
}
window.addEventListener('beforeunload', flushDraft);
document.addEventListener('visibilitychange', function () { if (document.hidden) flushDraft(); });


/* === js_atlas === */
/* 人物關係圖、地圖與時間軸、錯題重練。本檔是純 JavaScript，由 Index.html 的 include() 併入同一個 <script>。 */
/* ================= 人物關係圖・地圖與時間軸 ================= */
var CAMP_GROUPS = [
  ['蜀漢／劉備', /劉關張|劉備|蜀|季漢/, '#a8322a'],
  ['曹魏／曹操', /曹操|曹魏|魏/, '#2f5f8a'],
  ['東吳／孫氏', /孫堅|孫策|孫權|東吳|江東|^吳/, '#2e7d5b'],
  ['漢室', /漢室|漢廷|東漢|外戚|宦官|王允|獻帝/, '#8b6d29'],
  ['董卓／西涼', /董卓|西涼|馬騰|韓遂|李傕|郭汜/, '#6b4482'],
  ['呂布', /呂布/, '#9c3d72'],
  ['黃巾', /黃巾/, '#c28e18'],
  ['西晉', /西晉|^晉|司馬/, '#475569'],
  ['袁氏／群雄', /袁紹|袁術|公孫|劉表|劉璋|陶謙|張繡|張魯|劉繇|討董|群雄|冀州|荊州|徐州|益州|南蠻/, '#7a5a44']
];
var QUICK_HEROES = ['劉備', '曹操', '孫權', '諸葛亮', '關羽', '張飛', '呂布', '周瑜', '司馬懿'];
function campGroup(c) {
  c = String(c || '');
  for (var i = 0; i < CAMP_GROUPS.length; i++) if (CAMP_GROUPS[i][1].test(c)) return { name: CAMP_GROUPS[i][0], color: CAMP_GROUPS[i][2] };
  return { name: '其他', color: '#6b6560' };
}
function campColor(c) { return campGroup(c).color; }

function openAtlas(opts) {
  opts = opts || {};
  flushDraft(); loading('攤開輿圖');
  (S.guest ? call('apiGuestAtlas') : call('apiAtlas', S.token)).then(function (d) {
    S.atlas = d;
    var ch = opts.ch ? Math.min(d.reach, opts.ch) : d.reach;
    S.atFromCh = opts.fromReader && opts.ch ? opts.ch : 0;
    S.atUpTo = ch; S.atCh = ch;
    S.atTab = opts.tab || S.atTab || 'rel';
    S.atScope = opts.ch ? 'ch' : (d.reach > 5 ? 'core' : 'arc');
    S.atMapScope = opts.ch ? 'ch' : (d.reach > 10 ? 'arc' : 'all');
    S.atFocus = null; S.atSel = null; S.atZoom = 'all'; S.atVb = null;
    renderAtlas();
  }).catch(fail);
}

function renderAtlas() {
  var d = S.atlas, up = S.atUpTo;
  var visCh = d.chapters.filter(function (c) { return c.ch <= d.reach; });
  var opts = SANGUO_ARCS.map(function (a) {
    var gs = visCh.filter(function (c) { return c.ch >= a.from && c.ch <= a.to; });
    if (!gs.length) return '';
    return '<optgroup label="第' + esc(a.n + '卷・' + a.title) + '（' + a.from + '–' + a.to + '）">' +
      gs.map(function (c) { return '<option value="' + c.ch + '"' + (c.ch === up ? ' selected' : '') + '>' + esc(c.num) + '</option>'; }).join('') + '</optgroup>';
  }).join('');
  var backBtns = (S.atFromCh ? '<button class="chip on" id="atBackCh">← 回' + esc(chName(d, S.atFromCh)) + '</button>' : '') +
    '<button class="chip" id="atBack">回目錄</button>';
  view('<div class="homehead"><div><h2>人物・地圖</h2><p>' +
    (d.allUnlocked ? ((S.teacher ? '教師模式' : '全解鎖典藏帳號') + '：已解鎖全部回目；可依單回、單卷或搜尋人物聚焦檢視。') : '僅顯示至' + esc(chName(d, d.reach)) + '為止的人物與事件，不會劇透。') + '</p></div>' +
    '<div class="rtools"><button class="chip' + (S.atTab === 'rel' ? ' on' : '') + '" data-at="rel">人物關係圖</button>' +
    '<button class="chip' + (S.atTab === 'map' ? ' on' : '') + '" data-at="map">地圖與時間軸</button>' +
    '<select class="chip" id="atUp" title="基準回次">' + opts + '</select>' + backBtns + '</div></div>' +
    (S.atTab === 'rel'
      ? '<div class="atlas"><div class="scrollpanel graphbox"><div id="atCtrl"></div><div class="legend" id="legend"></div><svg id="graph" viewBox="0 0 1000 680"></svg></div><aside class="scrollpanel pcard" id="pcard"></aside></div>'
      : '<div class="atlas map-mode"><div class="scrollpanel mapbox" id="mapbox"><div id="mapCtrl"></div><div class="legend" id="mapLegend"></div><div class="mapwrap"><svg id="map" viewBox="0 0 1200 920"></svg><div class="map-hud-tl" aria-hidden="true"><div style="color:var(--red);font-size:13px">北 N</div><div style="font-size:15px;line-height:1">▲</div><div style="font-size:11px;letter-spacing:2px;color:var(--mute)">西 ┼ 東</div><div style="font-size:11px;color:var(--mute)">南 S</div></div><div class="mapz"><button type="button" id="mzIn" title="放大">＋</button><button type="button" id="mzOut" title="縮小">－</button><button type="button" id="mzReset" title="重置視角">重置</button><button type="button" id="mzFull" title="全螢幕檢視大地圖">⛶ 全螢幕</button></div><div class="map-hud-bl" id="mapScale"></div><div class="map-hud-br">※ AI 輔助繪製教學示意圖（非古代實測圖），地點與地形方位盡量依真實經緯度呈現</div><div class="maptip" id="mapTip"></div></div></div><aside class="scrollpanel timeline" id="tl"></aside></div>'));
  var mainEl = $('#view'); if (mainEl) mainEl.classList.toggle('wide-map', S.atTab === 'map');
  $$('[data-at]').forEach(function (b) { b.onclick = function () { S.atTab = b.dataset.at; S.atVb = null; renderAtlas(); }; });
  $('#atUp').onchange = function () { S.atUpTo = +this.value; S.atCh = S.atUpTo; S.atSel = null; S.atVb = null; renderAtlas(); };
  $('#atBack').onclick = function () { var m = $('#view'); if (m) m.classList.remove('wide-map'); goHome(); };
  if ($('#atBackCh')) $('#atBackCh').onclick = function () { var m = $('#view'); if (m) m.classList.remove('wide-map'); Qin.sfx('wood'); openChapter(S.atFromCh); };
  if (S.atTab === 'rel') drawGraph(); else drawMap();
}

function graphBaseData() {
  var d = S.atlas, up = S.atUpTo;
  var people = d.people.filter(function (p) { return (p.first || 1) <= up; });
  var byName = {}; people.forEach(function (p) { byName[p.name] = p; });
  var pair = {};
  d.rels.filter(function (r) { return r.ch <= up && byName[r.a] && byName[r.b]; }).forEach(function (r) {
    var k = [r.a, r.b].sort().join('|'); if (!pair[k] || pair[k].ch <= r.ch) pair[k] = r;
  });
  var edges = Object.keys(pair).map(function (k) { return pair[k]; });
  var deg = {};
  edges.forEach(function (e) { deg[e.a] = (deg[e.a] || 0) + 1; deg[e.b] = (deg[e.b] || 0) + 1; });
  return { people: people, byName: byName, edges: edges, deg: deg };
}

function scopeGraph(base) {
  var up = S.atUpTo, sc = S.atScope || 'core', focus = S.atFocus;
  if (focus && base.byName[focus]) {
    var rels = base.edges.filter(function (e) { return e.a === focus || e.b === focus; });
    var keep = {}; keep[focus] = true;
    rels.forEach(function (e) { keep[e.a] = true; keep[e.b] = true; });
    var ps = Object.keys(keep).map(function (k) { return base.byName[k]; });
    return { mode: 'focus', focus: focus, people: ps, edges: rels, rest: [], allInScope: ps.length };
  }
  var arc = arcOf(up), inScope = {}, scEdges = base.edges;
  if (sc === 'ch') {
    scEdges = base.edges.filter(function (e) { return e.ch === up; });
    scEdges.forEach(function (e) { inScope[e.a] = true; inScope[e.b] = true; });
    base.people.forEach(function (p) {
      if ((p.first || 1) === up || (p.deeds || []).some(function (dd) { return dd.ch === up; })) inScope[p.name] = true;
    });
    // 補進在該回出場人物之間既有的重要關係線
    scEdges = base.edges.filter(function (e) { return inScope[e.a] && inScope[e.b]; });
  } else if (sc === 'arc') {
    scEdges = base.edges.filter(function (e) { return e.ch >= arc.from && e.ch <= Math.min(arc.to, up); });
    scEdges.forEach(function (e) { inScope[e.a] = true; inScope[e.b] = true; });
    base.people.forEach(function (p) {
      if (((p.first || 1) >= arc.from && (p.first || 1) <= up) || (p.deeds || []).some(function (dd) { return dd.ch >= arc.from && dd.ch <= up; })) inScope[p.name] = true;
    });
    scEdges = base.edges.filter(function (e) { return inScope[e.a] && inScope[e.b]; });
  } else {
    base.people.forEach(function (p) { inScope[p.name] = true; });
  }
  var localDeg = {};
  scEdges.forEach(function (e) { localDeg[e.a] = (localDeg[e.a] || 0) + 1; localDeg[e.b] = (localDeg[e.b] || 0) + 1; });
  var cand = Object.keys(inScope).map(function (k) { return base.byName[k]; }).filter(Boolean);
  var score = function (p) {
    var d1 = localDeg[p.name] || 0, d0 = base.deg[p.name] || 0;
    var deeds = (p.deeds || []).filter(function (dd) { return dd.ch <= up; }).length;
    return d1 * 12 + d0 * 3 + deeds;
  };
  cand.sort(function (a, b) { return score(b) - score(a) || (a.first || 1) - (b.first || 1); });
  var MAX = 34;
  var shown = cand.slice(0, MAX), rest = cand.slice(MAX);
  var shownMap = {}; shown.forEach(function (p) { shownMap[p.name] = true; });
  var edges = scEdges.filter(function (e) { return shownMap[e.a] && shownMap[e.b]; });
  return { mode: sc, focus: null, people: shown, edges: edges, rest: rest, allInScope: cand.length, deg: localDeg };
}

function layoutGraph(g) {
  var W = 1000, H = 680, N = [], idx = {}, camps = [], campSeen = {};
  g.people.forEach(function (p) { var cg = campGroup(p.camp); if (!campSeen[cg.name]) { campSeen[cg.name] = cg.color; camps.push(cg); } });
  if (g.mode === 'focus' && g.focus) {
    var center = g.people.filter(function (p) { return p.name === g.focus; })[0];
    var others = g.people.filter(function (p) { return p.name !== g.focus; }).sort(function (a, b) {
      return campGroup(a.camp).name.localeCompare(campGroup(b.camp).name) || a.name.localeCompare(b.name, 'zh-Hant');
    });
    N.push({ p: center, x: W / 2, y: H / 2, r: 34, isCenter: true });
    var m = others.length;
    if (m <= 14) {
      var rx = Math.min(350, 170 + m * 13), ry = Math.min(250, 130 + m * 9);
      others.forEach(function (p, i) {
        var a = -Math.PI / 2 + i / Math.max(1, m) * Math.PI * 2;
        N.push({ p: p, x: W / 2 + rx * Math.cos(a), y: H / 2 + ry * Math.sin(a), r: 24 });
      });
    } else {
      var inner = Math.ceil(m * 0.42), outer = m - inner;
      others.forEach(function (p, i) {
        var isIn = i < inner, k = isIn ? i : (i - inner), tot = isIn ? inner : outer;
        var rx = isIn ? 210 : 390, ry = isIn ? 150 : 275;
        var a = -Math.PI / 2 + (k + (isIn ? 0 : 0.5)) / Math.max(1, tot) * Math.PI * 2;
        N.push({ p: p, x: W / 2 + rx * Math.cos(a), y: H / 2 + ry * Math.sin(a), r: 22 });
      });
    }
    N.forEach(function (n, i) { idx[n.p.name] = i; });
    return { nodes: N, idx: idx, camps: camps };
  }
  var cen = {};
  camps.forEach(function (c, i) { var a = -Math.PI / 2 + i / camps.length * Math.PI * 2; cen[c.name] = { x: W / 2 + 310 * Math.cos(a), y: H / 2 + 210 * Math.sin(a) }; });
  if (camps.length === 1) cen[camps[0].name] = { x: W / 2, y: H / 2 };
  var cnt = {};
  N = g.people.map(function (p) {
    var cg = campGroup(p.camp).name, k = cnt[cg] = (cnt[cg] || 0) + 1, a = k * 2.4;
    var deg = (g.deg && g.deg[p.name]) || 0;
    var r = Math.min(30, Math.max(19, Math.round(19 + Math.sqrt(deg) * 3.2)));
    return { p: p, cg: cg, r: r, x: cen[cg].x + 36 * Math.sqrt(k) * Math.cos(a), y: cen[cg].y + 36 * Math.sqrt(k) * Math.sin(a), vx: 0, vy: 0 };
  });
  N.forEach(function (n, i) { idx[n.p.name] = i; });
  for (var it = 0; it < 220; it++) {
    var t = 1 - it / 220;
    for (var i = 0; i < N.length; i++) for (var j = i + 1; j < N.length; j++) {
      var dx = N[j].x - N[i].x, dy = N[j].y - N[i].y, d2 = dx * dx + dy * dy + .01, d = Math.sqrt(d2), f = 5200 / d2;
      var minD = N[i].r + N[j].r + 28;
      if (d < minD) f += (minD - d) * .65;
      N[i].vx -= f * dx / d; N[i].vy -= f * dy / d; N[j].vx += f * dx / d; N[j].vy += f * dy / d;
    }
    g.edges.forEach(function (e) {
      var a = N[idx[e.a]], b = N[idx[e.b]]; if (!a || !b) return;
      var dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) + .01, f = (d - 155) * .018;
      a.vx += f * dx / d; a.vy += f * dy / d; b.vx -= f * dx / d; b.vy -= f * dy / d;
    });
    N.forEach(function (n) {
      var c = cen[n.cg]; n.vx += (c.x - n.x) * .012; n.vy += (c.y - n.y) * .012;
      n.x += Math.max(-24, Math.min(24, n.vx)) * t; n.y += Math.max(-24, Math.min(24, n.vy)) * t; n.vx *= .55; n.vy *= .55;
      n.x = Math.max(46, Math.min(W - 46, n.x)); n.y = Math.max(42, Math.min(H - 42, n.y));
    });
  }
  return { nodes: N, idx: idx, camps: camps };
}

function drawGraph() {
  var base = graphBaseData(), g = scopeGraph(base), L = layoutGraph(g), svg = $('#graph');
  var up = S.atUpTo, arc = arcOf(up), sc = S.atScope || 'core';
  var dl = base.people.map(function (p) {
    return '<option value="' + esc(p.name) + '">' + esc(p.name + (p.alias && p.alias.length ? '（' + p.alias.slice(0, 2).join('、') + '）' : '') + '・' + campGroup(p.camp).name) + '</option>';
  }).join('');
  var heroes = QUICK_HEROES.filter(function (h) { return !!base.byName[h]; });
  $('#atCtrl').innerHTML = '<div class="atbar">' +
    '<button type="button" class="chip' + (!S.atFocus && sc === 'ch' ? ' on' : '') + '" data-sc="ch">只看' + esc(chName(S.atlas, up)) + '</button>' +
    '<button type="button" class="chip' + (!S.atFocus && sc === 'arc' ? ' on' : '') + '" data-sc="arc">第' + esc(arc.n) + '卷</button>' +
    '<button type="button" class="chip' + (!S.atFocus && sc === 'core' ? ' on' : '') + '" data-sc="core">全書核心</button>' +
    '<input type="text" id="atSearch" list="atPeopleList" value="' + esc(S.atFocus || '') + '" placeholder="搜尋人物（姓名／別稱）聚焦關係網…">' +
    '<datalist id="atPeopleList">' + dl + '</datalist>' +
    (S.atFocus ? '<button type="button" class="chip on" id="atClearFocus">✕ 取消聚焦</button>' : '') + '</div>' +
    (heroes.length ? '<div class="at-chips"><span class="note" style="margin:0">要角速查：</span>' +
      heroes.map(function (h) { return '<button type="button" class="chip' + (S.atFocus === h ? ' on' : '') + '" data-hero="' + esc(h) + '">' + esc(h) + '</button>'; }).join('') + '</div>' : '');
  $('#legend').innerHTML = L.camps.map(function (c) { return '<span><i style="background:' + c.color + '"></i>' + esc(c.name) + '</span>'; }).join('') +
    '<span style="color:var(--mute)">・' + (g.mode === 'focus' ? '雙擊外圈人物可切換中心' : '點人物看小卡，或搜尋聚焦單人關係網') + '</span>';

  var eh = g.edges.map(function (e) {
    var a = L.nodes[L.idx[e.a]], b = L.nodes[L.idx[e.b]]; if (!a || !b) return '';
    var showLab = g.mode === 'focus';
    var mx = showLab ? (a.x * 0.42 + b.x * 0.58) : (a.x + b.x) / 2;
    var my = (showLab ? (a.y * 0.42 + b.y * 0.58) : (a.y + b.y) / 2) + 4;
    return '<g class="gedge" data-a="' + esc(e.a) + '" data-b="' + esc(e.b) + '"><line x1="' + a.x.toFixed(1) + '" y1="' + a.y.toFixed(1) + '" x2="' + b.x.toFixed(1) + '" y2="' + b.y.toFixed(1) + '" stroke="' + (showLab ? '#a8322a' : '#9c8a70') + '" stroke-width="' + (showLab ? 2.2 : 1.6) + '"><title>' + esc(e.a + '—' + e.b + '：' + e.rel) + '</title></line>' +
      '<text class="glab" x="' + mx.toFixed(1) + '" y="' + my.toFixed(1) + '" text-anchor="middle"' + (showLab ? '' : ' style="display:none"') + '>' + esc(e.rel) + '</text></g>';
  }).join('');
  var defs = '', nh = L.nodes.map(function (n, idxN) {
    var c = campColor(n.p.camp), nm = n.p.name, r = n.r || 24, fs = n.isCenter ? (nm.length > 2 ? 15 : 18) : (nm.length > 2 ? 12 : 14);
    var av = n.p.avatar;
    if (av) {
      var cid = 'avc-' + idxN;
      defs += '<clipPath id="' + cid + '"><circle cx="0" cy="0" r="' + r + '"/></clipPath>';
      return '<g class="gnode" data-n="' + esc(nm) + '" transform="translate(' + n.x.toFixed(1) + ',' + n.y.toFixed(1) + ')">' +
        (n.isCenter ? '<circle r="' + (r + 5) + '" fill="none" stroke="#c8963e" stroke-width="3" stroke-dasharray="5 3"/>' : '') +
        '<circle r="' + r + '" fill="' + c + '"/>' +
        '<image href="' + esc(av) + '" x="-' + r + '" y="-' + r + '" width="' + (r * 2) + '" height="' + (r * 2) + '" clip-path="url(#' + cid + ')" preserveAspectRatio="xMidYMid slice"/>' +
        '<circle r="' + r + '" fill="none" stroke="' + c + '" stroke-width="3.5"/>' +
        '<text class="glab" text-anchor="middle" y="' + (r + 14) + '" fill="#2a2420" style="font:700 13px var(--f-title)">' + esc(nm) + '</text></g>';
    }
    return '<g class="gnode" data-n="' + esc(nm) + '" transform="translate(' + n.x.toFixed(1) + ',' + n.y.toFixed(1) + ')">' +
      (n.isCenter ? '<circle r="' + (r + 5) + '" fill="none" stroke="#c8963e" stroke-width="3" stroke-dasharray="5 3"/>' : '') +
      '<circle r="' + r + '" fill="' + c + '" stroke="#f6efdf" stroke-width="3"/>' +
      '<text text-anchor="middle" y="' + (fs / 2 - 1) + '" fill="#fff8ea" style="font:700 ' + fs + 'px var(--f-title)">' + esc(nm) + '</text></g>';
  }).join('');
  svg.innerHTML = (N_empty(L.nodes) ? '<text x="500" y="340" text-anchor="middle" fill="#8b7c6b" style="font:18px var(--f-title)">此範圍尚無登場人物</text>' : (defs ? '<defs>' + defs + '</defs>' : '') + '<g>' + eh + '</g><g>' + nh + '</g>');

  var focusTo = function (name) {
    if (!base.byName[name]) return;
    S.atFocus = name; S.atSel = name; drawGraph();
  };
  var sel = function (name) {
    S.atSel = name;
    var isF = g.mode === 'focus';
    $$('.gnode', svg).forEach(function (n) {
      var on = isF ? true : (!name || n.dataset.n === name || g.edges.some(function (e) { return (e.a === name && e.b === n.dataset.n) || (e.b === name && e.a === n.dataset.n); }));
      n.classList.toggle('gdim', !on);
    });
    $$('.gedge', svg).forEach(function (e) {
      var on = isF ? (!name || name === g.focus || e.dataset.a === name || e.dataset.b === name) : (e.dataset.a === name || e.dataset.b === name);
      e.classList.toggle('gdim', !isF && !!name && !on);
      $('text', e).style.display = (isF || (name && on)) ? '' : 'none';
      $('line', e).setAttribute('stroke', (isF || (name && on)) ? '#a8322a' : '#9c8a70');
      $('line', e).setAttribute('stroke-width', (name && on) ? 2.6 : (isF ? 2 : 1.6));
    });
    personCard(name, base, g, focusTo);
  };
  $$('.gnode', svg).forEach(function (n) {
    n.onclick = function (ev) { ev.stopPropagation(); Qin.sfx('wood'); sel(S.atSel === n.dataset.n && !S.atFocus ? null : n.dataset.n); };
    n.ondblclick = function (ev) { ev.stopPropagation(); Qin.sfx('wood'); focusTo(n.dataset.n); };
  });
  svg.onclick = function () { sel(S.atFocus || null); };
  $$('[data-sc]').forEach(function (b) { b.onclick = function () { Qin.sfx('wood'); S.atFocus = null; S.atSel = null; S.atScope = b.dataset.sc; drawGraph(); }; });
  $$('[data-hero]').forEach(function (b) { b.onclick = function () { Qin.sfx('wood'); if (S.atFocus === b.dataset.hero) { S.atFocus = null; S.atSel = null; drawGraph(); } else focusTo(b.dataset.hero); }; });
  if ($('#atClearFocus')) $('#atClearFocus').onclick = function () { Qin.sfx('wood'); S.atFocus = null; S.atSel = null; drawGraph(); };
  var srch = $('#atSearch');
  var runSearch = function () {
    var q = (srch.value || '').trim();
    if (!q) { if (S.atFocus) { S.atFocus = null; S.atSel = null; drawGraph(); } return; }
    var hit = base.byName[q] || base.people.filter(function (p) { return p.name.indexOf(q) >= 0 || (p.alias || []).some(function (a) { return a.indexOf(q) >= 0; }); })[0];
    if (hit) focusTo(hit.name); else toast('截至' + chName(S.atlas, up) + '找不到「' + q + '」');
  };
  srch.onchange = runSearch;
  srch.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); runSearch(); } };
  sel(S.atSel && base.byName[S.atSel] ? S.atSel : (S.atFocus || null));
}
function N_empty(a) { return !a || !a.length; }

function personCard(name, base, g, focusTo) {
  var box = $('#pcard'), up = S.atUpTo;
  if (!name) {
    var scLabel = g.mode === 'ch' ? ('本回（' + chName(S.atlas, up) + '）') : g.mode === 'arc' ? ('第' + arcOf(up).n + '卷・' + arcOf(up).title) : ('全書核心（至' + chName(S.atlas, up) + '）');
    var restHTML = g.rest && g.rest.length
      ? '<h4>其餘登場人物（' + g.rest.length + ' 人，點名看小卡）</h4><div class="plist">' +
        g.rest.slice(0, 80).map(function (p) { return '<button type="button" class="chip" data-pick="' + esc(p.name) + '">' + esc(p.name) + '</button>'; }).join('') +
        (g.rest.length > 80 ? '<span class="note">…其餘可用上方搜尋框查找</span>' : '') + '</div>' : '';
    box.innerHTML = '<h3 style="font-size:20px">人物關係圖</h3><p class="note">目前檢視：<b>' + esc(scLabel) + '</b><br>圖上顯示 ' + g.people.length + ' 位要角、' + g.edges.length + ' 組關係（本範圍共 ' + g.allInScope + ' 人；全書累計 ' + base.people.length + ' 人）。</p>' +
      '<p class="note">點圓圈看人物小卡，或在上方輸入姓名／點要角，即可只展開該人的專屬關係網。</p>' + restHTML;
    $$('[data-pick]', box).forEach(function (b) { b.onclick = function () { Qin.sfx('wood'); personCard(b.dataset.pick, base, g, focusTo); }; });
    return;
  }
  var p = base.byName[name]; if (!p) return;
  var rels = base.edges.filter(function (e) { return e.a === name || e.b === name; }).map(function (e) {
    var o = e.a === name ? e.b : e.a;
    return '<li class="rl" data-n="' + esc(o) + '"><b>' + esc(o) + '</b>：' + esc(e.rel) + '<small style="color:var(--mute)">（' + esc(chName(S.atlas, e.ch)) + '）</small></li>';
  }).join('');
  var canFocus = S.atFocus !== name;
  box.innerHTML = (p.avatar ? '<div style="float:right;text-align:center;margin:0 0 8px 10px"><img class="bio-av" src="' + esc(p.avatar) + '" alt="' + esc(p.name) + '"><div style="font-size:11px;color:var(--mute);margin-top:2px">AI 繪製示意</div></div>' : '') +
    '<h3>' + esc(p.name) + '</h3><span class="camp" style="background:' + campColor(p.camp) + '">' + esc(p.camp || campGroup(p.camp).name) + '</span>' +
    (canFocus ? ' <button type="button" class="chip on" id="btnFocusMe" style="font-size:13px;padding:3px 10px;vertical-align:1px">聚焦此人關係網</button>' : ' <span class="note">（目前中心人物）</span>') +
    (p.alias && p.alias.length ? '<div class="note">又稱：' + esc(p.alias.join('、')) + '</div>' : '') + '<p style="line-height:1.85">' + esc(p.intro) + '</p>' +
    '<h4>關係（至' + esc(chName(S.atlas, up)) + '）</h4><ul>' + (rels || '<li class="note">目前還沒有記錄</li>') + '</ul>' +
    '<h4>事蹟（至' + esc(chName(S.atlas, up)) + '）</h4><ul>' + ((p.deeds || []).filter(function (d) { return d.ch <= up; }).map(function (d) { return '<li>' + esc(chName(S.atlas, d.ch)) + '：' + esc(d.t) + '</li>'; }).join('') || '<li class="note">—</li>') + '</ul>';
  if ($('#btnFocusMe')) $('#btnFocusMe').onclick = function () { Qin.sfx('wood'); focusTo(name); };
  $$('.rl', box).forEach(function (li) { li.onclick = function () { Qin.sfx('wood'); focusTo(li.dataset.n); }; });
}

/* 地圖：真實 WGS-84 經緯度餘弦修正投影（1200×920），真實海陸海岸線、主要高原盆地山脈、水系與大湖，支援縮放拖曳與全螢幕 */
var MAP_W = 1200, MAP_H = 920, MAP_COS = Math.cos(33.5 * Math.PI / 180);
var MAPB = {
  all: [97.0, 42.6, 29.5, '全圖（涵蓋西涼・南中・遼東）'],
  zhongyuan: [108.0, 37.8, 12.6, '中原・關中'],
  jingzhou: [108.5, 33.8, 10.6, '荊州・赤壁'],
  jiangdong: [113.8, 34.4, 9.8, '江東・淮南'],
  yizhou: [101.6, 35.4, 9.6, '益州・漢中・北伐'],
  nanzhong: [98.2, 31.2, 10.8, '南中・西南'],
  hebei: [111.0, 42.4, 13.8, '河北・遼東']
};
function proj(lon, lat) {
  var B = MAPB[S.atZoom] || MAPB.all;
  var pxLon = MAP_W / B[2], pxLat = pxLon / MAP_COS;
  return [(lon - B[0]) * pxLon, (B[1] - lat) * pxLat];
}
function pathOf(pts, close) {
  return pts.map(function (p, i) { var q = proj(p[0], p[1]); return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('') + (close ? 'Z' : '');
}
/* 真實經緯度簡化輪廓：中國大陸東／南海岸線與周邊島嶼 */
var LAND_POLYS = [
  // 東亞大陸（由內陸西北起順時針描繪遼東灣、渤海灣、山東半島、長江口、杭州灣、東南與嶺南海岸）
  [[92, 46], [130, 46], [128.5, 42.2], [124.4, 40.0], [123.1, 39.7], [121.6, 38.9], [121.4, 39.5], [122.1, 40.7], [121.0, 40.8], [119.8, 40.0], [118.9, 39.0], [117.7, 39.0], [117.9, 38.2], [119.0, 37.8], [119.6, 37.1], [120.7, 37.8], [122.6, 37.4], [122.2, 36.8], [120.4, 36.0], [119.4, 35.1], [119.2, 34.5], [120.3, 33.8], [121.0, 32.5], [121.9, 31.6], [121.0, 31.8], [121.9, 30.9], [120.8, 30.2], [121.8, 30.0], [122.1, 29.2], [121.4, 28.2], [120.7, 27.6], [119.6, 26.1], [118.6, 24.9], [118.0, 24.4], [116.7, 23.3], [114.2, 22.3], [113.4, 22.2], [111.0, 21.4], [110.2, 20.3], [109.2, 21.5], [108.0, 21.5], [105.5, 20.0], [92, 20.0]],
  // 朝鮮半島西岸
  [[124.4, 40.0], [125.4, 39.5], [125.0, 38.0], [126.5, 37.5], [126.3, 36.0], [126.5, 34.6], [128.8, 35.1], [129.4, 38.0], [128.5, 42.2]],
  // 臺灣島
  [[121.6, 25.3], [122.0, 25.0], [121.6, 23.9], [120.9, 22.0], [120.1, 23.0], [120.7, 24.6]],
  // 海南島
  [[110.3, 20.0], [111.0, 19.6], [110.5, 18.6], [109.5, 18.2], [108.7, 19.1], [109.5, 19.9]]
];
/* 地形高原／盆地色塊（真實範圍） */
var TERRAIN_ZONES = [
  { name: '青藏高原東緣', fill: '#d6c198', op: .55, pts: [[96.5, 38.5], [103.2, 37.5], [103.5, 33.8], [102.6, 30.2], [100.8, 27.5], [96.5, 27.5]] },
  { name: '黃土高原', fill: '#dfc99e', op: .42, pts: [[104.2, 39.2], [111.8, 39.8], [112.4, 35.4], [107.2, 34.8], [104.0, 35.8]] },
  { name: '雲貴高原', fill: '#dcc8a0', op: .45, pts: [[98.5, 27.8], [106.5, 28.4], [108.5, 25.4], [105.0, 23.2], [98.5, 23.5]] },
  { name: '四川盆地', fill: '#d7dfc3', op: .42, pts: [[103.4, 31.6], [106.4, 32.1], [108.4, 30.8], [107.6, 29.0], [104.3, 28.7], [103.2, 30.1]] }
];
/* 主要真實山脈（座標沿真實山脊線） */
var MOUNTAINS = [
  ['秦嶺', [[105.4, 34.15], [107.2, 33.95], [108.8, 33.9], [110.6, 34.1]]],
  ['大巴山', [[106.4, 32.35], [108.2, 32.0], [109.9, 31.6]]],
  ['巫山・三峽', [[109.7, 31.15], [110.9, 30.85]]],
  ['太行山', [[113.0, 35.4], [113.7, 36.8], [114.5, 38.4], [115.3, 39.6]]],
  ['燕山', [[116.1, 40.4], [118.0, 40.5], [119.7, 40.3]]],
  ['陰山', [[107.5, 41.1], [110.5, 40.9], [113.2, 41.1]]],
  ['祁連山', [[99.4, 39.0], [101.6, 38.1], [103.4, 37.3]]],
  ['岷山', [[103.5, 33.4], [103.8, 32.2], [103.4, 31.1]]],
  ['大別山', [[114.5, 31.65], [115.7, 31.25], [116.6, 30.8]]],
  ['武夷山', [[117.8, 27.9], [116.9, 26.4], [116.2, 25.0]]],
  ['南嶺', [[111.5, 25.3], [113.4, 25.2], [115.2, 25.1]]],
  ['泰山', [[117.1, 36.25]]]
];
/* 真實主要河川與水系（WGS-84 經緯度） */
var RIVERS = [
  ['黃河', [[101.8, 35.6], [103.8, 36.05], [106.2, 38.5], [106.8, 39.8], [108.5, 40.7], [110.6, 40.3], [110.9, 38.6], [110.5, 35.7], [110.3, 34.62], [111.6, 34.82], [113.1, 34.95], [114.6, 35.15], [115.6, 36.0], [116.7, 36.8], [118.0, 37.5], [119.1, 37.8]], [116.7, 37.2], 4.2],
  ['長江', [[100.0, 27.0], [101.7, 26.6], [103.2, 27.7], [104.6, 28.76], [106.58, 29.56], [108.4, 30.8], [110.9, 30.85], [111.3, 30.7], [112.2, 30.32], [113.1, 29.45], [114.28, 30.56], [115.88, 29.72], [117.1, 30.55], [118.4, 31.35], [118.79, 32.06], [119.5, 32.22], [120.8, 31.9], [121.8, 31.4]], [116.8, 30.15], 4.4],
  ['漢水', [[106.2, 33.2], [107.03, 33.07], [109.0, 32.7], [110.8, 32.6], [112.15, 32.02], [112.6, 31.1], [113.5, 30.5], [114.28, 30.56]], [110.2, 32.9], 2.7],
  ['渭水', [[104.6, 35.0], [105.7, 34.58], [107.1, 34.36], [108.94, 34.36], [110.3, 34.62]], [107.6, 34.65], 2.6],
  ['淮水', [[113.3, 32.4], [114.5, 32.3], [116.0, 32.5], [116.8, 32.6], [118.2, 33.0], [119.2, 33.6], [120.2, 34.0]], [115.7, 32.95], 2.5],
  ['洛水', [[110.5, 34.0], [111.5, 34.35], [112.45, 34.62], [113.0, 34.82]], [111.7, 34.18], 1.8],
  ['汾水', [[112.5, 37.9], [112.1, 37.1], [111.5, 36.1], [110.4, 35.6]], [111.7, 36.8], 1.8],
  ['嘉陵江', [[105.8, 33.2], [105.9, 31.8], [106.1, 30.8], [106.58, 29.56]], [106.35, 31.4], 2.1],
  ['岷江', [[103.6, 32.6], [103.65, 31.0], [103.8, 30.1], [104.6, 28.76]], [103.4, 29.8], 2.1],
  ['湘江', [[111.5, 26.2], [112.6, 26.9], [112.95, 28.2], [113.05, 29.35]], [112.4, 27.6], 2.0],
  ['贛江', [[114.9, 25.9], [115.0, 27.1], [115.9, 28.7], [116.2, 29.3]], [115.5, 27.4], 2.0],
  ['瀘水（金沙江）', [[100.1, 26.9], [101.6, 26.55], [102.9, 26.9]], [101.2, 26.15], 2.0]
];
var LAKES = [
  ['洞庭湖', [[112.3, 29.35], [112.95, 29.5], [113.15, 29.15], [112.85, 28.8], [112.35, 29.0]], [112.75, 29.15]],
  ['鄱陽湖', [[116.1, 29.55], [116.5, 29.35], [116.65, 28.9], [116.3, 28.7], [116.05, 29.1]], [116.35, 29.12]],
  ['太湖', [[119.95, 31.45], [120.4, 31.35], [120.4, 31.0], [120.0, 31.0]], [120.2, 31.22]],
  ['巢湖', [[117.3, 31.68], [117.75, 31.62], [117.65, 31.48], [117.28, 31.54]], [117.52, 31.58]]
];
var SEAS = [['渤海', 119.6, 38.6], ['黃海', 122.8, 35.2], ['東海', 123.3, 29.2], ['南海', 115.2, 21.3]];
var REGIONS = [['幽州', 116.6, 40.3], ['冀州', 115.5, 38.0], ['青州', 118.8, 36.6], ['兗州', 116.1, 35.6], ['豫州', 115.0, 33.7], ['徐州', 118.2, 34.4], ['司隸', 110.9, 35.1], ['并州', 112.4, 38.6], ['荊州', 112.1, 31.2], ['揚州', 118.4, 30.6], ['益州', 104.5, 30.7], ['涼州', 103.8, 36.6], ['交州', 109.5, 23.6]];

function updateMapScale(vb) {
  var el = $('#mapScale'); if (!el) return;
  var B = MAPB[S.atZoom] || MAPB.all;
  var kmPerSvg = (B[2] / MAP_W) * 111.32 * MAP_COS;
  var svgEl = $('#map');
  var pxW = (svgEl && svgEl.getBoundingClientRect().width) || 900;
  var svgPerPx = vb.w / Math.max(200, pxW);
  var targetKm = svgPerPx * 110 * kmPerSvg;
  var steps = [10, 20, 50, 100, 200, 300, 500, 800, 1000];
  var km = steps[0];
  for (var i = 0; i < steps.length; i++) { if (steps[i] <= targetKm * 1.25) km = steps[i]; }
  var barPx = Math.max(40, Math.min(180, Math.round((km / kmPerSvg) / svgPerPx)));
  el.innerHTML = '<div class="map-scale-bar" style="width:' + barPx + 'px"></div><span>約 ' + km + ' 公里</span>';
}

function bindMapPanZoom(svg) {
  var vb = S.atVb || { x: 0, y: 0, w: MAP_W, h: MAP_H };
  S.atVb = vb;
  var ratio = MAP_H / MAP_W;
  var apply = function () {
    vb.w = Math.max(180, Math.min(MAP_W, vb.w));
    vb.h = vb.w * ratio;
    vb.x = Math.max(0, Math.min(MAP_W - vb.w, vb.x));
    vb.y = Math.max(0, Math.min(MAP_H - vb.h, vb.y));
    svg.setAttribute('viewBox', vb.x.toFixed(1) + ' ' + vb.y.toFixed(1) + ' ' + vb.w.toFixed(1) + ' ' + vb.h.toFixed(1));
    updateMapScale(vb);
  };
  apply();
  var zoomBy = function (factor, cx, cy) {
    var nw = Math.max(180, Math.min(MAP_W, vb.w * factor)), nh = nw * ratio;
    cx = cx !== undefined ? cx : (vb.x + vb.w / 2);
    cy = cy !== undefined ? cy : (vb.y + vb.h / 2);
    vb.x = cx - (cx - vb.x) * (nw / vb.w);
    vb.y = cy - (cy - vb.y) * (nh / vb.h);
    vb.w = nw; vb.h = nh; apply();
  };
  svg.onwheel = function (e) {
    e.preventDefault();
    var r = svg.getBoundingClientRect();
    var px = vb.x + (e.clientX - r.left) / r.width * vb.w;
    var py = vb.y + (e.clientY - r.top) / r.height * vb.h;
    zoomBy(e.deltaY > 0 ? 1.2 : 0.82, px, py);
  };
  var drag = null;
  svg.onpointerdown = function (e) {
    if (e.target.closest && e.target.closest('.mk')) return;
    drag = { x: e.clientX, y: e.clientY, vx: vb.x, vy: vb.y };
    svg.classList.add('drag');
    try { svg.setPointerCapture(e.pointerId); } catch (er) { }
  };
  svg.onpointermove = function (e) {
    if (!drag) return;
    var r = svg.getBoundingClientRect();
    vb.x = drag.vx - (e.clientX - drag.x) / r.width * vb.w;
    vb.y = drag.vy - (e.clientY - drag.y) / r.height * vb.h;
    apply();
  };
  svg.onpointerup = svg.onpointercancel = function () { drag = null; svg.classList.remove('drag'); };
  if ($('#mzIn')) $('#mzIn').onclick = function () { zoomBy(0.75); };
  if ($('#mzOut')) $('#mzOut').onclick = function () { zoomBy(1.33); };
  if ($('#mzReset')) $('#mzReset').onclick = function () { S.atVb = { x: 0, y: 0, w: MAP_W, h: MAP_H }; vb = S.atVb; apply(); };
  if ($('#mzFull')) $('#mzFull').onclick = function () {
    var box = $('#mapbox'); if (!box) return;
    var on = box.classList.toggle('map-full');
    this.textContent = on ? '✕ 退出全螢幕' : '⛶ 全螢幕';
    setTimeout(function () { updateMapScale(vb); }, 60);
  };
  if (!window._mapEscBound) {
    window._mapEscBound = true;
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var box = $('#mapbox');
      if (box && box.classList.contains('map-full')) {
        box.classList.remove('map-full');
        if ($('#mzFull')) $('#mzFull').textContent = '⛶ 全螢幕';
        if (S.atVb) setTimeout(function () { updateMapScale(S.atVb); }, 60);
      }
    });
  }
}

function drawMap() {
  var d = S.atlas, up = S.atUpTo, msc = S.atMapScope || 'arc', arc = arcOf(up), svg = $('#map');
  var allEvs = d.places.filter(function (p) { return p.ch <= up; });
  var evs = msc === 'ch' ? allEvs.filter(function (p) { return p.ch === S.atCh; })
    : msc === 'arc' ? allEvs.filter(function (p) { return p.ch >= arc.from && p.ch <= Math.min(arc.to, up); })
    : allEvs;
  $('#mapCtrl').innerHTML = '<div class="atbar">' +
    '<button type="button" class="chip' + (msc === 'ch' ? ' on' : '') + '" data-msc="ch">只看' + esc(chName(d, S.atCh)) + '</button>' +
    '<button type="button" class="chip' + (msc === 'arc' ? ' on' : '') + '" data-msc="arc">第' + esc(arc.n) + '卷</button>' +
    '<button type="button" class="chip' + (msc === 'all' ? ' on' : '') + '" data-msc="all">累計至' + esc(chName(d, up)) + '</button>' +
    '<span class="note" style="margin:0 0 0 auto">共 ' + evs.length + ' 筆事件・可滾輪縮放／拖曳／全螢幕</span></div>' +
    '<div class="at-chips"><span class="note" style="margin:0">區域視角：</span>' +
    Object.keys(MAPB).map(function (k) { return '<button type="button" class="chip' + ((S.atZoom || 'all') === k ? ' on' : '') + '" data-z="' + k + '">' + esc(MAPB[k][3]) + '</button>'; }).join('') + '</div>';

  var spots = {}, order = [];
  evs.forEach(function (e, i) { e.k = i + 1; var key = e.place; if (!spots[key]) { spots[key] = { name: e.place, lon: e.lon, lat: e.lat, evs: [] }; order.push(key); } spots[key].evs.push(e); });

  // 經緯度真實格線與邊緣刻度
  var grat = '';
  [100, 105, 110, 115, 120].forEach(function (lo) {
    var x = proj(lo, 35)[0];
    if (x > 25 && x < MAP_W - 25) grat += '<line x1="' + x.toFixed(1) + '" y1="0" x2="' + x.toFixed(1) + '" y2="' + MAP_H + '" stroke="#9eb0a5" stroke-width=".8" stroke-dasharray="3 6" opacity=".45"/><text x="' + (x + 4).toFixed(1) + '" y="16" style="font:11px var(--f-title)" fill="#786b58" opacity=".75">' + lo + '°E</text>';
  });
  [25, 30, 35, 40].forEach(function (la) {
    var y = proj(110, la)[1];
    if (y > 24 && y < MAP_H - 24) grat += '<line x1="0" y1="' + y.toFixed(1) + '" x2="' + MAP_W + '" y2="' + y.toFixed(1) + '" stroke="#9eb0a5" stroke-width=".8" stroke-dasharray="3 6" opacity=".45"/><text x="6" y="' + (y - 4).toFixed(1) + '" style="font:11px var(--f-title)" fill="#786b58" opacity=".75">' + la + '°N</text>';
  });

  // 山脈脊線與山峰符號
  var mtnSVG = MOUNTAINS.map(function (m) {
    var pts = m[1], out = '';
    if (pts.length > 1) out += '<path d="' + pathOf(pts) + '" fill="none" stroke="#9b8361" stroke-width="5" stroke-linecap="round" opacity=".28"/>';
    pts.forEach(function (pt) {
      var q = proj(pt[0], pt[1]);
      if (q[0] < -20 || q[0] > MAP_W + 20 || q[1] < -20 || q[1] > MAP_H + 20) return;
      out += '<path d="M' + (q[0] - 9).toFixed(1) + ' ' + (q[1] + 4).toFixed(1) + ' L' + (q[0] - 3).toFixed(1) + ' ' + (q[1] - 5).toFixed(1) + ' L' + (q[0] + 2).toFixed(1) + ' ' + (q[1] + 4).toFixed(1) + ' M' + (q[0] - 1).toFixed(1) + ' ' + (q[1] + 4).toFixed(1) + ' L' + (q[0] + 5).toFixed(1) + ' ' + (q[1] - 3).toFixed(1) + ' L' + (q[0] + 10).toFixed(1) + ' ' + (q[1] + 4).toFixed(1) + '" fill="none" stroke="#8b704e" stroke-width="1.3" opacity=".72"/>';
    });
    var mid = pts[Math.floor(pts.length / 2)], mq = proj(mid[0], mid[1]);
    if (mq[0] > 10 && mq[0] < MAP_W - 10 && mq[1] > 10 && mq[1] < MAP_H - 10) {
      out += '<text x="' + mq[0].toFixed(1) + '" y="' + (mq[1] + 16).toFixed(1) + '" text-anchor="middle" style="font:700 12px var(--f-title)" fill="#7d6140" opacity=".82">' + esc(m[0]) + '</text>';
    }
    return out;
  }).join('');

  var bg = '<defs><linearGradient id="seaG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c9dde2"/><stop offset="1" stop-color="#b4cfd8"/></linearGradient>' +
    '<radialGradient id="landG" cx="45%" cy="45%" r="75%"><stop offset="0" stop-color="#f7eed6"/><stop offset="1" stop-color="#e4d3ae"/></radialGradient></defs>' +
    '<rect width="' + MAP_W + '" height="' + MAP_H + '" fill="url(#seaG)"/>' +
    LAND_POLYS.map(function (poly) { return '<path d="' + pathOf(poly, true) + '" fill="url(#landG)" stroke="#7c9ea8" stroke-width="1.8" stroke-linejoin="round"/>'; }).join('') +
    TERRAIN_ZONES.map(function (z) { return '<path d="' + pathOf(z.pts, true) + '" fill="' + z.fill + '" opacity="' + z.op + '"/>'; }).join('') +
    '<g>' + grat + '</g>' +
    SEAS.map(function (s) { var q = proj(s[1], s[2]); return (q[0] > 10 && q[0] < MAP_W - 10 && q[1] > 10 && q[1] < MAP_H - 10) ? '<text x="' + q[0].toFixed(1) + '" y="' + q[1].toFixed(1) + '" text-anchor="middle" style="font:700 18px var(--f-title);letter-spacing:6px" fill="#4f7486" opacity=".68">' + s[0] + '</text>' : ''; }).join('') +
    REGIONS.map(function (r) { var q = proj(r[1], r[2]); return (q[0] > 10 && q[0] < MAP_W - 10 && q[1] > 10 && q[1] < MAP_H - 10) ? '<text x="' + q[0].toFixed(1) + '" y="' + q[1].toFixed(1) + '" text-anchor="middle" style="font:700 24px var(--f-title);letter-spacing:8px" fill="#a8936c" opacity=".46">' + r[0] + '</text>' : ''; }).join('') +
    mtnSVG +
    LAKES.map(function (lk) { var q = proj(lk[2][0], lk[2][1]); return '<path d="' + pathOf(lk[1], true) + '" fill="#9bc2d2" stroke="#6d97a8" stroke-width="1" opacity=".82"/>' + (q[0] > 0 && q[0] < MAP_W && q[1] > 0 && q[1] < MAP_H ? '<text x="' + q[0].toFixed(1) + '" y="' + (q[1] + 14).toFixed(1) + '" text-anchor="middle" style="font:11px var(--f-title)" fill="#3f6578">' + lk[0] + '</text>' : ''); }).join('') +
    RIVERS.map(function (r) { var q = proj(r[2][0], r[2][1]); return '<path d="' + pathOf(r[1]) + '" fill="none" stroke="#6b96ab" stroke-width="' + r[3] + '" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>' +
      (q[0] > 10 && q[0] < MAP_W - 10 && q[1] > 10 && q[1] < MAP_H - 10 ? '<text x="' + q[0].toFixed(1) + '" y="' + q[1].toFixed(1) + '" style="font:13px var(--f-title)" fill="#3b6377" text-anchor="middle">' + r[0] + '</text>' : ''); }).join('');
  var route = evs.filter(function (e) { return e.ch === S.atCh; });
  var rpath = route.length > 1 ? '<path d="' + pathOf(route.map(function (e) { return [e.lon, e.lat]; })) + '" fill="none" stroke="#a8322a" stroke-width="2.6" stroke-dasharray="8 6" opacity=".85"/>' : '';
  var FAC = {}; (d.factions || []).forEach(function (f) { FAC[f.name] = f; });
  var facOfSpot = function (sp) { var f = ''; sp.evs.forEach(function (e) { if (e.fac) f = e.fac; }); return FAC[f] || null; };
  var haloR = msc === 'ch' ? 38 : msc === 'arc' ? 26 : 18, haloOp = msc === 'all' ? '.14' : '.2';
  var used = {}, halos = order.map(function (k) {
    var f = facOfSpot(spots[k]); if (!f) return ''; used[f.name] = f; var q = proj(spots[k].lon, spots[k].lat);
    return '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="' + haloR + '" fill="' + f.c1 + '" opacity="' + haloOp + '"/>' +
      (msc !== 'all' ? '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="' + haloR + '" fill="none" stroke="' + f.c1 + '" stroke-width="1.6" stroke-dasharray="4 5" opacity=".45"/>' : '');
  }).join('');
  $('#mapLegend').innerHTML = Object.keys(used).map(function (n) { return '<span><i style="background:' + used[n].c1 + '"></i>' + esc(n) + '</span>'; }).join('') +
    '<span style="color:var(--mute)">・移到圓點或點選看地名與事件（點右上「⛶ 全螢幕」可放大檢視）</span>';

  // 重要地點優先排標籤；密集區自動隱藏重疊文字，只留精緻圓點（移入／點擊顯示）
  var sortedOrder = order.slice().sort(function (a, b) {
    var sa = spots[a], sb = spots[b];
    var ca = sa.evs.some(function (e) { return e.ch === S.atCh; }) ? 1 : 0;
    var cb = sb.evs.some(function (e) { return e.ch === S.atCh; }) ? 1 : 0;
    return cb - ca || sb.evs.length - sa.evs.length;
  });
  var placed = [];
  var marks = sortedOrder.map(function (k) {
    var s = spots[k], q = proj(s.lon, s.lat), cur = s.evs.some(function (e) { return e.ch === S.atCh; }), fc = facOfSpot(s);
    if (q[0] < -30 || q[0] > MAP_W + 30 || q[1] < -30 || q[1] > MAP_H + 30) return '';
    var shortNm = s.name.replace(/[（(][^）)]*[）)]/g, '').slice(0, 10);
    var nums = s.evs.length <= 4 ? s.evs.map(function (e) { return e.k; }).join('・') : (s.evs[0].k + '…（' + s.evs.length + '件）');
    var fs = msc === 'ch' ? 16 : 13, w = Math.max(shortNm.length * fs, nums.length * 7) + 10, h = msc === 'ch' ? 36 : 22;
    var mkBox = function (side) { return side > 0 ? [q[0] + 10, q[1] - h * 0.65, q[0] + 10 + w, q[1] + h * 0.45] : [q[0] - 10 - w, q[1] - h * 0.65, q[0] - 10, q[1] + h * 0.45]; };
    var hit = function (bx) { return placed.some(function (o) { return !(bx[2] < o[0] || bx[0] > o[2] || bx[3] < o[1] || bx[1] > o[3]); }); };
    var showText = false, side = 1;
    if (msc === 'ch') {
      side = !hit(mkBox(1)) ? 1 : -1;
      showText = true; placed.push(mkBox(side));
    } else if (!hit(mkBox(1))) {
      side = 1; showText = true; placed.push(mkBox(1));
    } else if (!hit(mkBox(-1))) {
      side = -1; showText = true; placed.push(mkBox(-1));
    }
    var rDot = cur ? 9 : (msc === 'all' ? 6 : 7.5);
    var lx = side > 0 ? q[0] + rDot + 4 : q[0] - rDot - 4, an = side > 0 ? 'start' : 'end';
    return '<g class="mk" data-p="' + esc(k) + '" style="cursor:pointer"><circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="' + rDot + '" fill="' + (fc ? fc.c1 : cur ? '#a8322a' : '#6b4529') + '" stroke="' + (cur ? '#a8322a' : '#fbf3e0') + '" stroke-width="' + (cur ? 3 : 2) + '"/>' +
      (showText ? '<text x="' + lx.toFixed(1) + '" y="' + (q[1] - (msc === 'ch' ? 6 : -4)).toFixed(1) + '" text-anchor="' + an + '" class="glab" style="font:700 ' + fs + 'px var(--f-title)" fill="' + (cur ? '#a8322a' : '#3e2616') + '">' + esc(shortNm) + '</text>' +
        (msc === 'ch' ? '<text x="' + lx.toFixed(1) + '" y="' + (q[1] + 13).toFixed(1) + '" text-anchor="' + an + '" class="glab" style="font:12px var(--f-title)">' + esc(nums) + '</text>' : '') : '') + '</g>';
  }).join('');
  svg.innerHTML = bg + halos + rpath + '<g id="pulse"></g>' + marks;
  bindMapPanZoom(svg);

  var tip = $('#mapTip');
  var showMapTip = function (sp, ev) {
    if (!tip || !sp) return;
    var items = sp.evs.slice(0, 4).map(function (e) { return '<div><b>' + e.k + '. ' + esc(chName(d, e.ch)) + '</b> ' + esc(e.event) + '</div>'; }).join('') +
      (sp.evs.length > 4 ? '<div class="note">…共 ' + sp.evs.length + ' 筆事件（點圓點看右側明細）</div>' : '');
    tip.innerHTML = '<b>' + esc(sp.name) + '</b>' + items;
    tip.classList.add('show');
    var wrap = $('.mapwrap'), wr = wrap.getBoundingClientRect();
    var x = ev ? (ev.clientX - wr.left + 14) : 14, y = ev ? (ev.clientY - wr.top + 14) : 14;
    if (x + 260 > wr.width) x = Math.max(8, x - 275);
    if (y + 120 > wr.height) y = Math.max(8, y - 130);
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  };
  var hideMapTip = function () { if (tip) tip.classList.remove('show'); };

  var chs = d.chapters.filter(function (c) {
    if (c.ch > up) return false;
    if (msc === 'ch') return c.ch === S.atCh;
    if (msc === 'arc') return c.ch >= arc.from && c.ch <= Math.min(arc.to, up);
    return true;
  });
  var stepNav = msc === 'ch' ? '<div class="rtools" style="margin-bottom:8px">' +
    (S.atCh > 1 ? '<button type="button" class="chip" id="mapPrev">← 上一回</button>' : '') +
    (S.atCh < d.reach ? '<button type="button" class="chip" id="mapNext">下一回 →</button>' : '') + '</div>' : '';
  var lastArc = '';
  $('#tl').innerHTML = stepNav + '<p class="note" style="margin-top:0">點回目切換路線，點事件在地圖上標出位置。</p>' + (chs.map(function (c) {
    var a = arcOf(c.ch), hd = a.id !== lastArc ? '<div class="tl-arc">第' + esc(a.n) + '卷・' + esc(a.title) + '</div>' : ''; lastArc = a.id;
    var es = evs.filter(function (e) { return e.ch === c.ch; });
    return hd + '<div class="tl-ch"><h4 data-c="' + c.ch + '" class="' + (c.ch === S.atCh ? 'on' : '') + '">' + esc(c.num) + '　' + esc(c.title.split(/\s+/)[0] || '') + '</h4>' +
      (es.length ? es.map(function (e) {
        return '<div class="tl-ev" data-k="' + e.k + '"><b>' + e.k + '</b><div>' + esc(e.event) + '<small>' + esc(e.year) + '・' + esc(e.place) + '</small></div></div>';
      }).join('') : '<p class="note" style="margin:2px 0 6px">本回無登錄地理事件</p>') + '</div>';
  }).join('') || '<p class="note">此範圍尚無事件。</p>');

  var focusEv = function (e) {
    var q = proj(e.lon, e.lat);
    $('#pulse').innerHTML = '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="10" fill="none" stroke="#a8322a" stroke-width="3" class="mpulse"/>';
    $$('.tl-ev').forEach(function (x) { x.classList.toggle('on', +x.dataset.k === e.k); });
    var sp = spots[e.place];
    if (sp) showMapTip(sp, null);
  };
  $$('[data-msc]').forEach(function (b) { b.onclick = function () { Qin.sfx('wood'); S.atMapScope = b.dataset.msc; drawMap(); }; });
  $$('[data-z]').forEach(function (b) { b.onclick = function () { Qin.sfx('wood'); S.atZoom = b.dataset.z; S.atVb = null; drawMap(); }; });
  if ($('#mapPrev')) $('#mapPrev').onclick = function () { Qin.sfx('wood'); S.atCh--; S.atUpTo = S.atCh; renderAtlas(); };
  if ($('#mapNext')) $('#mapNext').onclick = function () { Qin.sfx('wood'); S.atCh++; S.atUpTo = S.atCh; renderAtlas(); };
  $$('.tl-ch h4').forEach(function (h) { h.onclick = function () { S.atCh = +h.dataset.c; drawMap(); }; });
  $$('.tl-ev').forEach(function (x) { x.onclick = function () { var e = evs[+x.dataset.k - 1]; if (e) focusEv(e); if (window.innerWidth <= 900) $('#map').scrollIntoView({ behavior: 'smooth' }); }; });
  $$('.mk', svg).forEach(function (m) {
    var sp = spots[m.dataset.p];
    m.onmouseenter = function (ev) { showMapTip(sp, ev); };
    m.onmousemove = function (ev) { showMapTip(sp, ev); };
    m.onmouseleave = hideMapTip;
    m.onclick = function (ev) {
      ev.stopPropagation();
      focusEv(sp.evs[sp.evs.length - 1]);
      var el = $('.tl-ev[data-k="' + sp.evs[0].k + '"]'); el && el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
  });
}

/* ================= 錯題重練 ================= */
function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function markFixed(list) {
  var f = fixedSet(); list.forEach(function (m) { f[m.ch + '-' + m.no] = 1; }); store(fixedKey(), JSON.stringify(f));
  if (S.token && !S.guest && !S.teacher && list.length) call('apiMarkFixed', S.token, list.map(function (m) { return { ch: m.ch, no: m.no }; })).catch(function () { });
}
function startDrill() {
  var fx = fixedSet(), pool = (S.mist || []).filter(function (m) { return !fx[m.ch + '-' + m.no]; });
  if (!pool.length) { toast('沒有未訂正的錯題'); return; }
  S.drill = { qs: shuffle(pool).slice(0, 10).map(function (m) { return { m: m, order: shuffle([0, 1, 2, 3]) }; }), i: 0, right: 0, log: [] };
  renderDrill();
}
function renderDrill() {
  var D = S.drill, n = D.qs.length;
  if (D.i >= n) {
    view('<div class="scrollpanel drill" style="text-align:center"><h3 style="font:700 26px var(--f-title);letter-spacing:6px;margin:0 0 10px">重練結束</h3>' +
      '<div class="bigseal" style="margin:10px auto">' + D.right + '/' + n + '<small>' + (D.right === n ? '全對' : D.right >= n * .6 ? '可也' : '再讀') + '</small></div>' +
      '<p>' + (D.right ? '答對的 ' + D.right + ' 題已自動訂正。' : '') + (n - D.right ? '答錯的 ' + (n - D.right) + ' 題留在錯題本，建議回原文再讀一次。' : '') + '</p>' +
      '<div class="mbtns" style="justify-content:center"><button class="btn ghost" id="dBook">回錯題本</button>' + ((S.mist || []).some(function (m) { return !fixedSet()[m.ch + '-' + m.no]; }) ? '<button class="btn" id="dAgain">再練一輪</button>' : '') + '</div></div>');
    $('#dBook').onclick = function () { renderMistakes(); };
    if ($('#dAgain')) $('#dAgain').onclick = startDrill;
    Qin.sfx(D.right === n ? 'bell' : 'gong');
    return;
  }
  var it = D.qs[D.i], m = it.m;
  view('<div class="scrollpanel drill"><div class="dp"><span>錯題重練・第 ' + (D.i + 1) + '／' + n + ' 題</span><span>答對 ' + D.right + '</span></div><div class="dbar"><div style="width:' + (D.i / n * 100) + '%"></div></div>' +
    '<div class="qh"><span class="chno sm">' + esc(m.num) + '</span><span class="tag ' + typeCls(m.type) + '">' + esc(m.type) + '</span></div><p class="stem">' + esc(m.stem) + '</p>' +
    '<div class="opts">' + it.order.map(function (o, i) { return '<label class="opt" data-l="' + 'ABCD'[o] + '"><span class="L">' + 'ABCD'[i] + '</span><span>' + esc(m.opts[o]) + '</span></label>'; }).join('') + '</div>' +
    '<div class="fb"></div><div class="mbtns"><button class="btn ghost" id="dQuit">結束重練</button><button class="btn hidden" id="dNext">' + (D.i + 1 < n ? '下一題' : '看結果') + '</button></div></div>');
  $('#dQuit').onclick = function () { renderMistakes(); };
  $('#dNext').onclick = function () { D.i++; renderDrill(); };
  $$('.opt').forEach(function (o) {
    o.onclick = function () {
      if (D.answered === D.i) return; D.answered = D.i;
      var ok = o.dataset.l === m.ans, fb = $('.fb');
      $('.opt[data-l="' + m.ans + '"]').classList.add('right'); if (!ok) o.classList.add('wrong');
      fb.className = 'fb show'; fb.innerHTML = '<span class="verdict ' + (ok ? 'ok' : 'no') + '">' + (ok ? '✓ 答對，已訂正' : '答錯了') + '</span>' + (m.exp ? '<div>' + esc(m.exp) + '</div>' : '') + (ok ? '' : '<div class="note">這題會留在錯題本。原文在' + esc(m.num) + '第 ' + m.para + ' 段。</div>');
      if (ok) { D.right++; markFixed([m]); Qin.sfx('bell'); } else Qin.sfx('wood');
      $('#dNext').classList.remove('hidden');
    };
  });
}


/* === js_misc === */
/* 回末小結卡、後台段落分析、作答用時、說明頁、字型設定、書籤、閱讀位置。本檔是純 JavaScript，由 Index.html 的 include() 併入同一個 <script>。 */
/* ================= 回末小結卡 ================= */
function summaryHTML(sm) {
  if (!sm) return '';
  return '<div class="summ"><div class="summ-h">本回大事</div><ol>' + sm.events.map(function (e) {
    var k = e.indexOf('：'); return '<li>' + (k > 0 ? '<b>' + esc(e.slice(0, k)) + '</b>' + esc(e.slice(k)) : esc(e)) + '</li>'; }).join('') + '</ol>' +
    (sm.quote ? '<blockquote>「' + esc(sm.quote.replace(/[。]$/, '')) + '」</blockquote>' : '') +
    (sm.think ? '<p class="think"><b>想一想</b>' + esc(sm.think) + '</p>' : '') +
    '<button class="btn jade wide" id="dlCard">下載小結卡（圖片）</button></div>';
}
function wrapLines(ctx, text, maxW) {
  var lines = [], cur = '';
  for (var i = 0; i < text.length; i++) {
    var ch = text[i], test = cur + ch;
    if (ctx.measureText(test).width > maxW && cur) {
      if ('，。、；：！？」』）'.indexOf(ch) >= 0) { cur += ch; continue; }
      lines.push(cur); cur = ch;
    } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}
function downloadCard() {
  var d = S.chap, sm = d.result && d.result.summary; if (!sm) return;
  var W = 1080, H = 1440, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  var c = cv.getContext('2d');
  var title = "'LXGW WenKai TC','標楷體',serif", body = "'Noto Serif TC','PMingLiU',serif";
  Promise.all([document.fonts.load('48px "LXGW WenKai TC"'), document.fonts.load('32px "Noto Serif TC"')]).catch(function () { }).then(function () {
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f8f0dc'); g.addColorStop(1, '#ead9b4');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#4e3220'; c.fillRect(0, 0, W, 34); c.fillRect(0, H - 34, W, 34);
    c.strokeStyle = '#b08a4a'; c.lineWidth = 3; c.strokeRect(44, 70, W - 88, H - 140);
    c.fillStyle = '#a8322a'; c.fillRect(90, 120, 190, 64);
    c.fillStyle = '#fbeee0'; c.font = '700 34px ' + title; c.textAlign = 'center'; c.fillText(d.num, 185, 164);
    c.textAlign = 'left'; c.fillStyle = '#2a2420'; c.font = '700 50px ' + title;
    var t = d.title.split(/\s+/); c.fillText(t[0] || '', 90, 260); c.fillText(t[1] || '', 150, 330);
    c.fillStyle = '#a8322a'; c.font = '700 36px ' + title; c.fillText('本回大事', 90, 420);
    var y = 480; c.font = '32px ' + body;
    sm.events.forEach(function (e, i) {
      c.fillStyle = '#a8322a'; c.fillText((i + 1) + '.', 90, y);
      c.fillStyle = '#2a2420';
      wrapLines(c, e, W - 230).forEach(function (ln, k) { c.fillText(ln, 140, y + k * 48); y += 0; });
      y += wrapLines(c, e, W - 230).length * 48 + 18;
    });
    if (sm.quote) {
      y += 20; c.fillStyle = 'rgba(160,122,60,.12)'; var ql = wrapLines(c, '「' + sm.quote.replace(/[。]$/, '') + '」', W - 260);
      c.font = '36px ' + title; ql = wrapLines(c, '「' + sm.quote.replace(/[。]$/, '') + '」', W - 260);
      c.fillRect(90, y - 10, W - 180, ql.length * 54 + 40);
      c.fillStyle = '#a07a3c'; c.fillRect(90, y - 10, 8, ql.length * 54 + 40);
      c.fillStyle = '#5b4f45'; ql.forEach(function (ln, k) { c.fillText(ln, 130, y + 44 + k * 54); });
      y += ql.length * 54 + 70;
    }
    if (sm.think) {
      c.fillStyle = '#3e6a5a'; c.font = '700 32px ' + title; c.fillText('想一想', 90, y + 20);
      c.fillStyle = '#2a2420'; c.font = '30px ' + body;
      wrapLines(c, sm.think, W - 220).forEach(function (ln, k) { c.fillText(ln, 90, y + 70 + k * 44); });
    }
    var res = d.result;
    c.save(); c.translate(W - 200, H - 250); c.rotate(-0.12);
    c.strokeStyle = '#a8322a'; c.lineWidth = 6; c.strokeRect(-80, -80, 160, 160); c.lineWidth = 2; c.strokeRect(-68, -68, 136, 136);
    c.fillStyle = '#a8322a'; c.textAlign = 'center'; c.font = '700 54px ' + title; c.fillText(res.score + '/' + res.total, 0, 10);
    c.font = '700 26px ' + title; c.fillText(res.score === res.total ? '全　對' : '已　閱', 0, 52); c.restore();
    c.textAlign = 'left'; c.fillStyle = '#8b7c6b'; c.font = '26px ' + title;
    c.fillText((S.user ? ((S.user.school ? S.user.school + ' ' : '') + S.user.cls + ' ' + S.user.name) : '試閱讀者') + '・' + new Date().toLocaleDateString('zh-TW'), 90, H - 110);
    c.fillText($('#siteTitle').textContent, 90, H - 150);
    cv.toBlob(function (b) {
      var url = URL.createObjectURL(b), a = document.createElement('a');
      a.href = url; a.download = d.num + '小結卡.png'; a.target = '_self'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
      toast('已下載小結卡');
    }, 'image/png');
  });
}

/* ================= 後台：最需要講解的段落 ================= */
function paraAnalysis(studs, ch, idx) {
  var chap = S.tdata.chapters.filter(function (c) { return c.ch === ch; })[0]; if (!chap) return '';
  var st = qStats(studs, ch, idx), groups = {};
  chap.qs.forEach(function (q) {
    var x = st[q.no]; if (!x || !x.n) return;
    var g = groups[q.para] = groups[q.para] || { para: q.para, text: q.paraText, more: q.paraMore, qs: [], max: 0 };
    if (q.paraMore) g.more = 1;
    var rate = 1 - x.ok / x.n; g.qs.push({ no: q.no, type: q.type, rate: rate, n: x.n }); g.max = Math.max(g.max, rate);
  });
  var list = Object.keys(groups).map(function (k) { return groups[k]; }).sort(function (a, b) { return b.max - a.max; });
  S.paraList = list;
  if (!list.length) return '<p class="note">還沒有學生交卷。</p>';
  return list.map(function (g, i) {
    var pct = Math.round(g.max * 100);
    return '<div class="pa" data-k="' + i + '"><div class="pa-h"><span class="pa-n">第 ' + g.para + ' 段</span><span class="pa-s">' + esc(g.text.slice(0, 46)) + '…</span>' +
      '<b class="' + (pct >= 40 ? 'hot' : '') + '">答錯 ' + pct + '%</b></div><div class="track"><div class="fill' + (pct >= 40 ? ' low' : '') + '" style="width:' + pct + '%"></div></div>' +
      '<div class="note">' + g.qs.map(function (q) { return '第' + cnum(q.no) + '題（' + q.type + '）答錯 ' + Math.round(q.rate * 100) + '%'; }).join('；') + '</div></div>';
  }).join('');
}

/* ================= 作答用時 ================= */
function fmtDur(s) { s = Math.round(s || 0); if (!s) return '—'; var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + '時' : '') + (h || m ? m + '分' : '') + (h ? '' : x + '秒'); }
function mins(s) { return s ? Math.round(s / 6) / 10 : ''; }
function shortTime(t) { return String(t || '').slice(5, 16); }
['pointerdown', 'keydown', 'wheel', 'touchstart', 'mousemove'].forEach(function (ev) { document.addEventListener(ev, function () { S.lastAct = Date.now(); }, { passive: true, capture: true }); });
document.addEventListener('scroll', function () { S.lastAct = Date.now(); }, { passive: true, capture: true });
setInterval(function () {
  if (!S.chap || !$('#txt') || document.hidden || S.guest) return;
  if (Date.now() - (S.lastAct || 0) > 120000) return;   // 閒置超過 2 分鐘不計時
  S.spent = (S.spent || 0) + 1;
  if (S.spent - (S.spentSaved || 0) >= 60 && S.token && !S.draftTimer && !S.saving) saveDraft(false);
}, 1000);

/* ================= 製作與版權說明 ================= */
$('#btnAbout').onclick = function () { flushDraft(); renderAbout(); };
function renderAbout() {
  var a = S.about || {}, y = new Date().getFullYear();
  var lk = function (u, t) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(t || u) + '</a>'; };
  view('<div class="about scrollpanel">' +
    '<h2>製作與版權說明</h2>' +
    '<h4>製　作</h4><p>' + (a.maker ? '網站規劃、題目命製與內容審訂：' + esc(a.maker) : '網站規劃與內容審訂：本站教師') + (a.contact ? '<br>聯絡方式：' + esc(a.contact) : '') + '</p>' +
    '<p>程式撰寫與題目、註釋、人物小卡、回末小結的初稿，由 AI（Anthropic Claude）協作完成，並經教師審閱修訂。</p>' +
    '<h4>原　文</h4><p>《三國演義》為元末明初羅貫中所著，本站採清代毛宗崗評改的一百二十回本系統，原著著作權已屬公共領域。</p>' +
    '<ul><li>底本：' + (a.base ? (a.base.url ? lk(a.base.url, a.base.text) : esc(a.base.text)) : '好讀《三國演義》') + '</li>' +
    '<li>參校：' + lk(a.refRoot || 'https://zh.wikisource.org/zh-hant/三國演義', '維基文庫〈三國演義〉') + '</li>' +
    (a.note ? '<li>' + esc(a.note) + '</li>' : '') + '</ul>' +
    '<h4>插圖・頭像・3D 模型・地圖與音樂</h4><ul>' +
    '<li>章回插圖、人物頭像、百寶匣器物原畫與 3D 模型：皆由 AI 輔助生成（涵蓋 Google Gemini、GPT Image 與 Tripo 3D），僅作為閱讀與教學示意，並不代表歷史人物真實樣貌或實際出土文物。</li>' +
    '<li>歷史地理示意圖：由 AI 輔助依真實 WGS-84 經緯度、現代主要海岸線、山脈高原與河川方位繪製之教學示意圖（非古代實測地圖），古今河道改道與行政界線略有變遷，請配合歷史講義對照閱讀。</li>' +
    '<li>背景琴音與音效：由瀏覽器即時合成，未使用外部音檔。</li>' +
    '<li>字型：思源宋體 Noto Serif TC、思源黑體 Noto Sans TC、霞鶩文楷 LXGW WenKai TC，皆採 SIL Open Font License 授權，經 Google Fonts 載入；戰況畫面與圖鑑的像素字型為俐方體11號（Cubic 11，ACh-K 製作，SIL Open Font License 1.1），經 jsDelivr 載入。</li>' +
    '<li>戰況畫面、人物與場景像素圖：本站以程式即時繪製（16-bit 風格），非取自任何遊戲。戰況依原文文意示意，兵力數字只在原文有寫時標出。</li>' +
    '<li>試算表匯出元件：SheetJS Community Edition（Apache License 2.0）。</li>' +
    '<li>網站平台：Google Apps Script 與 Google 試算表。</li></ul>' +
    '<h4>授　權</h4><p>' + esc(a.license || '本站原創內容僅供教學使用，轉載請先取得同意。') + '</p>' +
    '<p class="note">© ' + y + ' ' + esc(a.maker || '') + '。原文屬公共領域；底本與參校本之整理成果歸原整理者所有。</p>' +
    '<h4>資料與隱私</h4><p>學生的帳號、作答紀錄、作答時間與書籤，只儲存在任課教師的 Google 試算表中，僅供教學與學習評量使用，不提供給第三方。字型設定、錯題訂正紀錄與成就印章只存在使用者自己的瀏覽器。</p>' +
    '<div class="mbtns" style="justify-content:flex-start"><button class="btn" id="aboutBack">返　回</button></div></div>');
  $('#aboutBack').onclick = function () { if (S.teacher) renderTeacher(); else if (S.user || S.guest) goHome(); else renderLogin(); };
}

/* ---------- 閱讀設定與書籤 ---------- */
function togglePop(id, draw) {
  var el = $('#' + id), open = el.classList.contains('hidden');
  $$('.pop').forEach(function (p) { p.classList.add('hidden'); });
  if (open) { draw(el); el.classList.remove('hidden'); }
}
document.addEventListener('click', function (e) { if (!document.contains(e.target)) return; if (!e.target.closest('.pop') && !e.target.closest('#btnPref,#btnBm')) $$('.pop').forEach(function (p) { p.classList.add('hidden'); }); });
function drawPref(el) {
  var sizes = [[16, '小'], [18, '中'], [21, '大'], [24, '特大']];
  el.innerHTML = '<h5>字　型</h5><div class="row">' + Object.keys(FONTS).map(function (k) {
    return '<button class="chip' + (PREF.font === k ? ' on' : '') + '" data-font="' + k + '" style="font-family:' + FONTS[k].css.replace(/"/g, '&quot;') + '">' + FONTS[k].label + '</button>'; }).join('') + '</div>' +
    '<h5>字　級　<span id="fsv" style="font-weight:400">' + PREF.fs + 'px</span></h5><div class="row">' + sizes.map(function (s) {
    return '<button class="chip' + (PREF.fs === s[0] ? ' on' : '') + '" data-fs="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</div>' +
    '<div class="row"><input type="range" min="14" max="30" step="1" value="' + PREF.fs + '" id="fsRange"></div>' +
    '<h5>行　距</h5><div class="row">' + [[1.8, '緊密'], [2.05, '標準'], [2.4, '寬鬆']].map(function (s) {
    return '<button class="chip' + (PREF.lh === s[0] ? ' on' : '') + '" data-lh="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</div>' +
    '<h5>專名號</h5><div class="row"><button class="chip' + (PREF.pn ? ' on' : '') + '" data-pn="1">顯示</button><button class="chip' + (!PREF.pn ? ' on' : '') + '" data-pn="0">隱藏</button></div>' +
    '<div class="preview">話說天下大勢，分久必合，合久必分：<span class="zm">周</span>末七國分爭，併入於<span class="zm">秦</span>。<span class="zm">漢朝</span>自<span class="zm">高祖</span>斬白蛇而起義。</div>' +
    '<p class="note" style="margin:8px 0 0">設定會記在這台裝置，下次開啟自動套用。「標楷體」需電腦本身有安裝，沒有時以楷體代替。</p>';
  $$('[data-font]', el).forEach(function (b) { b.onclick = function () { PREF.font = b.dataset.font; applyPref(); drawPref(el); }; });
  $$('[data-fs]', el).forEach(function (b) { b.onclick = function () { PREF.fs = +b.dataset.fs; applyPref(); drawPref(el); }; });
  $$('[data-lh]', el).forEach(function (b) { b.onclick = function () { PREF.lh = +b.dataset.lh; applyPref(); drawPref(el); }; });
  $$('[data-pn]', el).forEach(function (b) { b.onclick = function () { PREF.pn = b.dataset.pn === '1'; applyPref(); drawPref(el); }; });
  $('#fsRange', el).oninput = function () { PREF.fs = +this.value; applyPref(); $('#fsv', el).textContent = PREF.fs + 'px'; $$('[data-fs]', el).forEach(function (b) { b.classList.toggle('on', +b.dataset.fs === PREF.fs); }); };
}
function visiblePara() {
  var tx = $('#txt'); if (!tx) return null;
  var c = tx.getBoundingClientRect(), top = Math.max(c.top, 80), bottom = Math.min(c.bottom, innerHeight), left = Math.max(c.left, 0), right = Math.min(c.right, innerWidth);
  var ps = $$('p[data-i]', tx);
  for (var k = 0; k < ps.length; k++) {
    var r = ps[k].getBoundingClientRect();
    if (r.bottom > top + 10 && r.top < bottom && r.right > left && r.left < right) return ps[k];
  }
  return ps[0] || null;
}
function nowStr() { var d = new Date(), z = function (n) { return ('0' + n).slice(-2); }; return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()); }
function markBm() {
  $$('#txt p.bm').forEach(function (p) { p.classList.remove('bm'); });
  (S.bm || []).forEach(function (b) { var p = $('#txt p[data-i="' + b.i + '"]'); if (p) p.classList.add('bm'); });
  var btn = $('#btnBm'); if (btn) btn.textContent = '書籤' + (S.bm && S.bm.length ? '（' + S.bm.length + '）' : '');
}
function saveBm() {
  markBm();
  if (S.guest || S.teacher) { store('sg_bm_guest_' + S.chap.ch, JSON.stringify(S.bm)); return; }
  call('apiSaveBookmarks', S.token, S.chap.ch, S.bm, readPos()).catch(function () { toast('書籤儲存失敗，請檢查網路'); });
}
function drawBm(el) {
  var list = (S.bm || []).slice().sort(function (a, b) { return a.i - b.i; });
  el.innerHTML = '<h5>書　籤</h5><button class="btn wide" id="bmAdd" style="font-size:16px;padding:9px">在目前讀到的地方夾書籤</button>' +
    (list.length ? '<ul class="bmlist" style="margin-top:10px">' + list.map(function (b) {
      return '<li data-i="' + b.i + '"><span class="n">第' + b.i + '段</span><span class="s">' + esc(b.t) + '</span><small class="note">' + esc(b.at) + '</small><button class="x" data-del="' + b.i + '" title="移除">×</button></li>'; }).join('') + '</ul>'
      : '<p class="bmempty">本回還沒有書籤。讀到想回頭再看的地方，按上面的按鈕夾一張。</p>') +
    '<p class="note" style="margin:10px 0 0">' + (S.guest ? '試閱模式：書籤只存在這台裝置。' : '書籤跟著帳號走，換電腦也看得到。') + '</p>';
  $('#bmAdd', el).onclick = function () {
    var p = visiblePara(); if (!p) return;
    var i = +p.dataset.i;
    if (S.bm.some(function (b) { return b.i === i; })) { toast('這一段已經夾過書籤了'); return; }
    S.bm.push({ i: i, t: p.textContent.replace(/\s+/g, '').slice(0, 24), at: nowStr() });
    Qin.sfx('wood'); saveBm(); drawBm(el); toast('已在第 ' + i + ' 段夾上書籤');
  };
  $$('li[data-i]', el).forEach(function (li) {
    li.onclick = function (e) {
      if (e.target.dataset.del) { S.bm = S.bm.filter(function (b) { return b.i !== +e.target.dataset.del; }); saveBm(); drawBm(el); return; }
      el.classList.add('hidden'); jumpPara(+li.dataset.i);
    };
  });
}

function readPos() {
  var tx = $('#txt'); if (!tx) return 0;
  if (tx.offsetParent === null) return S.lastPos || 0;   // 原文被隱藏時，沿用最後一次的閱讀位置
  var v = readPos0(tx); S.lastPos = v; return v;
}
function readPos0(tx) {
  if (window.innerWidth <= 900) return Math.max(0, Math.min(1, scrollY / Math.max(1, document.body.scrollHeight - innerHeight)));
  if (tx.classList.contains('vert')) return 0;
  return Math.max(0, Math.min(1, tx.scrollTop / Math.max(1, tx.scrollHeight - tx.clientHeight)));
}


/* === js_px === */
/* 16-bit 像素引擎（人物、騎馬、頭像、九種場景）。本檔是純 JavaScript，由 Index.html 的 include() 併入同一個 <script>。 */
/* 16-bit 像素引擎：人物（32×32 畫布，含騎馬）、說明列頭像、九種場景背景。
 * 純繪圖，不碰資料；造型與配色由 js_battle 依「人物造型」「勢力」兩張表決定後傳入 spec。
 * spec = { pal:{h 髮或盔, p 纓或巾, a 甲, c 衣, s 膚, d 鬍}, head, beard, weapon, horse:'#色碼'|'' } */
var PX = (function () {
  var W = 24, H = 24, CW = 32, CH = 32;
  var BODY = [
    '................',
    '................',
    '................',
    '.....oooooo.....',
    '....ohhhhhhoo...',
    '...ohhHHhhhhho..',
    '...ohhhhhhhhhho.',
    '...ohhhkkkkkkko.',
    '...ohhkkkkkekko.',
    '....ohkkkkkkkko.',
    '.....okkkkkkoo..',
    '......oosskoo...',
    '....oooaaaaooo..',
    '...oBBaaaaaAAo..',
    '..oBaaaggaaaAAo.',
    '..okoaaggaaaAok.',
    '..okoaaaaaaaAoo.',
    '...ooccccccccoo.',
    '....occCcccCco..',
    '....occc..cccoo.',
    '....oCCo..oCCo..',
    '....obbo..obbbo.',
    '...obbbo..obbbbo',
    '...oooo....oooo.'
  ];
  /* 頭飾：覆蓋第 0~6 列（16 欄） */
  var HEAD = {
    helm: [ '......pp........', '.....oppp.......', '....ohhhhho.....', '...ohhhhhhho....', '..ohhHHhhhhoo...', '..ohhhhhhhhhho..', '..ohhhhhhhhhhho.' ],
    band: [ '................', '.....oooooo.....', '....ohhhhhhoo...', '..pphhHHhhhhho..', '.pp.ohhhhhhhho..', '.p..ohhhhhhhhho.', '....ohhhhhhhhho.' ],
    crown:[ '.....gg.........', '....oggoo.......', '...ohgghhoo.....', '...ohhHHhhhho...', '...ohhhhhhhhho..', '...ohhhhhhhhhho.', '...ohhhkkkkkkko.' ],
    wild: [ '....o.oo.o......', '...ohohhohho....', '..ohhhHHhhhho...', '.ohhhhhhhhhhho..', '.ohhhhhhhhhhhho.', '.ohhhhhhhhhhhho.', '.ohhhhhkkkkkkko.' ],
    cap:  [ '................', '....oooooo......', '...ogggggoo.....', '...ohhHHhhhho...', '...ohhhhhhhhho..', '...ohhhhhhhhhho.', '...ohhhkkkkkkko.' ],
    hood: [ '................', '.....oooooo.....', '....ohhhhhhoo...', '...ohhHHhhhhho..', '..ohhhhhhhhhhho.', '..ohhhhhhhhhhho.', '..ohhhhkkkkkkko.' ],
    bald: [ '................', '................', '.....oooooo.....', '....okkkkkkoo...', '...okkKkkkkkko..', '...okkkkkkkkkko.', '...okkkkkkkkkko.' ]
  };
  /* 鬍鬚：疊在臉下方 */
  var BEARD = {
    none: [],
    long: [[11, 9, 'd'], [12, 9, 'd'], [12, 10, 'd'], [11, 10, 'd'], [10, 10, 'd'], [12, 11, 'd'], [11, 11, 'd'], [12, 12, 'd'], [11, 12, 'd'], [12, 13, 'd'], [11, 13, 'd'], [12, 14, 'd'], [11, 14, 'd'], [11, 15, 'd'], [12, 15, 'D']],
    bushy: [[8, 9, 'd'], [9, 9, 'd'], [10, 9, 'd'], [11, 9, 'd'], [12, 9, 'd'], [13, 9, 'd'], [9, 10, 'd'], [10, 10, 'd'], [11, 10, 'd'], [12, 10, 'd'], [10, 11, 'd'], [11, 11, 'd'], [12, 8, 'd'], [13, 8, 'd']],
    must: [[11, 9, 'd'], [12, 9, 'd'], [13, 9, 'd'], [10, 10, 'd'], [11, 10, 'd']],
    goat: [[11, 10, 'd'], [12, 10, 'd'], [12, 11, 'd'], [11, 11, 'd'], [12, 12, 'd'], [12, 13, 'D']]
  };
  /* 武器（24 欄×24 列疊層）：[x, y, 字元] */
  function line(a, x0, y0, x1, y1, c) {
    var dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, er = dx - dy;
    for (;;) { a.push([x0, y0, c]); if (x0 === x1 && y0 === y1) break; var e2 = 2 * er; if (e2 > -dy) { er -= dy; x0 += sx; } if (e2 < dx) { er += dx; y0 += sy; } }
  }
  function pts(a, list, c) { list.forEach(function (p) { a.push([p[0], p[1], c]); }); }
  function weapon(kind, atk) {
    var a = [], i;
    if (kind === 'sword' || kind === 'twin') {
      if (!atk) { for (i = 4; i <= 14; i++) { a.push([19, i, 'm']); a.push([20, i, 'M']); } a.push([19, 3, 'm']); pts(a, [[18, 15], [19, 15], [20, 15]], 'g'); a.push([19, 16, 'w']); }
      else { for (i = 16; i <= 23; i++) { a.push([i, 14, 'm']); a.push([i, 15, 'M']); } pts(a, [[15, 14], [15, 15], [15, 16]], 'g'); a.push([14, 15, 'w']); }
      if (kind === 'twin') { for (i = 6; i <= 14; i++) { a.push([5, i, 'm']); a.push([6, i, 'M']); } a.push([5, 5, 'm']); pts(a, [[4, 15], [5, 15], [6, 15]], 'g'); }
    } else if (kind === 'spear') {
      if (!atk) { line(a, 15, 20, 22, 8, 'w'); pts(a, [[22, 7], [23, 6]], 'm'); pts(a, [[22, 6], [23, 7]], 'M'); a.push([21, 9, 'p']); }
      else { line(a, 12, 16, 21, 15, 'w'); pts(a, [[22, 15], [23, 15]], 'm'); pts(a, [[22, 14], [22, 16]], 'M'); }
    } else if (kind === 'guandao') {
      if (!atk) { for (i = 8; i <= 23; i++) a.push([20, i, 'w']); pts(a, [[19, 1], [20, 1], [21, 1], [22, 1], [19, 2], [20, 2], [21, 2], [22, 2], [23, 2], [21, 3], [22, 3], [23, 3], [22, 4], [23, 4], [23, 5]], 'm');
        pts(a, [[19, 3], [20, 3], [21, 4], [22, 5], [22, 6]], 'M'); pts(a, [[19, 7], [20, 7], [21, 7]], 'g'); pts(a, [[19, 8], [19, 9]], 'G'); }
      else { line(a, 12, 16, 22, 14, 'w'); pts(a, [[20, 11], [21, 11], [22, 11], [23, 11], [20, 12], [21, 12], [22, 12], [23, 12], [21, 13], [22, 13], [23, 13]], 'm'); a.push([20, 13, 'M']); a.push([19, 13, 'g']); }
    } else if (kind === 'halberd') {
      if (!atk) { for (i = 6; i <= 23; i++) a.push([20, i, 'w']); pts(a, [[20, 5], [20, 4], [19, 7], [21, 7]], 'm'); pts(a, [[19, 8], [21, 8], [20, 3]], 'M'); }
      else { line(a, 12, 16, 21, 14, 'w'); pts(a, [[22, 14], [23, 14], [21, 13], [21, 15]], 'm'); }
    } else if (kind === 'fan') {
      if (!atk) { a.push([18, 11, 'g']); pts(a, [[19, 10], [20, 9], [19, 9], [21, 10], [20, 10], [19, 11], [20, 11]], 'L'); }
      else { a.push([17, 13, 'g']); pts(a, [[18, 12], [19, 11], [20, 12], [19, 12], [21, 11], [20, 11], [19, 13]], 'L'); }
    } else if (kind === 'bow') {
      if (!atk) { line(a, 20, 6, 21, 9, 'w'); line(a, 21, 10, 21, 18, 'w'); line(a, 21, 19, 20, 22, 'w'); line(a, 19, 7, 19, 21, 'L'); }
      else { line(a, 22, 9, 22, 21, 'w'); a.push([21, 8, 'w']); a.push([21, 22, 'w']); line(a, 13, 15, 23, 15, 'M'); a.push([23, 15, 'm']); }
    }
    return a;
  }
  /* ---------- 色彩 ---------- */
  function parse(c) { c = String(c || '#888').replace('#', ''); if (c.length === 3) c = c.replace(/./g, '$&$&'); return [parseInt(c.substr(0, 2), 16), parseInt(c.substr(2, 2), 16), parseInt(c.substr(4, 2), 16)]; }
  function toHex(r) { return '#' + r.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function shade(c, k) { return toHex(parse(c).map(function (v) { return v * (k || .66); })); }
  function lighten(c, k) { return toHex(parse(c).map(function (v) { return v + (255 - v) * (k || .34); })); }
  function palOf(p) {
    var skin = p.s || '#f0c29a', a = p.a || '#8a7a6a', c = p.c || shade(a);
    return { o: '#17101f', h: p.h || '#2a2a30', H: lighten(p.h || '#2a2a30'), p: p.p || '#d8412f', k: skin, K: shade(skin, .82), s: shade(skin), e: '#17101f',
      d: p.d || '#1b1620', D: shade(p.d || '#1b1620', .8), a: a, A: shade(a), B: lighten(a), c: c, C: shade(c),
      g: '#f3cf4a', G: '#b98f1f', b: '#4a3424', m: '#e6ebf5', M: '#8d97b0', w: '#8a5a2b', L: '#fff6e0' };
  }
  /* ---------- 人物點陣（24×24 格） ---------- */
  var cache = {};
  function unitGrid(spec, atk) {
    var key = JSON.stringify(spec) + (atk ? '|a' : '');
    if (cache[key]) return cache[key];
    var P = palOf(spec.pal || {}), hd = HEAD[spec.head] || HEAD.helm, body = BODY.slice();
    for (var r = 0; r < 7; r++) body[r] = hd[r];
    var g = []; for (var y = 0; y < H; y++) { g.push([]); for (var x = 0; x < W; x++) g[y].push(null); }
    body.forEach(function (row, y) { for (var x = 0; x < 16; x++) { var ch = row.charAt(x); if (ch !== '.') g[y][x + 4] = P[ch]; } });
    (BEARD[spec.beard] || []).forEach(function (b) { g[b[1]][b[0] + 4] = P[b[2]]; });
    weapon(spec.weapon || 'sword', atk).forEach(function (w) { if (w[0] >= 0 && w[0] < W && w[1] >= 0 && w[1] < H) g[w[1]][w[0]] = P[w[2]]; });
    return (cache[key] = g);
  }
  /* ---------- 馬（32×18 格，面向右；自動描邊） ---------- */
  function horseGrid(col, step) {
    var key = 'h' + col + step; if (cache[key]) return cache[key];
    var R = col || '#8a5a2b', Rd = shade(R, .72), Rl = lighten(R, .28), N = shade(R, .45), g = [], x, y;
    for (y = 0; y < 18; y++) { g.push([]); for (x = 0; x < 32; x++) g[y].push(null); }
    var put = function (x, y, c) { if (x >= 0 && x < 32 && y >= 0 && y < 18) g[y][x] = c; };
    for (y = 6; y <= 12; y++) for (x = 7; x <= 24; x++) { if ((y === 6 || y === 12) && (x < 9 || x > 22)) continue; put(x, y, y === 6 ? Rl : y >= 11 ? Rd : R); }
    for (y = 1; y <= 7; y++) for (x = 20 + Math.max(0, 5 - y); x <= 25 + Math.max(0, 3 - y); x++) put(x, y, x === 20 + Math.max(0, 5 - y) ? N : R);
    for (y = 1; y <= 5; y++) for (x = 25; x <= 30; x++) { if (y === 1 && x > 27) continue; put(x, y, R); }
    put(31, 4, Rd); put(31, 5, Rd); put(30, 6, Rd); put(29, 6, Rd); put(28, 2, '#17101f'); put(26, 0, R); put(27, 0, R);
    for (y = 0; y <= 6; y++) put(21 + Math.min(4, Math.floor((6 - y) * .7)) - 1, y, N);
    for (y = 6; y <= 14; y++) { put(5 - Math.floor((y - 6) / 3), y, N); put(6 - Math.floor((y - 6) / 3), y, N); }
    var legs = step ? [[9, 0], [12, 1], [20, 1], [23, 0]] : [[9, 1], [12, 0], [20, 0], [23, 1]];
    legs.forEach(function (l) { for (y = 13; y <= 16; y++) { put(l[0] + (y > 14 ? l[1] : 0), y, y === 13 ? Rd : R); } put(l[0] + l[1], 17, '#2a2018'); });
    var out = g.map(function (row) { return row.slice(); });
    for (y = 0; y < 18; y++) for (x = 0; x < 32; x++) if (!g[y][x] && ((g[y - 1] && g[y - 1][x]) || (g[y + 1] && g[y + 1][x]) || g[y][x - 1] || g[y][x + 1])) out[y][x] = '#17101f';
    return (cache[key] = out);
  }
  /** 畫一個人物到 32×32 畫布。frame：0／1 待機、'atk' 出招、'hurt' 受創白閃 */
  function drawUnit(cv, spec, frame) {
    cv.width = CW; cv.height = CH; var ctx = cv.getContext('2d'); ctx.clearRect(0, 0, CW, CH);
    var atk = frame === 'atk', hurt = frame === 'hurt', bob = frame === 1 ? 1 : 0, ug = unitGrid(spec, atk), P = palOf(spec.pal || {});
    var dot = function (x, y, c) { ctx.fillStyle = hurt ? '#ffffff' : c; ctx.fillRect(x, y, 1, 1); };
    if (spec.horse) {
      var hg = horseGrid(spec.horse, frame === 1 ? 1 : 0), hx = atk ? 1 : 0;
      for (var y = 0; y < 18; y++) for (var x = 0; x < 32; x++) if (hg[y][x]) dot(x + hx - 1, y + 14, hg[y][x]);
      // 騎者：只畫上半身（0～17 列），坐在馬鞍上；鞍與垂下的腿
      for (var sx = 12; sx <= 18; sx++) { dot(sx + hx, 19, P.c); dot(sx + hx, 20, P.C); } dot(12 + hx, 19, '#f3cf4a'); dot(18 + hx, 19, '#f3cf4a');
      for (var ly = 20; ly <= 24; ly++) { dot(15 + hx, ly, ly < 23 ? P.c : '#4a3424'); dot(16 + hx, ly, ly < 23 ? P.C : '#4a3424'); }
      for (var yy = 0; yy < 18; yy++) for (var xx = 0; xx < W; xx++) { var c = ug[yy][xx]; if (c) dot(xx + 3 + hx + (atk ? 1 : 0), yy + 2 - bob, c); }
    } else {
      for (var y2 = 0; y2 < H; y2++) for (var x2 = 0; x2 < W; x2++) { var c2 = ug[y2][x2]; if (c2) dot(x2 + 4 + (atk ? 2 : 0), y2 + 8 + (y2 < 21 ? -bob : 0), c2); }
    }
  }
  /** 頭像：取人物頭部 16×14，畫在 16×16 畫布 */
  function drawPortrait(cv, spec) {
    cv.width = 16; cv.height = 16; var ctx = cv.getContext('2d'), g = unitGrid({ pal: spec.pal, head: spec.head, beard: spec.beard, weapon: 'none' }, false);
    ctx.fillStyle = '#26359e'; ctx.fillRect(0, 0, 16, 16);
    for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) { var c = g[y + 1] && g[y + 1][x + 5]; if (c) { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); } }
  }
  /* ---------- 小兵（8×11，面向右） ---------- */
  var SOL = ['..hhh...', '.hhhhh..', '.hkkkk..', '..kkek..', '..aaaa.m', '.aaaaaam', '.kaaaakm', '..aaaa.m', '..cccc.m', '..b..b..', '.bb..bb.'];
  function drawSoldier(ctx, x, y, P, flip) {
    for (var r = 0; r < SOL.length; r++) for (var c = 0; c < 8; c++) {
      var ch = SOL[r].charAt(c); if (ch === '.') continue;
      ctx.fillStyle = ch === 'h' ? P.h : ch === 'k' ? '#f0c29a' : ch === 'e' ? '#17101f' : ch === 'a' ? P.a : ch === 'c' ? P.c : ch === 'b' ? '#4a3424' : '#d8dde8';
      ctx.fillRect(flip ? x + (7 - c) : x + c, y + r, 1, 1);
    }
  }
  /* ---------- 場景 ---------- */
  var SW = 192, SH = 84;
  function rnd(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function rect(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x | 0, y | 0, w | 0, h | 0); }
  function sky(ctx, bands, h) {
    var n = bands.length, bh = h / n;
    for (var i = 0; i < n; i++) {
      rect(ctx, 0, i * bh, SW, bh + 1, bands[i]);
      if (i < n - 1) for (var y = 0; y < 2; y++) for (var x = 0; x < SW; x += 2) { ctx.fillStyle = bands[i + 1]; ctx.fillRect(x + ((y + (i % 2)) % 2), Math.floor((i + 1) * bh) - 2 + y, 1, 1); }
    }
  }
  function mountains(ctx, base, col, col2, amp, seed, step) {
    var r = rnd(seed), x = 0, y = base - amp * .5, pp = [];
    while (x <= SW + step * 2) { pp.push([x, y]); x += step * (.6 + r() * .8); y = base - amp * (.25 + r() * .75); }
    pp.forEach(function (p, i) {
      var nx = pp[i + 1]; if (!nx) return;
      for (var x2 = Math.floor(p[0]); x2 < nx[0] && x2 < SW; x2++) {
        var t = (x2 - p[0]) / (nx[0] - p[0]), yy = Math.round(p[1] + (nx[1] - p[1]) * (0.5 - Math.cos(t * Math.PI) / 2));
        rect(ctx, x2, yy, 1, base - yy + 1, col); if ((x2 + yy) % 2 === 0) rect(ctx, x2, yy + 1, 1, 1, col2); rect(ctx, x2, yy, 1, 1, col2);
      }
    });
  }
  function cloud(ctx, x, y, c1, c2) { rect(ctx, x + 3, y, 10, 2, c1); rect(ctx, x, y + 2, 18, 2, c1); rect(ctx, x + 2, y + 4, 14, 1, c2); }
  function ground(ctx, top, c1, c2, c3, seed) {
    var r = rnd(seed); rect(ctx, 0, top, SW, SH - top, c1);
    for (var y = top; y < SH; y++) for (var x = 0; x < SW; x++) if ((x + y * 2) % 7 === 0 && r() < .5) rect(ctx, x, y, 1, 1, c2);
    rect(ctx, 0, top, SW, 1, c3);
    for (var i = 0; i < 38; i++) { var gx = Math.floor(r() * SW), gy = top + 3 + Math.floor(r() * (SH - top - 4)); rect(ctx, gx, gy, 1, 2, c3); rect(ctx, gx + 2, gy + 1, 1, 1, c3); }
  }
  function banner(ctx, x, y, c) { rect(ctx, x, y, 1, 22, '#4a3424'); rect(ctx, x + 1, y + 1, 8, 6, c); rect(ctx, x + 1, y + 7, 6, 1, c); rect(ctx, x + 3, y + 3, 3, 2, '#fff2c0'); }
  function tree(ctx, x, y, leaf, leaf2, pink) {
    rect(ctx, x + 3, y + 8, 3, 12, '#5a3a22'); rect(ctx, x + 4, y + 8, 1, 12, '#7a4f2e');
    [[0, 4, 10, 5], [2, 1, 6, 4], [-1, 6, 12, 4]].forEach(function (b) { rect(ctx, x + b[0], y + b[1], b[2], b[3], leaf); rect(ctx, x + b[0] + 1, y + b[1], b[2] - 3, 1, leaf2); });
    if (pink) [[1, 5], [5, 3], [8, 7], [3, 8], [10, 5]].forEach(function (p) { rect(ctx, x + p[0], y + p[1], 1, 1, '#fff0f4'); });
  }
  function tent(ctx, x, y, w, c1, c2) {
    for (var i = 0; i < w / 2; i++) { rect(ctx, x + i, y + w / 2 - i, w - i * 2, 1, i % 3 === 0 ? c2 : c1); }
    rect(ctx, x + w / 2 - 2, y + w / 2 - 5, 4, 6, '#3a2a1e'); rect(ctx, x + w / 2 - 1, y - 3, 1, 4, '#4a3424'); rect(ctx, x + w / 2, y - 3, 4, 2, '#c0392b');
  }
  function flames(ctx, base, frame, seed, col) {
    var r = rnd(seed + frame * 31);
    for (var x = 0; x < SW; x += 3) {
      var h = 6 + Math.floor(r() * 16);
      rect(ctx, x, base - h, 3, h, col || '#e8502a'); rect(ctx, x + 1, base - h + 3, 1, h - 3, '#ffb03a'); if (h > 12) rect(ctx, x + 1, base - h + 8, 1, 3, '#fff0a0');
    }
  }
  function water(ctx, top, frame) {
    rect(ctx, 0, top, SW, SH - top, '#2a5a9a');
    for (var y = top; y < SH; y += 3) for (var x = (y + frame * 3) % 12; x < SW; x += 12) { rect(ctx, x, y, 5, 1, '#5a8acb'); rect(ctx, x + 2, y + 1, 2, 1, '#9ac0ea'); }
    rect(ctx, 0, top, SW, 1, '#bfe0ff');
  }
  function boat(ctx, x, y, flip) {
    for (var i = 0; i < 6; i++) rect(ctx, x + (flip ? i : 0) + (flip ? 0 : i), y + i, 52 - i * 2, 1, i === 0 ? '#c08a4a' : '#6a4426');
    rect(ctx, x + 24, y - 26, 2, 26, '#4a3424'); rect(ctx, x + (flip ? 8 : 26), y - 24, 16, 14, '#e8dcc0'); rect(ctx, x + (flip ? 8 : 26), y - 24, 16, 1, '#fff');
  }
  function wall(ctx, top, base) {
    rect(ctx, 0, top, SW, base - top, '#7a7a86');
    for (var y = top + 3; y < base; y += 4) for (var x = (y % 8 === 3 ? 0 : 4); x < SW; x += 8) rect(ctx, x, y, 7, 1, '#5e5e6a');
    for (var x2 = 0; x2 < SW; x2 += 8) rect(ctx, x2, top - 4, 5, 4, '#7a7a86');
    rect(ctx, 0, top, SW, 1, '#9a9aa6'); rect(ctx, 82, top + 8, 28, base - top - 8, '#3a2a1e'); rect(ctx, 86, top + 12, 20, base - top - 12, '#5a3a22');
    rect(ctx, 76, top - 16, 40, 12, '#8a3020'); rect(ctx, 72, top - 18, 48, 3, '#3a3a46'); rect(ctx, 80, top - 12, 4, 8, '#c8a04a'); rect(ctx, 108, top - 12, 4, 8, '#c8a04a');
  }
  function palace(ctx) {
    rect(ctx, 0, 0, SW, SH, '#5a1e18'); sky(ctx, ['#3a1410', '#5a1e18', '#6a2a1e'], 30);
    for (var x = 8; x < SW; x += 40) { rect(ctx, x, 6, 8, 52, '#b8322a'); rect(ctx, x + 1, 6, 2, 52, '#d8503a'); rect(ctx, x - 2, 4, 12, 3, '#c9a227'); rect(ctx, x - 2, 56, 12, 3, '#c9a227'); }
    rect(ctx, 0, 0, SW, 5, '#c9a227'); for (var i = 0; i < SW; i += 6) rect(ctx, i, 2, 3, 1, '#7a5a10');
    for (var cx = 30; cx < SW; cx += 80) { rect(ctx, cx, 6, 24, 30, '#c9a227'); rect(ctx, cx + 2, 8, 20, 26, '#7a2018'); }
    for (var y = 58; y < SH; y += 4) for (var x2 = (y % 8 === 2 ? 0 : 6); x2 < SW; x2 += 12) { rect(ctx, x2, y, 6, 4, '#8a6a4a'); rect(ctx, x2 + 6, y, 6, 4, '#6a4e34'); }
    rect(ctx, 0, 58, SW, 1, '#c9a227');
  }
  /** kind：背景名稱；sa／sb：甲乙兩方（含 _pal 小兵配色，crowd＝true 時畫軍陣）；frame：0／1 動畫格 */
  function drawScene(cv, kind, sa, sb, seed, frame, crowd) {
    cv.width = SW; cv.height = SH; var ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false; frame = frame || 0;
    var top = 52, r;
    if (kind === '夜') {
      sky(ctx, ['#0c0f2e', '#141a48', '#1f2a66', '#33407f', '#5a4a7a'], top);
      r = rnd(seed || 7); for (var i = 0; i < 40; i++) rect(ctx, r() * SW, r() * 30, 1, 1, r() < .3 ? '#ffffff' : '#9fb0e8');
      rect(ctx, 150, 8, 9, 9, '#fff3c0'); rect(ctx, 153, 9, 5, 7, '#ffe48a');
      mountains(ctx, top, '#1a2050', '#26306a', 24, 11, 18); mountains(ctx, top, '#10143a', '#1a2050', 14, 5, 14);
      ground(ctx, top, '#2a3a24', '#34482c', '#3f5a34', 3);
      [[8, 36], [176, 38]].forEach(function (t) { rect(ctx, t[0], t[1], 2, 16, '#4a3424'); rect(ctx, t[0] - 1, t[1] - 4, 4, 4, frame ? '#ffb03a' : '#ff9a2a'); rect(ctx, t[0], t[1] - 6 - frame, 2, 2, '#ffd24a'); });
    } else if (kind === '桃園') {
      sky(ctx, ['#7ec8f0', '#98d4f4', '#b4e0f6', '#d2ecf8', '#f6efd0'], top);
      cloud(ctx, 20 + frame, 8, '#ffffff', '#dcecf6'); cloud(ctx, 110, 14, '#ffffff', '#dcecf6'); cloud(ctx, 160 - frame, 5, '#ffffff', '#dcecf6');
      mountains(ctx, top, '#7ea8c8', '#9cc0d8', 22, 21, 20); mountains(ctx, top, '#5f9a6a', '#78b080', 12, 9, 14);
      ground(ctx, top, '#5fb04a', '#6fc258', '#8fd870', 4);
      tree(ctx, 10, 30, '#e8789a', '#f6a4bc', true); tree(ctx, 162, 28, '#e8789a', '#f6a4bc', true); tree(ctx, 36, 34, '#e8789a', '#f6a4bc', true); tree(ctx, 140, 33, '#4f9a45', '#6cb85c');
      r = rnd(9 + frame); for (var pp = 0; pp < 10; pp++) rect(ctx, r() * SW, 20 + r() * 50, 1, 1, '#ffd0de');
    } else if (kind === '戰場') {
      sky(ctx, ['#4a8ad8', '#64a0e0', '#86b8ea', '#a8ccf0', '#d8e4ee'], top);
      cloud(ctx, 26, 9, '#ffffff', '#cfe0f0'); cloud(ctx, 128, 5, '#ffffff', '#cfe0f0');
      mountains(ctx, top, '#6a8aa8', '#88a6c0', 22, 41, 22); mountains(ctx, top, '#5a7a4a', '#6e8e58', 12, 13, 14);
      ground(ctx, top, '#8a7a4a', '#9a8a58', '#b0a06a', 8);
      banner(ctx, 6, 28, (sa && sa._pal && sa._pal.a) || '#c0392b'); banner(ctx, 178, 28, (sb && sb._pal && sb._pal.a) || '#2f5fc8');
    } else if (kind === '水戰') {
      sky(ctx, ['#5a8ac8', '#7aa4d8', '#a0c0e4', '#c8dcee', '#e8eef2'], 44);
      cloud(ctx, 40, 8, '#ffffff', '#cfe0f0'); mountains(ctx, 44, '#6a8a9a', '#88a6b0', 14, 27, 20);
      water(ctx, 44, frame); boat(ctx, 4, 60, false); boat(ctx, 136, 60, true);
    } else if (kind === '攻城') {
      sky(ctx, ['#6a7ab8', '#8a96c8', '#c8a8a0', '#e0c0a0', '#ecd8b8'], top);
      wall(ctx, 24, top); ground(ctx, top, '#7a6a3c', '#8a7a48', '#a0905a', 5);
      banner(ctx, 40, 6, (sb && sb._pal && sb._pal.a) || '#c0392b'); banner(ctx, 146, 6, (sb && sb._pal && sb._pal.a) || '#c0392b');
    } else if (kind === '火攻') {
      sky(ctx, ['#1a0a10', '#3a1010', '#6a1a10', '#a03018', '#d05a20'], top);
      r = rnd(5 + frame); for (var s = 0; s < 30; s++) rect(ctx, r() * SW, r() * 34, 2, 1, 'rgba(255,190,90,.6)');
      mountains(ctx, top, '#2a1010', '#3a1810', 18, 19, 18); flames(ctx, top + 2, frame, 3);
      ground(ctx, top, '#3a2414', '#4a2e18', '#6a3a1a', 7); flames(ctx, top + 10, frame + 1, 9, '#c83a1a');
    } else if (kind === '宮廷') {
      palace(ctx);
    } else if (kind === '營帳') {
      sky(ctx, ['#5a78c8', '#7a94d8', '#c8a890', '#e8c8a0', '#f2dcb8'], top);
      mountains(ctx, top, '#8a7a98', '#a090b0', 18, 23, 20);
      ground(ctx, top, '#8a7a4a', '#9a8a58', '#b0a06a', 2);
      tent(ctx, 6, 30, 30, '#e8dcc0', '#c8b890'); tent(ctx, 154, 32, 28, '#e8dcc0', '#c8b890'); tent(ctx, 40, 36, 20, '#d8cca8', '#b8a880');
      for (var fx = 0; fx < SW; fx += 6) rect(ctx, fx, top - 3, 1, 4, '#6a4426'); rect(ctx, 0, top - 2, SW, 1, '#6a4426');
      rect(ctx, 92, 70, 8, 2, '#4a3424'); rect(ctx, 94, 66 - frame, 4, 4, '#ff9a2a'); rect(ctx, 95, 64 - frame, 2, 2, '#ffd24a');
    } else {   // 黃昏（預設）
      sky(ctx, ['#5a78c8', '#7a94d8', '#e0a070', '#f2b878', '#f8d890'], top);
      cloud(ctx, 28, 10, '#f6d0a8', '#d89a78'); cloud(ctx, 120, 6, '#f6d0a8', '#d89a78');
      rect(ctx, 86, 30, 20, 10, '#ffe9a8'); rect(ctx, 89, 28, 14, 14, '#ffe9a8'); rect(ctx, 91, 32, 10, 6, '#fff6d0');
      mountains(ctx, top, '#8a6a98', '#a08ab0', 24, 31, 22); mountains(ctx, top, '#5e4a74', '#7a6490', 14, 17, 15);
      ground(ctx, top, '#8a7a3c', '#9a8a48', '#b0a05a', 6);
      banner(ctx, 6, 28, (sa && sa._pal && sa._pal.a) || '#c0392b'); banner(ctx, 178, 28, (sb && sb._pal && sb._pal.a) || '#2f5fc8');
    }
    if (crowd && kind !== '宮廷' && kind !== '水戰') { drawCrowd(ctx, sa, 0, seed || 1); drawCrowd(ctx, sb, 1, seed || 1); }
  }
  function drawCrowd(ctx, side, flip, seed) {
    if (!side) return; var n = { '佔優': 24, '相持': 15, '潰敗': 6 }[side.state] || 14, P = side._pal || { h: '#9aa8c8', a: '#8a7a6a', c: '#5a4a3a' }, r = rnd(seed * 7 + flip * 13), flee = side.state === '潰敗';
    for (var i = 0; i < n; i++) {
      var col = i % 6, row = Math.floor(i / 6), x = flee ? 44 + r() * 34 : 48 + col * 5 + (row % 2) * 2, y = 51 + row * 7 + r() * 2;
      if (flip) x = SW - 8 - x;
      drawSoldier(ctx, x | 0, y | 0, P, flip);
    }
  }
  return { drawUnit: drawUnit, drawPortrait: drawPortrait, drawScene: drawScene, shade: shade, lighten: lighten,
    BGS: ['戰場', '黃昏', '夜', '桃園', '水戰', '攻城', '火攻', '宮廷', '營帳'], ANIM_BG: { '火攻': 1, '水戰': 1, '夜': 1, '營帳': 1, '桃園': 1 } };
})();


/* === js_battle === */
/* 戰況面板、閱讀進度與遊戲機制（找依據、預測）、閱讀版面。本檔是純 JavaScript，由 Index.html 的 include() 併入同一個 <script>。
 * 原則：戰況只依「目前讀到的原文位置」顯示，與作答無關；勢與兵力皆為依文意示意。 */
var BF_PCT = { '佔優': 92, '相持': 58, '潰敗': 16 };
var BF_ST = { '佔優': 'win', '相持': 'even', '潰敗': 'lose' };
var BF_DEFAULT_BG = { '軍陣': '黃昏', '單挑': '戰場', '謀略': '夜', '平時': '桃園' };

/** 依段落與段內位置，排出整回的戰況時間軸 */
function bfPrepare(d) {
  var rows = (d.bf || []).map(function (r, k) {
    var t = (d.paras[r.para - 1] || {}).t || '', at = 0;
    if (r.anchor) { var j = t.replace(/^〔詩〕/, '').indexOf(r.anchor); at = j < 0 ? 0 : j / Math.max(1, t.length); }
    return Object.assign({}, r, { at: at, o: k, k: r.k === undefined ? k : r.k });
  });
  rows.sort(function (x, y) { return x.para - y.para || x.at - y.at || x.o - y.o; });
  return rows;
}

/* ================= 造型與勢力（資料來自「人物造型」「勢力」兩張表） ================= */
function artOf() { return (S.chap && S.chap.art) || S.artCache || { looks: [], factions: [] }; }
/** 一方屬於哪個勢力：表上指定 → 關鍵字 → 群雄 */
function facFor(side, art) {
  art = art || artOf(); var F = art.factions || [], name = side && side.fac, hay = side ? (side.name || '') + '|' + (side.units || []).join('、') : '';
  if (name) for (var i = 0; i < F.length; i++) if (F[i].name === name) return F[i];
  for (var j = 0; j < F.length; j++) if (F[j].keys.some(function (k) { return k && hay.indexOf(k) >= 0; })) return F[j];
  return F.filter(function (f) { return f.name === '群雄'; })[0] || { name: '群雄', c1: '#8a7a6a', c2: '#5a4a3a', keys: [] };
}
function lookMatch(unit, sideName, art) {
  var L = (art || artOf()).looks || [], i;
  for (i = 0; i < L.length; i++) if (!L[i].kw && L[i].key === unit) return L[i];
  for (i = 0; i < L.length; i++) if (L[i].kw && (unit.indexOf(L[i].key) >= 0 || (sideName || '').indexOf(L[i].key) >= 0)) return L[i];
  return null;
}
/** 人物造型 → 像素引擎 spec */
function specFor(unit, side, mounted, art) {
  art = art || artOf(); var fac = facFor(side, art), L = lookMatch(unit, side && side.name, art);
  if (!L) L = { head: 'helm', beard: 'none', weapon: 'spear', hair: '#9aa8c8', plume: fac.c1, armor: fac.c1, cloth: fac.c2 };
  return { pal: { h: L.hair || '#2a2a30', p: L.plume || fac.c1, a: L.armor || fac.c1, c: L.cloth || fac.c2, s: L.skin || '#f0c29a', d: L.beardC || '#1b1620' },
    head: L.head, beard: L.beard, weapon: L.weapon, horse: mounted ? (L.horse || '#8a5a2b') : '' };
}
/** 背景小兵配色：該方軍名對得到關鍵字造型就用造型，否則用勢力色 */
function sidePal(side, art) {
  var fac = facFor(side, art), L = lookMatch('', side && side.name, art);
  return { h: (L && L.hair) || '#9aa8c8', a: (L && L.armor) || fac.c1, c: (L && L.cloth) || fac.c2 };
}

/* ================= 戰況面板 ================= */
function bfHdr(sd) {
  var units = sd.units || [], parts = [];
  if (!(units.length === 1 && units[0] === sd.name) && sd.name) parts.push(sd.name);
  if (sd.troops) parts.push('兵力 ' + sd.troops);
  return parts.join('・');
}
function bfInfo(u, sd, role, prev, fac) {
  var pct = BF_PCT[sd.state] || 58, p0 = prev && prev.units && prev.units.indexOf(u) >= 0 ? (BF_PCT[prev.state] || pct) : pct;
  return '<div class="inf ' + role + ' ' + (BF_ST[sd.state] || 'even') + '" style="--fc:' + fac.c1 + '"><div class="nm"><b>' + esc(u) + '</b><small>' + esc(sd.state || '') + '</small></div><div class="ub"><i data-w="' + pct + '" style="width:' + p0 + '%"></i></div></div>';
}
function bfSprite(u, sd, role, mounted) {
  return '<div class="sp ' + role + (sd.state === '潰敗' ? ' lose' : '') + '"><canvas class="spx" width="32" height="32" data-u="' + esc(u) + '" data-r="' + role + '"' + (mounted ? ' data-m="1"' : '') + '></canvas></div>';
}
function bfPose(c, fr, ms) {
  c._ov = { fr: fr, until: Date.now() + ms }; c._fr = fr; PX.drawUnit(c, c._spec, fr);
  setTimeout(function () { if (c.isConnected) { c._fr = S.bfFr || 0; PX.drawUnit(c, c._spec, c._fr); } }, ms);
}
function bfAnimStart() {
  if (S.bfAnim) return; S.bfFr = 0;
  S.bfAnim = setInterval(function () {
    var box = $('#bf'); if (!box) { clearInterval(S.bfAnim); S.bfAnim = 0; return; }
    if (document.hidden || box.offsetParent === null || box.classList.contains('mini')) return;
    S.bfFr ^= 1; var now = Date.now();
    $$('canvas.spx', box).forEach(function (c) {
      var fr = c._ov && c._ov.until > now ? c._ov.fr : (c.parentNode.classList.contains('lose') ? 1 : S.bfFr);
      if (c._fr !== fr) { c._fr = fr; PX.drawUnit(c, c._spec, fr); }
    });
    var bg = $('.bf-bg', box); if (bg && bg._scene && PX.ANIM_BG[bg._scene[0]]) PX.drawScene.apply(null, [bg].concat(bg._scene.slice(0, 4), [S.bfFr, bg._scene[4]]));
  }, 450);
}
function bfMounted(row, role) { return row.horse === '雙方' || (row.horse === '甲' && role === 'a') || (row.horse === '乙' && role === 'b'); }
function bfRender(row, prev, box) {
  var duel = row.scene === '單挑', calm = row.scene === '平時', B = S.bfs, ix = B.rows.indexOf(row), manual = B.manual, f, n = 1, art = artOf();
  var A = (row.a.units && row.a.units.length ? row.a.units : [row.a.name || '—']).slice(0, 4), Z = (row.b.units && row.b.units.length ? row.b.units : [row.b.name || '—']).slice(0, 4);
  var fa = facFor(row.a, art), fb = facFor(row.b, art);
  if (calm) {
    var ps = (row.a.units || []).slice(0, 5); n = ps.length > 3 ? 3 : 2;
    f = '<div class="bf-war calm" data-n="' + n + '">' + (ps.length ? '<div class="bf-calm">' + ps.map(function (u) { return '<div class="pc">' + bfSprite(u, row.a, 'a', false) + '<span>' + esc(u) + '</span></div>'; }).join('') + '</div>' : '<div class="bf-none">此段無戰事</div>') + '</div>';
  } else {
    n = Math.max(A.length, Z.length); var rows = '', pa = prev && prev.scene !== '平時' ? prev.a : null, pb = prev && prev.scene !== '平時' ? prev.b : null;
    for (var i = 0; i < n; i++) {
      rows += '<div class="bf-row">' + (A[i] ? bfInfo(A[i], row.a, 'a', pa, fa) : '<div></div>') +
        '<div class="stage">' + (A[i] ? bfSprite(A[i], row.a, 'a', bfMounted(row, 'a')) : '<div class="sp none"></div>') + (Z[i] ? bfSprite(Z[i], row.b, 'b', bfMounted(row, 'b')) : '<div class="sp none"></div>') + '</div>' +
        (Z[i] ? bfInfo(Z[i], row.b, 'b', pb, fb) : '<div></div>') + '</div>';
    }
    f = '<div class="bf-war" data-n="' + n + '"><div class="bf-hd"><span style="--fc:' + fa.c1 + '">' + esc(bfHdr(row.a)) + '</span><span style="--fc:' + fb.c1 + '">' + esc(bfHdr(row.b)) + '</span></div>' + rows + '</div>';
  }
  var g = S.game || { ev: [], pd: {} }, found = g.ev.indexOf(row.k) >= 0, txtOn = $('#txt') && $('#txt').offsetParent !== null;
  var face = row.face || (row.a.units && row.a.units[0]) || '';
  var before = B.rows[ix - 1], reveal = before && before.pq && g.pd[before.k] !== undefined ? before.po[g.pd[before.k]] : '';
  var pd = row.pq && row.po.length && (!S.demo || S.demoPd) && g.pd[row.k] === undefined && !(S.pdSkip || {})[row.k];
  var on = box.classList.contains('on'), mini = !!PREF.bfMini;
  box.className = 'bf pane' + (on ? ' on' : '') + (duel ? ' duel' : '') + (mini ? ' mini' : '') + ' sc-' + row.scene;
  box.innerHTML = '<div class="bf-top"><span class="bf-tag">' + esc(row.scene) + '</span><b class="bf-title">' + esc(row.title) + '</b>' +
    '<span class="bf-sum">' + (calm ? '' : esc((row.a.name || A[0]) + ' ' + (row.a.state || '') + '｜' + (row.b.name || Z[0]) + ' ' + (row.b.state || ''))) + '</span>' +
    (manual ? '<span class="bf-step"><button data-d="-1" aria-label="上一幕">◀</button><em>' + (ix + 1) + '／' + B.rows.length + '</em><button data-d="1" aria-label="下一幕">▶</button></span>' : '<small>依文意示意</small>') +
    '<button class="bf-min" title="' + (mini ? '展開戰況畫面' : '收合成一行') + '">' + (mini ? '▾' : '▴') + '</button></div>' +
    '<div class="bf-field"><canvas class="bf-bg" aria-hidden="true"></canvas>' + f +
    (reveal ? '<em class="bf-rv">你剛才預測「' + esc(reveal) + '」——讀到這裡，對照原文看看。</em>' : '') +
    (pd ? '<div class="bf-pd"><b>預測一下（不計分）</b><p>' + esc(row.pq) + '</p><div class="pdo">' + row.po.map(function (o, i) { return '<button data-pd="' + i + '">' + esc(o) + '</button>'; }).join('') + '</div><button class="pds">略過</button></div>' : '') + '</div>' +
    '<div class="bf-note"><canvas class="bf-face" width="16" height="16" title="' + esc(face) + '"></canvas><span>' + esc(row.note) +
    '</span>' +
    '<span class="bf-acts">' + (txtOn && row.scene !== '平時' ? (found ? '<i class="evok">✓ 已找到依據</i>' : '<button class="bf-ev">找依據</button>') : '') +
    (row.basis && !manual ? '<button data-para="' + row.basis + '">看原文第 ' + row.basis + ' 段</button>' : '') + '</span></div>' +
    (manual && row.anchor ? '<div class="bf-q">依據：原文第 ' + row.para + ' 段「' + esc(row.anchor) + '…」　（戰況為依文意示意，非實際兵力）</div>' : '') +
    bfTimeline(ix);
  var bg = row.bg || BF_DEFAULT_BG[row.scene] || '黃昏', sa = calm ? null : Object.assign({ _pal: sidePal(row.a, art) }, row.a), sb = calm ? null : Object.assign({ _pal: sidePal(row.b, art) }, row.b);
  var bgc = $('.bf-bg', box); bgc._scene = [bg, sa, sb, row.para + 1, row.scene === '軍陣']; PX.drawScene(bgc, bg, sa, sb, row.para + 1, 0, row.scene === '軍陣');
  $$('canvas.spx', box).forEach(function (c) { var sd = c.dataset.r === 'b' ? row.b : row.a; c._spec = specFor(c.dataset.u, sd, !!c.dataset.m, art); c._fr = 0; PX.drawUnit(c, c._spec, 0); });
  if (face) { var fsd = (row.b.units || []).indexOf(face) >= 0 ? row.b : row.a; PX.drawPortrait($('.bf-face', box), specFor(face, fsd, false, art)); } else $('.bf-face', box).remove();
  bfBind(box, row);
  bfAnimStart();
  requestAnimationFrame(function () { requestAnimationFrame(function () {
    $$('.ub i', box).forEach(function (i) { i.style.width = i.dataset.w + '%'; });
    if (prev && !calm && prev.scene !== '平時') {
      var drum = false;
      [['a', 'a'], ['b', 'b']].forEach(function (k) {
        if (prev[k[0]].state === row[k[0]].state) return;
        var st = row[k[0]].state; if (st === '佔優' || st === '潰敗') drum = true;
        $$('.sp.' + k[1] + ' canvas.spx', box).forEach(function (c) {
          if (st === '佔優') { c.parentNode.classList.add('bf-lunge-' + k[1]); bfPose(c, 'atk', 700); }
          else if (st === '潰敗') { c.parentNode.classList.add('bf-shake'); bfPose(c, 'hurt', 220); }
        });
      });
      if (drum && !mini) Qin.sfx('drum');
    }
  }); });
}
function bfTimeline(ix) {
  var B = S.bfs, g = S.game || { ev: [] }, nev = 0, tot = 0;
  var ticks = B.rows.map(function (r, i) {
    var ev = g.ev.indexOf(r.k) >= 0; if (r.scene !== '平時') { tot++; if (ev) nev++; }
    return '<button class="tk s-' + r.scene + (i === ix ? ' on' : '') + (ev ? ' ev' : '') + (r.pq ? ' pq' : '') + '" data-i="' + i + '" title="' + esc((i + 1) + '．' + r.title) + '"></button>';
  }).join('');
  return '<div class="bf-tl"><div class="tks">' + ticks + '</div><small>' + (ix + 1) + '／' + B.rows.length + ' 幕・依據 ' + nev + '／' + tot + '</small></div>';
}
function bfBind(box, row) {
  var B = S.bfs;
  $$('.bf-acts button[data-para]', box).forEach(function (b) { b.onclick = function () { jumpPara(+b.dataset.para); }; });
  $$('.bf-step button', box).forEach(function (b) {
    b.onclick = function () { var L = B.rows.length; B.idx = (((B.idx || 0) + (+b.dataset.d)) % L + L) % L; Qin.sfx('wood'); bfUpdate(); };
  });
  $('.bf-min', box).onclick = function () { PREF.bfMini = !PREF.bfMini; applyPref(); B.cur = undefined; bfUpdate(); };
  $$('.bf-tl .tk', box).forEach(function (t) { t.onclick = function () { bfGoto(B.rows[+t.dataset.i]); }; });
  var ev = $('.bf-ev', box); if (ev) ev.onclick = function () { evStart(row); };
  $$('.bf-pd [data-pd]', box).forEach(function (b) {
    b.onclick = function () {
      S.game.pd[row.k] = +b.dataset.pd; gameSave(); Qin.sfx('wood');
      var w = $('.bf-pd', box); w.innerHTML = '<b>已記下你的預測</b><p>「' + esc(row.po[+b.dataset.pd]) + '」<br>繼續讀下去，看看原文怎麼發展。</p>';
      setTimeout(function () { if (w.isConnected) w.remove(); }, 2600);
    };
  });
  var sk = $('.bf-pd .pds', box); if (sk) sk.onclick = function () { (S.pdSkip = S.pdSkip || {})[row.k] = true; $('.bf-pd', box).remove(); };
}
/** 跳到某一幕：手動模式直接切換；有原文時捲到該幕的起點 */
function bfGoto(row) {
  var B = S.bfs; if (!row) return;
  if (B.manual) { B.idx = B.rows.indexOf(row); return bfUpdate(); }
  var tx = $('#txt'), p = $('#txt p[data-i="' + row.para + '"]'); if (!tx || !p) return;
  if (tx.classList.contains('vert')) return jumpPara(row.para);
  if (window.innerWidth <= 900) {
    var line = topH() + innerHeight * .25 + ($('#bf') ? $('#bf').offsetHeight : 0);
    window.scrollTo({ top: Math.max(0, p.getBoundingClientRect().top + scrollY + p.offsetHeight * (row.at + .003) - line + 4), behavior: 'smooth' });
  } else tx.scrollTo({ top: Math.max(0, tx.scrollTop + p.getBoundingClientRect().top - tx.getBoundingClientRect().top + p.offsetHeight * (row.at + .003) - tx.clientHeight * .3 + 4), behavior: 'smooth' });
}

/* ================= 閱讀位置：目前讀到第幾段、段內幾成 ================= */
function readLine() {
  var tx = $('#txt'); if (!tx || tx.offsetParent === null) return null;
  var ps = S.paraEls || $$('#txt p[data-i]'), mobile = window.innerWidth <= 900, vert = tx.classList.contains('vert'), cur = 0, frac = 0, line;
  if (!ps.length) return null;
  if (vert) {
    var r0 = tx.getBoundingClientRect(); line = r0.right - r0.width * .2;
    for (var k = 0; k < ps.length; k++) { var q = ps[k].getBoundingClientRect(); if (q.right >= line) { cur = k; frac = Math.min(1, Math.max(0, (q.right - line) / Math.max(1, q.width))); } else break; }
  } else {
    var rr = mobile ? { top: 0, height: innerHeight } : tx.getBoundingClientRect(); line = rr.top + (mobile ? (topH() + ($('#bf') && $('#bf').offsetParent ? $('#bf').offsetHeight : 0) + innerHeight * .25) : rr.height * .3);
    for (var k2 = 0; k2 < ps.length; k2++) { var q2 = ps[k2].getBoundingClientRect(); if (q2.top <= line) { cur = k2; frac = Math.min(1, Math.max(0, (line - q2.top) / Math.max(1, q2.height))); } else break; }
  }
  return { idx: +ps[cur].dataset.i, frac: frac };
}
/** 依閱讀位置決定目前戰況（往回捲會跟著倒退）；沒有顯示原文時改由「上一幕／下一幕」手動切換 */
function bfUpdate() {
  var B = S.bfs; if (!B || !B.rows.length) return;
  var pick = null;
  if (B.manual) pick = B.rows[Math.max(0, Math.min(B.rows.length - 1, B.idx || 0))];
  else {
    var at = readLine(); if (!at) return;
    B.rows.forEach(function (r) { if (r.para < at.idx || (r.para === at.idx && r.at <= at.frac + 1e-6)) pick = r; });
    if (S.demoPos != null) pick = B.rows[S.demoPos] || pick;
  }
  if (pick === B.cur) return;
  var prev = B.cur; B.cur = pick; var box = $('#bf'); if (!box) return;
  if (!pick) { box.innerHTML = ''; box.style.display = 'none'; return; }
  box.style.display = ''; bfRender(pick, prev, box);
}
/** 捲動時：更新進度條、讀到的最遠段落、戰況 */
function readTick() {
  if (S.bfTick) return;
  S.bfTick = requestAnimationFrame(function () {
    S.bfTick = 0; if (!$('#txt')) return;
    var at = readLine();
    if (at && S.game && !S.demo) {
      var last = S.paraEls && S.paraEls.length ? +S.paraEls[S.paraEls.length - 1].dataset.i : 0;
      var mx = at.idx === last && readPos() > .97 ? last : at.idx;
      if (mx > (S.game.mx || 0)) { S.game.mx = mx; gameSave(); }
    }
    var bar = $('#rprog i'); if (bar) { var v = $('#txt').offsetParent === null ? (S.lastPos || 0) : readPos(); bar.style.width = Math.round(v * 100) + '%'; $('#rprog').title = '已讀約 ' + Math.round(v * 100) + '%'; }
    bfUpdate();
  });
}
function bfInit(d) {
  var box = $('#bf'); S.bfs = null; S.demoPos = null; S.pdSkip = {};
  S.paraEls = $$('#txt p[data-i]');
  var g0 = null;
  if (S.guest || d.teacherRead) { try { g0 = JSON.parse(store('sg_game_guest_' + d.ch) || 'null'); } catch (e) { } }
  else g0 = d.save && d.save.draft && d.save.draft.g;
  S.game = { mx: d.teacherRead ? 9999 : ((g0 && g0.mx) || 0), ev: (g0 && g0.ev) || [], pd: (g0 && g0.pd) || {} };
  $('#txt').addEventListener('scroll', readTick);
  if (!S.readBound) { S.readBound = true; window.addEventListener('scroll', readTick, { passive: true }); window.addEventListener('resize', function () { document.documentElement.style.setProperty('--topH', topH() + 'px'); readTick(); }); }
  $('#txt').addEventListener('click', evClick, true);
  if (!box) return;
  var rows = bfPrepare(d); if (!rows.length) { box.style.display = 'none'; return; }
  S.bfs = { rows: rows, cur: undefined, manual: false, idx: 0 };
}
/* 遊戲進度存檔（讀到的段落、找到的依據、預測）：學生存在帳號，訪客存在這台裝置 */
function gameSave() {
  clearTimeout(S.gameTimer);
  S.gameTimer = setTimeout(function () {
    var d = S.chap; if (!d || !S.game || S.demo || d.preview) return;
    if (S.guest || d.teacherRead) { store('sg_game_guest_' + d.ch, JSON.stringify(S.game)); return; }
    if (S.token) call('apiSaveGame', S.token, d.ch, S.game).catch(function () { });
  }, 2500);
}

/* ================= 找依據：在原文中點出支持目前畫面的句子 ================= */
function evStart(row) {
  var tx = $('#txt'); if (!tx || tx.offsetParent === null) { toast('請先在「顯示」開啟原文'); return; }
  S.ev = { row: row, miss: 0 }; tx.classList.add('evmode'); Qin.sfx('wood');
  evBar('<b>找依據</b>：在原文中點一下支持「' + esc(row.title) + '」這個畫面的句子。');
  if (window.innerWidth <= 900) { S.mobTab = 'txt'; applyView(); }
}
function evBar(html, extra) {
  var b = $('#evBar'); if (!b) { b = document.createElement('div'); b.id = 'evBar'; b.className = 'evbar'; document.body.appendChild(b); }
  if (!html) { b.classList.remove('show'); return; }
  b.innerHTML = '<span>' + html + '</span>' + (extra || '') + '<button class="evx">結束</button>'; b.classList.add('show');
  $('.evx', b).onclick = evStop; var h = $('.evh', b); if (h) h.onclick = evHint;
}
function evStop() { S.ev = null; var t = $('#txt'); if (t) t.classList.remove('evmode'); evBar(''); evHL(null); }
function evHL(range, name) {
  if (!window.CSS || !CSS.highlights || typeof Highlight === 'undefined') return;
  ['ev-ok', 'ev-no', 'ev-hint'].forEach(function (k) { CSS.highlights.delete(k); });
  if (range) CSS.highlights.set(name, new Highlight(range));
}
function textRange(p, a, b) {
  var w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), n, pos = 0, r = document.createRange(), set = false;
  while ((n = w.nextNode())) {
    var L = n.nodeValue.length;
    if (!set && pos + L >= a) { r.setStart(n, a - pos); set = true; }
    if (set && pos + L >= b) { r.setEnd(n, b - pos); return r; }
    pos += L;
  }
  return set ? r : null;
}
function sentenceAt(text, off) {
  var s0 = off, s1 = off;
  while (s0 > 0 && !/[。！？；]/.test(text.charAt(s0 - 1))) s0--;
  while (s0 < text.length && /[」』\s]/.test(text.charAt(s0))) s0++;
  while (s1 < text.length && !/[。！？；]/.test(text.charAt(s1))) s1++;
  s1 = Math.min(text.length, s1 + 1); while (s1 < text.length && /[」』]/.test(text.charAt(s1))) s1++;
  return [s0, s1];
}
function evTarget(row) {
  var p = $('#txt p[data-i="' + (row.anchor ? row.para : (row.basis || row.para)) + '"]'); if (!p) return null;
  var t = p.textContent, a = row.anchor ? t.indexOf(row.anchor) : 0; if (a < 0) a = 0;
  var s = sentenceAt(t, a); return { p: p, s0: s[0], s1: s[1] };
}
function evClick(e) {
  if (!S.ev) return;
  e.preventDefault(); e.stopPropagation(); evCheckAt(e.clientX, e.clientY);
}
/** 判斷 (x, y) 點到的句子是否為依據 */
function evCheckAt(x, y) {
  var E = S.ev; if (!E) return;
  var c = null;
  if (document.caretRangeFromPoint) { var r = document.caretRangeFromPoint(x, y); if (r) c = { node: r.startContainer, off: r.startOffset }; }
  else if (document.caretPositionFromPoint) { var q = document.caretPositionFromPoint(x, y); if (q) c = { node: q.offsetNode, off: q.offset }; }
  if (!c) return;
  var el = c.node.nodeType === 1 ? c.node : c.node.parentNode, p = el && el.closest ? el.closest('#txt p[data-i]') : null;
  if (!p) return;
  var pre = document.createRange(); pre.setStart(p, 0); try { pre.setEnd(c.node, c.off); } catch (er) { return; }
  var off = pre.toString().length, text = p.textContent, i = +p.dataset.i, s = sentenceAt(text, off), row = E.row;
  var target = row.anchor ? row.para : (row.basis || row.para), ok = false, hint = '';
  if (i === target) {
    if (row.anchor) { var a0 = text.indexOf(row.anchor); ok = a0 >= 0 && a0 < s[1] && a0 + row.anchor.length > s[0]; hint = a0 < s[0] ? '同一段，再往前找找' : '同一段，再往後找找'; }
    else ok = true;
  } else hint = i < target ? '依據在更後面的段落' : '依據在更前面的段落';
  var rg = textRange(p, s[0], s[1]);
  if (ok) {
    evHL(rg, 'ev-ok'); Qin.sfx('bell');
    if (S.game.ev.indexOf(row.k) < 0) { S.game.ev.push(row.k); gameSave(); }
    evBar('<b>找到了！</b>這句話就是「' + esc(row.title) + '」的依據。');
    setTimeout(function () { if (S.ev === E) { evStop(); if (S.bfs) { S.bfs.cur = undefined; bfUpdate(); } } }, 1800);
  } else {
    E.miss++; evHL(rg, 'ev-no'); Qin.sfx('wood');
    evBar('<b>還不是這句。</b>' + hint + '。', E.miss >= 2 ? '<button class="evh">給我提示</button>' : '');
  }
}
function evHint() {
  var E = S.ev; if (!E) return; var t = evTarget(E.row); if (!t) return;
  jumpPara(+t.p.dataset.i); evHL(textRange(t.p, t.s0, t.s1), 'ev-hint');
  evBar('提示：依據在第 ' + t.p.dataset.i + ' 段，已用底色標出。點一下那句話完成。');
}

/* ================= 閱讀版面：原文／戰況畫面／閱讀檢測，三項自由選搭＋一鍵版面 ================= */
var LAYOUTS = [['專心閱讀', { txt: true, bf: false, quiz: false }], ['圖文對照', { txt: true, bf: true, quiz: false }], ['邊讀邊答', { txt: true, bf: false, quiz: true }], ['全部顯示', { txt: true, bf: true, quiz: true }], ['只看戰況', { txt: false, bf: true, quiz: false }]];
function viewState() {
  var V = PREF.view, v = { txt: !!V.txt, bf: !!(V.bf && S.bfs), quiz: !!V.quiz && !(S.chap && S.chap.preview) };
  if (!v.txt && !v.bf && !v.quiz) v.txt = true;
  return v;
}
function topH() { var t = $('.top'); return t ? t.offsetHeight : 0; }
function applyView() {
  var cols = $('.cols'); if (!cols) return;
  document.documentElement.style.setProperty('--topH', topH() + 'px');
  var v = viewState(), tab = v.txt && v.quiz;
  ['txt', 'bf', 'quiz'].forEach(function (k) { cols.classList.toggle('no-' + k, !v[k]); });
  cols.classList.toggle('hasbf', v.bf);
  $$('.vgrp [data-v]').forEach(function (b) { b.classList.toggle('on', !!v[b.dataset.v]); b.classList.toggle('hidden', !!((b.dataset.v === 'bf' && !S.bfs) || (b.dataset.v === 'quiz' && S.chap && S.chap.preview))); });
  var mt = $('.mtabs'); if (mt) mt.style.display = tab ? '' : 'none';
  if (!tab) S.mobTab = v.quiz ? 'quiz' : 'txt';
  $$('.mtabs .chip').forEach(function (x) { x.classList.toggle('on', x.dataset.p === S.mobTab); });
  var set = function (id, on) { var e = $('#' + id); if (e) e.classList.toggle('on', on); };
  set('txt', v.txt && (!tab || S.mobTab === 'txt')); set('quiz', v.quiz && (!tab || S.mobTab === 'quiz')); set('bf', v.bf && (!tab || S.mobTab === 'txt'));
  ['tgVert', 'btnPref'].forEach(function (id) { var e = $('#' + id); if (e) e.classList.toggle('hidden', !v.txt); });
  if (!v.txt && S.ev) evStop();
  if (S.bfs) {
    var man = v.bf && !v.txt;
    if (S.bfs.manual !== man) { S.bfs.manual = man; }
    S.bfs.cur = undefined; bfUpdate();
  }
  if (v.txt) { layoutBubbles($('#txt')); setTimeout(readTick, 80); }
}
function viewBind() {
  $$('.vgrp [data-v]').forEach(function (b) {
    b.onclick = function () {
      var k = b.dataset.v, V = PREF.view, v = viewState(), cnt = (v.txt ? 1 : 0) + (v.bf ? 1 : 0) + (v.quiz ? 1 : 0);
      if (v[k] && cnt <= 1) { toast('至少要留一項'); return; }
      V[k] = !v[k]; applyPref(); applyView(); Qin.sfx('wood');
    };
  });
  var lb = $('#btnLayout'); if (lb) lb.onclick = function (e) { e.stopPropagation(); togglePop('popLayout', drawLayout); };
}
function drawLayout(el) {
  el.innerHTML = '<h4>一鍵版面</h4><div class="lays">' + LAYOUTS.filter(function (L) { return S.bfs || !L[1].bf; }).map(function (L, i) {
    var v = viewState(), cur = v.txt === L[1].txt && v.bf === L[1].bf && v.quiz === L[1].quiz;
    return '<button class="chip' + (cur ? ' on' : '') + '" data-lay="' + i + '">' + L[0] + '</button>';
  }).join('') + '</div><p class="note" style="margin:8px 0 0">也可以用上方「原文／戰況畫面／閱讀檢測」自由開關；設定記在這台裝置。</p>';
  $$('[data-lay]', el).forEach(function (b) {
    b.onclick = function () { var L = LAYOUTS.filter(function (x) { return S.bfs || !x[1].bf; })[+b.dataset.lay]; PREF.view = Object.assign({}, L[1]); applyPref(); applyView(); drawLayout(el); Qin.sfx('wood'); };
  });
}


/* === js_codex === */
/* 圖鑑（人物依讀到的段落解鎖、戰役依讀到的幕解鎖）與戰報卡（下載 PNG）。本檔是純 JavaScript，由 Index.html 的 include() 併入同一個 <script>。 */
function openCodex() {
  flushDraft(); loading('翻開圖鑑');
  (S.guest ? call('apiGuestCodex') : call('apiCodex', S.token)).then(function (d) {
    if (S.guest) d.chapters.forEach(function (c) {
      try { var g = JSON.parse(store('sg_game_guest_' + c.ch) || 'null'); if (g) d.prog[c.ch] = { mx: g.mx || 0, ev: g.ev || [], pd: g.pd || {}, done: false }; } catch (e) { }
    });
    S.codex = d; S.artCache = d.art; S.cxTab = S.cxTab || 'people'; renderCodex();
  }).catch(fail);
}
function cxReadTo(ch) { var p = (S.codex.prog || {})[ch]; return p ? (p.done ? 9999 : p.mx || 0) : 0; }
function cxLaterRead(ch) { var P = S.codex.prog || {}; return Object.keys(P).some(function (k) { return +k > ch && (P[k].mx > 0 || P[k].done); }); }
function cxPersonOpen(p) { return (S.codex && S.codex.allUnlocked) || cxReadTo(p.first) >= p.para || cxLaterRead(p.first); }
function cxBattleOpen(b) { return (S.codex && S.codex.allUnlocked) || cxReadTo(b.ch) >= b.para || cxLaterRead(b.ch); }
function cxEv(b) { var p = (S.codex.prog || {})[b.ch]; return !!(p && (p.ev || []).indexOf(b.k) >= 0); }
function renderCodex() {
  var d = S.codex, t = S.cxTab;
  var np = d.people.filter(cxPersonOpen).length, nb = d.battles.filter(cxBattleOpen).length;
  var trs = (d.lore && d.lore.treasures) || [], qts = (d.lore && d.lore.quotes) || [];
  var ntr = trs.filter(function (x) { return treasureUnlocked(x, d); }).length;
  var nqt = qts.filter(function (x) { return quoteUnlocked(x, d); }).length;
  view('<div class="homehead"><div><h2>典藏圖鑑</h2><p>' + (d.allUnlocked ? ((S.teacher ? '教師模式' : '全解鎖典藏帳號') + '：已解鎖全書人物小傳、百寶匣、詩箋與戰役圖鑑。') : '隨著閱讀推進，逐步解鎖人物小傳、百寶匣、詩箋與戰役，不劇透後續情節。') + '</p></div>' +
    '<div class="stat"><div><b>' + np + '／' + d.people.length + '</b>人物</div><div><b>' + ntr + '／' + trs.length + '</b>百寶匣</div><div><b>' + nqt + '／' + qts.length + '</b>詩箋</div><div><b>' + nb + '／' + d.battles.length + '</b>戰役</div></div></div>' +
    '<div class="rtools" style="margin-bottom:16px">' +
    [['people', '人物小傳'], ['treasure', '百寶匣'], ['quote', '詩箋'], ['battle', '戰役'], ['card', '戰報卡'], ['advisor', '軍師評語']].map(function (x) {
      return '<button class="chip' + (t === x[0] ? ' on' : '') + '" data-cx="' + x[0] + '">' + x[1] + '</button>';
    }).join('') +
    '<button class="chip" id="cxBack">回目錄</button></div><div id="cxBody"></div>');
  $$('[data-cx]').forEach(function (b) { b.onclick = function () { S.cxTab = b.dataset.cx; Qin.sfx('wood'); renderCodex(); }; });
  $('#cxBack').onclick = goHome;
  var body = $('#cxBody'), chName3 = function (ch) { var c = d.chapters.filter(function (x) { return x.ch === ch; })[0]; return c ? c.num : '第' + cnum(ch) + '回'; };
  if (t === 'treasure') return renderTreasuresTab(body, d, chName3);
  if (t === 'quote') return renderQuotesTab(body, d, chName3);
  if (t === 'advisor') return renderAdvisorTab(body, d);
  if (t === 'people') {
    var bmap = loreBioMap(d);
    if (S.cxBioOnly === undefined) S.cxBioOnly = d.people.length > 60;
    var q = (S.cxQuery || '').trim(), cgSel = S.cxCamp || '全部';
    var campSet = {};
    d.people.forEach(function (p) { var g = typeof campGroup === 'function' ? campGroup(p.camp).name : (p.camp || '其他'); campSet[g] = 1; });
    var campList = ['全部'].concat(Object.keys(campSet));
    var list = d.people.map(function (p, i) { return { p: p, i: i, bio: !!bmap[p.name] }; }).filter(function (x) {
      if (q) return x.p.name.indexOf(q) >= 0 || (x.p.camp || '').indexOf(q) >= 0;
      if (S.cxBioOnly && !x.bio) return false;
      if (cgSel !== '全部') {
        var gn = typeof campGroup === 'function' ? campGroup(x.p.camp).name : (x.p.camp || '其他');
        if (gn !== cgSel) return false;
      }
      return true;
    });
    var shown = list.slice(0, 120);
    body.innerHTML = '<div class="atbar" style="margin-bottom:8px">' +
      '<button type="button" class="chip' + (S.cxBioOnly && !q ? ' on' : '') + '" id="cxTogBio">精選人物小傳（' + Object.keys(bmap).length + '）</button>' +
      '<button type="button" class="chip' + (!S.cxBioOnly && !q ? ' on' : '') + '" id="cxTogAll">全部人物（' + d.people.length + '）</button>' +
      '<input type="text" id="cxSearch" value="' + esc(q) + '" placeholder="搜尋人物姓名或勢力…">' +
      '<span class="note" style="margin:0 0 0 auto">顯示 ' + shown.length + '／' + list.length + ' 人</span></div>' +
      '<div class="at-chips" style="margin-bottom:8px">' + campList.map(function (c) {
        return '<button type="button" class="chip' + (cgSel === c ? ' on' : '') + '" data-cxc="' + esc(c) + '">' + esc(c) + '</button>';
      }).join('') + '</div>' +
      '<p class="ai-note" style="margin:0 0 12px">※ 人物頭像皆由 AI 依小說形象繪製示意，僅供教學欣賞，並非歷史真實樣貌。</p>' +
      '<div class="cx-grid">' + shown.map(function (x) {
        var p = x.p, open = cxPersonOpen(p), b = bmap[p.name];
        var av = (open && b && b.avatar) ? '<img class="cx-av" src="' + esc(b.avatar) + '" alt="' + esc(p.name) + '">' : '<canvas width="16" height="16"></canvas>';
        return '<button class="cx-card' + (open ? '' : ' lock') + (x.bio ? ' has-bio' : '') + '" data-p="' + x.i + '">' + av +
          '<b>' + (open ? esc(p.name) : '？？？') + (open && x.bio ? ' <small style="color:var(--red)">傳</small>' : '') + '</b>' +
          '<small>' + (open ? esc((b && b.style ? b.style.split('・')[0] : '') || p.camp || '') : chName3(p.first) + '第 ' + p.para + ' 段登場') + '</small></button>';
      }).join('') + '</div>' + (list.length > 120 ? '<p class="note" style="margin-top:10px">僅顯示前 120 位人物，請用上方搜尋框或勢力篩選查找更多角色。</p>' : '');
    $('#cxTogBio').onclick = function () { Qin.sfx('wood'); S.cxBioOnly = true; S.cxQuery = ''; renderCodex(); };
    $('#cxTogAll').onclick = function () { Qin.sfx('wood'); S.cxBioOnly = false; S.cxQuery = ''; renderCodex(); };
    $('#cxSearch').oninput = function () { S.cxQuery = this.value; clearTimeout(S._cxT); S._cxT = setTimeout(renderCodex, 220); };
    $$('[data-cxc]', body).forEach(function (b) { b.onclick = function () { Qin.sfx('wood'); S.cxCamp = b.dataset.cxc; renderCodex(); }; });
    $$('.cx-card', body).forEach(function (el) {
      var p = d.people[+el.dataset.p], cv = $('canvas', el);
      if (cv) PX.drawPortrait(cv, specFor(p.name, { name: p.camp, units: [p.name] }, false, d.art));
      el.onclick = function () {
        if (el.classList.contains('lock')) { toast('讀到' + chName3(p.first) + '第 ' + p.para + ' 段就會解鎖'); return; }
        openBioModal(p, d, chName3);
      };
    });
  } else {
    var cxArc = S.cxArc || 'all', hasArc = {};
    d.chapters.forEach(function (c) { hasArc[arcOf(c.ch).id] = true; });
    if (cxArc !== 'all' && !hasArc[cxArc]) cxArc = 'all';
    var arcChips = '<div class="arc-tabs" style="margin-bottom:14px"><button type="button" class="chip' + (cxArc === 'all' ? ' on' : '') + '" data-cxa="all">全部回目</button>' +
      SANGUO_ARCS.filter(function (a) { return hasArc[a.id]; }).map(function (a) {
        return '<button type="button" class="chip' + (cxArc === a.id ? ' on' : '') + '" data-cxa="' + a.id + '">' + esc(a.n + '・' + a.title) + '</button>';
      }).join('') + '</div>';
    var arcChs = d.chapters.filter(function (c) { return cxArc === 'all' || arcOf(c.ch).id === cxArc; });
    if (t === 'battle') {
      body.innerHTML = arcChips + arcChs.map(function (c) {
        var bs = d.battles.filter(function (b) { return b.ch === c.ch; }); if (!bs.length) return '';
        return '<h4 class="sec">' + esc(c.num) + '　' + esc(c.title) + '</h4><div class="cx-bgrid">' + bs.map(function (b) {
          var open = cxBattleOpen(b), i = d.battles.indexOf(b);
          return '<button class="cx-bt' + (open ? '' : ' lock') + (cxEv(b) ? ' ev' : '') + '" data-b="' + i + '"><canvas></canvas><span><b>' + (open ? esc(b.title) : '？？？') + '</b><small>' +
            (open ? esc((b.a.name || b.a.units[0] || '') + ' ' + (b.a.state || '') + '｜' + (b.b.name || b.b.units[0] || '') + ' ' + (b.b.state || '')) : '讀到第 ' + b.para + ' 段解鎖') + '</small></span></button>';
        }).join('') + '</div>';
      }).join('');
      $$('.cx-bt', body).forEach(function (el) {
        var b = d.battles[+el.dataset.b], open = !el.classList.contains('lock');
        var sa = Object.assign({ _pal: sidePal(b.a, d.art) }, b.a), sb = Object.assign({ _pal: sidePal(b.b, d.art) }, b.b);
        PX.drawScene($('canvas', el), b.bg || BF_DEFAULT_BG[b.scene] || '黃昏', sa, sb, b.para + 1, 0, b.scene === '軍陣');
        el.onclick = function () {
          if (!open) { toast('讀到' + chName3(b.ch) + '第 ' + b.para + ' 段就會解鎖'); return; }
          modal('<h3>' + esc(b.title) + '</h3><p class="note">' + esc(chName3(b.ch)) + '・第 ' + b.para + ' 段・' + esc(b.scene) + (cxEv(b) ? '・✓ 已找到依據' : '') + '</p><p>' + esc(b.note) + '</p>' +
            '<p class="note">戰況為依文意示意，兵力數字只在原文有寫時標出。</p><div class="mbtns"><button class="btn ghost" id="cxGo">回原文看這段</button><button class="btn" onclick="closeModal()">關閉</button></div>');
          $('#cxGo').onclick = function () { closeModal(); if (!S.guest) S.pendingJump = b.para; if (S.guest) { openChapter(b.ch); setTimeout(function () { jumpPara(b.para); }, 1600); } else openChapter(b.ch); };
        };
      });
    } else {
      body.innerHTML = '<p class="note">戰報卡列出你已讀到的戰役與雙方形勢，可下載成圖片分享。</p>' + arcChips + '<div class="cx-cards">' + arcChs.map(function (c) {
        var bs = d.battles.filter(function (b) { return b.ch === c.ch; }), op = bs.filter(cxBattleOpen).length;
        return '<div class="scrollpanel cx-cc"><b>' + esc(c.num) + '</b><span>' + esc(c.title) + '</span><small>已讀戰役 ' + op + '／' + bs.length + '</small>' +
          '<button class="btn' + (op ? '' : ' ghost') + '" data-rc="' + c.ch + '"' + (op ? '' : ' disabled') + '>下載戰報卡</button></div>';
      }).join('') + '</div>';
      $$('[data-rc]', body).forEach(function (b) {
        b.onclick = function () {
          var ch = +b.dataset.rc, c = d.chapters.filter(function (x) { return x.ch === ch; })[0], p = d.prog[ch] || {};
          reportCard(c.num, c.title, d.battles.filter(function (x) { return x.ch === ch && cxBattleOpen(x); }), p.ev || [], Object.keys(p.pd || {}).length, d.art);
        };
      });
    }
    $$('[data-cxa]', body).forEach(function (b) { b.onclick = function () { S.cxArc = b.dataset.cxa; Qin.sfx('wood'); renderCodex(); }; });
  }
}
/** 繪製並下載戰報卡（PNG） */
function reportCard(num, title, battles, ev, npd, art) {
  var W = 720, rowH = 46, H = 230 + Math.max(1, battles.length) * rowH + 70, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  var ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
  var bgc = document.createElement('canvas'), b0 = battles[0] || { scene: '軍陣', a: {}, b: {} };
  PX.drawScene(bgc, b0.bg || BF_DEFAULT_BG[b0.scene] || '黃昏', Object.assign({ _pal: sidePal(b0.a, art) }, b0.a), Object.assign({ _pal: sidePal(b0.b, art) }, b0.b), 3, 0, b0.scene === '軍陣');
  ctx.drawImage(bgc, 0, 0, 192, 52, 0, 0, W, 195);
  ctx.fillStyle = '#101850'; ctx.fillRect(0, 195, W, H - 195);
  ctx.strokeStyle = '#f4f4ff'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, W - 6, H - 6);
  var font = function (sz, b) { return (b ? '700 ' : '') + sz + 'px "Cubic 11","LXGW WenKai TC","Noto Serif TC",serif'; };
  ctx.fillStyle = 'rgba(16,24,80,.82)'; ctx.fillRect(24, 120, W - 48, 64); ctx.strokeStyle = '#f4f4ff'; ctx.lineWidth = 3; ctx.strokeRect(24, 120, W - 48, 64);
  ctx.fillStyle = '#ffe07a'; ctx.font = font(30, true); ctx.fillText(num + '　戰報', 42, 162);
  ctx.fillStyle = '#ffffff'; ctx.font = font(17); ctx.textAlign = 'right'; ctx.fillText(title, W - 42, 160); ctx.textAlign = 'left';
  var col = { '佔優': '#8bf5a2', '相持': '#ffe07a', '潰敗': '#ff9a8c' };
  battles.forEach(function (b, i) {
    var y = 222 + i * rowH;
    ctx.fillStyle = i % 2 ? '#141e70' : '#18237e'; ctx.fillRect(18, y - 4, W - 36, rowH - 4);
    ctx.fillStyle = ev.indexOf(b.k) >= 0 ? '#8bf5a2' : '#5a68b8'; ctx.font = font(18, true); ctx.fillText(ev.indexOf(b.k) >= 0 ? '✓' : '・', 30, y + 26);
    ctx.fillStyle = '#ffffff'; ctx.font = font(18, true); ctx.fillText(b.title, 56, y + 26);
    var sx = 300; [b.a, b.b].forEach(function (sd, j) {
      var nm = sd.name || (sd.units || [])[0] || '—';
      ctx.font = font(15); ctx.fillStyle = '#cdd8ff'; ctx.fillText(nm, sx, y + 25);
      var w = ctx.measureText(nm).width; ctx.fillStyle = col[sd.state] || '#cdd8ff'; ctx.fillText(sd.state || '', sx + w + 8, y + 25);
      sx += 200; if (!j) { ctx.fillStyle = '#7a88d0'; ctx.fillText('｜', sx - 26, y + 25); }
    });
  });
  if (!battles.length) { ctx.fillStyle = '#cdd8ff'; ctx.font = font(17); ctx.fillText('還沒有讀到本回的戰役。', 42, 252); }
  ctx.fillStyle = '#b8c8ff'; ctx.font = font(14);
  ctx.fillText('找到依據 ' + battles.filter(function (b) { return ev.indexOf(b.k) >= 0; }).length + '／' + battles.length + '　預測 ' + npd + ' 次　（戰況依文意示意，非實際兵力）', 30, H - 34);
  ctx.textAlign = 'right'; ctx.fillText((S.user ? S.user.name + '・' : '') + ($('#siteTitle') ? $('#siteTitle').textContent : ''), W - 30, H - 34);
  var a = document.createElement('a'); a.download = num + '戰報.png'; a.href = cv.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove();
  toast('已下載戰報卡');
}


/* === js_lore === */
/* 階段一：人物小傳、百寶匣、詩箋、軍師評語、說書人朗讀、一句評人物、教師課堂抽卡與評點管理。
   本檔是純 JavaScript，由 Index.html 的 include() 併入同一個 <script>。 */

var CAT_ICON = { '神兵': '⚔', '名駒': '🐎', '奇書': '📜', '重器': '🏺' };

function loreBioMap(d) {
  var m = {};
  ((d && d.lore && d.lore.bios) || []).forEach(function (b) { m[b.name] = b; });
  return m;
}
function cxMaxReach(d) {
  if (d && d.allUnlocked) return 120;
  var r = 1;
  Object.keys((d && d.prog) || {}).forEach(function (k) {
    var v = d.prog[k];
    if (v && (v.done || v.mx > 0)) r = Math.max(r, +k);
  });
  Object.keys((d && d.scores) || {}).forEach(function (k) {
    if (d.scores[k] && d.scores[k].submitted) r = Math.max(r, +k);
  });
  return r;
}
function treasureUnlocked(t, d) {
  if (d && d.allUnlocked) return true;
  var sc = (d && d.scores && d.scores[t.ch]) || null;
  var pr = (d && d.prog && d.prog[t.ch]) || null;
  if (t.cond === '全對') return !!(sc && sc.submitted && sc.qn > 0 && sc.best >= sc.qn);
  return !!( (sc && sc.submitted) || (pr && (pr.done || pr.mx > 0)) );
}
function quoteUnlocked(q, d) {
  if (d && d.allUnlocked) return true;
  return cxMaxReach(d) >= (q.ch || 1);
}

/* ================= 成長型人物小傳彈窗 ================= */
function openBioModal(p, d, chNameFn) {
  var reach = cxMaxReach(d), bio = loreBioMap(d)[p.name] || null;
  var deeds = (p.deeds || []).filter(function (x) { return x.ch <= reach; });
  var headImg = bio && bio.avatar
    ? '<img class="bio-av" src="' + esc(bio.avatar) + '" alt="' + esc(p.name) + '">'
    : '<canvas width="16" height="16"></canvas>';
  var stagesHTML = '';
  if (bio && bio.stages && bio.stages.length) {
    var openS = bio.stages.filter(function (s) { return s[0] <= reach; });
    var lockS = bio.stages.filter(function (s) { return s[0] > reach; });
    stagesHTML = '<h4 class="sec" style="margin-top:14px">人物生平歷程（至' + esc(chNameFn(reach)) + '）</h4><div class="bio-tl">' +
      (openS.length ? openS.map(function (s) {
        return '<div class="bio-st"><b>' + esc(chNameFn(s[0])) + '・' + esc(s[1]) + '</b><p>' + esc(s[2]) + '</p></div>';
      }).join('') : '<p class="note">繼續閱讀後續回目即可逐步解鎖他的關鍵事蹟。</p>') +
      (lockS.length ? '<div class="bio-lock">🔒 尚有 ' + lockS.length + ' 段後續生平未解鎖（下一段：讀到' + esc(chNameFn(lockS[0][0])) + '解鎖，避免劇透）</div>' : '') + '</div>';
  }
  var histHTML = bio && bio.history
    ? '<div class="bio-hist"><b>演義 vs. 正史《三國志》</b><p>' + esc(bio.history) + '</p></div>' : '';
  var quoteHTML = bio && bio.quote ? '<blockquote class="bio-q">「' + esc(bio.quote) + '」</blockquote>' : '';
  var roleHTML = bio && bio.role ? '<p class="bio-role">' + esc(bio.role) + '</p>' : '';
  var deedsHTML = deeds.length
    ? '<h4 class="sec" style="margin-top:12px">書中登場事蹟</h4><ul>' + deeds.map(function (x) { return '<li>' + esc(chNameFn(x.ch)) + '：' + esc(x.t) + '</li>'; }).join('') + '</ul>' : '';
  var cmtForm = (S.token && !S.guest)
    ? '<div class="cmt-form"><input type="text" id="bioCmtTxt" maxlength="60" placeholder="寫一句你對' + esc(p.name) + '的看法（60字內）…"><button type="button" class="btn ghost" id="bioCmtSend">送出評點</button></div>'
    : '<p class="note">登入後即可發表你對' + esc(p.name) + '的一句短評。</p>';

  modal('<div class="cx-pmodal">' + headImg + '<div><h3>' + esc(p.name) + (bio && bio.style ? ' <small class="bio-sty">' + esc(bio.style) + '</small>' : '') + '</h3>' +
    '<p class="note">' + esc(p.camp || '') + '・' + esc(chNameFn(p.first)) + '登場' + (bio && bio.avatar ? '・<span class="ai-tag">頭像為 AI 繪製示意，非歷史實貌</span>' : '') + '</p></div></div>' +
    quoteHTML + roleHTML + '<p>' + esc(p.intro) + '</p>' + stagesHTML + histHTML + deedsHTML +
    '<h4 class="sec" style="margin-top:14px">同學一句評</h4>' + cmtForm + '<div id="bioCmtList" class="cmt-list"><span class="note">載入評點中…</span></div>' +
    '<div class="mbtns"><button class="btn jade" id="btnBioCard">下載人物收藏卡（PNG）</button><button class="btn" onclick="closeModal()">關閉</button></div>');

  var cv = $('.cx-pmodal canvas');
  if (cv) PX.drawPortrait(cv, specFor(p.name, { name: p.camp, units: [p.name] }, false, d.art));
  $('#btnBioCard').onclick = function () { downloadBioCard(p, bio, reach, d.art, chNameFn); };
  var loadCmts = function () {
    call('apiComments', 0, p.name).then(function (list) {
      var box = $('#bioCmtList'); if (!box) return;
      box.innerHTML = list.length ? list.map(function (c) {
        return '<div class="cmt-it"><b>' + esc((c.cls ? c.cls + ' ' : '') + c.name) + '</b><span>' + esc(c.text) + '</span><small>' + esc(c.time.slice(5, 16)) + '</small></div>';
      }).join('') : '<p class="note">還沒有人評點過他，來搶頭香吧！</p>';
    }).catch(function () { var box = $('#bioCmtList'); if (box) box.innerHTML = ''; });
  };
  loadCmts();
  if ($('#bioCmtSend')) $('#bioCmtSend').onclick = function () {
    var btn = this, inp = $('#bioCmtTxt'), txt = (inp.value || '').trim();
    if (txt.length < 2) return toast('請寫下至少 2 個字');
    btn.disabled = true;
    call('apiAddComment', S.token, 0, p.name, txt).then(function () {
      inp.value = ''; btn.disabled = false; toast('已發布評點'); loadCmts();
    }).catch(function (e) { btn.disabled = false; fail(e); });
  };
}

/* ================= 下載人物收藏卡（PNG） ================= */
function downloadBioCard(p, bio, reach, art, chNameFn) {
  var W = 1080, H = 1440, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  var c = cv.getContext('2d');
  var title = "'LXGW WenKai TC','標楷體',serif", body = "'Noto Serif TC','PMingLiU',serif";
  var loadAv = bio && bio.avatar ? new Promise(function (res) {
    var im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = function () { res(im); }; im.onerror = function () { res(null); };
    im.src = bio.avatar;
  }) : Promise.resolve(null);
  Promise.all([document.fonts.load('48px "LXGW WenKai TC"'), document.fonts.load('32px "Noto Serif TC"'), loadAv]).catch(function () { return [null, null, null]; }).then(function (rs) {
    var avImg = rs && rs[2];
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f9f1de'); g.addColorStop(1, '#e6d3ab');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#4e3220'; c.fillRect(0, 0, W, 32); c.fillRect(0, H - 32, W, 32);
    c.strokeStyle = '#b08a4a'; c.lineWidth = 3; c.strokeRect(42, 66, W - 84, H - 132);
    // 頭像方框（優先使用實繪頭像，無圖時改畫 16×16 像素頭像）
    c.fillStyle = '#241811'; c.fillRect(88, 114, 200, 200);
    if (avImg) {
      c.drawImage(avImg, 90, 116, 196, 196);
    } else {
      var pv = document.createElement('canvas'); pv.width = 16; pv.height = 16;
      PX.drawPortrait(pv, specFor(p.name, { name: p.camp, units: [p.name] }, false, art));
      c.imageSmoothingEnabled = false; c.drawImage(pv, 96, 122, 184, 184); c.imageSmoothingEnabled = true;
    }
    c.strokeStyle = '#b08a4a'; c.lineWidth = 4; c.strokeRect(88, 114, 200, 200);
    // 姓名與稱謂
    c.fillStyle = '#2a2420'; c.font = '700 66px ' + title; c.fillText(p.name, 322, 195);
    c.fillStyle = '#7a5a3a'; c.font = '700 28px ' + title;
    c.fillText((bio && bio.style ? bio.style : (p.camp || '')) + '・' + chNameFn(p.first) + '登場', 324, 250);
    var cg = typeof campGroup === 'function' ? campGroup(p.camp) : { name: p.camp || '三國', color: '#a8322a' };
    c.fillStyle = cg.color; c.fillRect(324, 272, 180, 40);
    c.fillStyle = '#fff8ea'; c.font = '700 24px ' + title; c.fillText(cg.name, 344, 300);

    var y = 372;
    if (bio && bio.quote) {
      c.font = '34px ' + title;
      var ql = wrapLines(c, '「' + bio.quote + '」', W - 240);
      c.fillStyle = 'rgba(160,122,60,.14)'; c.fillRect(88, y - 10, W - 176, ql.length * 50 + 36);
      c.fillStyle = '#a8322a'; c.fillRect(88, y - 10, 8, ql.length * 50 + 36);
      c.fillStyle = '#4e3220'; ql.forEach(function (ln, k) { c.fillText(ln, 122, y + 36 + k * 50); });
      y += ql.length * 50 + 62;
    }
    c.fillStyle = '#a8322a'; c.font = '700 32px ' + title; c.fillText('人物小傳', 88, y); y += 46;
    c.fillStyle = '#2a2420'; c.font = '30px ' + body;
    var introTxt = (bio && bio.role ? bio.role + ' ' : '') + (p.intro || '');
    wrapLines(c, introTxt, W - 180).forEach(function (ln) { c.fillText(ln, 88, y); y += 44; });
    y += 16;
    if (bio && bio.stages) {
      var openS = bio.stages.filter(function (s) { return s[0] <= reach; }).slice(0, 3);
      if (openS.length) {
        c.fillStyle = '#3e6a5a'; c.font = '700 30px ' + title; c.fillText('關鍵事蹟', 88, y); y += 44;
        c.fillStyle = '#2a2420'; c.font = '27px ' + body;
        openS.forEach(function (s) {
          wrapLines(c, '◆ ' + chNameFn(s[0]) + '・' + s[1] + '：' + s[2], W - 180).forEach(function (ln) { if (y < H - 300) { c.fillText(ln, 88, y); y += 40; } });
          y += 8;
        });
      }
    }
    if (bio && bio.history && y < H - 240) {
      y += 10; c.fillStyle = '#7a5a3a'; c.font = '700 28px ' + title; c.fillText('演義 vs. 正史《三國志》', 88, y); y += 40;
      c.fillStyle = '#4b4036'; c.font = '25px ' + body;
      wrapLines(c, bio.history, W - 180).slice(0, 4).forEach(function (ln) { c.fillText(ln, 88, y); y += 36; });
    }
    c.fillStyle = '#8b7c6b'; c.font = '22px ' + title;
    c.fillText($('#siteTitle').textContent + '・人物典藏卡（頭像為 AI 繪製示意，非歷史實貌）', 88, H - 108);
    c.fillText((S.user ? ((S.user.school ? S.user.school + ' ' : '') + S.user.cls + ' ' + S.user.name) : '讀者典藏') + '・' + new Date().toLocaleDateString('zh-TW'), 88, H - 72);
    cv.toBlob(function (b) {
      var url = URL.createObjectURL(b), a = document.createElement('a');
      a.href = url; a.download = '三國人物卡_' + p.name + '.png'; a.target = '_self'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
      toast('已下載人物收藏卡');
    }, 'image/png');
  });
}

/* ================= 百寶匣（道具收集 + 3D 互動檢視） ================= */
var _mvLoadP = null, _mvBlob = null;
function ensureModelViewer() {
  if (window.customElements && window.customElements.get('model-viewer')) return Promise.resolve();
  if (_mvLoadP) return _mvLoadP;
  _mvLoadP = new Promise(function (resolve, reject) {
    var s = document.createElement('script');
    s.type = 'module';
    s.src = 'https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js';
    s.onload = function () {
      if (window.customElements && window.customElements.whenDefined) window.customElements.whenDefined('model-viewer').then(resolve, reject);
      else resolve();
    };
    s.onerror = function () { _mvLoadP = null; reject(new Error('3D 檢視元件載入失敗')); };
    document.head.appendChild(s);
  });
  return _mvLoadP;
}

function openTreasureModal(t, chNameFn, localSizeMb) {
  var own = (t.owners || '').split(/→|->/).map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return '<span class="chip">' + esc(x) + '</span>'; }).join(' → ');
  var has3d = !!t.glb;
  var headIcon = t.img ? '<img class="tr-big" src="' + esc(t.img) + '" alt="' + esc(t.name) + '">' : '<div class="tr-ic big">' + (CAT_ICON[t.cat] || '✦') + '</div>';
  modal('<div class="tr-head">' + headIcon +
    '<div><h3>' + esc(t.name) + '</h3><p class="note">' + esc(t.cat) +
    (t.ch ? '・' + esc(chNameFn(t.ch)) + '登場（條件：' + esc(t.cond) + '）' : (localSizeMb ? '・本機 .glb 測試（' + localSizeMb + ' MB）' : '')) +
    '</p></div></div>' +
    (has3d ? '<div class="mv-tabs"><button type="button" class="chip on" data-mvm="3d">✨ 3D 立體旋轉</button>' +
      (t.img ? '<button type="button" class="chip" data-mvm="2d">🖼 2D 原畫</button>' : '') +
      '<span class="note" style="margin:0 0 0 auto">拖曳旋轉 360°・滾輪或雙指縮放</span></div>' +
      '<div id="mvStage"></div>' : '') +
    (t.desc ? '<p style="line-height:1.9">' + esc(t.desc) + '</p>' : '') +
    (own ? '<h4 class="sec" style="margin-top:12px">歷代主人</h4><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' + own + '</div>' : '') +
    '<p class="ai-note" style="margin-top:10px">※ 器物原畫' + (has3d ? '與 3D 模型' : '') + '皆由 AI 依小說描寫生成示意，並非真實出土文物。</p>' +
    (!has3d ? '<p class="note" style="margin-top:4px">（目前為 2D 概念示意圖，後續可再擴充 3D 典藏檢視）</p>' : '') +
    '<div class="mbtns"><button class="btn" id="trCloseBtn">收進百寶匣</button></div>');
  $('#trCloseBtn').onclick = function () {
    if (_mvBlob) { try { URL.revokeObjectURL(_mvBlob); } catch (e) { } _mvBlob = null; }
    closeModal();
  };
  if (!has3d) return;
  var mode = '3d', rot = true, dark = false;
  var renderStage = function () {
    var host = $('#mvStage'); if (!host) return;
    if (mode === '2d') {
      host.innerHTML = t.img ? '<div style="text-align:center;padding:12px;background:#fff;border:1px solid var(--gold);border-radius:8px;margin-bottom:10px"><img src="' + esc(t.img) + '" style="max-height:280px;max-width:100%;object-fit:contain"></div>' : '';
      return;
    }
    host.innerHTML = '<div class="mv-wrap' + (dark ? ' dark' : '') + '" id="mvWrap"><div class="mv-note" id="mvMsg">載入 3D 典藏模型中…</div></div>' +
      '<div class="mv-bar"><button type="button" class="chip' + (rot ? ' on' : '') + '" id="mvRot">' + (rot ? '⏸ 暫停旋轉' : '⟳ 自動旋轉') + '</button>' +
      '<button type="button" class="chip" id="mvReset">⌖ 重設視角</button>' +
      '<button type="button" class="chip' + (dark ? ' on' : '') + '" id="mvLight">' + (dark ? '☀️ 羊皮展櫃' : '🌙 暗夜展廳') + '</button></div>';
    ensureModelViewer().then(function () {
      var wrap = $('#mvWrap'); if (!wrap) return;
      var mv = document.createElement('model-viewer');
      mv.setAttribute('src', t.glb);
      if (t.img) mv.setAttribute('poster', t.img);
      mv.setAttribute('alt', t.name + ' 3D 模型');
      mv.setAttribute('camera-controls', '');
      mv.setAttribute('environment-image', 'neutral');
      mv.setAttribute('shadow-intensity', '0.9');
      mv.setAttribute('exposure', '1.08');
      mv.setAttribute('rotation-per-second', '18deg');
      mv.setAttribute('touch-action', 'pan-y');
      if (rot) mv.setAttribute('auto-rotate', '');
      mv.addEventListener('load', function () { var m = $('#mvMsg'); if (m) m.remove(); });
      mv.addEventListener('error', function () { var m = $('#mvMsg'); if (m) m.textContent = '3D 模型載入失敗（請確認網址支援跨網域讀取或網路連線），可切換「2D 原畫」瀏覽。'; });
      wrap.appendChild(mv);
      $('#mvRot').onclick = function () {
        rot = !rot;
        if (rot) mv.setAttribute('auto-rotate', ''); else mv.removeAttribute('auto-rotate');
        this.classList.toggle('on', rot);
        this.textContent = rot ? '⏸ 暫停旋轉' : '⟳ 自動旋轉';
      };
      $('#mvReset').onclick = function () {
        mv.cameraOrbit = '0deg 75deg 105%';
        if (mv.jumpCameraToGoal) mv.jumpCameraToGoal();
      };
      $('#mvLight').onclick = function () {
        dark = !dark;
        wrap.classList.toggle('dark', dark);
        this.classList.toggle('on', dark);
        this.textContent = dark ? '☀️ 羊皮展櫃' : '🌙 暗夜展廳';
      };
    }).catch(function () {
      var m = $('#mvMsg');
      if (m) m.textContent = '無法載入 3D 元件，請檢查網路連線或改用「2D 原畫」。';
    });
  };
  $$('[data-mvm]').forEach(function (btn) {
    btn.onclick = function () {
      mode = btn.dataset.mvm;
      $$('[data-mvm]').forEach(function (x) { x.classList.toggle('on', x.dataset.mvm === mode); });
      renderStage();
    };
  });
  renderStage();
}

function renderTreasuresTab(body, d, chNameFn) {
  var list = (d.lore && d.lore.treasures) || [], cat = S.cxTrCat || '全部';
  var cats = ['全部', '神兵', '名駒', '奇書', '重器'];
  var gotN = list.filter(function (t) { return treasureUnlocked(t, d); }).length;
  var shown = list.filter(function (t) { return cat === '全部' || t.cat === cat; });
  body.innerHTML = '<div class="atbar" style="margin-bottom:12px">' +
    cats.map(function (c) { return '<button type="button" class="chip' + (cat === c ? ' on' : '') + '" data-tcat="' + c + '">' + (CAT_ICON[c] ? CAT_ICON[c] + ' ' : '') + c + '</button>'; }).join('') +
    (S.teacher ? '<label class="chip" style="cursor:pointer" title="老師可直接選取剛從 Tripo 下載的 .glb 測試 3D 效果">🧪 試看本機 .glb<input type="file" id="trTestGlb" accept=".glb,model/gltf-binary" hidden></label>' : '') +
    '<span class="note" style="margin:0 0 0 auto">已收集 <b>' + gotN + '／' + list.length + '</b> 件寶物</span></div>' +
    '<p class="ai-note" style="margin:0 0 12px">※ 百寶匣之器物插畫與 3D 模型皆為 AI 依小說情節生成示意，並非真實歷史文物。</p>' +
    '<div class="tr-grid">' + shown.map(function (t) {
      var open = treasureUnlocked(t, d);
      var icon = t.img ? '<img class="tr-img" src="' + esc(t.img) + '" alt="' + esc(t.name) + '">' : '<div class="tr-ic">' + (CAT_ICON[t.cat] || '✦') + '</div>';
      return '<button type="button" class="scrollpanel tr-card' + (open ? '' : ' lock') + '" data-tr="' + esc(t.id) + '">' +
        icon + '<div class="tr-cat">' + esc(t.cat) + (t.glb ? '・3D' : '') + '</div>' +
        '<b>' + (open ? esc(t.name) : '？？？') + '</b>' +
        '<small>' + (open ? esc(chNameFn(t.ch)) + '解鎖' : esc(chNameFn(t.ch)) + esc(t.cond) + '解鎖') + '</small></button>';
    }).join('') + '</div>';
  $$('[data-tcat]', body).forEach(function (b) { b.onclick = function () { Qin.sfx('wood'); S.cxTrCat = b.dataset.tcat; renderTreasuresTab(body, d, chNameFn); }; });
  if ($('#trTestGlb', body)) $('#trTestGlb', body).onchange = function () {
    var f = this.files && this.files[0]; if (!f) return;
    if (_mvBlob) { try { URL.revokeObjectURL(_mvBlob); } catch (e) { } }
    _mvBlob = URL.createObjectURL(f);
    var mb = (f.size / 1048576).toFixed(2);
    openTreasureModal({ id: 'local', name: f.name.replace(/\.glb$/i, ''), cat: '3D 預覽', ch: 0, cond: '', desc: Number(mb) > 2 ? '提示：此模型超過 2 MB，正式上傳 GitHub 前建議先經由 shrink_glb.py 壓縮貼圖以加快學生端載入速度。' : '模型大小適中，旋轉角度與質感確認無誤後即可壓縮收錄進百寶匣！', owners: '', img: '', glb: _mvBlob }, chNameFn, mb);
    this.value = '';
  };
  $$('[data-tr]', body).forEach(function (b) {
    b.onclick = function () {
      var t = list.filter(function (x) { return x.id === b.dataset.tr; })[0]; if (!t) return;
      if (!treasureUnlocked(t, d)) return toast(chNameFn(t.ch) + (t.cond === '全對' ? '測驗全對' : '完成閱讀或作答') + '即可收入百寶匣');
      openTreasureModal(t, chNameFn);
    };
  });
}

/* ================= 詩箋（成語・名句・詩詞收集） ================= */
function renderQuotesTab(body, d, chNameFn) {
  var list = (d.lore && d.lore.quotes) || [], k = S.cxQKind || '全部';
  var kinds = ['全部', '成語', '名句', '詩詞'];
  var gotN = list.filter(function (q) { return quoteUnlocked(q, d); }).length;
  var shown = list.filter(function (q) { return k === '全部' || q.kind === k; });
  body.innerHTML = '<div class="atbar" style="margin-bottom:12px">' +
    kinds.map(function (x) { return '<button type="button" class="chip' + (k === x ? ' on' : '') + '" data-qk="' + x + '">' + x + '</button>'; }).join('') +
    '<span class="note" style="margin:0 0 0 auto">已收錄 <b>' + gotN + '／' + list.length + '</b> 枚詩箋</span></div>' +
    '<div class="qt-grid">' + shown.map(function (q) {
      var open = quoteUnlocked(q, d);
      return '<div class="scrollpanel qt-card' + (open ? '' : ' lock') + '">' +
        '<div class="qt-top"><span class="tag ' + (q.kind === '詩詞' ? 't-c' : q.kind === '成語' ? 't-p' : 't-t') + '">' + esc(q.kind) + '</span><small>' + esc(chNameFn(q.ch)) + '</small></div>' +
        '<h4>' + (open ? esc(q.title) : '讀到' + esc(chNameFn(q.ch)) + '解鎖') + '</h4>' +
        (open ? '<blockquote>「' + esc(q.text) + '」</blockquote><p class="note">' + esc(q.note) + '</p>' +
          '<div class="qt-ft"><small>— ' + esc(q.who) + '</small><button type="button" class="chip" data-dlq="' + esc(q.id) + '">下載書籤卡</button></div>' : '') + '</div>';
    }).join('') + '</div>';
  $$('[data-qk]', body).forEach(function (b) { b.onclick = function () { Qin.sfx('wood'); S.cxQKind = b.dataset.qk; renderQuotesTab(body, d, chNameFn); }; });
  $$('[data-dlq]', body).forEach(function (b) {
    b.onclick = function () {
      var q = list.filter(function (x) { return x.id === b.dataset.dlq; })[0];
      if (q) downloadQuoteCard(q, chNameFn);
    };
  });
}

function downloadQuoteCard(q, chNameFn) {
  var W = 720, H = 1280, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  var c = cv.getContext('2d');
  var title = "'LXGW WenKai TC','標楷體',serif", body = "'Noto Serif TC','PMingLiU',serif";
  Promise.all([document.fonts.load('48px "LXGW WenKai TC"'), document.fonts.load('32px "Noto Serif TC"')]).catch(function () { }).then(function () {
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#faf3e3'); g.addColorStop(1, '#e6d3ad');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#4e3220'; c.fillRect(0, 0, W, 28); c.fillRect(0, H - 28, W, 28);
    c.strokeStyle = '#b08a4a'; c.lineWidth = 3; c.strokeRect(36, 60, W - 72, H - 120);
    c.fillStyle = '#a8322a'; c.fillRect(72, 102, 110, 44);
    c.fillStyle = '#fff8ea'; c.font = '700 26px ' + title; c.textAlign = 'center'; c.fillText(q.kind, 127, 134);
    c.textAlign = 'left'; c.fillStyle = '#7a5a3a'; c.font = '26px ' + title; c.fillText(chNameFn(q.ch) + '・' + q.who, 200, 134);
    c.fillStyle = '#2a2420'; c.font = '700 50px ' + title;
    var y = 240;
    wrapLines(c, q.title, W - 150).forEach(function (ln) { c.fillText(ln, 72, y); y += 64; });
    y += 20;
    c.font = '38px ' + title;
    var ql = wrapLines(c, '「' + q.text + '」', W - 180);
    c.fillStyle = 'rgba(168,50,42,.08)'; c.fillRect(72, y - 16, W - 144, ql.length * 56 + 44);
    c.fillStyle = '#a8322a'; c.fillRect(72, y - 16, 8, ql.length * 56 + 44);
    c.fillStyle = '#2a2420'; ql.forEach(function (ln, k) { c.fillText(ln, 104, y + 36 + k * 56); });
    y += ql.length * 56 + 78;
    c.fillStyle = '#3e6a5a'; c.font = '700 30px ' + title; c.fillText('典故與賞析', 72, y); y += 48;
    c.fillStyle = '#3b322b'; c.font = '29px ' + body;
    wrapLines(c, q.note, W - 144).forEach(function (ln) { c.fillText(ln, 72, y); y += 44; });
    c.fillStyle = '#8b7c6b'; c.font = '24px ' + title;
    c.fillText($('#siteTitle').textContent + '・古風詩箋', 72, H - 102);
    c.fillText((S.user ? ((S.user.school ? S.user.school + ' ' : '') + S.user.cls + ' ' + S.user.name) : '讀者書籤') + '・' + new Date().toLocaleDateString('zh-TW'), 72, H - 66);
    cv.toBlob(function (b) {
      var url = URL.createObjectURL(b), a = document.createElement('a');
      a.href = url; a.download = '三國詩箋_' + q.title + '.png'; a.target = '_self'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
      toast('已下載詩箋書籤卡');
    }, 'image/png');
  });
}

/* ================= 軍師性格評語 ================= */
function renderAdvisorTab(body, d) {
  var scs = d.scores || {}, pr = d.prog || {};
  var done = 0, perfect = 0, bestSum = 0, qSum = 0, evN = 0, pdN = 0;
  Object.keys(scs).forEach(function (k) {
    var v = scs[k]; if (!v || !v.submitted) return;
    done++; bestSum += v.best || 0; qSum += v.qn || 0;
    if (v.qn && v.best >= v.qn) perfect++;
  });
  Object.keys(pr).forEach(function (k) {
    var v = pr[k]; if (!v) return;
    evN += (v.ev || []).length; pdN += Object.keys(v.pd || {}).length;
  });
  var rate = qSum ? Math.round(bestSum / qSum * 100) : 0;
  var arch = done === 0
    ? { who: '初出茅廬・新晉書生', tag: '剛啟程', desc: '你尚未完成任一回閱讀檢測。快去選一回展卷作答，軍師會依你的答題準度、戰況預測與考據習慣，評定你的三國代表性格！' }
    : (rate >= 92 && evN >= 3)
      ? { who: '諸葛亮・運籌帷幄', tag: '考據精密型', desc: '你不但答題極為精準，還勤於在原文裡找依據印證戰況，處事慎密如孔明出師，滴水不漏。' }
      : (rate >= 90)
        ? { who: '周瑜・風雅奇謀', tag: '精準領悟型', desc: '你的閱讀理解敏銳而俐落，一讀即通，如同美周郎運籌赤壁，從容破局。' }
        : (pdN >= 5)
          ? { who: '郭嘉・洞悉局勢', tag: '大膽預測型', desc: '你最喜歡在戰況轉折前先下注推演局勢，直覺敏銳、敢於判斷，頗有鬼才軍師之風。' }
          : (done >= 10)
            ? { who: '趙雲・常勝健將', tag: '持之以恆型', desc: '你步步為營、連過多關毫不懈怠，宛如常山趙子龍一身是膽，讀得越久越見真章。' }
            : (rate >= 75)
              ? { who: '荀彧・王佐之才', tag: '穩健踏實型', desc: '你的表現沉穩扎實、基礎良好，只要再多對照錯題與原文段落，很快就能百步穿楊。' }
              : { who: '呂蒙・刮目相待', tag: '潛力成長型', desc: '英雄不怕起步晚，最怕不讀書！多善用註釋、人物小卡與錯題本，三日後必令人刮目相待。' };
  body.innerHTML = '<div class="scrollpanel adv-card"><div class="adv-hd"><canvas width="16" height="16"></canvas><div><span class="tag t-c">' + esc(arch.tag) + '</span><h3>' + esc(arch.who) + '</h3></div></div>' +
    '<p style="font-size:17px;line-height:1.9">' + esc(arch.desc) + '</p>' +
    '<div class="kpis" style="margin:14px 0 6px"><div class="kpi"><span>完成回數</span><b>' + done + '</b></div><div class="kpi"><span>全對回數</span><b>' + perfect + '</b></div>' +
    '<div class="kpi"><span>平均答對率</span><b>' + (qSum ? rate + '%' : '—') + '</b></div><div class="kpi"><span>找依據／預測</span><b>' + evN + '／' + pdN + '</b></div></div>' +
    '<p class="note">隨著你完成更多回目、戰況預測與找依據，軍師評語也會跟著進化。</p></div>';
  var heroName = arch.who.split('・')[0];
  PX.drawPortrait($('.adv-hd canvas', body), specFor(heroName, { name: heroName, units: [heroName] }, false, d.art));
}

/* ================= 說書人語音朗讀（瀏覽器原生 TTS） ================= */
var TTS = (function () {
  var active = false, rate = 1, queue = [], idx = 0;
  function pickVoice() {
    if (!window.speechSynthesis) return null;
    var vs = speechSynthesis.getVoices() || [];
    return vs.filter(function (v) { return /zh[-_]TW/i.test(v.lang); })[0] ||
      vs.filter(function (v) { return /^zh/i.test(v.lang); })[0] || null;
  }
  function clearMark() { $$('#txt p.tts-now').forEach(function (p) { p.classList.remove('tts-now'); }); }
  function updBtn() {
    var b = $('#btnTTS'); if (!b) return;
    b.classList.toggle('on', active);
    b.textContent = active ? '⏹ 停止朗讀' : '🔊 朗讀';
  }
  function speakCur() {
    if (!active || idx >= queue.length) { stop(); return; }
    clearMark();
    var p = queue[idx];
    p.classList.add('tts-now');
    try { p.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { }
    var u = new SpeechSynthesisUtterance((p.textContent || '').replace(/\s+/g, ' ').trim());
    var v = pickVoice(); if (v) u.voice = v;
    u.lang = (v && v.lang) || 'zh-TW'; u.rate = rate;
    u.onend = function () { if (!active) return; idx++; speakCur(); };
    u.onerror = function () { stop(); };
    speechSynthesis.speak(u);
  }
  function start() {
    if (!window.speechSynthesis) return toast('此瀏覽器不支援語音朗讀');
    var tx = $('#txt'); if (!tx) return;
    var ps = $$('p[data-i]', tx); if (!ps.length) return;
    var cur = typeof visiblePara === 'function' ? visiblePara() : ps[0];
    var startI = cur ? ps.indexOf(cur) : 0; if (startI < 0) startI = 0;
    speechSynthesis.cancel();
    queue = ps.slice(startI); idx = 0; active = true; updBtn();
    toast('說書人開始朗讀（從第 ' + queue[0].dataset.i + ' 段）');
    speakCur();
  }
  function stop() {
    active = false; queue = []; idx = 0;
    if (window.speechSynthesis) try { speechSynthesis.cancel(); } catch (e) { }
    clearMark(); updBtn();
  }
  return {
    toggle: function () { if (active) stop(); else start(); },
    stop: stop,
    isOn: function () { return active; }
  };
})();

/* ================= 本回一句評人物（交卷結果頁內嵌牆） ================= */
function renderChComments(host, ch, people) {
  if (!host) return;
  var opts = (people || []).slice(0, 40).map(function (p) { return '<option value="' + esc(p.name) + '">'; }).join('');
  var form = (S.token && !S.guest)
    ? '<div class="cmt-form"><input type="text" id="chCmtWho" list="chCmtList" placeholder="評點哪位人物" style="max-width:140px"><datalist id="chCmtList">' + opts + '</datalist>' +
      '<input type="text" id="chCmtTxt" maxlength="60" placeholder="寫一句你的觀點或吐槽（60字內）…"><button type="button" class="btn ghost" id="chCmtSend">送出</button></div>'
    : '<p class="note">登入後可留下你對本回人物的一句觀點。</p>';
  host.innerHTML = '<div class="cmt-box"><h4>本回一句評人物</h4>' + form + '<div id="chCmtFeed" class="cmt-list"><span class="note">載入同學觀點中…</span></div></div>';
  var load = function () {
    call('apiComments', ch, '').then(function (list) {
      var fd = $('#chCmtFeed', host); if (!fd) return;
      fd.innerHTML = list.length ? list.map(function (c) {
        return '<div class="cmt-it"><span class="tag t-p">' + esc(c.person) + '</span> <b>' + esc((c.cls ? c.cls + ' ' : '') + c.name) + '</b><span>' + esc(c.text) + '</span></div>';
      }).join('') : '<p class="note">本回還沒有人留言，當第一個發表看法的人吧！</p>';
    }).catch(function () { });
  };
  load();
  var send = $('#chCmtSend', host);
  if (send) send.onclick = function () {
    var who = ($('#chCmtWho', host).value || '').trim(), txt = ($('#chCmtTxt', host).value || '').trim();
    if (!who) return toast('請填寫要評點的人物');
    if (txt.length < 2) return toast('請寫下至少 2 個字');
    send.disabled = true;
    call('apiAddComment', S.token, ch, who, txt).then(function () {
      $('#chCmtTxt', host).value = ''; send.disabled = false; toast('已發表評點'); load();
    }).catch(function (e) { send.disabled = false; fail(e); });
  };
}

/* ================= 教師後台：課堂快問快答抽卡 ================= */
function drawFlashcards() {
  if (!S.tCards) {
    view(tTabs() + '<div class="loading">準備課堂抽卡題組</div>'); bindTTabs();
    return call('apiTeacherCards', S.teacher).then(function (r) { S.tCards = r; S.fcMode = S.fcMode || 'all'; S.fcCur = null; drawFlashcards(); }).catch(fail);
  }
  var C = S.tCards, mode = S.fcMode || 'all';
  var buildDeck = function () {
    var deck = [];
    if (mode === 'all' || mode === 'quote') (C.bios || []).forEach(function (b) {
      if (b.quote) deck.push({ kind: '名言猜人物', prompt: '「' + b.quote + '」', hint: '這句名言最常與哪位三國人物相連？', ans: b.name + (b.style ? '（' + b.style + '）' : ''), exp: b.role + (b.history ? '\n【正史對照】' + b.history : ''), img: b.avatar || '' });
    });
    if (mode === 'all' || mode === 'treasure') (C.treasures || []).forEach(function (t) {
      deck.push({ kind: '寶物猜主人與典故', prompt: (CAT_ICON[t.cat] || '✦') + ' ' + t.name, hint: '類別：' + t.cat + '・第 ' + t.ch + ' 回登場。請說出它的主人與故事！', ans: '歷代主人：' + t.owners, exp: t.desc, img: t.img || '' });
    });
    if (mode === 'all' || mode === 'idiom') (C.quotes || []).forEach(function (q) {
      deck.push({ kind: '成語／詩句猜出處', prompt: q.title, hint: q.kind + '：請說出相關人物、典故或原文脈絡！', ans: '第 ' + q.ch + ' 回・' + q.who, exp: '「' + q.text + '」\n' + q.note, img: '' });
    });
    return deck;
  };
  var deck = buildDeck();
  if (!S.fcCur && deck.length) S.fcCur = deck[Math.floor(Math.random() * deck.length)];
  var cur = S.fcCur, show = !!S.fcShow;
  view(tTabs() + '<div class="homehead"><div><h2>課堂抽卡（投影互動用）</h2><p>上課暖身或復習時投影此頁，先請全班搶答，再按「揭曉答案」。</p></div></div>' +
    '<div class="tctrl">' + [['all', '全部混抽'], ['quote', '名言猜人物'], ['treasure', '寶物猜典故'], ['idiom', '成語詩詞']].map(function (x) {
      return '<button type="button" class="chip' + (mode === x[0] ? ' on' : '') + '" data-fcm="' + x[0] + '">' + x[1] + '</button>';
    }).join('') + '<span class="note" style="margin-left:auto">題庫共 ' + deck.length + ' 張卡</span></div>' +
    (cur ? '<div class="scrollpanel fc-stage"><div class="fc-tag">' + esc(cur.kind) + '</div><div class="fc-prompt">' + esc(cur.prompt) + '</div><p class="fc-hint">' + esc(cur.hint) + '</p>' +
      (show ? '<div class="fc-ans">' + (cur.img ? '<div class="fc-ans-hd"><img class="fc-ans-img" src="' + esc(cur.img) + '" alt=""><div><b>' + esc(cur.ans) + '</b><div class="ai-note" style="margin:2px 0 0">※ 圖片為 AI 繪製示意，非歷史實貌</div></div></div>' : '<b>' + esc(cur.ans) + '</b>') + '<p>' + esc(cur.exp).replace(/\n/g, '<br>') + '</p></div>' : '') +
      '<div class="mbtns" style="justify-content:center;margin-top:24px">' +
      '<button type="button" class="btn' + (show ? ' ghost' : '') + '" id="fcReveal">' + (show ? '隱藏答案' : '揭曉答案') + '</button>' +
      '<button type="button" class="btn jade" id="fcNext">🎲 抽下一張</button></div></div>' : '<p class="note">尚無卡片。</p>'));
  bindTTabs();
  $$('[data-fcm]').forEach(function (b) { b.onclick = function () { Qin.sfx('wood'); S.fcMode = b.dataset.fcm; S.fcCur = null; S.fcShow = false; drawFlashcards(); }; });
  if ($('#fcReveal')) $('#fcReveal').onclick = function () { Qin.sfx('bell'); S.fcShow = !S.fcShow; drawFlashcards(); };
  if ($('#fcNext')) $('#fcNext').onclick = function () {
    Qin.sfx('wood'); S.fcShow = false;
    var nxt = deck[Math.floor(Math.random() * deck.length)];
    if (deck.length > 1 && nxt && cur && nxt.prompt === cur.prompt) nxt = deck[(deck.indexOf(nxt) + 1) % deck.length];
    S.fcCur = nxt; drawFlashcards();
  };
}

/* ================= 教師後台：學生人物評點審核 ================= */
function drawCommentsMod() {
  if (!S.tCmts) {
    view(tTabs() + '<div class="loading">載入學生評點</div>'); bindTTabs();
    return call('apiTeacherComments', S.teacher).then(function (r) { S.tCmts = r; drawCommentsMod(); }).catch(fail);
  }
  var list = S.tCmts || [];
  view(tTabs() + '<div class="homehead"><div><h2>學生人物評點管理</h2><p>檢視學生對人物發表的一句短評，可隱藏不當發言或直接刪除。</p></div>' +
    '<div><button class="btn ghost" id="cmRefresh">重新整理</button></div></div>' +
    '<div class="tlist">' + (list.length ? list.map(function (c) {
      var hid = c.status === '隱藏';
      return '<div class="scrollpanel titem" style="' + (hid ? 'opacity:.55' : '') + '"><div>' +
        '<span class="tag t-p">' + esc(c.person) + '</span> ' + (c.ch ? '<span class="note">第' + cnum(c.ch) + '回・</span>' : '') +
        '<b>' + esc((c.school ? c.school + ' ' : '') + (c.cls ? c.cls + ' ' : '') + c.name) + '</b>' +
        (hid ? ' <small style="color:var(--red)">（已隱藏）</small>' : '') +
        '<div style="margin-top:6px;line-height:1.7">' + esc(c.text) + '</div>' +
        '<div class="meta">帳號 ' + esc(c.account) + '・' + esc(c.time) + '</div></div>' +
        '<div class="acts"><button class="btn ghost" data-cmh="' + esc(c.id) + '" data-st="' + (hid ? 'show' : 'hide') + '">' + (hid ? '恢復顯示' : '隱藏') + '</button>' +
        '<button class="btn ghost" data-cmd="' + esc(c.id) + '" style="color:var(--red)">刪除</button></div></div>';
    }).join('') : '<p class="note">目前還沒有學生發表人物評點。</p>') + '</div>');
  bindTTabs();
  $('#cmRefresh').onclick = function () { S.tCmts = null; drawCommentsMod(); };
  $$('[data-cmh]').forEach(function (b) {
    b.onclick = function () {
      b.disabled = true;
      call('apiTeacherModComment', S.teacher, b.dataset.cmh, b.dataset.st).then(function (r) { S.tCmts = r; toast('已更新狀態'); drawCommentsMod(); }).catch(fail);
    };
  });
  $$('[data-cmd]').forEach(function (b) {
    b.onclick = function () {
      modal('<h3>刪除此則評點？</h3><div class="mbtns"><button class="btn ghost" onclick="closeModal()">取消</button><button class="btn" id="okDelCm">刪除</button></div>');
      $('#okDelCm').onclick = function () {
        this.disabled = true;
        call('apiTeacherModComment', S.teacher, b.dataset.cmd, 'del').then(function (r) { S.tCmts = r; closeModal(); toast('已刪除'); drawCommentsMod(); }).catch(fail);
      };
    };
  });
}


/* === js_quiz === */
/* 作答。本檔是純 JavaScript，由 Index.html 的 include() 併入同一個 <script>。 */
/* ================= 作答：每次從題庫抽 N 題，一題一題作答 ================= */
function btOutcome(s, n) { return s === n ? ['全　對', '通讀全回，明察秋毫！'] : s >= n * .8 ? ['優　良', '大體讀通，細處再對照解析。'] : s >= n * .6 ? ['及　格', '仍有疏漏，回原文補一補。'] : ['再　讀', '對照解析，回原文再讀一回。']; }
function btReplay(st) {
  var N = st.qs.length; st.i = N; st.pick = null;
  for (var k = 0; k < N; k++) if (!st.done[st.qs[k].no]) { st.i = k; break; }
}
function renderQuiz() {
  var d = S.chap, box = $('#quiz'), st = S.bt;
  if (d.teacherRead && d.teacherQs && !S.tTryQuiz && !st) return renderTeacherReview();
  if (!st && d.bt && d.bt.state === 'ongoing') { st = S.bt = { qs: d.bt.qs, done: d.bt.done || {}, ticket: null, gans: {}, phase: 'ask' }; btReplay(st); if (st.i >= st.qs.length) st.phase = 'end'; }
  if (st) return renderBattle();
  if (d.result) return renderResult();
  var n = d.qn || 5, tries = d.save && d.save.tries;
  box.innerHTML = '<div class="bt bt-intro"><h3>閱讀檢測</h3><div class="sub">共 ' + n + ' 題' + (tries ? '・已作答 ' + tries + ' 次' : '') + '</div>' +
    '<p>先讀原文，再開始作答。每題作答後立即顯示正解與解析，作答時可隨時對照左側原文。</p>' +
    (d.teacherRead ? '<div class="note">教師模擬作答模式：可體驗學生隨機抽題流程，成績不會寫入學生統計。</div>' : d.guest ? '<div class="note">免登入模式：作答成績不會寫入紀錄（登入後才會存檔與累積成績）。</div>' : '') +
    '<div class="bt-act"><button class="btn" id="btGo">開始作答</button>' +
    (d.teacherRead && d.teacherQs ? '<button class="btn ghost" id="tBackRev">← 回到題庫與正解檢討</button>' : '') + '</div></div>';
  $('#btGo').onclick = function () { btStart(this); };
  if ($('#tBackRev')) $('#tBackRev').onclick = function () { Qin.sfx('wood'); S.tTryQuiz = false; S.bt = null; d.result = null; renderQuiz(); };
}
function renderTeacherReview() {
  var d = S.chap, box = $('#quiz'), qs = d.teacherQs || [], hide = !!S.tHideAns, rev = S.tReveal || (S.tReveal = {});
  var items = qs.map(function (q, qi) {
    var showA = !hide || !!rev[q.no];
    var opts = (q.opts || []).map(function (o, i) {
      var L = 'ABCD'[i], cls = 'opt' + (showA && L === q.ans ? ' right' : '');
      return '<div class="' + cls + '"><span class="L">' + L + '</span><span>' + esc(o) + '</span></div>';
    }).join('');
    var fb = showA
      ? '<div class="fb show"><span class="verdict ok">✓ 正解：' + esc(q.ans) + '</span>' +
        (q.exp ? '<div>' + esc(q.exp) + '</div>' : '') +
        (q.para ? '<button class="link" data-para="' + q.para + '">看原文第 ' + q.para + ' 段</button>' : '') + '</div>'
      : '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button class="chip" data-trev="' + q.no + '">顯示這題答案</button>' +
        (q.para ? '<button class="link" data-para="' + q.para + '">看原文第 ' + q.para + ' 段</button>' : '') + '</div>';
    return '<div class="q locked"><div class="qh"><span class="qn">第' + cnum(qi + 1) + '題</span><span class="tag ' + typeCls(q.type) + '">' + esc(q.type) + '</span><span class="note" style="margin-left:auto">題號 ' + q.no + '</span></div>' +
      '<p class="stem">' + esc(q.stem) + '</p><div class="opts">' + opts + '</div>' + fb + '</div>';
  }).join('');
  box.innerHTML = '<div class="bt"><div class="bt-hd"><b>教師檢討模式（全部題目＋正解）</b><span>共 ' + qs.length + ' 題</span></div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 14px">' +
    '<button type="button" class="chip ' + (!hide ? 'on' : '') + '" id="tTogAns">' + (hide ? '顯示全部答案與解析' : '隱藏答案（課堂提問）') + '</button>' +
    '<button type="button" class="chip" id="tToSim">切換為模擬抽題作答</button></div>' +
    '<div class="note" style="margin-bottom:12px">教師可直接對照左側原文講解題目與正解；點「看原文第 ○ 段」可立即定位段落。</div>' +
    (items || '<p class="note">本回尚無題目。</p>') +
    '<div class="qbar"><button class="btn" id="backTRev">回目錄</button></div></div>';
  $('#tTogAns').onclick = function () { Qin.sfx('wood'); S.tHideAns = !S.tHideAns; S.tReveal = {}; renderTeacherReview(); };
  $('#tToSim').onclick = function () { Qin.sfx('wood'); S.tTryQuiz = true; S.bt = null; d.result = null; renderQuiz(); };
  $$('[data-trev]', box).forEach(function (b) { b.onclick = function () { Qin.sfx('wood'); rev[+b.dataset.trev] = true; renderTeacherReview(); }; });
  $$('.link', box).forEach(function (b) { b.onclick = function () { jumpPara(+b.dataset.para); }; });
  $('#backTRev').onclick = goHome;
}
function btStart(btn) {
  if (btn) btn.disabled = true; Qin.sfx('gong');
  (S.guest ? call('apiGuestBattleStart', S.chap.ch) : call('apiBattleStart', S.token, S.chap.ch)).then(function (v) {
    S.chap.result = null; S.chap.bt = { state: 'ongoing' };
    S.bt = { qs: v.qs, done: v.done || {}, ticket: v.ticket || null, gans: {}, phase: 'ask' }; btReplay(S.bt);
    if (S.bt.i >= S.bt.qs.length) S.bt.phase = 'end';
    renderQuiz(); $('#quiz').scrollTop = 0;
    if (window.innerWidth <= 900) $('.mtabs .chip[data-p="quiz"]').click();
  }).catch(function (e) { if (btn) btn.disabled = false; fail(e); });
}
function btDots(st) {
  return '<div class="bt-dots">' + st.qs.map(function (q, k) {
    var r = st.done[q.no]; return '<span class="' + (r ? (r.ok ? 'ok' : 'no') : '') + (k === st.i && st.phase !== 'end' ? ' now' : '') + '">' + (k + 1) + '</span>';
  }).join('') + '</div>';
}
function renderBattle() {
  var st = S.bt, d = S.chap, box = $('#quiz'), N = st.qs.length;
  if (st.phase === 'end') {
    box.innerHTML = '<div class="bt"><div class="bt-hd"><b>作答完畢</b><span>' + N + ' 題皆已作答</span></div>' + btDots(st) +
      '<p>全部作答完畢，請交卷結算。</p><div class="bt-act"><button class="btn" id="btFin">交卷・結算</button></div></div>';
    $('#btFin').onclick = function () { btFinish(this); }; return;
  }
  var q = st.qs[st.i], r = st.done[q.no], shown = st.phase === 'shown' && r;
  var opts = q.opts.map(function (o, i) {
    var L = 'ABCD'[i], cls = 'opt';
    if (shown) { if (L === r.ans) cls += ' right'; else if (L === r.mine) cls += ' wrong'; else cls += ' dim'; }
    else if (st.pick === L) cls += ' sel busy';
    return '<div class="' + cls + '" data-l="' + L + '"><span class="L">' + L + '</span><span>' + esc(o) + '</span></div>';
  }).join('');
  var fb = shown ? '<div class="fb show"><span class="verdict ' + (r.ok ? 'ok">✓ 答對了' : 'no">✗ 正解為 ' + r.ans) + '</span>' +
    (r.exp ? '<div>' + esc(r.exp) + '</div>' : '') + (q.para || r.para ? '<button class="link" data-para="' + (r.para || q.para) + '">看原文第 ' + (r.para || q.para) + ' 段</button>' : '') + '</div>' : '';
  var last = st.i + 1 >= N;
  box.innerHTML = '<div class="bt' + (shown ? ' shown' : '') + '"><div class="bt-hd"><b>第 ' + cnum(st.i + 1) + ' 題</b><span>' + (st.i + 1) + '／' + N + '</span></div>' + btDots(st) +
    '<div class="q' + (shown ? ' locked' : '') + '"><div class="qh"><span class="tag ' + typeCls(q.type) + '">' + esc(q.type) + '</span></div><p class="stem">' + esc(q.stem) + '</p><div class="opts">' + opts + '</div>' + fb + '</div>' +
    (shown ? '<div class="bt-act"><button class="btn" id="btNext">' + (last ? '交卷・結算' : '下一題') + '</button></div>' : '<div class="note">點選一個答案</div>') + '</div>';
  if (!shown) {
    $$('.opt', box).forEach(function (o) { o.onclick = function () { btAnswer(o.dataset.l); }; });
  } else {
    $$('.link', box).forEach(function (b) { b.onclick = function () { jumpPara(+b.dataset.para); }; });
    $('#btNext').onclick = function () { Qin.sfx('wood'); if (last) { st.phase = 'end'; renderBattle(); } else { st.i++; st.phase = 'ask'; st.pick = null; renderBattle(); box.scrollTop = 0; } };
    setTimeout(function () { var fb = $('.fb', box); if (fb && fb.scrollIntoView) fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 300);
  }
}
function btAnswer(letter) {
  var st = S.bt, q = st.qs[st.i]; if (st.busy || st.done[q.no]) return;
  st.busy = true; st.pick = letter; Qin.sfx('wood');
  $$('#quiz .opt').forEach(function (o) { o.classList.toggle('sel', o.dataset.l === letter); o.classList.toggle('busy', o.dataset.l === letter); o.classList.toggle('dim', o.dataset.l !== letter); });
  (S.guest || st.ticket ? call('apiGuestBattleAnswer', st.ticket, q.no, letter) : call('apiBattleAnswer', S.token, S.chap.ch, q.no, letter)).then(function (r) {
    st.busy = false; if (S.bt !== st) return;
    st.done[q.no] = r; st.gans[q.no] = letter; st.phase = 'shown'; Qin.sfx(r.ok ? 'bell' : 'gong');
    renderBattle();
  }).catch(function (e) { st.busy = false; st.pick = null; renderBattle(); fail(e); });
}
function btFinish(btn) {
  var st = S.bt; if (btn) btn.disabled = true; clearTimeout(S.draftTimer); S.draftTimer = null;
  (S.guest || st.ticket ? call('apiGuestBattleFinish', st.ticket, st.gans) : call('apiBattleFinish', S.token, S.chap.ch, readPos(), S.spent || 0)).then(function (r) {
    if (S.guest || S.chap.teacherRead) { r.tries = null; r.best = null; }
    S.chap.result = r; S.chap.bt = { state: 'done' }; S.chap.save = S.chap.save || {}; S.chap.save.tries = r.tries; S.chap.save.best = r.best; S.chap.save.submitted = true;
    S.bt = null; Qin.sfx(r.score === r.total ? 'bell' : 'gong'); renderQuiz(); $('#quiz').scrollTop = 0;
  }).catch(function (e) { if (btn) btn.disabled = false; fail(e); });
}
function renderResult() {
  var d = S.chap, res = d.result, box = $('#quiz'), oc = btOutcome(res.score, res.total);
  var head = '<div class="bt-end"><h3>' + oc[0] + '</h3><div>' + oc[1] + '</div></div>' +
    '<div class="result"><div class="bigseal">' + res.score + '/' + res.total + '<small>' + (res.score === res.total ? '全對' : res.score >= res.total * .6 ? '可也' : '再讀') + '</small></div><div>' +
    (res.score === res.total ? '通讀全回，明察秋毫！' : '對照解析，回原文找找答案所在之處。') + (d.teacherRead ? '<div class="note">教師測試結果僅供檢視，不會計入學生作答紀錄。</div>' : d.guest ? '<div class="note">免登入模式：作答成績不會寫入紀錄（登入後才會存檔與累積成績）。</div>' : '') +
    (res.best != null || (d.save && d.save.best != null) ? '<div class="note">本回最高：' + (res.best != null ? res.best : d.save.best) + ' 分</div>' : '') + '</div></div>';
  head += summaryHTML(res.summary);
  var rv = (res.review || []).map(function (it, qi) {
    var opts = it.opts.map(function (o, i) {
      var L = 'ABCD'[i], cls = 'opt'; if (L === it.ans) cls += ' right'; else if (L === it.mine) cls += ' wrong';
      return '<div class="' + cls + '"><span class="L">' + L + '</span><span>' + esc(o) + '</span></div>';
    }).join('');
    return '<div class="q locked"><div class="qh"><span class="qn">第' + cnum(qi + 1) + '題</span><span class="tag ' + typeCls(it.type) + '">' + esc(it.type) + '</span></div>' +
      '<p class="stem">' + esc(it.stem) + '</p><div class="opts">' + opts + '</div><div class="fb show"><span class="verdict ' + (it.ok ? 'ok">✓ 答對了' : 'no">✗ 正解為 ' + it.ans) + '</span>' +
      (it.exp ? '<div>' + esc(it.exp) + '</div>' : '') + (it.para ? '<button class="link" data-para="' + it.para + '">看原文第 ' + it.para + ' 段</button>' : '') + '</div></div>';
  }).join('');
  var bar = '<div class="qbar"><span class="savest">' + (d.teacherRead ? '教師測試（不記成績）' : d.guest ? '免登入閱讀（不記成績）' : '已交卷' + (d.save && d.save.lastTime ? '・' + esc(d.save.lastTime) : '')) + '</span>' +
    (d.teacherRead && d.teacherQs ? '<button class="btn ghost" id="tBackRev2">回題庫與正解檢討</button>' : '') +
    (S.bfs ? '<button class="btn ghost" id="dlReport">本回戰報卡</button>' : '') +
    (d.allowRetry ? '<button class="btn ghost" id="retry">再作答一次（抽新題）</button>' : '') + '<button class="btn" id="back2">回目錄</button></div>';
  box.innerHTML = '<div class="bt">' + head + '<div id="chCmtWrap"></div>' + (rv ? '<h3>逐題檢討</h3>' + rv : '<p class="note">這是較早前的作答紀錄，沒有逐題檢討；再戰一次即可看到每題解析。</p>') + bar + '</div>';
  if (typeof renderChComments === 'function') renderChComments($('#chCmtWrap'), d.ch, d.people);
  $$('.link', box).forEach(function (b) { b.onclick = function () { jumpPara(+b.dataset.para); }; });
  if ($('#tBackRev2')) $('#tBackRev2').onclick = function () { Qin.sfx('wood'); S.tTryQuiz = false; d.result = null; S.bt = null; renderQuiz(); };
  if ($('#dlCard')) $('#dlCard').onclick = downloadCard;
  if ($('#retry')) $('#retry').onclick = function () { btStart(this); };
  if ($('#dlReport')) $('#dlReport').onclick = function () {
    var g = S.game || { mx: 0, ev: [], pd: {} }, mx = g.mx || 0;
    var bs = S.bfs.rows.filter(function (r) { return r.scene !== '平時' && r.para <= Math.max(mx, 1); });
    reportCard(d.num, d.title, bs.map(function (r) { return { k: r.k, title: r.title, scene: r.scene, a: r.a, b: r.b, bg: r.bg, para: r.para }; }), g.ev, Object.keys(g.pd || {}).length, artOf());
  };
  $('#back2').onclick = goHome;
}


/* === js_demo === */
/* 展示模式。本檔是純 JavaScript，由 Index.html 的 include() 併入同一個 <script>。 */
/* ================= 展示模式：電腦自動讀一回、看戰況變化、作答、結算 ================= */
function startDemo() {
  if (S.demo) return;
  var D = S.demo = { abort: false, speed: window.__demoSpeed || 1 };
  S.guest = true; setTop();
  S.viewSaved = JSON.stringify(PREF.view); PREF.view = { txt: true, bf: true, quiz: true }; applyView();
  if (!Qin.isOn()) { Qin.toggle(); $('#btnMusic').classList.add('on'); }
  document.body.insertAdjacentHTML('beforeend', '<div class="demo-tag" id="dTag">展示模式</div><button class="demo-x" id="dX">✕ 結束展示</button><div class="demo-bar hide" id="dBar"></div>' +
    '<div class="dcur" id="dCur" style="left:60%;top:70%"><svg viewBox="0 0 22 22"><path d="M2 1l16 9-7 2 4 8-3 1-4-8-6 5z" fill="#fff" stroke="#222" stroke-width="1.4" stroke-linejoin="round"/></svg></div>');
  $('#dX').onclick = function () { endDemo(true); };
  var sleep = function (ms) { return new Promise(function (ok, no) { setTimeout(function () { D.abort ? no('abort') : ok(); }, ms / D.speed); }); };
  var cap = function (h, ms) { var b = $('#dBar'); if (!b) return Promise.resolve(); b.innerHTML = h; b.classList.remove('hide'); return sleep(ms || 3800); };
  var uncap = function () { var b = $('#dBar'); if (b) b.classList.add('hide'); };
  var moveTo = function (el) {
    var c = $('#dCur'); if (!c || !el) return sleep(200);
    var r = el.getBoundingClientRect(); c.style.left = (r.left + Math.min(r.width / 2, 120)) + 'px'; c.style.top = (r.top + r.height / 2) + 'px'; return sleep(1000);
  };
  var click = function (el) {
    return moveTo(el).then(function () { var c = $('#dCur'); c.classList.remove('click'); void c.offsetWidth; c.classList.add('click'); return sleep(350); }).then(function () { if (el) el.click(); });
  };
  // 線上伺服器回應可能要十幾秒（全書 120 回），等待上限放寬到 30～60 秒
  var waitFor = function (sel, ms) { var t0 = Date.now(); return new Promise(function (ok, no) { (function chk() { if (D.abort) return no('abort'); if ($(sel)) return ok($(sel)); if (Date.now() - t0 > (ms || 12000)) return no('timeout ' + sel); setTimeout(chk, 150); })(); }); };
  // 讓閱讀線（與 readLine() 同一套量法）落在該幕錨句上；捲完再校正一次，避免插圖載入後版面位移
  var rowTarget = function (r) {
    var tx = $('#txt'), p = $('#txt p[data-i="' + r.para + '"]'); if (!tx || !p) return null;
    var t = (S.chap.paras[r.para - 1] || {}).t || '', j = r.anchor ? t.indexOf(r.anchor) : 0, at = j < 0 ? 0 : j / Math.max(1, t.length);
    var pr = p.getBoundingClientRect(), off = pr.height * at + 6;
    if (window.innerWidth <= 900) {
      var line = topH() + ($('#bf') && $('#bf').offsetParent ? $('#bf').offsetHeight : 0) + innerHeight * .25;
      return { win: true, top: Math.max(0, scrollY + pr.top + off - line) };
    }
    var rr = tx.getBoundingClientRect();
    return { win: false, top: Math.max(0, tx.scrollTop + pr.top + off - (rr.top + rr.height * .3)) };
  };
  var goTop = function (g, smooth) { var o = { top: g.top, behavior: smooth ? 'smooth' : 'auto' }; if (g.win) window.scrollTo(o); else $('#txt').scrollTo(o); };
  var scrollRow = function (r) {
    var g = rowTarget(r); if (!g) return sleep(300);
    goTop(g, true);
    return sleep(1300).then(function () { goTop(rowTarget(r) || g, false); S.demoPos = S.bfs ? S.bfs.rows.indexOf(r) : null; bfUpdate(); return sleep(200); });
  };
  var showComic = function (fig) {
    var tx = $('#txt');
    if (window.innerWidth <= 900) fig.scrollIntoView({ behavior: 'smooth', block: 'center' });
    else tx.scrollTo({ top: Math.max(0, tx.scrollTop + fig.getBoundingClientRect().top - tx.getBoundingClientRect().top - 20), behavior: 'smooth' });
    return sleep(1400).then(function () { return moveTo(fig.querySelector('.mount') || fig); })
      .then(function () { return cap('<b>連環畫</b>每回配五格連環畫與對白，插在對應的段落旁；點一下可放大，對白框會跟著圖排好。', 5200); });
  };
  var seenScene = {};
  var EXPLAIN = {
    '平時': '這一段沒有戰事，面板顯示登場人物。戰況面板<b>只跟著你讀到的段落變化</b>。',
    '軍陣': '軍陣：原文有寫兵力才標數字（五百、五萬），沒寫就只標「佔優／相持／潰敗」，依文意示意。',
    '單挑': '單挑：一對一，隨原文招式推進；往回捲，戰況也會跟著倒退。',
    '謀略': '謀略：記錄計策與伏兵，雙方形勢依原文而變。'
  };
  var run = function () {
    return loadHome().then(function () { return cap('<b>展示模式</b>電腦自動示範目錄、一整回的閱讀、戰況與作答，以及圖鑑；<br>不登入、不記錄成績。', 4200); })
      .then(function () { var a = $('.arc-tabs') || $('.arc-head'); return a ? moveTo(a) : sleep(200); })
      .then(function () { var n = (S.home && S.home.chapters || []).length; return cap('<b>全書目錄</b>一百二十回分成六卷（群雄逐鹿、官渡爭鋒、三顧赤壁、鼎足稱尊、征吳北伐、三分歸晉）；' + (n ? '目前開放 ' + n + ' 回，' : '') + '可依卷篩選或收合。', 5600); })
      .then(function () { var c = $('.card[data-ch="1"]'); return click(c); })
      .then(function () { return waitFor('#bf .bf-title', 60000); })
      .then(function () { S.game = { mx: 0, ev: [], pd: {} }; S.bfs.cur = undefined; bfUpdate(); if (S.vert) { $('#tgVert').click(); } return cap('<b>第一回</b>左上是「戰況面板」，隨著原文往下讀，雙方形勢會跟著改變；面板下方的色條是本回各幕，點一下可跳過去。', 4600); })
      .then(function () {
        var rows = S.bfs ? S.bfs.rows : [], chain = Promise.resolve();
        var fig = $('#txt figure.comic') || $('#txt figure.painting'), figAfter = 0, figDone = false;
        if (fig) { var pv = fig.previousElementSibling; while (pv && !(pv.dataset && pv.dataset.i)) pv = pv.previousElementSibling; figAfter = pv ? +pv.dataset.i : 0; }
        rows.forEach(function (r, k) {
          if (fig && !figDone && r.para > figAfter) { figDone = true; chain = chain.then(function () { uncap(); return showComic(fig); }); }
          chain = chain.then(function () { S.demoPd = !!(r.pq && r.title === '大興山對陣'); return scrollRow(r); }).then(function () {
            var ex = !seenScene[r.scene]; seenScene[r.scene] = 1;
            return cap('<b>第 ' + r.para + ' 段</b>' + (ex ? EXPLAIN[r.scene] + '<br>' : '') + esc(r.title) + '：' + esc(r.note), ex ? 6200 : 3400);
          });
          if (r.pq && r.title === '大興山對陣') {
            chain = chain.then(function () { return cap('<b>預測</b>讀到關鍵處會跳出小問題，先猜猜接下來怎麼發展（不計分），讀下去就揭曉。', 4400); })
              .then(function () { var b = $$('.bf-pd [data-pd]')[1]; return b ? click(b) : sleep(200); }).then(function () { S.demoPd = false; return sleep(1600); });
          }
          if (r.title === '張飛對鄧茂' && r.anchor === '手起處') {
            chain = chain.then(function () { var b = $('.bf-ev'); return b ? click(b) : sleep(200); })
              .then(function () { return cap('<b>找依據</b>按「找依據」，再到原文點出支持這個畫面的句子。', 3800); })
              .then(function () {
                var t = evTarget(r); if (!t) return sleep(200);
                // 視窗較矮時，依據句可能落在下方說明列底下；先把句子捲到原文區上半部，再點
                var rg = textRange(t.p, t.s0, t.s1), rc0 = rg && rg.getClientRects()[0]; if (!rc0) return sleep(200);
                var mob = window.innerWidth <= 900, tx = $('#txt'), box = mob ? { top: topH(), bottom: innerHeight } : tx.getBoundingClientRect();
                var bar = $('#dBar'), lim = Math.min(box.bottom, bar ? bar.getBoundingClientRect().top : innerHeight) - 24;
                var want = box.top + (lim - box.top) * .35;
                if (rc0.top < box.top + 8 || rc0.bottom > lim) { var dy = rc0.top - want; if (mob) window.scrollBy(0, dy); else tx.scrollTop += dy; }
                var rc = rg.getClientRects()[0], x = rc.left + Math.min(rc.width / 2, 60), y = rc.top + rc.height / 2;
                var c = $('#dCur'); c.style.left = x + 'px'; c.style.top = y + 'px';
                return sleep(1100).then(function () {
                  c.classList.remove('click'); void c.offsetWidth; c.classList.add('click');
                  // 點擊判斷靠「座標下是哪個字」，展示用的游標、說明列不能擋在上面
                  var ov = ['dCur', 'dBar', 'dTag', 'dX'].map(function (id) { return $('#' + id); }).filter(Boolean);
                  ov.forEach(function (e) { e.style.visibility = 'hidden'; });
                  try { evCheckAt(x, y); } finally { ov.forEach(function (e) { e.style.visibility = ''; }); }
                  return sleep(2600);
                });
              });
          }
          if (r.title === '關羽對程遠志' && r.note.indexOf('一刀') >= 0) {
            chain = chain.then(function () { uncap(); return scrollRow(rows[8]); }).then(function () { return cap('<b>往回捲</b>戰況跟著倒退：回到「大興山對陣」，雙方仍然相持。', 4200); });
          }
        });
        return chain;
      })
      .then(function () { S.demoPos = null; uncap(); var q = $('.mtabs .chip[data-p="quiz"]'); if (window.innerWidth <= 900 && q) q.click(); return cap('<b>答題</b>與戰況分開：題目每次從題庫隨機抽出，對錯只計成績，不影響戰況。', 4800); })
      .then(function () { return click($('#btGo')); })
      .then(function () { return waitFor('.bt .opt', 45000); })
      .then(function () {
        var pick = [1, 2, 0, 3, 1, 2, 3, 0, 2, 1], chain = Promise.resolve(), n = (S.bt && S.bt.qs.length) || 10;
        for (var k = 0; k < n; k++) (function (k) {
          chain = chain.then(function () { return waitFor('#quiz .opt:not(.dim)', 30000); })
            .then(function () { return sleep(600); })
            .then(function () { var opts = $$('#quiz .opt'); return click(opts[pick[k % pick.length] % opts.length]); })
            .then(function () { return waitFor('#btNext', 30000); })
            .then(function () { return k === 0 ? cap('<b>即時解析</b>每題作答後立即顯示正解與解析，可按「看原文第 N 段」回頭對照。', 4600) : sleep(1500); })
            .then(function () { return click($('#btNext')); });
        })(k);
        return chain;
      })
      .then(function () { return waitFor('#btFin', 30000); })
      .then(function () { return click($('#btFin')); })
      .then(function () { return waitFor('.bt-end', 45000); })
      .then(function () { return cap('<b>結算</b>顯示成績與逐題檢討；登入後成績才會存檔，老師後台可看全班統計。', 5200); })
      .then(function () {
        // 展示不存檔：借用本次展示讀到的進度暫時打開圖鑑，畫完立即還原訪客原有的本機紀錄
        uncap(); S.cxTab = 'people';
        var rows = (S.bfs && S.bfs.rows) || [], key = 'sg_game_guest_1', old = store(key), g = S.game || {};
        var mx = rows.length ? rows[rows.length - 1].para + 1 : 0;
        store(key, JSON.stringify({ mx: Math.max(mx, g.mx || 0), ev: g.ev || [], pd: g.pd || {} }));
        openCodex();
        return waitFor('#cxBody .cx-card', 60000).then(function () { store(key, old); }, function (e) { store(key, old); throw e; });
      })
      .then(function () { return cap('<b>圖鑑</b>讀到哪裡，人物就解鎖到哪裡；還沒讀到的人物只顯示「？？？」，不劇透。', 5000); })
      .then(function () { return click($('[data-cx="battle"]')); })
      .then(function () { return sleep(900); })
      .then(function () { return cap('<b>戰役圖鑑</b>讀過的每一幕戰況都收在這裡；用「找依據」點對原文句子的戰役會蓋上✓。', 5000); })
      .then(function () { return click($('[data-cx="card"]')); })
      .then(function () { return sleep(1200); })
      .then(function () { return cap('<b>戰報卡</b>每一回讀過的戰役與雙方形勢，可以下載成一張戰報卡圖片分享。', 4600); })
      .then(function () { uncap(); S.atTab = 'rel'; openAtlas(); return waitFor('#graph', 60000); })
      .then(function () { return sleep(1200).then(function () { return cap('<b>人物・地圖</b>人物關係圖與地圖時間軸也只顯示讀到的範圍；地圖依勢力著色。', 5000); }); })
      .then(function () { var b = $('[data-at="map"]'); return b ? click(b).then(function () { return sleep(1800); }) : sleep(300); })
      .then(function () { uncap(); return sleep(300); });
  };
  var loadHome = function () { S.guest = true; goHome(); return waitFor('.card[data-ch="1"]', 60000).then(function () { return sleep(800); }); };
  run().then(function () { endDemo(false); }).catch(function (e) { if (e !== 'abort') { try { console.error(e); } catch (x) { } endDemo(false); } });
}
function stopDemo() {
  var D = S.demo; if (!D) return; D.abort = true; S.demo = null; S.demoPos = null; S.demoPd = false;
  if (S.viewSaved) { try { PREF.view = JSON.parse(S.viewSaved); } catch (e) { } S.viewSaved = null; applyView(); }
  ['dTag', 'dX', 'dBar', 'dCur', 'dEnd'].forEach(function (id) { var e = $('#' + id); if (e) e.remove(); });
}
function endDemo(quit) {
  var D = S.demo; if (!D) return; D.abort = true; S.demo = null; S.demoPos = null;
  if (S.viewSaved) { try { PREF.view = JSON.parse(S.viewSaved); } catch (e) { } S.viewSaved = null; applyView(); }
  ['dTag', 'dX', 'dBar', 'dCur'].forEach(function (id) { var e = $('#' + id); if (e) e.remove(); });
  var leaveDemo = function () {
    if (S.token) { S.guest = false; goHome(); }
    else if (S.guestChapters && S.guestChapters.length) { S.guest = true; setTop(); goHome(); }
    else { S.guest = false; setTop(); renderLogin(); }
  };
  if (quit) return leaveDemo();
  document.body.insertAdjacentHTML('beforeend', '<div class="demo-end" id="dEnd"><div><h3>展示結束</h3><p>這是電腦自動示範的流程，沒有記錄任何成績。<br>戰況面板會隨閱讀位置變化，答題對錯只計成績；<br>圖鑑與人物・地圖隨閱讀進度解鎖。</p><div class="bt-act"><button class="btn" id="dAgain">重新展示</button><button class="btn ghost" id="dHome">回首頁</button></div></div></div>');
  $('#dAgain').onclick = function () { $('#dEnd').remove(); startDemo(); };
  $('#dHome').onclick = function () { $('#dEnd').remove(); leaveDemo(); };
}


/* === js_teacher === */
/* 教師後台。本檔是純 JavaScript，由 Index.html 的 include() 併入同一個 <script>。 */
/* ================= 教師後台 ================= */
function renderTeacher(force) {
  if (S.tdata && force !== true && !S.tStale) return drawTeacher();
  S.tStale = false;
  view(tTabs() + '<div class="loading" id="tInitWait">調閱名冊中…（若想直接看課文、圖鑑或地圖，可先點右上「全解鎖回目／圖鑑／地圖」）</div>');
  bindTTabs();
  var ch = S.tCh || 1;
  call('apiTeacherData', S.teacher, { lite: true, ch: ch }).then(function (d) {
    S.tdata = d; S._tqAll = !d.lite; S._tqP = null;
    if ($('#tInitWait')) drawTeacher();
  }).catch(function (e) {
    if (!$('#tInitWait')) return;
    view(tTabs() + '<div class="scrollpanel" style="max-width:620px;margin:20px auto;text-align:center"><h3>調閱後台資料逾時或遭瀏覽器阻擋</h3><p style="line-height:1.85">' + esc(e && e.message ? e.message : e) + '</p>' +
      '<div class="mbtns" style="justify-content:center"><button class="btn" id="tRetryBtn">重新載入後台</button>' +
      (S.home ? '<button class="btn jade" id="tGoBrowseBtn">先進入全解鎖回目／圖鑑／地圖</button>' : '') + '</div></div>');
    bindTTabs();
    if ($('#tRetryBtn')) $('#tRetryBtn').onclick = function () { renderTeacher(true); };
    if ($('#tGoBrowseBtn')) $('#tGoBrowseBtn').onclick = function () { goHome(); };
  });
}
function ensureTQs() {
  if (!S.tdata || !S.tdata.lite || S._tqAll) return Promise.resolve(S.tdata);
  if (S._tqP) return S._tqP;
  S._tqP = call('apiTeacherQMeta', S.teacher).then(function (map) {
    (S.tdata.chapters || []).forEach(function (c) { if (!c.qs && map[c.ch]) c.qs = map[c.ch]; });
    S._tqAll = true;
    return S.tdata;
  }, function (e) { S._tqP = null; throw e; });
  return S._tqP;
}
function natural(a, b) { return String(a).localeCompare(String(b), 'zh-Hant', { numeric: true }); }
function tIndex() {
  var d = S.tdata, map = {};
  d.saves.forEach(function (s) { (map[s.account.toLowerCase()] = map[s.account.toLowerCase()] || {})[s.ch] = s; });
  return map;
}
function schoolList() {
  var o = {}; S.tdata.roster.forEach(function (r) { o[r.school || '南山高中'] = 1; });
  return Object.keys(o).sort(natural);
}
function classList(sch) {
  var o = {}; S.tdata.roster.forEach(function (r) {
    if (!sch || sch === '__all' || (r.school || '南山高中') === sch) o[r.cls || '（未填班級）'] = 1;
  });
  return Object.keys(o).sort(natural);
}
function studentsOf(sch, cls) {
  if (arguments.length === 1) { cls = sch; sch = '__all'; }
  return S.tdata.roster.filter(function (r) {
    var okS = !sch || sch === '__all' || (r.school || '南山高中') === sch;
    var okC = cls === '__all' || (r.cls || '（未填班級）') === cls;
    return okS && okC;
  }).sort(function (a, b) { return natural(a.school || '南山高中', b.school || '南山高中') || natural(a.cls, b.cls) || natural(a.seat, b.seat) || natural(a.account, b.account); });
}
function tTabs() {
  var t = S.tTab || 'ov';
  return '<div class="ttabs">' + [['ov', '成績總覽'], ['ann', '公告與必讀'], ['qb', '題庫管理'], ['wd', '學生提問詞語'], ['cm', '學生評點'], ['fc', '課堂抽卡'], ['rv', '內容審核']].map(function (x) {
    return '<button class="chip' + (t === x[0] ? ' on' : '') + '" data-tt="' + x[0] + '">' + x[1] + '</button>'; }).join('') +
    '<button class="chip" id="tBrowseAll" style="margin-left:auto">全解鎖回目／圖鑑／地圖</button></div>';
}
function bindTTabs() {
  if ($('#tBrowseAll')) $('#tBrowseAll').onclick = function () { Qin.sfx('wood'); goHome(); };
  $$('[data-tt]').forEach(function (b) {
    b.onclick = function () {
      var was = S.tTab || 'ov'; S.tTab = b.dataset.tt;
      if (S.tTab === 'ov' && S.tStale) { S.tStale = false; return renderTeacher(true); }
      if (was !== S.tTab) drawTeacher();
    };
  });
}
function drawTeacher() {
  if (S.tTab === 'ann') return drawAnn();
  if (S.tTab === 'qb') return drawQB();
  if (S.tTab === 'wd') return drawWords();
  if (S.tTab === 'cm') return drawCommentsMod();
  if (S.tTab === 'fc') return drawFlashcards();
  if (S.tTab === 'rv') return drawReview();
  var d = S.tdata, schools = schoolList();
  var defSch = !S.tSch && S.teacherSchool && schools.indexOf(S.teacherSchool) >= 0 ? S.teacherSchool : '__all';
  var sch = S.tSch && (S.tSch === '__all' || schools.indexOf(S.tSch) >= 0) ? S.tSch : defSch;
  var classes = classList(sch);
  var cls = S.tCls && (S.tCls === '__all' || classes.indexOf(S.tCls) >= 0) ? S.tCls : (classes[0] || '__all');
  var ch = S.tCh || (d.chapters[0] && d.chapters[0].ch) || 1;
  S.tSch = sch; S.tCls = cls; S.tCh = ch;
  var idx = tIndex(), studs = studentsOf(sch, cls);
  var sopt = '<option value="__all"' + (sch === '__all' ? ' selected' : '') + '>全部學校</option>' + schools.map(function (s) { return '<option' + (s === sch ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('');
  var opt = '<option value="__all"' + (cls === '__all' ? ' selected' : '') + '>全部班級</option>' + classes.map(function (c) { return '<option' + (c === cls ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('');
  var chopt = d.chapters.map(function (c) { return '<option value="' + c.ch + '"' + (c.ch === ch ? ' selected' : '') + '>' + esc(c.num) + '　' + esc(c.title) + '</option>'; }).join('');
  // KPI
  var subs = 0, sumBest = 0, sumQ = 0, active = 0, cur = 0;
  var chMap = {}; d.chapters.forEach(function (c) { chMap[c.ch] = c; });
  studs.forEach(function (s) {
    var m = idx[s.account.toLowerCase()] || {}, any = false;
    Object.keys(m).forEach(function (k) { var v = m[k]; if (v.submitted) { subs++; any = true; sumBest += v.best; sumQ += nAns(v, chMap[k]); } });
    if (any) active++; if (m[ch] && m[ch].submitted) cur++;
  });
  var thead = '<tr><th>學校</th><th>班級</th><th>座號</th><th>姓名</th><th>帳號</th>' + d.chapters.map(function (c) { return '<th title="' + esc(c.title) + '">' + esc(c.num) + '</th>'; }).join('') + '<th>完成</th><th>總分</th></tr>';
  var tbody = studs.map(function (s) {
    var m = idx[s.account.toLowerCase()] || {}, n = 0, tot = 0;
    var cells = d.chapters.map(function (c) {
      var v = m[c.ch], mode = S.tMode || 'score';
      var tip = v ? ' title="' + (v.submitted ? '首次 ' + v.first + '・最近 ' + v.last + '・' + v.tries + ' 次・交卷 ' + esc(v.lastTime) + '・' : '') + '用時 ' + fmtDur(v.spent) + (v.opened ? '・開始 ' + esc(v.opened) : '') + '"' : '';
      if (v && v.submitted) n++, tot += v.best;
      if (mode === 'time') return v && v.submitted ? '<td' + tip + ' class="tm">' + esc(shortTime(v.lastTime)) + '</td>' : v ? '<td class="scd"' + tip + '>未交</td>' : '<td>—</td>';
      if (mode === 'dur') return v && v.spent ? '<td' + tip + ' class="tm">' + fmtDur(v.spent) + '</td>' : v ? '<td class="scd"' + tip + '>—</td>' : '<td>—</td>';
      if (v && v.submitted) return '<td' + tip + '><span class="sc sc' + Math.round(v.best / nAns(v, c) * 5) + '">' + v.best + '</span>' + (v.tries > 1 ? '<sup>×' + v.tries + '</sup>' : '') + '</td>';
      if (v) return '<td class="scd"' + tip + '>存</td>';
      return '<td>—</td>';
    }).join('');
    return '<tr class="clk" data-a="' + esc(s.account) + '"><td>' + esc(s.school || '南山高中') + '</td><td>' + esc(s.cls) + '</td><td>' + esc(s.seat) + '</td><td class="l">' + esc(s.name) + '</td><td class="l">' + esc(s.account) + '</td>' + cells + '<td>' + n + '</td><td>' + tot + '</td></tr>';
  }).join('');
  // 該回各題答對率
  var chap = chMap[ch], stat = qStats(studs, ch, idx);
  var bars = chap && chap.qs ? chap.qs.map(function (q) {
    var st = stat[q.no] || { n: 0, ok: 0, pick: {} }, rate = st.n ? Math.round(st.ok / st.n * 100) : 0;
    return '<div class="b"><span>第' + cnum(q.no) + '題 <span class="tag ' + typeCls(q.type) + '">' + esc(q.type) + '</span></span><div class="track"><div class="fill' + (rate < 60 ? ' low' : '') + '" style="width:' + rate + '%"></div></div><b>' + (st.n ? rate + '%' : '—') + '</b>' +
      '<div class="dist">' + esc(q.stem.slice(0, 44)) + (q.stem.length > 44 ? '…' : '') + '<br>正解 ' + q.ans + '｜' + 'ABCD'.split('').map(function (L) { return L + '：' + (st.pick[L] || 0) + '人'; }).join('　') + '（共 ' + st.n + ' 人）</div></div>';
  }).join('') : '';
  var resetList = (S.tdata.roster || []).map(function (r) {
    return '<option value="' + esc(r.account) + '">' + esc((r.school || '南山高中') + ' ' + r.cls + ' ' + (r.seat ? r.seat + '號 ' : '') + r.name + (r.pwSet ? '' : '（未設密碼）')) + '</option>';
  }).join('');
  view(tTabs() + '<div class="homehead"><div><h2>教師後台' + (S.teacherSchool ? '・' + esc(S.teacherSchool) : '') + '</h2><p>資料時間：' + esc(d.time) + '（點學生列可看各回作答、重設密碼或刪除）</p></div></div>' +
    '<div class="tctrl"><select id="selSch">' + sopt + '</select><select id="selCls">' + opt + '</select><select id="selCh">' + chopt + '</select>' +
    '<select id="selMode">' + [['score', '格內顯示：最高分'], ['time', '格內顯示：最近交卷時間'], ['dur', '格內顯示：累計作答用時']].map(function (o) {
      return '<option value="' + o[0] + '"' + ((S.tMode || 'score') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
    '<button class="btn ghost" id="tRefresh">重新整理</button><button class="btn" id="tXlsx">下載 Excel</button><button class="btn jade" id="tDrive">另存到雲端硬碟</button></div>' +
    '<div class="tctrl" style="margin-top:-6px"><input type="text" id="resetAcc" list="stuResetList" placeholder="輸入指定學生帳號／學號或姓名（重設密碼／刪除）" style="min-width:280px">' +
    '<datalist id="stuResetList">' + resetList + '</datalist><button class="btn ghost" id="btnResetPw">清除密碼（重設）</button><button class="btn ghost" id="btnDelStu" style="color:var(--red)">刪除學生資料</button></div>' +
    '<div class="kpis"><div class="kpi"><span>名單人數</span><b>' + studs.length + '</b></div><div class="kpi"><span>已有作答</span><b>' + active + '</b></div>' +
    '<div class="kpi"><span>交卷回次</span><b>' + subs + '</b></div><div class="kpi"><span>平均答對率（最高分）</span><b>' + (sumQ ? Math.round(sumBest / sumQ * 100) + '%' : '—') + '</b></div>' +
    '<div class="kpi"><span>' + esc(chap ? chap.num : '') + ' 完成人數</span><b>' + cur + '</b></div></div>' +
    '<h4 class="sec">班級總表（' + ({ score: '格內為最高分', time: '格內為最近交卷時間', dur: '格內為累計閱讀作答用時' })[S.tMode || 'score'] + '；滑鼠移到格子上看詳細）</h4><div class="tablewrap"><table class="grid"><thead>' + thead + '</thead><tbody>' + (tbody || '<tr><td colspan="99">此班尚無名單</td></tr>') + '</tbody></table></div>' +
    '<h4 class="sec">' + esc(chap ? chap.num + '　' + chap.title : '') + '・各題答對率（以最近一次作答計）</h4><div class="scrollpanel bars">' + (bars || (chap && !chap.qs ? '<p class="note">載入題目分析中…</p>' : '無題目')) + '</div>' +
    '<h4 class="sec">' + esc(chap ? chap.num : '') + '・最需要講解的段落（依答錯率排序，點一下看原文）</h4><div class="scrollpanel bars">' + (chap && chap.qs ? paraAnalysis(studs, ch, idx) : '<p class="note">載入段落分析中…</p>') + '</div>');
  $$('.pa').forEach(function (el) {
    el.onclick = function () {
      var g = S.paraList[+el.dataset.k], cached = S._fullParas && S._fullParas[ch + '_' + g.para];
      var txt = cached || (g.text + (g.more ? '…（載入全文中）' : ''));
      modal('<h3>第 ' + g.para + ' 段</h3><p id="paTxt" style="line-height:2;text-indent:2em">' + esc(txt) + '</p><div class="note">' +
        g.qs.map(function (q) { var qq = chap.qs.filter(function (x) { return x.no === q.no; })[0]; return '<p>第' + cnum(q.no) + '題（答錯 ' + Math.round(q.rate * 100) + '%，' + q.n + ' 人作答）：' + esc(qq ? qq.stem : '') + '</p>'; }).join('') +
        '</div><div class="mbtns"><button class="btn" onclick="closeModal()">關閉</button></div>');
      if (g.more && !cached) call('apiTeacherPara', S.teacher, ch, g.para).then(function (full) {
        (S._fullParas = S._fullParas || {})[ch + '_' + g.para] = full;
        var p = $('#paTxt'); if (p) p.textContent = full;
      }).catch(function () { });
    };
  });
  bindTTabs();
  $('#selSch').onchange = function () { S.tSch = this.value; S.tCls = '__all'; drawTeacher(); };
  $('#selCls').onchange = function () { S.tCls = this.value; drawTeacher(); };
  $('#selCh').onchange = function () {
    S.tCh = +this.value;
    var c = S.tdata.chapters.filter(function (x) { return x.ch === S.tCh; })[0];
    if (c && !c.qs) { toast('載入該回題目分析…', 1500); return ensureTQs().then(drawTeacher).catch(fail); }
    drawTeacher();
  };
  $('#selMode').onchange = function () { S.tMode = this.value; drawTeacher(); };
  $('#tRefresh').onclick = function () { renderTeacher(true); };
  $('#tXlsx').onclick = downloadXlsx;
  $('#tDrive').onclick = exportDrive;
  var pickRoster = function () {
    var q = ($('#resetAcc').value || '').trim();
    if (!q) { toast('請先輸入學生帳號（學號）或姓名'); return null; }
    var list = S.tdata.roster || [];
    var hit = list.filter(function (r) { return r.account.toLowerCase() === q.toLowerCase(); })[0];
    if (!hit) {
      var byName = list.filter(function (r) { return r.name === q; });
      if (byName.length === 1) hit = byName[0];
      else if (byName.length > 1) { toast('有 ' + byName.length + ' 位同名「' + q + '」，請改用帳號（學號）選取'); return null; }
    }
    if (!hit) { toast('名單中找不到「' + q + '」'); return null; }
    return hit;
  };
  $('#btnResetPw').onclick = function () { var hit = pickRoster(); if (hit) confirmResetPw(hit); };
  $('#btnDelStu').onclick = function () { var hit = pickRoster(); if (hit) confirmDelStudent(hit); };
  $$('tr.clk').forEach(function (tr) { tr.onclick = function () { studentDetail(tr.dataset.a); }; });
  if (chap && !chap.qs) ensureTQs().then(drawTeacher).catch(function () { });
  else if (d.lite && !S._tqAll) ensureTQs().catch(function () { });
}


/* ---------- 教師：學生提問詞語 → 加註 ---------- */
function drawWords() {
  if (!S.tw) {
    view(tTabs() + '<div class="loading">整理學生提問</div>'); bindTTabs();
    return call('apiTeacherWords', S.teacher).then(function (r) { S.tw = r; drawWords(); }).catch(fail);
  }
  var W = S.tw, f = S.twCh || 0, chName2 = function (c) { var x = W.chapters.filter(function (y) { return y.ch === c; })[0]; return x ? x.num : '第' + cnum(c) + '回'; };
  var list = W.words.filter(function (x) { return !f || x.ch === f; });
  var todo = list.filter(function (x) { return !x.noted; }).length;
  var rows = list.map(function (x, i) {
    return '<div class="scrollpanel titem" data-i="' + i + '"><div><b>' + esc(x.w) + '</b>　<span class="note">' + esc(chName2(x.ch)) + (x.paras.length ? '・第 ' + x.paras.join('、') + ' 段' : '') + '</span>' +
      (x.noted ? '　<span class="tag t2">已加註</span>' : '') +
      '<div class="meta">' + x.n + ' 人標記看不懂' + (x.cls.length ? '・' + esc(x.cls.join('、')) : '') + '・最近 ' + esc(shortTime(x.last)) + '</div>' +
      '<div class="addnote hidden" style="margin-top:10px"><div class="tform" style="padding:0;gap:8px"><div class="row"><label>注音（選填）<input type="text" class="zy" placeholder="例：ㄐㄧ ㄈㄣˇ"></label></div>' +
      '<label>解釋<textarea class="ex" style="min-height:56px"></textarea></label><div class="mbtns" style="justify-content:flex-start;margin:0"><button class="btn ghost cx">取消</button><button class="btn sv">儲存註釋</button></div></div></div></div>' +
      '<div class="acts"><a class="btn ghost" style="font-size:14px;padding:4px 10px;text-decoration:none" target="_blank" rel="noopener" href="' + DICT_URL + encodeURIComponent(x.w) + '">查辭典</a>' +
      '<button class="btn ghost an">' + (x.noted ? '修改註釋' : '加註') + '</button></div></div>';
  }).join('');
  view(tTabs() + '<div class="homehead"><div><h2>學生提問詞語</h2><p>學生在原文中選取詞語、按「看不懂，告訴老師」，會彙整在這裡。按「加註」寫好解釋，學生端立即出現虛線註釋。</p></div></div>' +
    '<div class="tctrl"><select id="twCh"><option value="0">全部回次</option>' + W.chapters.map(function (c) { return '<option value="' + c.ch + '"' + (c.ch === f ? ' selected' : '') + '>' + esc(c.num) + '</option>'; }).join('') + '</select>' +
    '<span class="note">共 ' + list.length + ' 個詞語，' + todo + ' 個尚未加註</span><button class="btn ghost" id="twRe">重新整理</button></div>' +
    '<div class="tlist">' + (rows || '<p class="note">目前還沒有學生提問。</p>') + '</div>');
  bindTTabs();
  $('#twCh').onchange = function () { S.twCh = +this.value; drawWords(); };
  $('#twRe').onclick = function () { S.tw = null; drawWords(); };
  $$('.titem[data-i]').forEach(function (box) {
    var x = list[+box.dataset.i], form = $('.addnote', box);
    $('.an', box).onclick = function () { form.classList.toggle('hidden'); $('.ex', box).focus(); };
    $('.cx', box).onclick = function () { form.classList.add('hidden'); };
    $('.sv', box).onclick = function () {
      var btn = this, exp = $('.ex', box).value.trim(); if (!exp) return toast('請填解釋');
      btn.disabled = true;
      call('apiTeacherAddNote', S.teacher, { ch: x.ch, w: x.w, zy: $('.zy', box).value.trim(), exp: exp }).then(function (r) { S.tw = r; toast('已加註「' + x.w + '」'); drawWords(); }).catch(function (e) { btn.disabled = false; fail(e); });
    };
  });
}

/* ---------- 教師：公告與必讀 ---------- */
function annDone(a) {
  var idx = tIndex(), to = a.to.split(/[,，、\s]+/).filter(String);
  var studs = S.tdata.roster.filter(function (r) { return a.to === '全部' || to.indexOf('全部') >= 0 || (r.cls && to.indexOf(r.cls) >= 0) || (r.school && (to.indexOf(r.school) >= 0 || (r.cls && to.indexOf(r.school + ' ' + r.cls) >= 0))); });
  if (!studs.length || !a.chs.length) return '';
  return a.chs.map(function (c) {
    var n = studs.filter(function (s) { var v = (idx[s.account.toLowerCase()] || {})[c]; return v && v.submitted; }).length;
    var nm = S.tdata.chapters.filter(function (x) { return x.ch === c; })[0];
    return (nm ? nm.num : '第' + cnum(c) + '回') + ' 已完成 ' + n + '／' + studs.length + ' 人';
  }).join('；');
}
function drawAnn() {
  var d = S.tdata, e = S.annEdit || {}, classes = classList();
  var list = (d.anns || []).slice().sort(function (x, y) { return (y.pin - x.pin) || (y.time > x.time ? 1 : -1); }).map(function (a) {
    return '<div class="scrollpanel titem"><div><b>' + (a.pin ? '【置頂】' : '') + esc(a.title) + '</b><div class="meta">對象：' + esc(a.to) + (a.due ? '・截止 ' + esc(a.due) : '') + '・' + esc(a.time.slice(0, 16)) + '</div>' +
      (a.body ? '<div style="margin-top:6px;line-height:1.7">' + esc(a.body).replace(/\n/g, '<br>') + '</div>' : '') + '<div class="done-rate">' + esc(annDone(a)) + '</div></div>' +
      '<div class="acts"><button class="btn ghost" data-ea="' + esc(a.id) + '">編輯</button><button class="btn ghost" data-da="' + esc(a.id) + '">刪除</button></div></div>';
  }).join('');
  var chk = d.chapters.map(function (c) { return '<label><input type="checkbox" value="' + c.ch + '"' + ((e.chs || []).indexOf(c.ch) >= 0 ? ' checked' : '') + '>' + esc(c.num) + '</label>'; }).join('');
  view(tTabs() + '<div class="homehead"><div><h2>公告與必讀</h2><p>公告會出現在學生首頁；勾選必讀回次，學生的回目卡會標上「必讀」，你可在這裡看完成人數。</p></div></div>' +
    '<h4 class="sec">' + (e.id ? '編輯公告' : '新增公告') + '</h4><div class="scrollpanel tform" id="annForm">' +
    '<label>標題<input type="text" id="aTitle" maxlength="60" value="' + esc(e.title || '') + '" placeholder="例：本週必讀第三回"></label>' +
    '<label>內容（選填）<textarea id="aBody" maxlength="1000" placeholder="給學生的說明">' + esc(e.body || '') + '</textarea></label>' +
    '<div class="row"><label>對象班級<input type="text" id="aTo" list="clsList" value="' + esc(e.to || '全部') + '" placeholder="全部，或 301,302"><datalist id="clsList"><option>全部</option>' + classes.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</datalist></label>' +
    '<label>截止日期（選填）<input type="date" id="aDue" value="' + esc((e.due || '').replace(/\//g, '-')) + '"></label>' +
    '<label>置頂<span class="ansr"><label><input type="checkbox" id="aPin"' + (e.pin ? ' checked' : '') + '>置頂（過了截止日仍顯示）</label></span></label></div>' +
    '<label>必讀回次（選填）<div class="chs" id="aChs">' + chk + '</div></label>' +
    '<div class="mbtns" style="justify-content:flex-start">' + (e.id ? '<button class="btn ghost" id="aCancel">取消編輯</button>' : '') + '<button class="btn" id="aSave">' + (e.id ? '儲存修改' : '發布公告') + '</button></div></div>' +
    '<h4 class="sec">已發布（' + (d.anns || []).length + '）</h4><div class="tlist">' + (list || '<p class="note">尚無公告。</p>') + '</div>');
  bindTTabs();
  if ($('#aCancel')) $('#aCancel').onclick = function () { S.annEdit = null; drawAnn(); };
  $('#aSave').onclick = function () {
    var btn = this, a = { id: e.id || '', title: $('#aTitle').value.trim(), body: $('#aBody').value, to: $('#aTo').value.trim() || '全部',
      due: $('#aDue').value.replace(/-/g, '/'), pin: $('#aPin').checked, chs: $$('#aChs input:checked').map(function (x) { return +x.value; }) };
    if (!a.title) { toast('請填標題'); return; }
    btn.disabled = true;
    call('apiTeacherSaveAnn', S.teacher, a).then(function (r) { d.anns = r; S.annEdit = null; toast('已' + (a.id ? '儲存' : '發布')); drawAnn(); }).catch(function (er) { btn.disabled = false; fail(er); });
  };
  $$('[data-ea]').forEach(function (b) { b.onclick = function () { S.annEdit = d.anns.filter(function (a) { return a.id === b.dataset.ea; })[0]; drawAnn(); window.scrollTo(0, 0); }; });
  $$('[data-da]').forEach(function (b) {
    b.onclick = function () {
      modal('<h3>刪除這則公告？</h3><div class="mbtns"><button class="btn ghost" onclick="closeModal()">取消</button><button class="btn" id="okDel">刪除</button></div>');
      $('#okDel').onclick = function () { this.disabled = true; call('apiTeacherDelAnn', S.teacher, b.dataset.da).then(function (r) { d.anns = r; closeModal(); drawAnn(); }).catch(fail); };
    };
  });
}

/* ---------- 教師：題庫管理 ---------- */
function drawQB() {
  var d = S.tdata, ch = S.qbCh || S.tCh || (d.chapters[0] && d.chapters[0].ch) || 1;
  S.qbCh = ch;
  if (!S.qb || S.qb.ch !== ch) {
    view(tTabs() + '<div class="loading">翻閱題庫</div>'); bindTTabs();
    return call('apiTeacherQs', S.teacher, ch).then(function (r) { S.qb = r; S.qEdit = null; drawQB(); }).catch(fail);
  }
  var Q = S.qb, e = S.qEdit || { type: '文意理解', opts: ['', '', '', ''], ans: '' };
  var chopt = d.chapters.map(function (c) { return '<option value="' + c.ch + '"' + (c.ch === ch ? ' selected' : '') + '>' + esc(c.num) + '　' + esc(c.title) + '</option>'; }).join('');
  var list = Q.qs.map(function (q, i) {
    return '<div class="scrollpanel titem"><div><b>第' + cnum(i + 1) + '題</b>　<span class="tag ' + typeCls(q.type) + '">' + esc(q.type) + '</span><span class="note">　題號 ' + q.no + (q.para ? '・對應第 ' + q.para + ' 段' : '') + '</span>' +
      '<div style="margin-top:6px;line-height:1.7">' + esc(q.stem) + '</div><div class="meta">' + q.opts.map(function (o, k) { return ('ABCD'[k] === q.ans ? '✔' : '') + 'ABCD'[k] + '. ' + esc(o); }).join('　') + '</div></div>' +
      '<div class="acts"><button class="btn ghost" data-eq="' + q.no + '">編輯</button><button class="btn ghost" data-dq="' + q.no + '">刪除</button></div></div>';
  }).join('');
  view(tTabs() + '<div class="homehead"><div><h2>題庫管理</h2><p>新增、修改或刪除題目，學生端立即生效。已交卷的學生，舊成績不會重算；修改後重新作答才會依新題目計分。</p></div></div>' +
    '<div class="tctrl"><select id="qbCh">' + chopt + '</select><span class="note">本回共 ' + Q.qs.length + ' 題・原文 ' + Q.nParas + ' 段</span></div>' +
    '<h4 class="sec">' + (e.no ? '編輯題號 ' + e.no : '新增題目') + '</h4><div class="scrollpanel tform">' +
    '<div class="row"><label>類型<select id="qType">' + ['文意理解', '人物', '概念', '劇情', '意象', '修辭'].map(function (t) { return '<option' + (e.type === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></label>' +
    '<label>對應原文段落（1～' + Q.nParas + '，選填）<input type="number" id="qPara" min="1" max="' + Q.nParas + '" value="' + (e.para || '') + '"></label></div>' +
    '<label>題幹<textarea id="qStem">' + esc(e.stem || '') + '</textarea></label>' +
    '<label>選項（點左邊字母設為正確答案）<div class="opt4">' + [0, 1, 2, 3].map(function (k) {
      var L = 'ABCD'[k]; return '<span class="ansr"><label><input type="radio" name="qAns" value="' + L + '"' + (e.ans === L ? ' checked' : '') + '>' + L + '</label></span><input type="text" class="qOpt" value="' + esc(e.opts[k] || '') + '">'; }).join('') + '</div></label>' +
    '<label>解析<textarea id="qExp">' + esc(e.exp || '') + '</textarea></label>' +
    '<div class="mbtns" style="justify-content:flex-start">' + (e.no ? '<button class="btn ghost" id="qCancel">取消編輯</button>' : '') + '<button class="btn" id="qSave">' + (e.no ? '儲存修改' : '新增題目') + '</button></div></div>' +
    '<h4 class="sec">' + esc(Q.num) + '　' + esc(Q.title) + '</h4><div class="tlist">' + (list || '<p class="note">本回還沒有題目。</p>') + '</div>');
  bindTTabs();
  $('#qbCh').onchange = function () { S.qbCh = +this.value; S.qb = null; drawQB(); };
  if ($('#qCancel')) $('#qCancel').onclick = function () { S.qEdit = null; drawQB(); };
  $('#qSave').onclick = function () {
    var btn = this, a = $('input[name="qAns"]:checked');
    var q = { ch: ch, no: e.no || 0, type: $('#qType').value, para: +$('#qPara').value || '', stem: $('#qStem').value.trim(),
      opts: $$('.qOpt').map(function (x) { return x.value.trim(); }), ans: a ? a.value : '', exp: $('#qExp').value.trim() };
    if (!q.stem) return toast('請填題幹');
    if (q.opts.some(function (o) { return !o; })) return toast('四個選項都要填');
    if (!q.ans) return toast('請點選正確答案');
    btn.disabled = true;
    call('apiTeacherSaveQ', S.teacher, q).then(function (r) { S.qb = r; S.qEdit = null; S.tStale = true; toast(q.no ? '已儲存' : '已新增'); drawQB(); }).catch(function (er) { btn.disabled = false; fail(er); });
  };
  $$('[data-eq]').forEach(function (b) { b.onclick = function () { S.qEdit = JSON.parse(JSON.stringify(Q.qs.filter(function (q) { return q.no === +b.dataset.eq; })[0])); drawQB(); window.scrollTo(0, 0); }; });
  $$('[data-dq]').forEach(function (b) {
    b.onclick = function () {
      modal('<h3>刪除這一題？</h3><p>學生在這題的舊作答紀錄會保留在試算表，但不再計分。</p><div class="mbtns"><button class="btn ghost" onclick="closeModal()">取消</button><button class="btn" id="okDel">刪除</button></div>');
      $('#okDel').onclick = function () { this.disabled = true; call('apiTeacherDelQ', S.teacher, ch, +b.dataset.dq).then(function (r) { S.qb = r; S.tStale = true; closeModal(); drawQB(); }).catch(fail); };
    };
  });
}

function nAns(v, c) {
  var n = v && v.lastAns ? Object.keys(v.lastAns).filter(function (k) { return String(v.lastAns[k] || '').trim(); }).length : 0;
  return n || (c && (c.qn || (c.qs && c.qs.length))) || 5;
}
function qStats(studs, ch, idx) {
  var o = {};
  var chap = S.tdata.chapters.filter(function (c) { return c.ch === ch; })[0];
  if (!chap || !chap.qs) return o;
  studs.forEach(function (s) {
    var v = (idx[s.account.toLowerCase()] || {})[ch]; if (!v || !v.submitted || !v.lastAns) return;
    chap.qs.forEach(function (q) {
      var a = String(v.lastAns[q.no] || '').toUpperCase(); if (!a) return;   // 沒被抽到的題不計
      var st = o[q.no] = o[q.no] || { n: 0, ok: 0, pick: {} };
      st.n++; if (a === q.ans) st.ok++; st.pick[a] = (st.pick[a] || 0) + 1;
    });
  });
  return o;
}
function confirmResetPw(s, after) {
  modal('<h3>清除密碼讓學生重設？</h3><p>確定要清除 <b>' + esc((s.school || '南山高中') + ' ' + s.cls + ' ' + (s.seat ? s.seat + '號 ' : '') + s.name) + '</b>（帳號 <code>' + esc(s.account) + '</code>）的密碼嗎？</p>' +
    '<p class="note">清除後，該生下次登入時可直接輸入想設的新密碼，再輸入姓名驗證即可完成重設。</p>' +
    '<div class="mbtns"><button class="btn ghost" onclick="closeModal()">取消</button><button class="btn" id="okResetPw">確定清除密碼</button></div>');
  $('#okResetPw').onclick = function () {
    this.disabled = true;
    call('apiTeacherResetPw', S.teacher, s.account).then(function (r) {
      s.pwSet = false;
      closeModal();
      toast('已清除 ' + r.name + '（' + r.account + '）的密碼');
      if (after) after(); else drawTeacher();
    }).catch(fail);
  };
}
function confirmDelStudent(s) {
  var who = (s.school || '南山高中') + ' ' + s.cls + ' ' + (s.seat ? s.seat + '號 ' : '') + s.name;
  modal('<h3 style="color:var(--red)">刪除指定學生資料？</h3><p>確定要刪除 <b>' + esc(who) + '</b>（帳號 <code>' + esc(s.account) + '</code>）的所有資料嗎？</p>' +
    '<p class="note" style="color:var(--red)">注意：此操作無法復原，將會移除該生在「學生名單」中的帳號，並一併清除其「存檔」、「作答紀錄」、「錯題訂正」與「詞語提問」。</p>' +
    '<div class="mbtns"><button class="btn ghost" onclick="closeModal()">取消</button><button class="btn" id="okDelStu">確定永久刪除</button></div>');
  $('#okDelStu').onclick = function () {
    this.disabled = true;
    call('apiTeacherDelStudent', S.teacher, s.account).then(function (r) {
      var accL = r.account.toLowerCase();
      S.tdata.roster = (S.tdata.roster || []).filter(function (x) { return x.account.toLowerCase() !== accL; });
      S.tdata.saves = (S.tdata.saves || []).filter(function (x) { return x.account.toLowerCase() !== accL; });
      S.tdata.fixes = (S.tdata.fixes || []).filter(function (x) { return x.account.toLowerCase() !== accL; });
      S.tw = null;
      closeModal();
      toast('已刪除 ' + r.name + '（' + r.account + '）的資料');
      drawTeacher();
    }).catch(fail);
  };
}
function studentDetail(acc) {
  if (S.tdata && S.tdata.lite && !S._tqAll) { toast('載入作答明細…', 1500); return ensureTQs().then(function () { studentDetail(acc); }).catch(fail); }
  var s = S.tdata.roster.filter(function (r) { return r.account === acc; })[0], m = tIndex()[acc.toLowerCase()] || {};
  var html = '<h3>' + esc((s.school ? s.school + ' ' : '') + s.cls) + ' ' + esc(s.seat) + ' ' + esc(s.name) + '</h3><p class="note">帳號 ' + esc(s.account) + (s.kind && s.kind !== '名單' ? '・' + esc(s.kind) : '') + '・密碼：' + (s.pwSet ? '已設定' : '尚未設定（首次登入自設）') + '・最近登入 ' + esc(s.last || '—') + '</p>';
  html += S.tdata.chapters.map(function (c) {
    var v = m[c.ch];
    if (!v || !v.submitted) return '<p><b>' + esc(c.num) + '</b>　' + (v ? '已開始、未交卷（用時 ' + fmtDur(v.spent) + (v.opened ? '，開始於 ' + esc(v.opened) : '') + '）' : '未作答') + '</p>';
    var row = c.qs.filter(function (q) { return String((v.lastAns || {})[q.no] || ''); }).map(function (q) { var a = String((v.lastAns || {})[q.no] || ''); return '<span class="sc ' + (a === q.ans ? 'sc5' : 'sc1') + '" title="正解 ' + q.ans + '">' + cnum(q.no) + '：' + (a || '—') + '</span>'; }).join(' ');
    return '<p><b>' + esc(c.num) + '</b>　首次 ' + v.first + '・最高 ' + v.best + '・最近 ' + v.last + '（' + v.tries + ' 次）<br>' + row + '<br><small class="note">開始 ' + esc(v.opened || '—') + '・首次交卷 ' + esc(v.firstTime || '—') + '・最近交卷 ' + esc(v.lastTime) + '・累計用時 ' + fmtDur(v.spent) + '</small></p>';
  }).join('');
  modal(html + '<div class="mbtns">' + (s.pwSet ? '<button class="btn ghost" id="sdResetPw">清除密碼（讓學生重設）</button>' : '') + '<button class="btn ghost" id="sdDelStu" style="color:var(--red)">刪除學生資料</button><button class="btn" onclick="closeModal()">關閉</button></div>');
  if ($('#sdResetPw')) $('#sdResetPw').onclick = function () { confirmResetPw(s, function () { drawTeacher(); }); };
  if ($('#sdDelStu')) $('#sdDelStu').onclick = function () { confirmDelStudent(s); };
}
function exportSheets() {
  var d = S.tdata, sch = S.tSch || '__all', cls = S.tCls, studs = studentsOf(sch, cls), idx = tIndex();
  var h1 = ['班級', '座號', '姓名', '帳號', '身分', '學校'];
  d.chapters.forEach(function (c) { h1.push(c.num + '首次', c.num + '最高', c.num + '次數', c.num + '首次交卷時間', c.num + '最近交卷時間', c.num + '用時（分）'); });
  h1.push('完成回數', '最高分總和');
  var r1 = [h1], r2 = [['班級', '座號', '姓名', '帳號', '回', '題號', '類型', '學生作答（最近）', '正確答案', '對錯', '首次得分', '最高得分', '作答次數', '開始時間', '首次交卷時間', '最近交卷時間', '累計用時（分）']];
  studs.forEach(function (s) {
    var m = idx[s.account.toLowerCase()] || {}, row = [s.cls, s.seat, s.name, s.account, s.kind, s.school], n = 0, tot = 0;
    d.chapters.forEach(function (c) {
      var v = m[c.ch];
      if (v && v.submitted) {
        n++; tot += v.best; row.push(v.first, v.best, v.tries, v.firstTime, v.lastTime, mins(v.spent));
        c.qs.forEach(function (q) { var a = String((v.lastAns || {})[q.no] || ''); if (!a) return; r2.push([s.cls, s.seat, s.name, s.account, c.num, q.no, q.type, a, q.ans, a === q.ans ? '○' : '×', v.first, v.best, v.tries, v.opened || '', v.firstTime, v.lastTime, mins(v.spent)]); });
      } else row.push(v ? '未交卷' : '', '', '', '', '', v ? mins(v.spent) : '');
    });
    row.push(n, tot); r1.push(row);
  });
  var r3 = [['回', '題號', '類型', '題幹', '正確答案', '作答人數', '答對人數', '答對率', '選A', '選B', '選C', '選D']];
  d.chapters.forEach(function (c) {
    var st = qStats(studs, c.ch, idx);
    c.qs.forEach(function (q) { var x = st[q.no] || { n: 0, ok: 0, pick: {} }; r3.push([c.num, q.no, q.type, q.stem, q.ans, x.n, x.ok, x.n ? Math.round(x.ok / x.n * 1000) / 10 + '%' : '', x.pick.A || 0, x.pick.B || 0, x.pick.C || 0, x.pick.D || 0]); });
  });
  var name = '三國演義閱讀檢測_' + (cls === '__all' ? '全部班級' : cls.replace(/[\\\/:*?"<>|【】]/g, '')) + '_' + d.time.slice(0, 10).replace(/\//g, '');
  return { name: name, sheets: [{ name: '班級總表', rows: r1 }, { name: '作答明細', rows: r2 }, { name: '各題答對率', rows: r3 }] };
}
function ensureXlsx() {
  if (typeof XLSX !== 'undefined') return Promise.resolve();
  if (S._xlsxP) return S._xlsxP;
  S._xlsxP = new Promise(function (res, rej) {
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
    s.onload = function () { typeof XLSX !== 'undefined' ? res() : rej(new Error('XLSX')); };
    s.onerror = rej;
    document.head.appendChild(s);
  });
  return S._xlsxP;
}
function downloadXlsx() {
  if (S.tdata && S.tdata.lite && !S._tqAll) { toast('準備匯出題庫資料…', 2000); return ensureTQs().then(downloadXlsx).catch(fail); }
  if (typeof XLSX === 'undefined') {
    toast('正在載入 Excel 匯出元件…', 2500);
    return ensureXlsx().then(downloadXlsx).catch(function () { toast('Excel 元件載入失敗，改用雲端硬碟匯出'); return exportDrive(); });
  }
  var x = exportSheets();
  try {
    var wb = XLSX.utils.book_new();
    x.sheets.forEach(function (s) {
      var ws = XLSX.utils.aoa_to_sheet(s.rows);
      ws['!cols'] = s.rows[0].map(function (h, i) { return { wch: s.name === '各題答對率' && i === 3 ? 60 : Math.max(6, String(h).length * 2 + 2) }; });
      XLSX.utils.book_append_sheet(wb, ws, s.name);
    });
    var buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    var url = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    var a = document.createElement('a'); a.href = url; a.download = x.name + '.xlsx'; a.target = '_self'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
    toast('已下載 ' + x.name + '.xlsx');
  } catch (e) { toast('瀏覽器擋下下載，改用雲端硬碟匯出'); exportDrive(); }
}
function exportDrive() {
  if (S.tdata && S.tdata.lite && !S._tqAll) { toast('準備匯出題庫資料…', 2000); return ensureTQs().then(exportDrive).catch(fail); }
  var x = exportSheets(); toast('正在雲端硬碟建立檔案…', 4000);
  call('apiTeacherExportDrive', S.teacher, x.sheets, x.name).then(function (r) {
    modal('<h3>匯出完成</h3><p>檔案已存到你的雲端硬碟。</p><div class="mbtns"><a class="btn ghost" href="' + esc(r.sheetUrl) + '" target="_blank">開啟試算表</a><a class="btn" href="' + esc(r.url) + '" target="_blank">下載 xlsx</a></div>');
  }).catch(fail);
}

/* ================= 內容審核：匯入的回目先「待審」，教師預覽、檢查後上架 ================= */
function drawReview() {
  if (!S.rv) {
    view(tTabs() + '<div class="loading">讀取回目狀態</div>'); bindTTabs();
    return call('apiTeacherStatus', S.teacher).then(function (r) { S.rv = r; drawReview(); }).catch(fail);
  }
  var cls = { '上架': 'sc5', '待審': 'sc3', '草稿': 'sc2', '下架': 'sc1' };
  var rows = S.rv.map(function (c) {
    return '<tr><td>' + esc(c.num) + '</td><td class="l">' + esc(c.title) + '</td><td><span class="sc ' + (cls[c.status] || '') + '">' + esc(c.status) + '</span></td>' +
      '<td>' + c.paras + '</td><td>' + c.qs + '</td><td>' + c.bf + '</td><td>' + c.notes + '</td><td>' + esc(shortTime(c.imported)) + '</td><td>' + esc(shortTime(c.reviewed)) + '</td>' +
      '<td class="l" style="white-space:normal;max-width:260px;font-size:13px">' + esc(c.note) + '</td>' +
      '<td><button class="chip" data-pv="' + c.ch + '">預覽</button> <button class="chip" data-ck="' + c.ch + '">檢查</button> ' +
      ['上架', '待審', '下架'].filter(function (x) { return x !== c.status; }).map(function (x) { return '<button class="chip" data-st="' + x + '" data-ch="' + c.ch + '">' + x + '</button>'; }).join(' ') + '</td></tr>';
  }).join('');
  view(tTabs() + '<div class="homehead"><div><h2>內容審核</h2><p>用試算表選單「匯入內容包」加入的回目會先設為「待審」，學生看不到。請「預覽」逐段讀過、「檢查」確認沒有格式錯誤，再按「上架」。</p></div></div>' +
    '<div class="tctrl"><button class="btn ghost" id="rvRe">重新整理</button><span class="note">狀態：上架＝學生可讀；待審／草稿／下架＝學生看不到。未列入審核表的舊回目視為上架。</span></div>' +
    '<div class="tablewrap"><table class="grid"><tr><th>回次</th><th>回目</th><th>狀態</th><th>段</th><th>題</th><th>戰況</th><th>註釋</th><th>匯入</th><th>審核</th><th>備註</th><th>操作</th></tr>' + rows + '</table></div>');
  bindTTabs();
  $('#rvRe').onclick = function () { S.rv = null; drawReview(); };
  $$('[data-st]').forEach(function (b) {
    b.onclick = function () {
      if (!confirm('把' + b.closest('tr').firstChild.textContent + '設為「' + b.dataset.st + '」？')) return;
      call('apiTeacherSetStatus', S.teacher, +b.dataset.ch, b.dataset.st).then(function (r) { S.rv = r; toast('已設為' + b.dataset.st); drawReview(); }).catch(fail);
    };
  });
  $$('[data-ck]').forEach(function (b) {
    b.onclick = function () {
      call('apiTeacherCheck', S.teacher, +b.dataset.ck).then(function (r) {
        modal('<h3>檢查結果</h3><p class="note">' + esc(JSON.stringify(r.stats)) + '</p>' +
          (r.errors.length ? '<h4 class="sec">錯誤（' + r.errors.length + '）</h4><ul>' + r.errors.map(function (e) { return '<li style="color:var(--red)">' + esc(e) + '</li>'; }).join('') + '</ul>' : '<p><b style="color:var(--jade)">沒有錯誤。</b></p>') +
          (r.warnings.length ? '<h4 class="sec">提醒（' + r.warnings.length + '）</h4><ul>' + r.warnings.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul>' : '') +
          '<div class="mbtns"><button class="btn" onclick="closeModal()">關閉</button></div>');
      }).catch(fail);
    };
  });
  $$('[data-pv]').forEach(function (b) { b.onclick = function () { teacherPreview(+b.dataset.pv); }; });
}
function teacherPreview(ch) {
  loading('展開預覽');
  call('apiTeacherPreview', S.teacher, ch).then(function (d) {
    S.guestBak = S.guest; S.guest = true; S.bt = null; S.chap = d; S.ans = {}; renderChapter();
  }).catch(fail);
}

