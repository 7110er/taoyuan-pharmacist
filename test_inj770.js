/* =====================================================================
   v7.7.0｜深度照護表現（臨床藥學服務；2026-12-07 Sean 裁決）
   本期表現突出：一條線內本期有紀錄的項目 n 項，每項滿分 100/n；該項件數最多者得滿分，
     其餘依件數比例得分；個人各項加總，取前 3 名（第 3 名同分並列），依分數排序，畫面不顯示分數。
   本期表現專精：本期件數最多的 3 個項目，各列該項件數最多的同仁（同件數並列）。
   資料：「藥事照會 PCNE 彙總」人員×臨床藥事服務／人員×主要疾病／人員×病房／人員×科別（HcSetup.gs v7.7.0）。
   不列入：空白、未填、舊版未收集、主要疾病「不屬於上列疾病」、病房未填或不適用（D4）。
   ===================================================================== */
var KDX = { st: null, BADITEM: /^（空白）$|^未填|^舊版未收集|^NONE\s|^不適用/,
  LINES: [
    { id: 'svc', name: '服務線', dim: '人員×臨床藥事服務', lab: function (k) { return k; } },
    { id: 'dis', name: '疾病線', dim: '人員×主要疾病', lab: function (k) { return String(k).replace(/^[A-Z0-9_]+\s+/, ''); } },
    { id: 'ward', name: '場域線｜病房', dim: '人員×病房', lab: function (k) { return k; } },
    { id: 'dept', name: '場域線｜科別', dim: '人員×科別', lab: function (k) { return k; } }
  ] };
