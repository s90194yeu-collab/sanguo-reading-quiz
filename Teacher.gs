/* 三國演義閱讀檢測：教師後台、註釋、插圖（Apps Script 會把所有 .gs 合在同一個全域範圍執行） */
/* ---------- 教師後台 ---------- */
function apiTeacherLogin(pw) {
  var set = getSettings_();
  if (!str_(pw) || str_(pw) !== str_(set['教師密碼'])) throw new Error('教師密碼錯誤');
  return { token: issueTeacher_('').token, tdata: teacherData_({ lite: true, ch: 1 }) };
}

/** 驗證 Google id_token 並取回已驗證的 email */
function verifyGoogleIdToken_(idToken, cid) {
  idToken = str_(idToken);
  if (!idToken) throw new Error('缺少 Google 登入憑證');
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('Google 身分驗證失敗，請重試');
  var info = JSON.parse(res.getContentText() || '{}');
  if (str_(info.aud) !== cid) throw new Error('Google Client ID 不符');
  if (!(info.email_verified === true || str_(info.email_verified).toLowerCase() === 'true')) throw new Error('Google 信箱尚未通過驗證');
  if (info.exp && Number(info.exp) * 1000 < Date.now()) throw new Error('Google 登入憑證已過期，請重新登入');
  var email = str_(info.email).toLowerCase();
  if (!email) throw new Error('無法取得 Google 信箱');
  return email;
}

/** 依已驗證 Google email 發給教師或學生權杖 */
function loginByGoogleEmail_(email, set, liteOnly) {
  if (isTeacherEmail_(email, set)) {
    var t = issueTeacher_(email);
    var out = { teacher: true, token: t.token, email: email, teacherSchool: t.school };
    if (!liteOnly) out.tdata = teacherData_({ lite: true, ch: 1 });
    return out;
  }
  var rosterRows = rows_(SHEET.ROSTER), byMail = findByEmail_(email, rosterRows);
  if (byMail) {
    var iss = issueStudent_(byMail);
    if (!liteOnly) iss.home = homeData_(iss.user.account, rosterRows, byMail);
    iss.email = email;
    return iss;
  }
  throw new Error('帳號 ' + email + ' 不是教師信箱，也尚未登錄在學生名單中');
}

/** 前端 Google Identity Services 登入：驗證 id_token，教師信箱進後台並全解鎖，學生信箱比對名單登入 */
function apiGoogleLogin(idToken) {
  var set = getSettings_(), cid = str_(set['Google登入ClientID']);
  if (!cid) throw new Error('尚未設定 Google 登入 Client ID');
  var email = verifyGoogleIdToken_(idToken, cid);
  return loginByGoogleEmail_(email, set, false);
}

/** OAuth 2.0 Authorization Code 回呼（供 Apps Script 公開網址跳轉登入使用） */
function handleGoogleOAuthCallback_(param) {
  try {
    verify_(str_(param.state), 'oauth');
    var set = getSettings_(), cid = str_(set['Google登入ClientID']), csec = oauthSecret_(set), redir = oauthRedirectUri_();
    if (!cid || !csec || !redir) throw new Error('尚未完整設定 Google OAuth');
    var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', {
      method: 'post',
      payload: { code: str_(param.code), client_id: cid, client_secret: csec, redirect_uri: redir, grant_type: 'authorization_code' },
      muteHttpExceptions: true
    });
    var body = JSON.parse(res.getContentText() || '{}');
    if (res.getResponseCode() !== 200 || !body.id_token) throw new Error('Google 登入驗證失敗，請重試');
    var email = verifyGoogleIdToken_(body.id_token, cid);
    var out = loginByGoogleEmail_(email, set, true);
    var notice = out.teacher
      ? ('歡迎' + (out.teacherSchool ? ' ' + out.teacherSchool : '') + ' 教師 ' + email)
      : ('已用 ' + email + ' 登入');
    return { token: out.token, notice: notice };
  } catch (e) {
    return { error: str_(e.message || e) };
  }
}

