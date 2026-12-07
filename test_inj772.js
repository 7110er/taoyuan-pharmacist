/* =====================================================================
   v7.7.2｜全人用藥教育「深度照護表現」（2026-12-07 Sean 裁決）
   資料：本站後台自行彙總「儀表板用_全人用藥教育」（網頁名稱「全人用藥教育本站彙總」）——
     由照護平台「照護紀錄」去識別彙總；不讀照護平台月報。
   計分同臨床藥學服務（kdxScore），件數改用加權件數：面向評估、藥師查核、教回逐項三項都完成＝2，
     完成一或兩項＝1，都沒有＝0（D10）。
   三組：A 疾病（照護平台疾病面向，橫向模組不列；D8）、B 病房／科別、C 裝置技巧（藥品代碼對到裝置品項；D9）。
   ===================================================================== */
var HCD = { T: ['全人用藥教育本站彙總', '儀表板用_全人用藥教育'], SRC: /LINE@教學資源|1110607/, P: null,
  LINES: [
    { name: '疾病', dim: '人員×面向', ok: function (k) { return HC_DIS.indexOf(k) >= 0 || HC_DIS.some(function (c) { return HC_PACKNAME[c] === k; }); }, lab: function (k) { return HC_PACKNAME[k] || k; } },
    { name: '病房', dim: '人員×病房', ok: function (k) { return /^(\d{1,2}[A-Z]{0,2}\d?|[A-Z]{0,2}ICU\d?|RCC|ER)$/i.test(k); }, lab: function (k) { return k; }, none: '本期沒有病房碼（照護平台病房欄目前填的是科別名稱）。' }, /* 2026-12-07 Sean：病房只接受病房碼格式 */
    { name: '科別', dim: '人員×科別', ok: function (k) { return !/^(未填|不適用|（空白）)/.test(k); }, lab: function (k) { return k; } },
    { name: '裝置技巧', dim: '人員×裝置', ok: function () { return true; }, lab: function (k) { return k; } }
  ] };
