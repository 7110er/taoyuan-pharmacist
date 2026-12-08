/* =====================================================================
   v7.8.0｜全人用藥教育頁改版（2026-12-08；施工計畫 H2b–H2g，Sean 同意 Q-01～Q-10）
   資料：只讀本站後台「全人用藥教育本站彙總」（由照護平台照護紀錄、問題清單、追蹤、轉介、裝置評估去識別計算；
         測試病人已排除）。指標維度：件數＝分子、加權件數＝分母。不再讀照護平台月報；月報核對碼移除。
   版面：頁首四數字＋資料品質列 → 月：要處理的事、照護流程、待辦存量、查核缺口、人次管制圖、面向對目標、深度照護表現
         → 季：本季重點、評鑑主題佐證、疾病熱圖、病人理解、連貫照護、多重用藥與高齡、場域、橫向服務、深度照護表現
         → 分析：人次長期趨勢、熱圖（自選期間）、完整指標表（可匯出）。
   小分母（全頁一致）：0＝—；1–4 只列件數；5–19 比率附 95% 信賴區間；≥20 比率。
   ===================================================================== */
var HCF = { view: 'month', ym: null, q: null, win: 6, M: null, T: null, dash: null, FROM: '2026-12', NEW: '2026-11', NM: '1900-01' };
var HCF_THEMES = [
  ['交付前主動指導並確認瞭解', [['E-14', '新藥或調整藥品六要素完整說明率'], ['E-04', '教回逐項首次答對率']]],
  ['修正不當用藥行為並留紀錄', [['E-06', '新發現用藥問題（件）'], ['E-08', '問題確認解決率']]],
  ['後續追蹤評估與統計檢討改善', [['E-09', '追蹤到期完成率'], ['E-02', '完整紀錄率（面向評估＋藥師查核＋教回）']]],
  ['多重用藥加強溝通', [['E-12M', '多重用藥病人有加強溝通的比例'], ['E-12P', '列印用藥清單（件）']]],
  ['長期用藥監測', [['E-13', '重複用藥與交互作用查核執行率'], ['E-03', '藥師查核缺口率（越低越好）']]],
  ['多元諮詢管道', [['E-15', '病人來源組成']]]
];
var HCF_RES = [['KEEP', '仍存在（續留）', '#a0aec0'], ['RESOLVED', '已解決', '#38a169'], ['REFERRED', '已轉介', '#3182ce'], ['DECLINED', '病人拒絕', '#d69e2e'], ['NOTPROB', '確認非問題', '#cbd5e0'], ['SKIP', '本次未處理', '#dd6b20']];
var HCF_SKIP = { TIME: '時間不足', ABSENT: '病人不在或無法溝通', NOTREL: '與本次主題無關', OTHER: '他人處理中' };
var HCF_PSRC = { RF: '急症紅旗', TB: '教回', DEV: '裝置操作', BEH: '用藥行為', DRP: '發現問題', SCR: '全人快篩', L0: '藥師查核', L1: '問病人', FU: '追蹤未解決', MAN: '藥師手寫', DRUG: '藥品', CHK: '重複或交互', SAFE: '安全項', CON: '用藥顧慮', VAC: '疫苗' };

/* ---------- 資料存取 ---------- */
function hfYms(M) { return Object.keys(M.idx).filter(function (y) { return /^\d{4}-\d{2}$/.test(y) && y !== HCF.NM; }).sort(); }
function hfDone(M) { var now = ccNowYm(); return hfYms(M).filter(function (y) { return y < now; }); }
function hfV(M, yms, dim, key) { var x = 0, n = 0; yms.forEach(function (ym) { var o = ((M.idx[ym] || {})[dim] || {})[key]; if (o) { x += o.c || 0; n += o.n || 0; } }); return { x: x, n: n }; }
function hfSub(M, yms, dim, pre) { var o = {}; yms.forEach(function (ym) { var d = (M.idx[ym] || {})[dim] || {}; Object.keys(d).forEach(function (k) { if (pre && k.indexOf(pre) !== 0) return; var s = pre ? k.slice(pre.length) : k, z = o[s] || (o[s] = { x: 0, n: 0 }); z.x += d[k].c || 0; z.n += d[k].n || 0; }); }); return o; }
function hfSnap(M) { var ys = Object.keys(M.idx).filter(function (y) { return (M.idx[y] || {})['快照']; }).sort(), y = ys[ys.length - 1]; var d = y ? M.idx[y]['快照'] : {}; var g = function (k) { return d['E-' + k] ? d['E-' + k].c : 0; }; return { ym: y, g: g }; }
function hfNames(M) { var o = { L0: {}, TB: {} }; Object.keys(((M.idx[HCF.NM] || {})['名稱']) || {}).forEach(function (k) { var p = k.split('｜'); if (o[p[0]]) o[p[0]][p[1]] = p.slice(2).join('｜'); }); return o; }
function hfShort(t, n) { t = String(t || ''); n = n || 26; return t.length > n ? t.slice(0, n) + '…' : t; }
function hfPct(o) { return o.n ? o.x / o.n : null; }
function hfTxt(o) { return opSmall(o.x, o.n); }
function hfVal(o) { return !o.n ? '—' : o.n < 5 ? o.x + '／' + o.n : Math.round(o.x / o.n * 1000) / 10 + '%'; }
function hfPk(pk) { return HC_PACKNAME[pk] || pk; }
function hfQ(ym) { return ccxQ(ym); }
function hfQs(M) { var o = {}; hfYms(M).forEach(function (y) { (o[hfQ(y)] = o[hfQ(y)] || []).push(y); }); return o; }
function hfTgt(pk) { var t = HCF.T && HCF.T.rows && HCF.T.rows[pk + '|VOL']; return t && t.v !== null && t.v !== undefined ? +t.v : null; }
function hfMed(a) { return opMed(a); }

/* ---------- 頁首：四個數字＋資料品質 ---------- */
function hfHeader(yms, lab) {
  var M = HCF.M, kp = $('dashKpis'); if (!kp || !M) return; kp.innerHTML = '';
  var all = hfYms(M), last12 = all.slice(-12);
  var tile = function (title, o, foot, spark, isCount) {
    var v = isCount ? String(o.x) : hfVal(o), t = metaTile(title, v, foot, v.length > 8); t.classList.add('hcf-t'); if (!isCount && o.n && o.n < 5) t.classList.add('hcx-acc'); if (!isCount && !o.n) t.classList.add('hcx-none');
    if (spark) { var w = axEl('div', 'hcf-spk'); w.appendChild(pcsSpark(spark, title + '近 12 個月')); t.appendChild(w); }
    kp.appendChild(t);
  };
  var vol = hfV(M, yms, '指標', 'E-01');
  tile('指導人次', vol, lab + '｜同病人同日計 1', last12.map(function (y) { return hfV(M, [y], '指標', 'E-01').x; }), true);
  var e2 = hfV(M, yms.filter(function (y) { return y >= HCF.FROM; }), '指標', 'E-02');
  tile('完整紀錄率', e2, e2.n ? e2.x + '／' + e2.n + ' 筆｜面向評估＋藥師查核＋教回' : '2026 年 12 月起才有此紀錄');
  var e8 = hfV(M, yms, '指標', 'E-08');
  tile('問題確認解決率', e8, e8.n ? e8.x + '／' + e8.n + '｜已關閉＋未結滿 30 天' : '本期沒有關閉或久未結的問題');
  var e9 = hfV(M, yms, '指標', 'E-09');
  tile('追蹤到期完成率', e9, e9.n ? e9.x + '／' + e9.n + ' 筆到期' : '本期沒有到期追蹤');
  setChips([chip('clock', '資料計算 ' + (M.at || '未知') + '｜本站自行由照護紀錄計算，定義見頁底'), chip('lock', '只顯示統計數字；不含病歷號與照護內容；測試病人已排除')]);
}
function hfQuality(host, yms) {
  var M = HCF.M, q = hfSub(M, yms, '指標×可信度', 'E-20｜'), box = axEl('div', 'hcf-dq');
  box.appendChild(axEl('b', '', '資料品質'));
  [['LATE', '事後補登', 0.3], ['ONE', '教回一鍵', null], ['SAME', '安全項沿用', null], ['QUICK', '快速記錄', null], ['NOWARD', '住院未填病房', 0.2]].forEach(function (z) {
    var o = q[z[0]] || { x: 0, n: 0 }, s = axEl('span', 'hcf-dqi' + (z[2] !== null && o.n >= 20 && o.x / o.n > z[2] ? ' warn' : ''));
    s.appendChild(axEl('small', '', z[1])); s.appendChild(axEl('em', '', hfVal(o))); s.title = z[1] + '：' + o.x + '／' + o.n; box.appendChild(s);
  });
  host.appendChild(box); return q;
}