/** 教師後台：清除指定學生密碼，讓學生下次登入自行重設 */
function apiTeacherResetPw(token, account) {
  verify_(token, 't');
  account = str_(account);
  if (!account) throw new Error('請輸入要清除密碼的學生帳號或學號');
  var hit = findStudent_(account);
  if (!hit) throw new Error('查無學生帳號：' + account);
  sh_(SHEET.ROSTER).getRange(hit.row, 2).setValue('');
  return { ok: true, account: str_(hit.r[0]), name: str_(hit.r[2]), cls: str_(hit.r[3]), school: str_(hit.r[7]) || DEFAULT_SCHOOL };
}

function delByAccount_(sheetName, colIdx, accLower) {
  var sh = sh_(sheetName);
  if (!sh || sh.getLastRow() < 2) return 0;
  var data = rows_(sheetName), n = 0;
  for (var i = data.length - 1; i >= 0; i--) {
    if (str_(data[i][colIdx]).toLowerCase() === accLower) { sh.deleteRow(i + 2); n++; }
  }
  return n;
}

/** 教師後台：刪除指定學生名單與所有相關作答／存檔／訂正／提問資料 */
function apiTeacherDelStudent(token, account) {
  verify_(token, 't');
  account = str_(account);
  if (!account) throw new Error('請輸入要刪除的學生帳號或學號');
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var hit = findStudent_(account);
    if (!hit) throw new Error('查無學生帳號：' + account);
    var acc = str_(hit.r[0]), accLower = acc.toLowerCase();
    var info = { ok: true, account: acc, name: str_(hit.r[2]), cls: str_(hit.r[3]), school: str_(hit.r[7]) || DEFAULT_SCHOOL };
    info.removed = {
      roster: delByAccount_(SHEET.ROSTER, 0, accLower),
      save: delByAccount_(SHEET.SAVE, 0, accLower),
      log: delByAccount_(SHEET.LOG, 1, accLower),
      fix: delByAccount_(SHEET.FIX, 0, accLower),
      ask: delByAccount_(SHEET.ASK, 1, accLower),
      comment: delByAccount_(SHEET.COMMENT, 2, accLower)
    };
    SpreadsheetApp.flush();
    return info;
  } finally { lock.releaseLock(); }
}

/** 一次掃描原文與題庫建立教師後台章題摘要（避免 N×chapterFull_ 重複讀表，並分塊快取） */
function teacherChapters_() {
  var hit = cacheGet_('tch_chaps');
  if (hit) return hit;
  var meta = {}, paras = {};
  rows_(SHEET.TEXT).forEach(function (r) {
    var ch = Number(r[0]); if (!ch) return;
    if (!meta[ch]) meta[ch] = { ch: ch, num: str_(r[1]), title: str_(r[2]) };
    (paras[ch] = paras[ch] || {})[Number(r[3])] = str_(r[4]).replace(/^〔詩〕/, '');
  });
  var qsByCh = {};
  rows_(SHEET.QB).forEach(function (r) {
    var ch = Number(r[0]); if (!ch) return;
    var para = Number(r[10]) || 0, pt = (paras[ch] && paras[ch][para]) || '';
    var q = { no: Number(r[1]), type: str_(r[2]), stem: str_(r[3]), ans: str_(r[8]).toUpperCase(), para: para,
      paraText: pt.slice(0, 60) };
    if (pt.length > 60) q.paraMore = 1;
    (qsByCh[ch] = qsByCh[ch] || []).push(q);
  });
  var dn = drawN_(getSettings_()), chs = Object.keys(meta).map(Number).sort(function (a, b) { return a - b; });
  var list = [], cat = [];
  chs.forEach(function (ch) {
    var m = meta[ch], qs = (qsByCh[ch] || []).sort(function (a, b) { return a.no - b.no; }), qn = Math.min(qs.length, dn);
    list.push({ ch: ch, num: m.num, title: m.title, qn: qn, qs: qs });
    cat.push({ ch: ch, num: m.num, title: m.title, qn: qn });
  });
  cachePut_('catalog', cat, 21600);
  cachePut_('tch_chaps', list, 21600);
  return list;
}