/* 純計算：C = { item: { who: n } } → { n, N, people, top:[who], spec:[{item, n, who:[...]}] } */
function kdxScore(C) {
  var items = Object.keys(C).filter(function (it) { return Object.keys(C[it]).some(function (w) { return C[it][w] > 0; }); });
  var n = items.length, sc = {}, tot = {}, N = 0;
  items.forEach(function (it) {
    var row = C[it], mx = 0; Object.keys(row).forEach(function (w) { if (row[w] > mx) mx = row[w]; });
    Object.keys(row).forEach(function (w) { var c = row[w]; if (!(c > 0)) return; sc[w] = (sc[w] || 0) + 100 / n * c / mx; tot[it] = (tot[it] || 0) + c; N += c; });
  });
  var people = Object.keys(sc).sort(function (a, b) { return sc[b] - sc[a] || a.localeCompare(b, 'zh-Hant-TW-u-co-stroke'); });
  var cut = people.length > 3 ? sc[people[2]] : -1, top = people.filter(function (w, i) { return i < 3 || Math.abs(sc[w] - cut) < 1e-9; });
  var its = items.slice().sort(function (a, b) { return tot[b] - tot[a] || a.localeCompare(b, 'zh-Hant-TW'); });
  var icut = its.length > 3 ? tot[its[2]] : -1, spec = its.filter(function (it, i) { return i < 3 || tot[it] === icut; }).map(function (it) {
    var row = C[it], mx = 0; Object.keys(row).forEach(function (w) { if (row[w] > mx) mx = row[w]; });
    return { item: it, n: tot[it], who: Object.keys(row).filter(function (w) { return row[w] === mx && mx > 0; }).sort(function (a, b) { return a.localeCompare(b, 'zh-Hant-TW-u-co-stroke'); }) };
  });
  return { n: n, N: N, people: people.length, top: top, spec: spec };
}
function kdxCube(M, dim, yms) {
  var C = {};
  yms.forEach(function (ym) {
    var d = ((M.idx || {})[ym] || {})[dim]; if (!d) return;
    Object.keys(d).forEach(function (k) {
      var i = k.indexOf('｜'); if (i < 0) return; var w = k.slice(0, i), it = k.slice(i + 1);
      if (!w || KD.BAD.test(w) || /^（空白）$/.test(w) || !it || KDX.BADITEM.test(it)) return;
      var v = d[k] && d[k].n || 0; if (!v) return; (C[it] = C[it] || {})[w] = (C[it][w] || 0) + v;
    });
  });
  return C;
}
function kdxHas(M) { return !!(M && M.dims && KDX.LINES.some(function (L) { return M.dims[L.dim]; })); }
function kdxNames(box, names, opt, cls) {
  var me = kdName((S.user && (S.user.display_name || S.user.name)) || '');
  if (opt.configured && !opt.ok) { box.appendChild(axEl('span', 'kd-chip anon ' + cls, names.length + ' 位同仁')); return; }
  var hid = 0;
  names.forEach(function (w) { if (opt.set[w] || opt.set[kdName(w)]) { hid++; return; } var mine = me && kdName(w) === me; var c = axEl('span', 'kd-chip ' + cls + (mine ? ' me' : ''), kdName(w) + (mine ? '（您）' : '')); c.title = w; box.appendChild(c); });
  if (hid) box.appendChild(axEl('span', 'kd-chip anon ' + cls, hid + ' 位同仁（不具名）'));
}
/* o：{ yms:[...], lab, sel:true（分析檢視才有期間選單）, redo } */
function kdxCard(host, M, o) {
  var sec = axEl('section', 'chart ax-card kd-card kdx-card'); sec.dataset.ax = 'pcDeep'; host.appendChild(sec);
  ccSecHead(sec, '深度照護表現｜' + o.lab, '依服務線、疾病、病房與科別，列出本期投入最多的同仁',
    '<b>本期表現突出</b>：同一條線內，本期有紀錄的項目共 n 項，每項滿分 100÷n 分；該項件數最多的同仁得滿分，其他同仁依件數比例得分。各項得分加總後取前 3 名（第 3 名同分者一併列出），依分數高低排列，畫面不顯示分數。<br><b>本期表現專精</b>：本期件數最多的 3 個項目，各列出該項件數最多的同仁（同件數並列）。<br><b>不列入</b>：未填項目、主要疾病「不屬於上列疾病」、未填病房碼與門急診。<br><b>限制</b>：以件數計分，排班多、負責病房多的同仁較容易列入；只有 1 件的項目也算一項，填那 1 件的同仁可得該項滿分。月份件數少，名單變動較大。');
  if (!kdxHas(M)) { sec.classList.add('kd-off'); sec.appendChild(axEl('p', 'pc-basic', '需要「藥事照會 PCNE 彙總」的人員×服務線、疾病、病房、科別資料；後台重新彙總後自動顯示。')); return Promise.resolve(sec); }
  if (o.sel && o.redo) {
    var st = KDX.st, tb = axEl('div', 'cc-toolbar');
    tb.appendChild(pcSel('期間單位', [['M', '月'], ['Q', '季']], st.per, function (v) { st.per = v; st.off = 1; o.redo(); }));
    var offs = []; for (var i = 0; i < 13; i++) offs.push([i, kdPer(st.per, i).lab + (i === 0 ? '（進行中）' : '')]);
    tb.appendChild(pcSel('期間', offs, st.off, function (v) { st.off = +v; o.redo(); })); sec.appendChild(tb);
  }
  var grid = axEl('div', 'kd-grid'); sec.appendChild(grid);
  return Promise.resolve(kdOptOut()).then(function (opt) {
    var all = {}, cnt = 0;
    KDX.LINES.forEach(function (L) {
      if (!M.dims[L.dim]) return; var R = kdxScore(kdxCube(M, L.dim, o.yms));
      var t = axEl('article', 'kd-tile'); t.appendChild(axEl('h4', '', L.name));
      if (!R.n) { t.appendChild(axEl('p', 'ax-muted', '本期沒有紀錄。')); grid.appendChild(t); return; }
      var b1 = axEl('div', 'kd-row'); b1.appendChild(axEl('span', 'kd-lab', '本期表現突出')); var c1 = axEl('div', 'kd-chips'); kdxNames(c1, R.top, opt, 'hl'); b1.appendChild(c1); t.appendChild(b1);
      var b2 = axEl('div', 'kd-row'); b2.appendChild(axEl('span', 'kd-lab', '本期表現專精')); var ul = axEl('ul', 'kdx-spec');
      R.spec.forEach(function (s) { var li = axEl('li', ''); li.appendChild(axEl('span', 'kdx-it', L.lab(s.item))); var cc = axEl('span', 'kd-chips'); kdxNames(cc, s.who, opt, 'up'); li.appendChild(cc); ul.appendChild(li); });
      b2.appendChild(ul); t.appendChild(b2);
      t.appendChild(axEl('small', 'kd-teamv', '本期 ' + R.n + ' 項、' + R.N + ' 件、' + R.people + ' 位同仁'));
      grid.appendChild(t); cnt++;
    });
    var tot = 0, ppl = {}; o.yms.forEach(function (ym) { var d = ((M.idx || {})[ym] || {})['人員'] || {}; Object.keys(d).forEach(function (w) { tot += d[w].n; if (!KD.BAD.test(w) && w !== '（空白）') ppl[w] = 1; }); });
    sec.insertBefore(axEl('p', 'kd-team', '本期 ' + Object.keys(ppl).length + ' 位同仁共完成 ' + tot + ' 筆藥事照會。'), grid);
    if (!cnt) grid.appendChild(axEl('div', 'state', '這個期間沒有可計算的紀錄。'));
    if (opt.configured && !opt.ok) sec.appendChild(axEl('p', 'pc-basic', '「肯定顯示設定」讀取失敗，本期名單暫以人數呈現。'));
    return sec;
  });
}
/* 分析檢視（G6）用：自帶期間選單，預設最近一個已結束且有紀錄的季 */
function kdxMount(host, M) {
  if (!KDX.st) { KDX.st = { per: 'Q', off: 1 }; for (var o0 = 1; o0 <= 8; o0++) { var P0 = kdPer('Q', o0); if (KDX.LINES.some(function (L) { return M.dims[L.dim] && kdxScore(kdxCube(M, L.dim, P0.months)).n; })) { KDX.st.off = o0; break; } } }
  var holder = { el: null }, mk = function (h) { var P = kdPer(KDX.st.per, KDX.st.off); return kdxCard(h, M, { yms: P.months, lab: P.lab + (P.partial ? '（進行中）' : ''), sel: true, redo: redo }); };
  function redo() { var old = holder.el; if (!old || !old.parentNode) return; var tmp = axEl('div', ''); old.parentNode.insertBefore(tmp, old); var y = window.pageYOffset || 0; mk(tmp).then(function () { var el = tmp.firstChild; if (el) { axSwapCard(old, el); holder.el = el; } tmp.remove(); window.scrollTo(0, y); }); }
  var tmp0 = axEl('div', ''); host.appendChild(tmp0);
  return mk(tmp0).then(function () { holder.el = tmp0.firstChild; host.replaceChild(holder.el, tmp0); return holder.el; });
}

