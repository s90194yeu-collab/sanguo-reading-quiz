#!/usr/bin/env node
/**
 * 將三國演義閱讀檢測網站打包為 GitHub Pages 靜態前端（輸出至 docs/）：
 * 1. 解碼 img_*.html 內嵌 base64 插圖至 assets/illus/*.jpg（省去 apiImage RPC）
 * 2. 透過真實伺服器邏輯載入 120 回 packs/*.json、Lore.gs 與 Seed.gs，輸出無答案靜態 JSON 至 docs/data/
 * 3. 組裝 docs/index.html、docs/app.css、docs/app.js（對接 GAS doPost JSON API）
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { makeEnv } = require('../tests/gasmock');

const ROOT = path.resolve(__dirname, '..');
const DOCS = path.join(ROOT, 'docs');
const DATA = path.join(DOCS, 'data');
const CH_DIR = path.join(DATA, 'ch');
const ILLUS_DIR = path.join(ROOT, 'assets', 'illus');
const GAS_API = 'https://script.google.com/macros/s/AKfycbzvM0xQbG5rCua7cbI0r4VsSvZK0yjfPbBYRh3tSZAkIQJAEB5lN4D4_7S1pETciLaS/exec';
const RAW_ILLUS = 'https://raw.githubusercontent.com/s90194yeu-collab/sanguo-reading-quiz/main/assets/illus/';

fs.mkdirSync(CH_DIR, { recursive: true });
fs.mkdirSync(ILLUS_DIR, { recursive: true });

// 1. 解碼所有 img_*.html 至 assets/illus/*.jpg
const imgHtmls = fs.readdirSync(ROOT).filter(f => /^img_\d+_\d+\.html$/.test(f)).sort();
let imgCount = 0;
for (const f of imgHtmls) {
  const b64 = fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\s+/g, '');
  const outName = f.replace(/\.html$/, '.jpg');
  fs.writeFileSync(path.join(ILLUS_DIR, outName), Buffer.from(b64, 'base64'));
  imgCount++;
}
console.log(`Decoded ${imgCount} chapter illustrations -> assets/illus/*.jpg`);

// 2. 在記憶體模擬環境載入所有 120 回內容包
const { ctx } = makeEnv('');
ctx.setupSheets();

const packDir = path.join(ROOT, 'packs');
const packFiles = fs.readdirSync(packDir).filter(f => f.endsWith('.json')).sort((a, b) => {
  const ja = JSON.parse(fs.readFileSync(path.join(packDir, a), 'utf8'));
  const jb = JSON.parse(fs.readFileSync(path.join(packDir, b), 'utf8'));
  return (ja['回'] || 0) - (jb['回'] || 0);
});

let imported = 0;
for (const f of packFiles) {
  const j = JSON.parse(fs.readFileSync(path.join(packDir, f), 'utf8'));
  // 若已有 SEED 第 1–5 回，保留完整 packs 資料覆蓋
  const res = ctx.importPack(j, 'import', true);
  if (!res || !res.ok) throw new Error(`Import failed for ${f}: ${JSON.stringify(res)}`);
  imported++;
}
ctx.clearContentCache();
console.log(`Imported ${imported} chapter packs into build environment`);

// 3. 輸出 docs/data/catalog.json
const initObj = ctx.fastBootInit_(null);
const catalogObj = {
  title: initObj.title,
  subtitle: initObj.subtitle,
  about: initObj.about,
  chapters: initObj.home.chapters.map(c => ({ ch: c.ch, num: c.num, title: c.title, qn: c.qn }))
};
fs.writeFileSync(path.join(DATA, 'catalog.json'), JSON.stringify(catalogObj));

// 4. 輸出共用 art.json 與 120 回去答案靜態 JSON（docs/data/ch/<ch>.json）
fs.writeFileSync(path.join(DATA, 'art.json'), JSON.stringify(ctx.artData_()));
for (const c of catalogObj.chapters) {
  const chData = ctx.apiGuestChapter(c.ch);
  delete chData.art;
  const fullTxt = (chData.paras || []).map(p => p.t || '').join('\n');
  chData.people = (chData.people || []).filter(p => {
    if (fullTxt.includes(p.name)) return true;
    return (p.alias || []).some(a => a && fullTxt.includes(a));
  });
  // 將 embed:img_X_Y 改為直連 CDN 圖檔，省去 apiImage 呼叫
  chData.ill = (chData.ill || []).map(x => {
    if (x.url && x.url.startsWith('embed:')) {
      return Object.assign({}, x, { url: RAW_ILLUS + x.url.slice(6) + '.jpg' });
    }
    return x;
  });
  if (chData.qs !== undefined) throw new Error(`Security check failed: qs leaked in ch ${c.ch}`);
  fs.writeFileSync(path.join(CH_DIR, `${c.ch}.json`), JSON.stringify(chData));
}
console.log(`Generated ${catalogObj.chapters.length} static chapter JSONs (zero answer keys)`);

// 5. 輸出 docs/data/codex.json 與 docs/data/atlas.json
const codexObj = ctx.apiGuestCodex();
fs.writeFileSync(path.join(DATA, 'codex.json'), JSON.stringify(codexObj));
const atlasObj = ctx.apiGuestAtlas();
fs.writeFileSync(path.join(DATA, 'atlas.json'), JSON.stringify(atlasObj));
console.log(`Generated codex.json (bios=${codexObj.lore.bios.length}, people=${codexObj.people.length}) & atlas.json (places=${atlasObj.places.length})`);

// 6. 組裝 docs/app.css 與 docs/app.js
const rawCss = fs.readFileSync(path.join(ROOT, 'css.html'), 'utf8')
  .replace(/^\s*<style[^>]*>/i, '')
  .replace(/<\/style>\s*$/i, '');
fs.writeFileSync(path.join(DOCS, 'app.css'), rawCss);

const indexHtml = fs.readFileSync(path.join(ROOT, 'Index.html'), 'utf8');
const jsNames = (indexHtml.match(/<\?!= include\('([^']+)'\) \?>/g) || [])
  .map(s => s.match(/'([^']+)'/)[1])
  .filter(n => n.startsWith('js_'));
let appJs = `window.__GAS_API = ${JSON.stringify(GAS_API)};\n`;
for (const name of jsNames) {
  appJs += `\n/* === ${name} === */\n` + fs.readFileSync(path.join(ROOT, `${name}.html`), 'utf8') + '\n';
}
fs.writeFileSync(path.join(DOCS, 'app.js'), appJs);

const ver = crypto.createHash('md5').update(rawCss + appJs).digest('hex').slice(0, 8);

// 7. 產出乾淨的 docs/index.html
const outHtml = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${catalogObj.title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=LXGW+WenKai+TC:wght@400;700&family=Noto+Serif+TC:wght@400;600;900&family=Noto+Sans+TC:wght@400;700&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
<noscript><link href="https://fonts.googleapis.com/css2?family=LXGW+WenKai+TC:wght@400;700&family=Noto+Serif+TC:wght@400;600;900&family=Noto+Sans+TC:wght@400;700&display=swap" rel="stylesheet"></noscript>
<link rel="stylesheet" href="app.css?v=${ver}">
<script src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js" async defer></script>
<script src="https://accounts.google.com/gsi/client" async defer></script>
</head>
<body>
<header class="top">
  <div class="brand" id="brand"><div class="seal">演義</div><div><h1 id="siteTitle">${catalogObj.title}</h1><small id="siteSub">${catalogObj.subtitle}</small></div></div>
  <div class="tools">
    <button class="tbtn" id="btnMusic" title="背景琴音">琴音</button>
    <button class="tbtn on" id="btnSfx" title="點選音效">音效</button>
    <button class="tbtn" id="btnAbout" title="製作與版權說明">說明</button>
    <span class="who" id="who"></span>
    <button class="tbtn hidden" id="btnTeacher">教師後台</button>
    <button class="tbtn hidden" id="btnHome">目錄</button>
    <button class="tbtn hidden" id="btnLogout">登出</button>
  </div>
</header>
<main id="view"><div class="loading">展卷中</div></main>
<div id="modal"></div>
<div id="toast"></div>
<script src="app.js?v=${ver}"></script>
</body>
</html>
`;
fs.writeFileSync(path.join(DOCS, 'index.html'), outHtml);
fs.writeFileSync(path.join(DOCS, '.nojekyll'), '');
console.log(`Built GitHub Pages site in docs/ (v=${ver})`);