/** 僅建立單一回的題目與段落摘要（供教師後台首屏 lite 模式秒開，不必一次掃描全書 120 回原文） */
function chapterQMetaOne_(ch) {
  var f = chapterFull_(ch), pmap = {};
  (f.paras || []).forEach(function (p) { pmap[p.i] = str_(p.t).replace(/^〔詩〕/, ''); });
  return (f.qs || []).map(function (q) {
    var pt = pmap[q.para] || '';
    var o = { no: q.no, type: q.type, stem: q.stem, ans: q.ans, para: q.para, paraText: pt.slice(0, 60) };
    if (pt.length > 60) o.paraMore = 1;
    return o;
  });
}

function saveObjNoDraft_(r) {
  var j = function (v) { try { return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  return { account: str_(r[0]), ch: Number(r[1]), submitted: yes_(r[3]), first: r[4] === '' ? null : Number(r[4]),
    best: r[5] === '' ? null : Number(r[5]), last: r[6] === '' ? null : Number(r[6]), tries: Number(r[7]) || 0,
    lastAns: j(r[8]), firstTime: str_(r[9]), lastTime: str_(r[10]), updated: str_(r[11]),
    spent: Number(r[12]) || 0, opened: str_(r[13]) };
}

function teacherData_(opts) {
  opts = opts || {};
  var roster = rows_(SHEET.ROSTER).filter(function (r) { return str_(r[0]); }).map(function (r) {
    return { account: str_(r[0]), name: str_(r[2]), cls: str_(r[3]), seat: str_(r[4]), kind: str_(r[6]) || '名單',
      school: str_(r[7]) || DEFAULT_SCHOOL, last: str_(r[9]), pwSet: !!str_(r[1]) };
  });
  var saves = rows_(SHEET.SAVE).filter(function (r) { return str_(r[0]); }).map(saveObjNoDraft_);
  var chapters;
  if (opts.lite) {
    var cachedAll = cacheGet_('tch_chaps');
    if (cachedAll) {
      var activeCh0 = Number(opts.ch) || (cachedAll[0] && cachedAll[0].ch) || 1;
      chapters = cachedAll.map(function (c) {
        return c.ch === activeCh0 ? c : { ch: c.ch, num: c.num, title: c.title, qn: c.qn };
      });
    } else {
      var cats = catalog_(), activeCh = Number(opts.ch) || (cats[0] && cats[0].ch) || 1;
      chapters = cats.map(function (c) {
        return c.ch === activeCh
          ? { ch: c.ch, num: c.num, title: c.title, qn: c.qn, qs: chapterQMetaOne_(activeCh) }
          : { ch: c.ch, num: c.num, title: c.title, qn: c.qn };
      });
    }
  } else {
    chapters = teacherChapters_();
  }
  var fixes = rows_(SHEET.FIX).filter(function (r) { return str_(r[0]); }).map(function (r) { return { account: str_(r[0]), ch: Number(r[1]), no: Number(r[2]) }; });
  var out = { roster: roster, saves: saves, chapters: chapters, anns: annAll_(), fixes: fixes, time: now_() };
  if (opts.lite) out.lite = true;
  return out;
}

function apiTeacherData(token, opts) {
  verify_(token, 't');
  return teacherData_(opts);
}

/** 背景補齊全回題庫摘要（不含已截斷的長段全文，供切換回次／學生明細／匯出使用） */
function apiTeacherQMeta(token) {
  verify_(token, 't');
  var out = {};
  teacherChapters_().forEach(function (c) { out[c.ch] = c.qs; });
  return out;
}

/** 點開「最需要講解的段落」時才讀取完整段落原文 */
function apiTeacherPara(token, ch, para) {
  verify_(token, 't'); ch = Number(ch); para = Number(para);
  var f = chapterFull_(ch);
  var pr = f.paras.filter(function (x) { return x.i === para; })[0];
  return pr ? pr.t.replace(/^〔詩〕/, '') : '';
}

/* ---------- 教師：公告 ---------- */
function apiTeacherSaveAnn(token, a) {
  verify_(token, 't'); a = a || {};
  var title = str_(a.title).slice(0, 60); if (!title) throw new Error('請填標題');
  var chs = (a.chs || []).map(Number).filter(Boolean).join(',');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var s = sh_(SHEET.ANN), data = rows_(SHEET.ANN), id = str_(a.id);
    var row = [id || ('A' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), now_(), str_(a.to) || '全部', title, str_(a.body).slice(0, 1000), chs, str_(a.due), a.pin ? '是' : ''];
    s.getRange('A:A').setNumberFormat('@'); s.getRange('F:G').setNumberFormat('@');
    for (var i = 0; i < data.length; i++) if (id && str_(data[i][0]) === id) { row[1] = str_(data[i][1]); s.getRange(i + 2, 1, 1, 8).setValues([row]); return annAll_(); }
    s.appendRow(row);
    return annAll_();
  } finally { lock.releaseLock(); }
}
function apiTeacherDelAnn(token, id) {
  verify_(token, 't');
  var data = rows_(SHEET.ANN);
  for (var i = data.length - 1; i >= 0; i--) if (str_(data[i][0]) === str_(id)) sh_(SHEET.ANN).deleteRow(i + 2);
  return annAll_();
}

/* ---------- 教師：題庫管理 ---------- */
function apiTeacherQs(token, ch) {
  verify_(token, 't'); ch = Number(ch);
  var f = chapterFull_(ch);
  return { ch: ch, num: f.num, title: f.title, nParas: f.paras.length, qs: f.qs };
}
function apiTeacherSaveQ(token, q) {
  verify_(token, 't'); q = q || {};
  var ch = Number(q.ch), stem = str_(q.stem), opts = (q.opts || []).map(str_), ans = str_(q.ans).toUpperCase();
  if (!ch) throw new Error('回次錯誤');
  if (!stem) throw new Error('請填題幹');
  if (opts.length !== 4 || opts.some(function (o) { return !o; })) throw new Error('四個選項都要填');
  if ('ABCD'.indexOf(ans) < 0 || ans.length !== 1) throw new Error('答案請選 A～D');
  var type = ['文意理解', '人物', '概念', '劇情', '意象', '修辭'].indexOf(str_(q.type)) >= 0 ? str_(q.type) : '文意理解';
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var s = sh_(SHEET.QB), data = rows_(SHEET.QB), no = Number(q.no) || 0, max = 0;
    var row = [ch, no, type, stem, opts[0], opts[1], opts[2], opts[3], ans, str_(q.exp), Number(q.para) || '', str_(q.who)];
    for (var i = 0; i < data.length; i++) {
      if (Number(data[i][0]) !== ch) continue;
      max = Math.max(max, Number(data[i][1]) || 0);
      if (no && Number(data[i][1]) === no) { if (q.who === undefined) row[11] = str_(data[i][11]); s.getRange(i + 2, 1, 1, 12).setValues([row]); clearContentCache(); return apiTeacherQs(token, ch); }
    }
    row[1] = max + 1; s.appendRow(row);
    clearContentCache();
    return apiTeacherQs(token, ch);
  } finally { lock.releaseLock(); }
}
function apiTeacherDelQ(token, ch, no) {
  verify_(token, 't'); ch = Number(ch); no = Number(no);
  var data = rows_(SHEET.QB);
  for (var i = data.length - 1; i >= 0; i--) if (Number(data[i][0]) === ch && Number(data[i][1]) === no) sh_(SHEET.QB).deleteRow(i + 2);
  clearContentCache();
  return apiTeacherQs(token, ch);
}