function hcdLoad() {
  if (HCD.P) return HCD.P;
  var k = kdFindKey(HCD.T, HCD.SRC);
  if (!k) return Promise.reject({ code: 'NO_KEY', message: '「全人用藥教育本站彙總」分頁尚未開放' });
  return (HCD.P = axLoad(k).then(function (src) {
    var c = src.cols, I = { ym: axCol(c, /^年月/), dim: axCol(c, /^維度/), key: axCol(c, /^鍵/), n: axCol(c, /^件數/), w: axCol(c, /^加權件數/), at: axCol(c, /^計算時間/) };
    if (I.ym < 0 || I.dim < 0 || I.key < 0 || I.n < 0 || I.w < 0) throw { message: '「全人用藥教育本站彙總」欄位與規格不符' };
    var M = { idx: {}, at: '' };
    src.rows.forEach(function (r) { var ym = String(r[I.ym] || '').trim(); if (!/^\d{4}-\d{2}$/.test(ym)) return; var d = String(r[I.dim] || '').trim(), k = String(r[I.key] || '').trim(); ((M.idx[ym] = M.idx[ym] || {})[d] = M.idx[ym][d] || {})[k] = { n: +r[I.w] || 0, c: +r[I.n] || 0 }; var at = I.at >= 0 ? String(r[I.at] || '') : ''; if (at > M.at) M.at = at; });
    return M;
  }, function (e) { HCD.P = null; throw e; }));
}
function hcdCube(M, L, yms) {
  var C = {};
  yms.forEach(function (ym) { var d = (M.idx[ym] || {})[L.dim] || {}; Object.keys(d).forEach(function (k) { var i = k.indexOf('｜'); if (i < 0) return; var w = k.slice(0, i), it = k.slice(i + 1); if (!w || w === '（空白）' || !it || !L.ok(it)) return; var v = d[k].n; if (!v) return; (C[it] = C[it] || {})[w] = (C[it][w] || 0) + v; }); });
  return C;
}
function hcdSum(M, yms, dim, key, f) { var t = 0; yms.forEach(function (ym) { var o = ((M.idx[ym] || {})[dim] || {})[key]; if (o) t += o[f || 'c']; }); return t; }
function hcdCard(view, yms, lab) {
  var sec = axEl('section', 'chart ax-card kd-card kdx-card'); sec.dataset.ax = 'hcDeep'; view.appendChild(sec);
  ccSecHead(sec, '深度照護表現｜' + lab, '依疾病、病房、科別與裝置技巧，列出本期投入最多的同仁',
    '<b>本期表現突出</b>：同一組內，本期有紀錄的項目共 n 項，每項滿分 100÷n 分；該項加權件數最多的同仁得滿分，其他同仁依比例得分。各項得分加總後取前 3 名（第 3 名同分者一併列出），依分數高低排列，畫面不顯示分數。<br><b>本期表現專精</b>：本期加權件數最多的 3 個項目，各列出該項最多的同仁（同數並列）。<br><b>加權件數</b>：面向評估、藥師查核、教回三項都完成算 2 件；完成一或兩項算 1 件；三項都沒有不計。教回完成＝教回逐項有答對、部分答對或答錯的紀錄，或教回結果為完全或部分理解。<br><b>病房</b>：只採病房碼（如 7B、ICU）。<br><b>項目</b>：疾病只列疾病面向（特殊製劑、用藥指導未分面向等橫向模組不列）；裝置技巧＝紀錄的藥品對到「裝置品項屬性」的型號。<br><b>資料</b>：本站後台由照護平台「照護紀錄」去識別彙總，每日更新；與照護平台月報定義不同，數字可能不一致。<br><b>限制</b>：以件數計分，排班多的同仁較容易列入；只有 1 件的項目也算一項。面向評估與藥師查核自 2026-12-04 起才有資料，之前的紀錄最多算 1 件。');
  var grid = axEl('div', 'kd-grid'); sec.appendChild(grid); grid.appendChild(axEl('div', 'state', '載入中…'));
  Promise.all([hcdLoad(), kdOptOut()]).then(function (r) {
    var M = r[0], opt = r[1]; grid.innerHTML = '';
    var rec = hcdSum(M, yms, '全部', '紀錄'), visits = hcdSum(M, yms, '全部', '人次'), full = hcdSum(M, yms, '完成', '三項', 'n'), ppl = {};
    yms.forEach(function (ym) { Object.keys((M.idx[ym] || {})['人員'] || {}).forEach(function (w) { if (w !== '（空白）') ppl[w] = 1; }); });
    sec.insertBefore(axEl('p', 'kd-team', '本期 ' + Object.keys(ppl).length + ' 位同仁、' + visits + ' 人次（' + rec + ' 筆紀錄；三項都完成 ' + full + ' 筆）。資料計算 ' + (M.at || '—') + '。'), grid);
    var cnt = 0;
    HCD.LINES.forEach(function (L) {
      var R = kdxScore(hcdCube(M, L, yms)), t = axEl('article', 'kd-tile'); t.appendChild(axEl('h4', '', L.name));
      if (!R.n) { t.appendChild(axEl('p', 'ax-muted', L.none || '本期沒有可計分的紀錄。')); grid.appendChild(t); return; }
      var b1 = axEl('div', 'kd-row'); b1.appendChild(axEl('span', 'kd-lab', '本期表現突出')); var c1 = axEl('div', 'kd-chips'); kdxNames(c1, R.top, opt, 'hl'); b1.appendChild(c1); t.appendChild(b1);
      var b2 = axEl('div', 'kd-row'); b2.appendChild(axEl('span', 'kd-lab', '本期表現專精')); var ul = axEl('ul', 'kdx-spec');
      R.spec.forEach(function (s) { var li = axEl('li', ''); li.appendChild(axEl('span', 'kdx-it', L.lab(s.item))); var cc = axEl('span', 'kd-chips'); kdxNames(cc, s.who, opt, 'up'); li.appendChild(cc); ul.appendChild(li); });
      b2.appendChild(ul); t.appendChild(b2); t.appendChild(axEl('small', 'kd-teamv', '本期 ' + R.n + ' 項、加權 ' + R.N + ' 件、' + R.people + ' 位同仁'));
      grid.appendChild(t); cnt++;
    });
    if (opt.configured && !opt.ok) sec.appendChild(axEl('p', 'pc-basic', '「肯定顯示設定」讀取失敗，本期名單暫以人數呈現。'));
  }, function (e) { grid.innerHTML = ''; grid.appendChild(axEl('div', 'state', e && e.code === 'NO_KEY' ? '「全人用藥教育本站彙總」分頁尚未開放（控制台「分頁開放」）。' : '深度照護表現資料暫時無法載入：' + ((e && e.message) || e))); });
  return sec;
}