/* ---------- 系統建議（04 表規則；只提示，不指派） ---------- */
function hfRulesMonth(ym) {
  var M = HCF.M, out = [], add = function (lv, what, next) { out.push({ lv: lv, what: what, next: next }); };
  var e2 = hfV(M, [ym], '指標', 'E-02');
  if (ym >= HCF.FROM && e2.n >= 20 && e2.x / e2.n < 0.5) {
    var c = [['E-02a', '面向評估'], ['E-02b', '藥師查核'], ['E-02c', '教回']].map(function (z) { var o = hfV(M, [ym], '指標', z[0]); return { t: z[1], p: o.n ? o.x / o.n : 1 }; }).sort(function (a, b) { return a.p - b.p; })[0];
    add(2, '完整紀錄 ' + e2.x + '／' + e2.n + '，不到一半', '最常缺的是「' + c.t + '」，本月衛教時優先補做');
  }
  var nm = hfNames(M).L0, g = hfSub(M, [ym], '指標×查核', 'E-03｜');
  Object.keys(g).filter(function (k) { return g[k].x >= 5 && g[k].x / g[k].n >= 0.2; }).sort(function (a, b) { return g[b].x - g[a].x; }).slice(0, 1).forEach(function (k) { add(2, '「' + hfShort(nm[k] || k, 30) + '」缺口 ' + g[k].x + '／' + g[k].n, '本月衛教優先確認此項'); });
  var S = hfSnap(M); if (S.ym) { var un = S.g('07｜未結'), lg = S.g('07｜久未解決'); if (lg >= 5 && un && lg / un >= 0.25) add(3, lg + ' 個問題久未解決（續留 3 次以上或超過 30 天）', '下次接觸該病人時優先處理'); var r7 = S.g('19｜待受理7天'); if (r7 >= 1) add(2, r7 + ' 件轉介超過 7 天未受理', '確認受理單位'); }
  var e9 = hfV(M, [ym], '指標', 'E-09'), od = e9.n - e9.x; if (od >= 5 && od / e9.n >= 0.2) add(3, '到期追蹤未完成 ' + od + '／' + e9.n, '本月補追蹤');
  var lt = hfV(M, [ym], '指標×可信度', 'E-20｜LATE'); if (lt.n >= 20 && lt.x / lt.n > 0.3) add(1, '事後補登 ' + lt.x + '／' + lt.n + '，超過三成', '本月比率類數字僅供參考');
  var all = hfYms(M), i = all.indexOf(ym), pm = i > 0 ? all[i - 1] : null;
  if (pm && pm >= HCF.NEW && ym < ccNowYm()) HC_DIS.forEach(function (pk) { var t = hfTgt(pk); if (t === null) return; var a = hfV(M, [ym], '指標×面向', 'E-01｜' + pk).x, b = hfV(M, [pm], '指標×面向', 'E-01｜' + pk).x; if (a < t && b < t) add(1, hfPk(pk) + ' 連續 2 個月未達每月目標（' + b + '、' + a + '；目標 ' + t + '）', '組長評估該面向衛教時段'); });
  var x = hfXmr(all.filter(function (y) { return y < ccNowYm(); })); var p = x.byYm[ym]; if (p && p.sig) add(2, '指導人次 ' + p.v + ' 超出管制界限或連續同側', '先確認是否有整批補登或班表變動');
  return out.sort(function (a, b) { return b.lv - a.lv; }).slice(0, 5);
}
function hfRulesQuarter(Y, P) {
  var M = HCF.M, out = [], add = function (lv, what, next) { out.push({ lv: lv, what: what, next: next }); };
  var N = hfNames(M), tb = hfSub(M, Y, '指標×教回', 'E-04｜'), tall = hfV(M, Y, '指標', 'E-04');
  var low = Object.keys(tb).filter(function (k) { return tb[k].n >= 20; }).sort(function (a, b) { return tb[a].x / tb[a].n - tb[b].x / tb[b].n; }).slice(0, 3);
  if (low.length) add(2, '病人最常答錯：' + low.map(function (k) { return '「' + hfShort(N.TB[k] || k, 22) + '」' + Math.round(tb[k].x / tb[k].n * 100) + '%'; }).join('、'), '檢視這些項目的衛教重點與說法');
  var dv = hfSub(M, Y, '指標×裝置', 'E-05｜'), dall = hfV(M, Y, '指標', 'E-05');
  Object.keys(dv).filter(function (k) { return dv[k].n >= 20 && dall.n && dv[k].x / dv[k].n < dall.x / dall.n; }).forEach(function (k) { add(2, k + ' 首次通過率 ' + Math.round(dv[k].x / dv[k].n * 100) + '%，低於全體', '檢視此裝置的示範與教具'); });
  var a = hfV(M, Y, '指標', 'E-08'), b = P ? hfV(M, P, '指標', 'E-08') : null;
  if (b && a.n >= 20 && b.n >= 20 && a.x / a.n < b.x / b.n - 0.1) add(3, '問題確認解決率由 ' + hfVal(b) + ' 降到 ' + hfVal(a), '季會討論未解決的主要類型');
  var r = hfSub(M, Y, '指標×殘存', 'E-10｜'), rt = Object.keys(r).reduce(function (s, k) { return s + r[k].x; }, 0), sk = (r.SKIP || { x: 0 }).x;
  if (rt >= 20 && sk / rt >= 0.3) { var rs = hfSub(M, Y, '指標×殘存', 'E-10R｜'), top = Object.keys(rs).sort(function (x, y) { return rs[y].x - rs[x].x; })[0]; add(3, '接手時 ' + Math.round(sk / rt * 100) + '% 的殘存問題「本次未處理」', '最常見理由：' + (HCF_SKIP[top] || top || '—')); }
  var g = hfV(M, Y, '指標×族群', 'E-12｜65+｜多重'); if (g.n >= 20 && g.x / g.n < 0.7) add(2, '65 歲以上多重用藥病人加強溝通 ' + hfVal(g), '季會選題');
  var qs = hfQs(M), prior = []; var pq = mqPrevQ(hfQ(Y[0])); for (var i = 0; i < 4; i++) { prior = prior.concat(qs[pq] || []); pq = mqPrevQ(pq); }
  var z = HC_DIS.filter(function (pk) { return !hfV(M, Y, '指標×面向', 'E-01｜' + pk).x && hfV(M, prior, '指標×面向', 'E-01｜' + pk).x; });
  if (z.length) add(1, '本季沒有紀錄：' + z.map(hfPk).join('、'), '確認是否有服務但未登錄');
  var nw = hfV(M, Y, '指標×可信度', 'E-20｜NOWARD'); if (nw.n >= 20 && nw.x / nw.n > 0.2) add(1, '住院紀錄未填病房 ' + hfVal(nw), '場域分析僅供參考');
  return out.sort(function (a, b) { return b.lv - a.lv; }).slice(0, 5);
}
function hfTodo(host, items, title) {
  var c = opCard(host, 'hfTodo', title, { st: items.length ? 'warn' : 'ok', stTxt: items.length ? items.length + ' 件' : '沒有需要處理的警示' });
  if (!items.length) c.body.appendChild(axEl('p', 'ax-muted', '本期沒有規則命中項目。'));
  else { var ol = axEl('ol', 'hcf-todo'); items.forEach(function (x) { var li = axEl('li', 'lv' + x.lv); li.appendChild(axEl('b', '', x.what)); li.appendChild(document.createTextNode(' → ' + x.next)); ol.appendChild(li); }); c.body.appendChild(ol); }
  return c;
}