function opMqMonthLayout(box, M, ym, base, RR, GQ) {
  var q = function (a) { return box.querySelector('[data-ax="' + a + '"]'); }, hl = box.querySelector('.op-hlhost'), m1 = q('opM1'), m2 = q('opM2'), m3 = q('opM3'), m4 = q('opM4');
  var after = hl ? hl.nextSibling : box.firstChild, mk = function (n) { box.insertBefore(n, after); };
  /* 資料狀態一行 */
  if (m1) { var st = m1.querySelector('.op-st'); mk(axEl('p', 'vz-status', ccYmLab(ym) + ' 資料：' + (st ? st.textContent : '—') + '（各場域登錄情形見頁底「詳細資料」）')); }
  /* 照護班次：四格圖保留在卡內，四組名單收進摺疊 */
  if (m2) {
    mk(m2);
    var two = m2.querySelector('.op-two'), rest = [].slice.call(m2.querySelectorAll(':scope .op-b > .ax-scroll, :scope .op-b > details, :scope .op-b > h4, :scope .op-b > p:not(.vz-lead)'));
    if (RR) { var sm = function (l) { return l.length ? l.map(function (r) { return r.u + '（' + r.n + ' 件／' + r.a + ' 個月）'; }).join('、') : '無'; }; var s = axEl('div', 'vz-sum'); [['優先增加照護班次', RR.inc, 'act'], ['可減少照護班次', RR.dec, 'low'], ['先照護兩週再決定', RR.two, 'mid']].forEach(function (z) { var p = axEl('p', 'vz-sl vz-' + z[2]); p.appendChild(axEl('b', '', z[0] + '：')); p.appendChild(document.createTextNode(sm(z[1]))); s.appendChild(p); }); var qd = m2.querySelector('.op-quadw'); if (qd) qd.parentNode.insertBefore(s, qd.nextSibling); }
    var nodes = [two].concat(rest).filter(function (n) { return n && !n.closest('.vz-sum'); }); if (nodes.length) vzFoldNodes(m2.querySelector('.op-b'), '各組病房名單、理由與全部病房明細', nodes);
  }
  /* 圖卡 1：醫師回覆與問題結局 */
  var K = mqK(M, [ym], 'all:全院'), c1 = vzCard(box, 'vzReply', '本月照會：醫師回覆了嗎？問題解決了嗎？', '回覆以本月全部照會為分母；結局只計新版表單的紀錄。');
  vzStack(c1.body, [{ name: '醫師回覆', parts: { a: K.a1, b: K.ad - K.a1, c: Math.max(0, K.n - K.ad) } }], [{ k: 'a', lab: '接受', col: VZC.ok }, { k: 'b', lab: '不接受', col: VZC.bad }, { k: 'c', lab: '尚未回覆或不明', col: VZC.keep }], { pct: true, label: '醫師回覆分布' });
  vzStack(c1.body, [{ name: '問題結局', parts: { a: K.o1, b: Math.max(0, K.ok - K.o1 - K.o3), c: K.o3, d: K.pend } }], [{ k: 'a', lab: '已解決', col: VZC.ok }, { k: 'b', lab: '部分解決', col: VZC.mid }, { k: 'c', lab: '未解決', col: VZC.bad }, { k: 'd', lab: '待補結局', col: VZC.keep }], { pct: true, label: '問題結局分布' });
  mk(c1.sec);
  /* 圖卡 2：各病房還沒結的案件 */
  var W = opMqW(M, ym), stw = pcMon(M, ym, '病房×狀態'), pend = {};
  Object.keys(stw).forEach(function (k) { var i = k.indexOf('｜'), u = k.slice(0, i), s = k.slice(i + 1); if (!opMqNotWard(u) && /^(O0|未填)/.test(s)) pend[u] = (pend[u] || 0) + stw[k].n; });
  var wr = Object.keys(W).concat(Object.keys(pend)).filter(function (u, i, a) { return a.indexOf(u) === i; }).map(function (u) { var w = W[u] || { rej: 0, o3: 0 }; return { name: u, parts: { r: w.rej, o: w.o3, p: pend[u] || 0 }, t: w.rej + w.o3 + (pend[u] || 0) }; }).filter(function (r) { return r.t; }).sort(function (a, b) { return b.t - a.t; }).slice(0, 12);
  var c2 = vzCard(box, 'vzOpen', '本月哪些病房還有案件沒結？', wr.length ? '共 ' + wr.length + ' 個病房有未結案件；依件數排序，最多列 12 個。' : '本月住院病房沒有未結案件。');
  if (wr.length) vzStack(c2.body, wr, [{ k: 'r', lab: '醫師不接受', col: VZC.bad }, { k: 'o', lab: '問題未解決', col: VZC.act }, { k: 'p', lab: '待補結局', col: VZC.keep }], { label: '各病房未結案件' });
  mk(c2.sec);
  /* 圖卡 3：本季要補的佐證 */
  if (GQ && GQ.length) {
    var c3 = vzCard(box, 'vzGap', '本季要補的佐證，這個月補了多少？', '依上一季季檢討指定；條＝本月全院件數（含門急診），直線＝前 12 個月每月中位數。');
    vzBullet(c3.body, GQ.map(function (g) { var n = 0, md = opMed(base.map(function (y) { var t = 0; g.keys.forEach(function (k) { t += mqK(M, [y], k).n; }); return t; })); g.keys.forEach(function (k) { n += mqK(M, [ym], k).n; }); return { name: g.name, v: n, ref: md, st: n >= (md || 0) ? 'ok' : 'gap', right: n + ' 件（中位數 ' + (md === null ? '—' : md) + '）｜' + g.who.join('、'), tip: g.whoTxt }; }), { label: '本季要補的佐證本月件數', rw: 210 });
    mk(c3.sec);
  }
  /* v7.7.0 深度照護表現（本月） */
  var kh = axEl('div', ''); kdxCard(kh, M, { yms: [ym], lab: ccYmLab(ym) }); if (kh.firstChild) mk(kh.firstChild);
  /* 第 3 層：其餘卡片收進「詳細資料」 */
  var tail = [m1, m3, m4].concat([].slice.call(box.querySelectorAll(':scope > details.op-fold')).filter(function (d) { return !d.classList.contains('vz-fold'); }));
  vzFoldNodes(box, '詳細資料：資料是否到齊、沒有紀錄的單位、待補結局、場域與星期分布', tail.filter(Boolean));
}
function opMqQuarterLayout(box, ctx) {
  var q = function (a) { return box.querySelector('[data-ax="' + a + '"]'); }, c1 = q('opQ1'), c2 = q('opQ2'), c5 = q('opQ5'), M = ctx.M;
  /* Q1：缺口總表改子彈圖；點一條展開該佐證卡 */
  var cards = [].slice.call(box.querySelectorAll('[data-ax="opQs"],[data-ax="opQd"],[data-ax="opQg"]'));
  var openCard = function (r) { var hit = cards.filter(function (c) { var t = c.querySelector('.op-q,.ax-title,h3'); return t && t.textContent.indexOf(r.name) === 0; })[0]; if (!hit) return; var f = hit.closest('details'); while (f) { f.open = true; f = f.parentNode.closest && f.parentNode.closest('details'); } var fd = hit.querySelector('details'); if (fd) fd.open = true; hit.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  if (c1) {
    var b = c1.querySelector('.op-b'), old = [].slice.call(b.childNodes);
    var ST = { gap: '缺口', weak: '偏弱', ok: '正常', few: '件數不足' };
    b.insertBefore(axEl('p', 'vz-lead', '條＝本季件數；直線＝前 4 季中位數；橘＝缺口、黃＝偏弱。點一條可展開那張佐證卡。'), b.firstChild);
    var host = axEl('div', ''); b.insertBefore(host, b.childNodes[1]);
    vzBullet(host, ctx.GR.map(function (g) { return { name: g.name, v: g.n, ref: g.med, st: g.st, right: g.n + ' 件｜' + ST[g.st] + (g.who.length && (g.st === 'gap' || g.st === 'weak') ? '｜' + g.who.join('、') : ''), tip: g.kind + '｜' + ST[g.st] + (g.why ? '：' + g.why : '') + '｜由誰補：' + g.whoTxt, onClick: openCard }; }), { label: '各佐證卡本季件數與基準', rw: 200, lw: 160 });
    vzFoldNodes(b, '缺口明細表', old);
  }
  /* Q2：各組明細表收進摺疊 */
  if (c2) { var b2 = c2.querySelector('.op-b'), qd = b2.querySelector('.op-quadw'), mv = [].slice.call(b2.childNodes).filter(function (n) { return n !== qd && !(n.classList && n.classList.contains('pcs-note')); }); if (mv.length) vzFoldNodes(b2, '各病房明細表（本季各月分類、件數、接受率、解決率、主責疾病卡）', mv); }
  /* 新圖卡：接受率與解決率 */
  var H = opMqSum(M, ctx.qDone, ['all:全院']), rows = ctx.GR.filter(function (g) { return g.st !== 'few'; }).map(function (g) { var K = opMqSum(M, ctx.qDone, g.keys); return { name: g.name, a1: K.a1, ad: K.ad, o1: K.o1, ok: K.ok }; });
  var cr = vzCard(box, 'vzRate', '各服務線與疾病：醫師接受率、問題解決率', '虛線＝全院本季；橘色＝整段信賴區間低於全院，值得在季會討論。件數不足的佐證卡不列。');
  var g1 = axEl('div', 'vz-half'), g2 = axEl('div', 'vz-half'); cr.body.appendChild(g1); cr.body.appendChild(g2);
  g1.appendChild(axEl('h4', 'vz-h4', '醫師接受率')); vzRateCI(g1, rows.map(function (r) { return { name: r.name, x: r.a1, n: r.ad }; }), { w: 470, lw: 140, ref: H.ad ? H.a1 / H.ad : undefined, refLab: '全院 ' + (H.ad ? Math.round(H.a1 / H.ad * 100) + '%' : '—'), label: '接受率' });
  g2.appendChild(axEl('h4', 'vz-h4', '問題解決率（只計已知結局）')); vzRateCI(g2, rows.map(function (r) { return { name: r.name, x: r.o1, n: r.ok }; }), { w: 470, lw: 140, ref: H.ok ? H.o1 / H.ok : undefined, refLab: '全院 ' + (H.ok ? Math.round(H.o1 / H.ok * 100) + '%' : '—'), label: '解決率' });
  if (c2) box.insertBefore(cr.sec, c2.nextSibling);
  /* Q5：前後對照加啞鈴圖 */
  if (c5 && ctx.dq && ctx.dq.length) { var b5 = c5.querySelector('.op-b'), o5 = [].slice.call(b5.childNodes), h5 = axEl('div', ''); b5.insertBefore(h5, b5.firstChild); vzDumbbell(h5, ctx.dq.map(function (d) { return { name: d.u + '（' + d.txt.replace(/照護班次|再決定/g, '') + '）', a: ctx.qSum(ctx.pqMs, d.u).n, b: ctx.qSum(ctx.qDone, d.u).n }; }), { aLab: '決議季件數', bLab: '本季件數', label: '上季決議病房前後件數' }); vzFoldNodes(b5, '前後對照明細表', o5); }
  /* v7.7.0 深度照護表現（本季） */
  var kq = axEl('div', ''); kdxCard(kq, M, { yms: ctx.qDone, lab: mqQLab(MQ.q) }); if (kq.firstChild) box.insertBefore(kq.firstChild, (c5 && c5.parentNode === box ? c5.nextSibling : null));
  /* 第 3 層：全部佐證卡 */
  var wrap = function (c) { var w = c; while (w.parentNode && w.parentNode !== box && w.parentNode.tagName === 'DETAILS') w = w.parentNode; return w.parentNode === box ? w : c; };
  var heads = [].slice.call(box.querySelectorAll(':scope > h3.op-gh')), all = heads.concat(cards.map(wrap)).filter(function (n, i, a) { return a.indexOf(n) === i; }).sort(function (a, b) { return a.compareDocumentPosition(b) & 2 ? 1 : -1; });
  var oldFold = [].slice.call(box.querySelectorAll(':scope > details.op-fold')).filter(function (d) { return !d.classList.contains('vz-fold'); })[0];
  if (all.length) vzFoldNodes(box, '全部佐證卡（服務線、疾病、高齡；每張可單獨列印）', all, oldFold || null);
}

(function(){var c=document.createElement('style');c.textContent='.kdx-spec{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}.kdx-spec li{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.kdx-it{font-size:.84rem;color:var(--ink-2)}.kdx-it::after{content:\'：\'}';document.head.appendChild(c)})();