function hcxDraw() {
  var box = $('charts'); if (!box || !HCX.H) return; var bar = box.querySelector(':scope > .hcx-bar'), view = box.querySelector(':scope > .hcx-view'); if (!bar || !view) return;
  bar.innerHTML = ''; view.innerHTML = '';
  var tabs = axEl('div', 'v7-tabs'); [['month', '每月成效監測'], ['quarter', '每季品質檢討'], ['analysis', '分析（全部圖卡）']].forEach(function (z) { var b = axEl('button', 'v7-tab' + (HCX.view === z[0] ? ' on' : ''), z[1]); b.type = 'button'; b.setAttribute('aria-pressed', HCX.view === z[0] ? 'true' : 'false'); b.addEventListener('click', function () { HCX.view = z[0]; hcxDraw(); }); tabs.appendChild(b); }); bar.appendChild(tabs);
  var ctl = axEl('div', 'ax-bar'), tools = axEl('div', 'v7-tools'); bar.appendChild(ctl); bar.appendChild(tools);
  var ss = hcxSrcSel(); if (ss) ctl.appendChild(ss);
  box.classList.remove('mq-on', 'ccx-on', 'v7-mode'); box.classList.toggle('hcx-on', HCX.view !== 'analysis');
  if ((HC.st.src || 'ALL') !== 'ALL') tools.appendChild(axEl('span', 'v7-hint', '目前只顯示「' + (HC_SRC_TXT[HC.st.src] || HC.st.src) + '」來源；人次管制界限與核對碼為全部來源。'));
  if (HCX.view === 'analysis') { tools.appendChild(axEl('span', 'v7-hint', '分析：本期總覽 → 人次管制圖 → 新版指標趨勢 → 疾病矩陣 → 歷年 → 完整指標 → 資料品質；各卡可自選統計期間。')); return; }
  var pb = axEl('button', 'v7-btn', '列印本檢視'); pb.type = 'button'; pb.addEventListener('click', function () { hcxPrint(view); }); tools.appendChild(pb);
  var cb = axEl('button', 'v7-btn', '匯出彙總 CSV'); cb.type = 'button'; cb.title = '只匯出彙總表與指標磚，不含姓名、病歷號與照護內容'; cb.addEventListener('click', function () { hcxCsv(view); }); tools.appendChild(cb);
  try { if (HCX.view === 'month') hcxMonth(view, ctl); else hcxQuarter(view, ctl); } catch (e) { if (window.console) console.error(e); view.appendChild(axEl('div', 'state', '檢視產生失敗：' + (e && e.message || e))); }
  /* v7.7.2 深度照護表現：放在頁底「怎麼算」之前 */
  try { var dy = HCX.view === 'month' ? (HCX.ym ? [HCX.ym] : []) : (HCX.q ? mqQMonths(HCX.q) : []); if (dy.length) { var tm = view.querySelector(':scope > details.tx-method'), hs = hcdCard(view, dy, HCX.view === 'month' ? ccYmLab(HCX.ym) : ccxQLab(HCX.q)); if (tm) view.insertBefore(hs, tm); } } catch (e2) { if (window.console) console.error(e2); }
}