/* ---------- XmR（T07：<12 個月只畫點與中位數；12–19 參考；≥20 正式），依平台階段分段 ---------- */
function hfXmr(yms) {
  var M = HCF.M, pts = yms.map(function (y) { return { ym: y, v: hfV(M, [y], '指標', 'E-01').x }; }), byYm = {}, seg = [pts.filter(function (p) { return p.ym < HCF.NEW; }), pts.filter(function (p) { return p.ym >= HCF.NEW; })];
  seg.forEach(function (S) {
    if (!S.length) return; var vs = S.map(function (p) { return p.v; }), n = vs.length, md = hfMed(vs);
    var mean = vs.reduce(function (a, b) { return a + b; }, 0) / n, mr = []; for (var i = 1; i < n; i++) mr.push(Math.abs(vs[i] - vs[i - 1]));
    var mrb = mr.length ? mr.reduce(function (a, b) { return a + b; }, 0) / mr.length : 0, lim = n >= 12, ucl = mean + 2.66 * mrb, lcl = Math.max(0, mean - 2.66 * mrb);
    var side = 0, run = 0;
    S.forEach(function (p) {
      p.cl = lim ? mean : md; p.ucl = lim ? ucl : null; p.lcl = lim ? lcl : null; p.stage = n >= 20 ? '正式' : n >= 12 ? '參考' : '累積中';
      var s = p.v > p.cl ? 1 : p.v < p.cl ? -1 : 0; run = s && s === side ? run + 1 : s ? 1 : 0; side = s;
      p.sig = lim && (p.v > ucl || p.v < lcl || run >= 8); byYm[p.ym] = p;
    });
  });
  return { pts: pts, byYm: byYm, seg: seg };
}
function hfXmrChart(host, yms, w) {
  var X = hfXmr(yms), now = ccNowYm(), nOld = X.seg[0].length, nNew = X.seg[1].length;
  var pts = X.pts.map(function (p) { return { ym: p.ym, v: p.v, cl: p.cl, ucl: p.ucl, lcl: p.lcl, sig: p.sig, part: p.ym === now, tip: p.v + ' 人次｜' + (p.ym < HCF.NEW ? '舊系統階段' : '新平台階段') + '（' + p.stage + '）' }; });
  host.appendChild(hcxSvg(pts, { label: '指導人次逐月', mark: HCF.NEW, markTxt: '新平台上線', w: w || 640 }));
  host.appendChild(axEl('p', 'vz-cap', '舊系統階段 ' + nOld + ' 個月' + (nOld >= 20 ? '（界限正式）' : nOld >= 12 ? '（界限僅供參考）' : '（只畫中位數）') + '；新平台階段 ' + nNew + ' 個月' + (nNew >= 20 ? '（界限正式）' : nNew >= 12 ? '（界限僅供參考）' : '（未滿 12 個月，只畫點與中位數）') + '。紅點＝超出界限或連續 8 點同側；空心點＝進行中月份。'));
  return X;
}

/* ---------- 共用元件 ---------- */
function hfChain(host, rows) {
  var mx = Math.max.apply(null, rows.map(function (r) { return r[1] || 0; }).concat([1])), box = axEl('div', 'hcx-chain');
  rows.forEach(function (r) { var row = axEl('div', 'hcx-step'); row.appendChild(axEl('span', 'hcx-l', r[0])); var b = axEl('i', 'hcx-b'); b.style.width = Math.max(r[1] ? 2 : 0, (r[1] || 0) / mx * 100) + '%'; if (r[3]) b.style.background = r[3]; row.appendChild(b); row.appendChild(axEl('b', 'hcx-v', String(r[1] || 0))); row.appendChild(axEl('small', '', r[2])); box.appendChild(row); });
  host.appendChild(box); return box;
}
function hfBars(host, obj, fmt, top) {
  var ks = Object.keys(obj).filter(function (k) { return obj[k].x; }).sort(function (a, b) { return obj[b].x - obj[a].x; }), rest = ks.slice(top || 8);
  var rows = ks.slice(0, top || 8).map(function (k) { return { name: fmt ? fmt(k) : k, n: obj[k].x, note: obj[k].n ? '／' + obj[k].n : '' }; });
  if (rest.length) rows.push({ name: '其他 ' + rest.length + ' 項', n: rest.reduce(function (s, k) { return s + obj[k].x; }, 0), note: '' });
  if (!rows.length) { host.appendChild(axEl('p', 'ax-muted', '本期沒有資料。')); return; }
  opLoadBars(host, rows, '件');
}
function hfHeat(host, yms, onPick) {
  var M = HCF.M, cols = [['E-02', '完整紀錄率', false], ['E-03', '查核缺口率', true], ['E-04', '教回首次答對', false], ['E-08', '問題確認解決', false]];
  var packs = Object.keys(hfSub(M, yms, '指標×面向', 'E-01｜')).filter(function (pk) { return pk !== '（空白）'; });
  var vol = function (pk) { return hfV(M, yms, '指標×面向', 'E-01｜' + pk).x; };
  HC_DIS.forEach(function (pk) { if (packs.indexOf(pk) < 0) packs.push(pk); });
  packs.sort(function (a, b) { return vol(b) - vol(a) || (HC_DIS.indexOf(a) - HC_DIS.indexOf(b)); });
  var t = axEl('table', 'ax-gtab hcf-heat'), th = axEl('thead'), hr = axEl('tr'); ['疾病面向', '人次'].concat(cols.map(function (c) { return c[1]; })).forEach(function (x) { hr.appendChild(axEl('th', '', x)); }); th.appendChild(hr); t.appendChild(th);
  var tb = axEl('tbody');
  packs.forEach(function (pk) {
    var tr = axEl('tr', vol(pk) ? '' : 'hcf-zero'), hd = axEl('th', '', hfPk(pk)); if (HC_HORIZ.indexOf(pk) >= 0) hd.appendChild(axEl('small', '', ' 橫向')); tr.appendChild(hd);
    tr.appendChild(axEl('td', 'num', String(vol(pk))));
    cols.forEach(function (c) {
      var o = hfV(M, yms, '指標×面向', c[0] + '｜' + pk), td = axEl('td', 'num hcf-c');
      if (!o.n) td.textContent = '—'; else if (o.n < 5) { td.textContent = o.x + '／' + o.n; td.classList.add('few'); }
      else { var p = o.x / o.n, good = c[2] ? 1 - p : p, lv = Math.min(4, Math.floor(good * 5)); td.textContent = Math.round(p * 100) + '%'; td.classList.add('h' + lv); }
      td.title = hfPk(pk) + '｜' + c[1] + '：' + o.x + '／' + o.n; tr.appendChild(td);
    });
    if (onPick) { tr.classList.add('vz-click'); tr.addEventListener('click', function () { onPick(pk, tr); }); }
    tb.appendChild(tr);
  });
  t.appendChild(tb); var w = axEl('div', 'ax-scroll hcf-heatw'); w.appendChild(t); host.appendChild(w);
  host.appendChild(axEl('p', 'vz-cap', '顏色越深越好（查核缺口率反向上色）；分母未滿 5 顯示件數、不上色；淡色列＝本期 0 人次。' + (onPick ? '點一列可展開該面向的佐證。' : '')));
  return w;
}
function hfPackDetail(host, pk, Y, P) {
  var M = HCF.M, qs = hfQs(M), q8 = [hfQ(Y[0])]; for (var i = 0; i < 7; i++) q8.unshift(mqPrevQ(q8[0]));
  var box = axEl('div', 'hcf-pd'); box.appendChild(axEl('h4', '', hfPk(pk) + '｜本季佐證'));
  var sp = axEl('div', 'hcf-pdv'); sp.appendChild(axEl('b', '', hfV(M, Y, '指標×面向', 'E-01｜' + pk).x + ' 人次')); sp.appendChild(axEl('small', '', '近 8 季')); sp.appendChild(pcsSpark(q8.map(function (q) { return hfV(M, qs[q] || [], '指標×面向', 'E-01｜' + pk).x; }), '近 8 季人次')); box.appendChild(sp);
  var t = hfTgt(pk), mo = Y.filter(function (y) { return y < ccNowYm(); }).length;
  box.appendChild(opTable(['指標', '本季', '上季'], [['完整紀錄率', 'E-02'], ['查核缺口率（越低越好）', 'E-03'], ['教回首次答對率', 'E-04'], ['問題確認解決率', 'E-08']].map(function (z) { return [z[0], hfTxt(hfV(M, Y, '指標×面向', z[1] + '｜' + pk)), P ? hfTxt(hfV(M, P, '指標×面向', z[1] + '｜' + pk)) : '—']; })
    .concat(t !== null ? [['每月目標人次', t, mo ? '完整月平均 ' + (hfV(M, Y.filter(function (y) { return y < ccNowYm(); }), '指標×面向', 'E-01｜' + pk).x / mo).toFixed(1) : '—']] : [])));
  opPrintBtn(box); host.appendChild(box); return box;
}