/** 另一種下載：在雲端硬碟產生一份試算表並回傳 xlsx 下載連結 */
function apiTeacherExportDrive(token, sheets, fileName) {
  verify_(token, 't');
  var ss = SpreadsheetApp.create(fileName || ('三國演義閱讀檢測_' + now_().replace(/[\/: ]/g, '')));
  sheets.forEach(function (s, i) {
    var sh = i === 0 ? ss.getSheets()[0].setName(s.name) : ss.insertSheet(s.name);
    if (s.rows.length) {
      var w = s.rows.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
      var data = s.rows.map(function (r) { while (r.length < w) r.push(''); return r; });
      sh.getRange(1, 1, data.length, w).setValues(data);
      sh.getRange(1, 1, 1, w).setFontWeight('bold').setBackground('#efe4cc');
      sh.setFrozenRows(1);
    }
  });
  SpreadsheetApp.flush();
  return { url: 'https://docs.google.com/spreadsheets/d/' + ss.getId() + '/export?format=xlsx', sheetUrl: ss.getUrl() };
}

/** 對話氣泡：每行「類型|說話者|x|y|寬|尾x|尾y|文字」，座標與寬度為圖片寬高的百分比；類型：說／想／吼／白 */
function parseTalk_(v) {
  return str_(v).split(/\n+/).map(function (ln) {
    var a = ln.split('|');
    if (a.length < 8) return null;
    var n = function (i) { return Math.max(0, Math.min(100, Number(a[i]) || 0)); };
    return { k: str_(a[0]).trim(), who: str_(a[1]).trim(), x: n(2), y: n(3), w: n(4) || 30, tx: n(5), ty: n(6), t: a.slice(7).join('|').trim() };
  }).filter(function (b) { return b && b.t; });
}

