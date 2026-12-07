function opMqGapRows(M, q, R) {
  var f3 = R ? R.f3 : [], rows = opMqSvcCards(M, q).map(function (d) { return { kind: '服務線', name: d.name, key: 'svc:' + d.c, keys: ['svc:' + d.c], st: d.st, why: d.why, n: d.n, med: d.med, who: f3.slice(), whoTxt: f3.length ? '最常去的 ' + f3.join('、') + '（班次內補做）' : '—' }; });
  opMqDisCards(M, q).forEach(function (d) { var s = opMqCardSt(M, q, ['dis:' + d.c, 'co:' + d.c]); rows.push({ kind: '疾病', name: d.name, keys: ['dis:' + d.c, 'co:' + d.c], st: (d.resp.st === 'few' && d.st !== 'gap') || (!d.n && !s.med) ? 'few' : d.st, why: d.why, n: d.n, med: s.med, who: d.resp.wards.slice(), whoTxt: d.resp.st === 'ok' ? '主責 ' + d.resp.txt : d.resp.st === 'spread' ? '全院共同（' + d.resp.txt.replace(/^分散，全院共同/, '').replace(/^（|）$/g, '') + '）' : '件數不足，不指派' }); });
  var o = { gap: 0, weak: 1, ok: 2, few: 3 };
  /* v7.7.3（2026-12-07 Sean）：組內依缺口比例排序——缺口比例＝1−本季件數÷前 4 季中位數，大者在前；同比例時中位數大者在前；無基線排該組最後。服務線與疾病分開排（服務線在前）；指派與否不影響順序 */
  rows.forEach(function (r) { r.short = r.med > 0 ? 1 - r.n / r.med : null; });
  var sv = function (r) { return r.short === null ? -1e9 : r.short; };
  return rows.sort(function (a, b) { return o[a.st] - o[b.st] || (a.kind === b.kind ? 0 : a.kind === '服務線' ? -1 : 1) || sv(b) - sv(a) || (b.med || 0) - (a.med || 0); });
}
function opMqQuarterLayout(box, ctx) {
  var q = function (a) { return box.querySelector('[data-ax="' + a + '"]'); }, c1 = q('opQ1'), c2 = q('opQ2'), c5 = q('opQ5'), M = ctx.M;
  /* Q1：缺口總表改子彈圖；點一條展開該佐證卡 */
  var cards = [].slice.call(box.querySelectorAll('[data-ax="opQs"],[data-ax="opQd"],[data-ax="opQg"]'));
  var openCard = function (r) { var hit = cards.filter(function (c) { var t = c.querySelector('.op-q,.ax-title,h3'); return t && t.textContent.indexOf(r.name) === 0; })[0]; if (!hit) return; var f = hit.closest('details'); while (f) { f.open = true; f = f.parentNode.closest && f.parentNode.closest('details'); } var fd = hit.querySelector('details'); if (fd) fd.open = true; hit.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  if (c1) {
    var b = c1.querySelector('.op-b'), old = [].slice.call(b.childNodes);
    var ST = { gap: '缺口', weak: '偏弱', ok: '正常', few: '件數不足' };
    b.insertBefore(axEl('p', 'vz-lead', '條＝本季件數；直線＝前 4 季中位數；橘＝缺口、黃＝偏弱。同組內依「比前 4 季中位數少了幾成」排序，服務線與疾病分開排。點一條可展開那張佐證卡。'), b.firstChild);
    var host = axEl('div', ''); b.insertBefore(host, b.childNodes[1]);
    vzBullet(host, ctx.GR.map(function (g) { return { name: g.name, v: g.n, ref: g.med, st: g.st, right: g.n + ' 件｜' + ST[g.st] + ((g.st === 'gap' || g.st === 'weak') ? (g.short === null ? '｜無基線' : g.short > 0 ? '｜少 ' + Math.round(g.short * 100) + '%' : '') : '') + (g.who.length && (g.st === 'gap' || g.st === 'weak') ? '｜' + g.who.join('、') : ''), tip: g.kind + '｜' + ST[g.st] + (g.why ? '：' + g.why : '') + '｜由誰補：' + g.whoTxt, onClick: openCard }; }), { label: '各佐證卡本季件數與基準', rw: 200, lw: 160 });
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