/* ---------- 每月成效監測 ---------- */
function hfMonth(view, ctl) {
  var M = HCF.M, all = hfYms(M), done = hfDone(M), now = ccNowYm();
  if (!HCF.ym || all.indexOf(HCF.ym) < 0) HCF.ym = done.length ? done[done.length - 1] : all[all.length - 1];
  ctl.appendChild(axSelect('月份', all.slice().reverse().map(function (m) { return { v: m, t: ccYmLab(m) + (m === now ? '（進行中）' : '') }; }), HCF.ym, function (v) { HCF.ym = v; hfDraw(); }));
  var ym = HCF.ym, lab = ccYmLab(ym) + (ym === now ? '（進行中）' : '');
  hfHeader([ym], lab);
  if (ym === now) view.appendChild(axEl('p', 'hcx-part', '進行中月份：資料截至 ' + (M.at || '最後計算') + '，不與前月比較，系統建議中的連續未達目標不判定。'));
  /* M0 */
  var c0 = hfTodo(view, hfRulesMonth(ym), '本月要處理的事｜' + ccYmLab(ym)); hfQuality(c0.body, [ym]);
  c0.foot([], '建議由固定規則產生（觸發條件見各卡），只提示、不指派到人、不追蹤是否執行；門檻為暫定值，上線滿一季後依觸發次數調整。資料品質列：事後補登超過 30%、住院未填病房超過 20% 時變色。');
  /* M1 照護流程 */
  var c1 = opCard(view, 'hfM1', '病人從指導到追蹤，流程停在哪裡？', { sub: lab + '｜各層件數，分母不同，不可互除' });
  var v = function (d, k) { return hfV(M, [ym], d, k); }, e2 = v('指標', 'E-02'), e9 = v('指標', 'E-09'), e8 = v('指標', 'E-08');
  hfChain(c1.body, [
    ['指導人次', v('指標', 'E-01').x, '同病人同日計 1'],
    ['紀錄筆數', v('指標', 'E-00').x, '一人次可有多筆'],
    ['三項完整紀錄', e2.x, ym >= HCF.FROM ? '面向評估＋藥師查核＋教回；分母 ' + e2.n + ' 筆' : '2026 年 12 月起才有'],
    ['新發現用藥問題', v('指標', 'E-06').x, '不含回填'],
    ['本月確認解決', e8.x, '本月關閉 ' + e8.n + ' 件（含未結滿 30 天）'],
    ['追蹤到期', e9.n, '到期日在本月且已到'],
    ['到期已完成', e9.x, e9.n ? '未完成 ' + (e9.n - e9.x) : '尚無到期', '#38a169']
  ]);
  var e13 = v('指標', 'E-13'), f13 = v('指標', 'E-13F');
  c1.body.appendChild(axEl('p', 'ax-muted', '重複用藥與交互作用查核：' + (e13.n ? hfTxt(e13) + '；查有 ' + f13.x + ' 件' : '本月沒有 v5.1 紀錄') + '。'));
  c1.foot([], '本卡只列件數；問題確認解決＝關閉為「已解決」的件數，分母含本月關閉的全部問題與本月建立、至今未結且已滿 30 天的問題。');
  /* M2 待辦存量 */
  var S = hfSnap(M), c2 = opCard(view, 'hfM2', '現在還有多少事沒做完？', { sub: '資料計算當下的存量（不隨月份切換）' }), g = axEl('div', 'hcf-kb'); c2.body.appendChild(g);
  var col = function (t, big, sub, parts, keys) { var d = axEl('div', 'hcf-kc'); d.appendChild(axEl('h4', '', t)); d.appendChild(axEl('div', 'hcf-big', String(big))); if (parts) vzStack(d, [{ name: '', parts: parts }], keys, { w: 260, lw: 6 }); d.appendChild(axEl('small', '', sub)); g.appendChild(d); };
  col('未結問題', S.g('07｜未結'), '久未解決 ' + S.g('07｜久未解決') + ' 件（續留 3 次以上或超過 30 天）；回填未結 ' + S.g('07｜回填未結') + ' 件另計',
    { a: S.g('07｜0-7'), b: S.g('07｜8-30'), c: S.g('07｜31+') }, [{ k: 'a', lab: '0–7 天', col: '#bee3f8' }, { k: 'b', lab: '8–30 天', col: '#63b3ed' }, { k: 'c', lab: '超過 30 天', col: '#dd6b20' }]);
  col('追蹤到期未完成', S.g('09｜到期未完成'), '7 天內到期 ' + S.g('09｜7天內到期') + '；未接通 2 次以上 ' + S.g('09｜未接通2次'));
  col('轉介待受理', S.g('19｜待受理'), '超過 7 天 ' + S.g('19｜待受理7天') + ' 件');
  c2.foot([], '存量為資料計算當下的快照；問題的天數自建立日算起。回填問題（2026-11-01 起由既有紀錄補建）的建立日不是實際發現日，不列入天數分布。');
  /* M3 查核缺口與問題來源 */
  var N = hfNames(M), c3 = opCard(view, 'hfM3', '哪些查核項目最常有缺口？新問題從哪裡發現？', { sub: lab });
  var two = axEl('div', 'op-m4grid'); c3.body.appendChild(two); var a = axEl('div'), b = axEl('div'); two.appendChild(a); two.appendChild(b);
  a.appendChild(axEl('h4', '', '藥師查核缺口（件數／已查核）')); hfBars(a, hfSub(M, [ym], '指標×查核', 'E-03｜'), function (k) { return hfShort(N.L0[k] || k, 22); });
  b.appendChild(axEl('h4', '', '新發現問題的來源')); hfBars(b, hfSub(M, [ym], '指標×問題來源', 'E-06｜'), function (k) { return HCF_PSRC[k] || k; });
  c3.foot([], '藥師查核自照護平台 2026-12-04 起才有；缺口＝藥師查核為「有缺口」，分母＝「符合」＋「有缺口」，不含無法確認與不適用。');
  /* M4 人次 */
  var c4 = opCard(view, 'hfM4', '指導人次有沒有異常變動？', { sub: '逐月人次與管制界限；本月病人來源' });
  hfXmrChart(c4.body, all.slice(-24));
  var src = hfSub(M, [ym], '指標×來源', 'E-01｜'); hfBars(c4.body, src, function (k) { return HC_SRC_TXT[k] || (k === 'PHC' ? '藥師門診' : k); });
  c4.foot([], '人次＝同病人同日計 1（病人雜湊＋指導日期，空白取建立時間）；含舊系統歸檔紀錄。管制界限依平台階段分開計算：未滿 12 個月只畫點與中位數，12–19 個月僅供參考，滿 20 個月才正式。');
  /* M5 面向對目標 */
  var rows = HC_DIS.map(function (pk) { var t = hfTgt(pk), n = hfV(M, [ym], '指標×面向', 'E-01｜' + pk).x; return t === null && !n ? null : { name: hfPk(pk), v: n, ref: t, st: t !== null && ym < now && n < t ? 'gap' : 'ok', right: n + (t !== null ? '／目標 ' + t : ''), tip: hfPk(pk) + ' ' + n + ' 人次' }; }).filter(Boolean).sort(function (x, y) { return (y.ref || 0) - (x.ref || 0) || y.v - x.v; });
  var c5 = opCard(view, 'hfM5', '哪個疾病面向的衛教量低於每月目標？', { sub: lab + '｜目標＝照護目標設定的每月人次' });
  if (rows.length) vzBullet(c5.body, rows, { label: '疾病面向人次對目標', axis: '條＝本月人次；直線＝每月目標' }); else c5.body.appendChild(axEl('p', 'ax-muted', '本月沒有疾病面向紀錄。'));
  c5.foot([], '面向人次＝同病人同日同面向計 1；同一人次可計入多個面向，相加不等於總人次。目標未逐項核對核定狀態。');
  /* M6 深度照護表現 */
  hfDeep(view, [ym], ccYmLab(ym));
}