/** 第1回改為三格漫畫版：以 Seed 內容取代「插圖」工作表第1回的列（其餘回不動），並清除快取 */
function applyComicChapter1() {
  var sh = sh_(SHEET.ILL), data = rows_(SHEET.ILL);
  for (var i = data.length - 1; i >= 0; i--) if (Number(data[i][0]) === 1) sh.deleteRow(i + 2);
  var rows = SEED.illus.filter(function (x) { return x.ch === 1; })
    .map(function (x) { return [x.ch, x.no, x.title, x.after, x.caption, x.prompt, x.url, x.talk || '']; });
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, 8).setValues(rows);
  clearContentCache();
  return rows.length;
}

/** 更新用：把 Seed 裡新增的註釋與專名補進試算表（已有的不動），並清除快取 */
function syncNotesAndNames() {
  var add = function (name, seed, key, row) {
    var have = {}, sh = sh_(name);
    rows_(name).forEach(function (r) { have[key(r[0], r[1])] = 1; });
    var rows = (seed || []).filter(function (x) { return !have[key(x.ch, x.w)]; }).map(row);
    if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
    return rows.length;
  };
  var k = function (c, w) { return (Number(c) || 0) + '|' + str_(w); };
  var n1 = add(SHEET.NOTE, SEED.notes, k, function (x) { return [x.ch, x.w, x.zy, x.exp]; });
  var n2 = add(SHEET.NAME, SEED.names, k, function (x) { return [x.ch, x.w, x.k, x.note]; });
  clearContentCache();
  return '新增註釋 ' + n1 + ' 條、專名 ' + n2 + ' 條';
}

/* ---------- 學生標記看不懂的詞語 → 教師加註 ---------- */
function apiAskWord(token, ch, para, word) {
  var p = authAny_(token); if (p.r === 't') return { ok: true, skipped: true };
  ch = Number(ch); word = str_(word).replace(/[\s，。、；：？！「」『』（）]/g, '').slice(0, 12);
  if (!ch || word.length < 1) throw new Error('請選取要詢問的詞語');
  var a = str_(p.a).toLowerCase(), mine = 0;
  var data = rows_(SHEET.ASK);
  for (var i = 0; i < data.length; i++) {
    if (str_(data[i][1]).toLowerCase() !== a || Number(data[i][4]) !== ch) continue;
    if (str_(data[i][6]) === word) return { ok: true, dup: true };
    mine++;
  }
  if (mine >= 40) throw new Error('本回已標記很多詞語了，先請老師整理吧');
  var st = findStudent_(p.a), u = st ? userObj_(st.r) : { name: '', cls: '' };
  sh_(SHEET.ASK).appendRow([now_(), p.a, u.name, u.cls, ch, Number(para) || '', word]);
  return { ok: true };
}
function apiTeacherWords(token) {
  verify_(token, 't');
  var noted = {};
  rows_(SHEET.NOTE).forEach(function (r) { noted[Number(r[0]) + '|' + str_(r[1])] = 1; });
  var g = {};
  rows_(SHEET.ASK).forEach(function (r) {
    var ch = Number(r[4]), w = str_(r[6]); if (!ch || !w) return;
    var k = ch + '|' + w, x = g[k] = g[k] || { ch: ch, w: w, n: 0, cls: {}, paras: {}, last: '' };
    x.n++; if (str_(r[3])) x.cls[str_(r[3])] = 1; if (Number(r[5])) x.paras[Number(r[5])] = 1;
    var t = str_(r[0]); if (t > x.last) x.last = t;
  });
  var list = Object.keys(g).map(function (k) {
    var x = g[k]; return { ch: x.ch, w: x.w, n: x.n, cls: Object.keys(x.cls), paras: Object.keys(x.paras).map(Number), last: x.last, noted: !!noted[k] };
  });
  list.sort(function (a, b) { return (a.noted - b.noted) || b.n - a.n || a.ch - b.ch; });
  return { words: list, chapters: catalog_().map(function (c) { return { ch: c.ch, num: c.num }; }) };
}
function apiTeacherAddNote(token, x) {
  verify_(token, 't'); x = x || {};
  var ch = Number(x.ch), w = str_(x.w), exp = str_(x.exp);
  if (!ch || !w) throw new Error('請填回次與詞語');
  if (!exp) throw new Error('請填解釋');
  var data = rows_(SHEET.NOTE), sh = sh_(SHEET.NOTE), row = [ch, w, str_(x.zy), exp];
  var hit = -1;
  for (var i = 0; i < data.length; i++) if (Number(data[i][0]) === ch && str_(data[i][1]) === w) hit = i;
  if (hit >= 0) sh.getRange(hit + 2, 1, 1, 4).setValues([row]); else sh.appendRow(row);
  clearContentCache();
  return apiTeacherWords(token);
}

/** 內嵌插圖：專案內 img_回_序 檔案存放 JPEG 的 base64 */
function apiImage(name) {
  name = str_(name).replace(/^embed:/, '');
  if (!/^img_\d+_\d+$/.test(name)) throw new Error('圖片名稱錯誤');
  return 'data:image/jpeg;base64,' + HtmlService.createHtmlOutputFromFile(name).getContent().replace(/\s+/g, '');
}

/* ---------- 給之後插圖流程用：填入某回某張插圖的網址 ---------- */
function setIllustration(ch, no, urlOrId) {
  var data = rows_(SHEET.ILL);
  for (var i = 0; i < data.length; i++) {
    if (Number(data[i][0]) === Number(ch) && Number(data[i][1]) === Number(no)) {
      sh_(SHEET.ILL).getRange(i + 2, 7).setValue(urlOrId);
      CacheService.getScriptCache().remove('ch_' + ch);
      return true;
    }
  }
  return false;
}