/* ---------- 每季品質檢討 ---------- */
function hfQuarter(view, ctl) {
  var M = HCF.M, qs = hfQs(M), now = ccNowYm(), cur = hfQ(now), full = Object.keys(qs).filter(function (q) { return qs[q].length === 3 && qs[q].indexOf(now) < 0; }).sort(), opts = full.slice(); if (qs[cur] && opts.indexOf(cur) < 0) opts.push(cur);
  if (!opts.length) { view.appendChild(axEl('div', 'state', '尚無可檢討的季')); return; }
  if (!HCF.q || opts.indexOf(HCF.q) < 0) HCF.q = full.length ? full[full.length - 1] : opts[opts.length - 1];
  ctl.appendChild(axSelect('本季', opts.slice().reverse().map(function (q) { return { v: q, t: ccxQLab(q) + (q === cur ? '（進行中）' : '') }; }), HCF.q, function (v) { HCF.q = v; hfDraw(); }));
  var q = HCF.q, Y = qs[q] || mqQMonths(q), pq = mqPrevQ(q), P = qs[pq] || null, lab = ccxQLab(q);
  hfHeader(Y, lab);
  if (q === cur) view.appendChild(axEl('p', 'hcx-part', '本季進行中：數字截至 ' + (M.at || '最後計算') + '，與上季比較僅供參考。'));
  /* Q0 */
  var c0 = hfTodo(view, hfRulesQuarter(Y, P), '本季重點｜' + lab); hfQuality(c0.body, Y);
  if (P) { var sl = [['完整紀錄率', 'E-02'], ['問題確認解決率', 'E-08'], ['追蹤到期完成率', 'E-09'], ['教回首次答對率', 'E-04']].map(function (z) { var a = hfV(M, P, '指標', z[1]), b = hfV(M, Y, '指標', z[1]); return a.n >= 5 && b.n >= 5 ? { name: z[0], a: a.x / a.n, b: b.x / b.n } : null; }).filter(Boolean);
    if (sl.length) vzSlope(c0.body, sl, { aLab: ccxQLab(pq).replace(/（.*/, ''), bLab: ccxQLab(q).replace(/（.*/, ''), min: 0, max: 1, fmt: function (v) { return Math.round(v * 100) + '%'; }, label: '本季與上季' }); }
  c0.foot([], '本季重點規則：教回逐項（≥20 次）最低 3 項；裝置首次通過率（≥20 次）低於全體；問題確認解決率比上季低 10 個百分點以上（兩季分母皆 ≥20）；接手時殘存問題「本次未處理」占 30% 以上（≥20 件）；65 歲以上多重用藥病人加強溝通未達 70%（≥20 筆）；前 4 季有紀錄、本季 0 人次的疾病面向；住院未填病房超過 20%。斜率圖只列兩季分母皆 ≥5 的指標。');
  /* Q1 評鑑主題佐證 */
  var c1 = opCard(view, 'hfQ1', '評鑑主題：本季有什麼佐證？', { sub: lab + (P ? '｜對照 ' + ccxQLab(pq) : '') }); opPrintBtn(c1.sec);
  var val = function (yy, code) {
    if (!yy) return '—';
    if (code === 'E-12M') { var a = hfV(M, yy, '指標×族群', 'E-12｜<65｜多重'), b = hfV(M, yy, '指標×族群', 'E-12｜65+｜多重'); return hfTxt({ x: a.x + b.x, n: a.n + b.n }); }
    if (code === 'E-06' || code === 'E-12P') return String(hfV(M, yy, '指標', code).x) + ' 件';
    if (code === 'E-15') { var s = hfSub(M, yy, '指標×來源', 'E-01｜'), t = Object.keys(s).reduce(function (x, k) { return x + s[k].x; }, 0); return t ? Object.keys(s).sort(function (x, y) { return s[y].x - s[x].x; }).map(function (k) { return (HC_SRC_TXT[k] || (k === 'PHC' ? '藥師門診' : k)) + ' ' + Math.round(s[k].x / t * 100) + '%'; }).join('、') : '—'; }
    return hfTxt(hfV(M, yy, '指標', code));
  };
  var R = []; HCF_THEMES.forEach(function (th) { th[1].forEach(function (z, i) { R.push({ cells: [i ? '' : th[0], z[1], val(Y, z[0]), val(P, z[0])], cls: i ? '' : 'hcf-th1' }); }); });
  c1.body.appendChild(opTable(['評鑑主題', '指標', '本季', '上季'], R, 'hcf-mx'));
  c1.foot([], '主題名稱依 2026-12-03 列出的病人用藥教育評鑑要求；條號未核對，待提供現行條文後補上。各指標定義見本頁其他卡片。');
  /* Q2 熱圖 */
  var c2 = opCard(view, 'hfQ2', '哪個疾病面向的照護品質需要討論？', { sub: lab + '｜依人次排序' }), det = axEl('div', 'hcf-pdhost');
  hfHeat(c2.body, Y, function (pk) { det.innerHTML = ''; hfPackDetail(det, pk, Y, P); det.scrollIntoView({ block: 'nearest' }); }); c2.body.appendChild(det);
  c2.foot([], '完整紀錄率自 2026 年 12 月起；查核缺口率＝有缺口÷（符合＋有缺口）；教回首次答對＝逐項答對÷（答對＋提示後答對＋未答對）；問題確認解決＝已解決÷（本季關閉＋未結滿 30 天）。');
  /* Q3 病人理解 */
  var N = hfNames(M), c3 = opCard(view, 'hfQ3', '病人最常答錯哪些教回項目？哪種裝置最難學？', { sub: lab });
  var tb = hfSub(M, Y, '指標×教回', 'E-04｜'), tall = hfV(M, Y, '指標', 'E-04'), tr = Object.keys(tb).map(function (k) { return { name: hfShort(N.TB[k] || k, 18), x: tb[k].x, n: tb[k].n }; }).sort(function (a, b) { return (a.n >= 5 ? a.x / a.n : 2) - (b.n >= 5 ? b.x / b.n : 2); }).slice(0, 10);
  c3.body.appendChild(axEl('h4', '', '教回逐項首次答對率（最低 10 項）'));
  if (tr.length) vzRateCI(c3.body, tr, { ref: tall.n ? tall.x / tall.n : undefined, refLab: '全部項目', label: '教回逐項首次答對率' }); else c3.body.appendChild(axEl('p', 'ax-muted', '本季沒有逐項教回紀錄。'));
  var dv = hfSub(M, Y, '指標×裝置', 'E-05｜'), dall = hfV(M, Y, '指標', 'E-05'), dr = Object.keys(dv).map(function (k) { return { name: hfShort(k, 18), x: dv[k].x, n: dv[k].n }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 10);
  c3.body.appendChild(axEl('h4', '', '裝置首次指導通過率'));
  if (dr.length) vzRateCI(c3.body, dr, { ref: dall.n ? dall.x / dall.n : undefined, refLab: '全部裝置', label: '裝置首次通過率' }); else c3.body.appendChild(axEl('p', 'ax-muted', '本季沒有首次裝置評估紀錄。'));
  c3.foot([], '裝置首次通過率讀照護平台「裝置評估」：指導性質為首次、判定為通過÷（通過＋部分＋未通過）。整筆首次教回完全率接近全滿、分不出差異，不另列。');
  /* Q4 連貫照護 */
  var c4 = opCard(view, 'hfQ4', '換人接手時，上次留下的問題有沒有被處理？', { sub: lab });
  var e8 = hfV(M, Y, '指標', 'E-08'), e11 = hfV(M, Y, '指標', 'E-11'), res = hfSub(M, Y, '指標×殘存', 'E-10｜'), parts = {}; Object.keys(res).forEach(function (k) { parts[k] = res[k].x; });
  var gg = axEl('div', 'ax-gtiles'); c4.body.appendChild(gg);
  gg.appendChild(axTile('問題確認解決率', '<b>' + hfVal(e8) + '</b>', e8.n ? e8.x + '／' + e8.n : '本季沒有關閉的問題'));
  gg.appendChild(axTile('跨藥師接手比例', '<b>' + hfVal(e11) + '</b>', e11.n ? e11.x + '／' + e11.n + ' 筆有前一筆紀錄' : '—'));
  var rt = Object.keys(parts).reduce(function (s, k) { return s + parts[k]; }, 0);
  if (rt) { c4.body.appendChild(axEl('h4', '', '接手時殘存問題的處置（' + rt + ' 件）')); vzStack(c4.body, [{ name: '本季', parts: parts }], HCF_RES.map(function (z) { return { k: z[0], lab: z[1], col: z[2] }; }), { pct: true, label: '殘存問題處置', lw: 50 });
    var rs = hfSub(M, Y, '指標×殘存', 'E-10R｜'); if (Object.keys(rs).length) c4.body.appendChild(axEl('p', 'ax-muted', '「本次未處理」理由：' + Object.keys(rs).sort(function (x, y) { return rs[y].x - rs[x].x; }).map(function (k) { return (HCF_SKIP[k] || k) + ' ' + rs[k].x; }).join('、'))); }
  else c4.body.appendChild(axEl('p', 'ax-muted', '本季沒有接手時處置殘存問題的紀錄（照護平台 2026-12-08 起）。'));
  c4.foot([], '跨藥師接手＝同一病人的前一筆紀錄由不同藥師記錄。殘存處置取自照護平台交班紀錄，同一問題每次接手各計一次。');
  /* Q5 多重用藥與高齡 */
  var c5 = opCard(view, 'hfQ5', '多重用藥病人有沒有得到加強溝通？', { sub: lab + '｜照護平台 v5.1（2026-12-08）起的紀錄' }), grid = axEl('div', 'hcf-2x2'); c5.body.appendChild(grid);
  ['', '非多重用藥（少於 5 項）', '多重用藥（5 項以上）'].forEach(function (t) { grid.appendChild(axEl('b', 'hd', t)); });
  ['<65', '65+'].forEach(function (ag) { grid.appendChild(axEl('b', 'hd', ag === '65+' ? '65 歲以上' : '未滿 65 歲')); ['非多重', '多重'].forEach(function (pl) { var o = hfV(M, Y, '指標×族群', 'E-12｜' + ag + '｜' + pl), d = axEl('div', 'cell' + (pl === '多重' && o.n >= 5 && o.x / o.n < 0.7 ? ' warn' : '')); d.appendChild(axEl('em', '', hfVal(o))); d.appendChild(axEl('small', '', o.n ? o.x + '／' + o.n + ' 筆有加強溝通' : '無資料')); grid.appendChild(d); }); });
  c5.body.appendChild(axEl('p', 'ax-muted', '本季列印用藥清單 ' + hfV(M, Y, '指標', 'E-12P').x + ' 件。'));
  c5.foot([], '多重用藥＝長期用藥品項數 5 項以上（照護平台用藥品項數分級）；加強溝通＝紀錄中有任一加強溝通方式。只計有年齡與品項數的 v5.1 紀錄。');
  /* Q6 場域 */
  var c6 = opCard(view, 'hfQ6', '衛教集中在哪些病房與科別？', { sub: lab }), t2 = axEl('div', 'op-m4grid'); c6.body.appendChild(t2); var w1 = axEl('div'), w2 = axEl('div'); t2.appendChild(w1); t2.appendChild(w2);
  w1.appendChild(axEl('h4', '', '病房（住院、出院前人次）')); hfBars(w1, hfSub(M, Y, '指標×病房', 'E-01｜'), null, 10);
  w2.appendChild(axEl('h4', '', '科別（全部人次）')); hfBars(w2, hfSub(M, Y, '指標×科別', 'E-01｜'), null, 10);
  var nw = hfV(M, Y, '指標×可信度', 'E-20｜NOWARD'); c6.body.appendChild(axEl('p', 'ax-muted', '住院紀錄未填病房：' + (nw.n ? hfTxt(nw) : '本季沒有住院紀錄') + '。'));
  c6.foot([], '病房取自住院與出院前紀錄的「病房碼/科別」前段（同照護平台規則，不含床號）；門急診只有科別。');
  /* Q7 橫向服務 */
  var c7 = opCard(view, 'hfQ7', '橫向服務（特殊製劑、小兒、術前術後等）本季做了多少？', { sub: lab });
  var hz = HC_HORIZ.filter(function (pk) { return hfV(M, Y, '指標×面向', 'E-01｜' + pk).x || (P && hfV(M, P, '指標×面向', 'E-01｜' + pk).x); });
  c7.body.appendChild(hz.length ? opTable(['服務', '本季人次', '上季人次', '完整紀錄率', '教回首次答對'], hz.map(function (pk) { return [hfPk(pk), hfV(M, Y, '指標×面向', 'E-01｜' + pk).x, P ? hfV(M, P, '指標×面向', 'E-01｜' + pk).x : '—', hfTxt(hfV(M, Y, '指標×面向', 'E-02｜' + pk)), hfTxt(hfV(M, Y, '指標×面向', 'E-04｜' + pk))]; })) : axEl('p', 'ax-muted', '本季與上季沒有橫向服務紀錄。'));
  c7.foot([], '橫向服務與疾病面向可重疊，人次不可相加。');
  /* Q8 */
  hfDeep(view, Y, ccxQLab(q));
}

/* ---------- 分析 ---------- */
function hfAnalysis(view, ctl) {
  var M = HCF.M, all = hfYms(M), done = hfDone(M);
  ctl.appendChild(axSelect('統計期間', [3, 6, 12, 24].map(function (n) { return { v: String(n), t: '近 ' + n + ' 個完整月' }; }), String(HCF.win), function (v) { HCF.win = +v; hfDraw(); }));
  var W = done.slice(-HCF.win), lab = W.length ? ccYmLab(W[0]) + '–' + ccYmLab(W[W.length - 1]) : '—';
  hfHeader(W, lab);
  var c1 = opCard(view, 'hfA1', '指導人次長期趨勢', { sub: '全部月份（含舊系統）' }); hfXmrChart(c1.body, all, 900);
  c1.foot([], '同每月成效監測的人次管制圖，期間為全部月份。');
  var c2 = opCard(view, 'hfA2', '疾病面向 × 指標', { sub: lab }); hfHeat(c2.body, W, null);
  var c3 = opCard(view, 'hfA3', '完整指標表', { sub: lab }), rows = hfAllRows(W);
  c3.body.appendChild(opTable(['編號', '指標', '分子', '分母', '數值'], rows.map(function (r) { return [r[0], r[1], r[2], r[3], r[4]]; })));
  var b = axEl('button', 'v7-btn', '匯出彙總 CSV'); b.type = 'button'; b.title = '只匯出全院層級指標，不含姓名、病歷號與照護內容'; b.addEventListener('click', function () { hfCsv(rows, lab); }); c3.sec.querySelector('.op-h').appendChild(b);
  c3.foot([], '完整指標表只列全院層級；分母空白者只列件數。');
}
function hfAllRows(W) {
  var M = HCF.M, d = [['E-01', '指導人次（同病人同日計 1）', '指標', 'E-01', 1], ['E-00', '紀錄筆數', '指標', 'E-00', 1], ['E-02', '完整紀錄率', '指標', 'E-02'], ['E-02a', '有面向評估', '指標', 'E-02a'], ['E-02b', '有藥師查核', '指標', 'E-02b'], ['E-02c', '有教回', '指標', 'E-02c'],
    ['E-03', '藥師查核缺口率（越低越好）', '指標', 'E-03'], ['E-04', '教回逐項首次答對率', '指標', 'E-04'], ['E-05', '裝置首次通過率', '指標', 'E-05'], ['E-06', '新發現用藥問題（不含回填）', '指標', 'E-06', 1], ['E-08', '問題確認解決率', '指標', 'E-08'],
    ['E-09', '追蹤到期完成率', '指標', 'E-09'], ['E-11', '跨藥師接手比例', '指標', 'E-11'], ['E-12P', '列印用藥清單', '指標', 'E-12P', 1], ['E-13', '重複用藥與交互作用查核執行率', '指標', 'E-13'], ['E-13F', '查有重複用藥或交互作用', '指標', 'E-13F', 1],
    ['E-14', '新藥或調整藥品六要素完整說明率', '指標', 'E-14'], ['E-18', '住院人次有病房碼', '指標', 'E-18N', 1], ['E-20a', '事後補登比例', '指標×可信度', 'E-20｜LATE'], ['E-20b', '教回一鍵比例', '指標×可信度', 'E-20｜ONE'], ['E-20c', '安全項沿用比例', '指標×可信度', 'E-20｜SAME'],
    ['E-20d', '快速記錄比例', '指標×可信度', 'E-20｜QUICK'], ['E-20e', '住院未填病房比例', '指標×可信度', 'E-20｜NOWARD'], ['E-21', '急症分流（件）', '指標', 'E-21', 1]];
  return d.map(function (z) { var o = hfV(M, W, z[2], z[3]); return [z[0], z[1], o.x, z[4] ? '' : o.n, z[4] ? String(o.x) : hfTxt(o)]; });
}
function hfCsv(rows, lab) {
  var csv = '﻿' + [['編號', '指標', '分子', '分母', '數值', '期間']].concat(rows.map(function (r) { return r.concat([lab]); })).map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\n');
  var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = '全人用藥教育_完整指標_' + lab.replace(/\s+/g, '') + '.csv'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* ---------- 深度照護表現（沿用 hcdCard；加資料品質註記） ---------- */
function hfDeep(view, yms, lab) {
  var s = hcdCard(view, yms, lab), o = hfV(HCF.M, yms, '指標×可信度', 'E-20｜ONE');
  if (o.n) s.appendChild(axEl('p', 'ax-muted', '本期有逐項教回的紀錄中，使用「全部答對」一鍵 ' + o.x + '／' + o.n + '（照護平台每季另行抽查）。'));
  return s;
}

/* ---------- 版面 ---------- */
function hfDraw() {
  var root = HCF.root; if (!root || !HCF.M) return;
  var box = $('charts'); if (box) Array.prototype.forEach.call(box.querySelectorAll(':scope > .tx-method'), function (x) { x.remove(); });
  var bar = root.querySelector('.hcf-bar'), view = root.querySelector('.hcf-view'); bar.innerHTML = ''; view.innerHTML = '';
  var tabs = axEl('div', 'v7-tabs'); [['month', '每月成效監測'], ['quarter', '每季品質檢討'], ['analysis', '分析']].forEach(function (z) { var b = axEl('button', 'v7-tab' + (HCF.view === z[0] ? ' on' : ''), z[1]); b.type = 'button'; b.setAttribute('aria-pressed', HCF.view === z[0] ? 'true' : 'false'); b.addEventListener('click', function () { HCF.view = z[0]; hfDraw(); }); tabs.appendChild(b); }); bar.appendChild(tabs);
  var ctl = axEl('div', 'ax-bar'), tools = axEl('div', 'v7-tools'); bar.appendChild(ctl); bar.appendChild(tools);
  if (HCF.view !== 'analysis') { var pb = axEl('button', 'v7-btn', '列印本頁'); pb.type = 'button'; pb.addEventListener('click', function () { window.print(); }); tools.appendChild(pb); }
  try { if (HCF.view === 'month') hfMonth(view, ctl); else if (HCF.view === 'quarter') hfQuarter(view, ctl); else hfAnalysis(view, ctl); }
  catch (e) { if (window.console) console.error(e); view.appendChild(axEl('div', 'state', '此檢視產生失敗：' + (e && e.message || e))); }
}
function hfPanel(host, d) {
  var tP = kdFindKey(HC.TT.tgt, HC.TSRC) ? axLoad(kdFindKey(HC.TT.tgt, HC.TSRC)).then(hcParseT, function () { return null; }) : Promise.resolve(null);
  return Promise.all([hcdLoad(), tP]).then(function (r) {
    HCF.M = r[0]; HCF.T = r[1];
    var root = axEl('section', 'hcf-root'); root.dataset.ax = 'hcf'; root.appendChild(axEl('div', 'chart ax-card v7-bar hcf-bar')); root.appendChild(axEl('div', 'hcf-view')); host.appendChild(root); HCF.root = root;
    hfDraw();
  }, function (e) { HCF.M = null; host.dataset.nofold = '1'; host.appendChild(axEl('div', 'chart ax-card state', e && e.code === 'NO_KEY' ? '「全人用藥教育本站彙總」分頁尚未開放（控制台「分頁開放」）。' : isRebuild(e) ? REBUILD_TEXT : '全人用藥教育資料暫時無法載入：' + ((e && e.message) || e))); });
}
(function () {
  AX_PANELS['全人用藥教育'] = hfPanel;
  DASH_LAYOUT['全人用藥教育'] = { order: ['ax:hcf'], hide: [/./] };
  var o0 = openDashboard; openDashboard = function (id) { if (id !== HCF.dash) { HCF.view = 'month'; HCF.ym = null; HCF.q = null; HCD.P = null; } HCF.dash = id; return o0.apply(this, arguments); };
  /* 深度照護表現說明：裝置技巧改讀裝置評估（Q-03 A） */
  var hc0 = hcdCard; hcdCard = function (view, yms, lab) { var s = hc0(view, yms, lab); Array.prototype.forEach.call(s.querySelectorAll('.ax-note, [data-note]'), function (n) { n.innerHTML = n.innerHTML.replace(/裝置技巧＝紀錄的藥品對到「裝置品項屬性」的型號/, '裝置技巧＝照護平台「裝置評估」中判定為通過、部分或未通過的評估，依裝置型號分項').replace(/病房<\/b>：只採病房碼（如 7B、ICU）。/, '病房</b>：取住院與出院前紀錄的病房碼（如 7B、ICU），門急診只有科別。'); }); return s; };
  var css = document.createElement('style'); css.textContent = [
    '.hcf-root{grid-column:1/-1;display:block}.hcf-view{display:grid;gap:14px;margin-top:12px}.hcf-view>*{min-width:0}',
    '#dashKpis .hcf-t .hcf-spk{margin-top:4px}#dashKpis .hcf-t svg{width:120px;height:30px}',
    '.hcf-dq{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin:10px 0 2px;padding:8px 10px;background:#f7fafc;border-radius:8px;font-size:.85rem}.hcf-dqi{display:inline-flex;gap:6px;align-items:baseline}.hcf-dqi small{color:#5f6b76}.hcf-dqi em{font-style:normal;font-weight:600}.hcf-dqi.warn em{color:#c05621}',
    '.hcf-todo{margin:4px 0 0 20px;padding:0}.hcf-todo li{margin:4px 0}.hcf-todo li.lv3 b{color:#9b2c2c}.hcf-todo li.lv2 b{color:#975a16}',
    '.hcf-kb{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.hcf-kc{border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px}.hcf-kc h4{margin:0 0 4px;font-size:.9rem}.hcf-big{font-size:2rem;font-weight:700;line-height:1.1}.hcf-kc small{display:block;color:#5f6b76;margin-top:4px}',
    '.hcf-heat td.hcf-c{text-align:center;min-width:72px}.hcf-heat td.h0{background:#ebf8ff}.hcf-heat td.h1{background:#bee3f8}.hcf-heat td.h2{background:#90cdf4}.hcf-heat td.h3{background:#4299e1;color:#fff}.hcf-heat td.h4{background:#2b6cb0;color:#fff}.hcf-heat td.few{background:#f7fafc;color:#718096}.hcf-heat tr.hcf-zero{opacity:.55}.hcf-heat th small{color:#718096;font-weight:400}.hcf-heat th:first-child{position:sticky;left:0;background:#fff}',
    '.hcf-pd{border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px;margin-top:10px}.hcf-pd h4{margin:0 0 6px}.hcf-pdv{display:flex;gap:10px;align-items:center;margin-bottom:6px}',
    '.hcf-mx tr.hcf-th1 th{border-top:2px solid #cbd5e0}',
    '.hcf-2x2{display:grid;grid-template-columns:auto 1fr 1fr;gap:6px;max-width:560px}.hcf-2x2 .hd{font-size:.85rem;color:#4a5568;align-self:center}.hcf-2x2 .cell{border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px}.hcf-2x2 .cell em{display:block;font-style:normal;font-size:1.3rem;font-weight:700}.hcf-2x2 .cell small{color:#5f6b76}.hcf-2x2 .cell.warn{border-color:#f6ad55;background:#fffaf0}',
    '@media (max-width:700px){.hcf-kb{grid-template-columns:1fr}.op-m4grid{grid-template-columns:1fr}}'
  ].join('\n'); document.head.appendChild(css);
})();

/* ---------- H2g：PGY 證據卡 EPA 3／EPA 5 例數改讀本站彙總人員層（T08：姓名對應，同名不顯示） ---------- */
(function () {
  var f0 = AX_PANELS['PGY 學員個人成績']; if (!f0) return;
  AX_PANELS['PGY 學員個人成績'] = function (host, d) {
    return Promise.resolve().then(function () { return f0(host, d); }).then(function (v) { return hfPgy(host, d).catch(function (e) { if (window.console) console.warn('PGY 證據卡改讀本站彙總略過', e && e.message); }).then(function () { return v; }); });
  };
})();
function hfPgy(host, d) {
  var sec = host.querySelector('[data-ax="hcp"]'); if (!sec) return Promise.resolve();
  var tab = Array.prototype.filter.call(sec.querySelectorAll('table'), function (t) { return /EPA/.test((t.querySelector('th') || {}).textContent || ''); })[0]; if (!tab) return Promise.resolve();
  var lab = typeof axSubjLabel === 'function' ? axSubjLabel(d) : '', nm = axName(lab), self = !d.subject || (S.user && (d.subject === S.user.person_id || d.subject === S.user.pid)); if (!nm && self && S.user) nm = axName(S.user.display_name || '');
  return Promise.all([hcdLoad(), hcLoad().catch(function () { return null; })]).then(function (z) {
    var M = z[0], H = z[1], ys = hfYms(M), names = {};
    ys.forEach(function (y) { Object.keys(((M.idx[y] || {})['人員人次']) || {}).forEach(function (k) { var w = k.split('｜')[0]; (names[axName(w)] = names[axName(w)] || {})[w] = 1; }); });
    if (!nm || (names[nm] && Object.keys(names[nm]).length > 1)) return;
    var lr = H && H.L ? H.L.filter(function (x) { return axName(x.who) === nm; }) : [], st = lr.length ? String(lr[lr.length - 1].start || '').slice(0, 7) : '';
    var from = st || ys.slice(-12)[0] || '', W = ys.filter(function (y) { return y >= from; }), who = names[nm] ? Object.keys(names[nm])[0] : nm, c = function (k) { return hfV(M, W, '人員人次', who + '｜' + k).x; };
    var o = c('O'), i = c('I'), tb = tab.querySelector('tbody'); if (!tb) return; var trs = tb.querySelectorAll('tr'), per = st ? '自到職日（' + st + '）累計' : '近 12 個月';
    if (trs[0] && trs[0].children[3]) { trs[0].children[2].textContent = o + ' 人次（' + per + '，門診）'; trs[0].children[3].textContent = (o >= 10 ? '已達全國版 10 例' : '尚差 ' + (10 - o) + ' 例') + '；同病人同日同面向計 1；資料：本站彙總'; }
    if (trs[1] && trs[1].children[2]) trs[1].children[2].textContent = i + ' 人次（' + per + '，住院與出院前；佐證）';
    tab.dataset.hcf = '1';
  });
}
