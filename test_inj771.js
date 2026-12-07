function opMqQuad(host, R) {
  var ns = 'http://www.w3.org/2000/svg', w = 600, h = 320, L = 44, T = 14, B = 40, Rr = 40, pw = w - L - Rr, ph = h - T - B, xm = R.W.length, x0 = Math.max(0, Math.min.apply(null, R.el.map(function (r) { return r.a; }).concat([xm])) - 1); if (x0 % 2) x0--; if (xm - x0 < 4) x0 = Math.max(0, xm - 4); var  ym = Math.max(2, Math.ceil(Math.max.apply(null, R.el.map(function (r) { return r.d; }).concat([1])) + 0.5));
  var X = function (v) { return L + (v - x0) / (xm - x0) * pw; }, Y = function (v) { return T + ph - v / ym * ph; };
  var s = document.createElementNS(ns, 'svg'); s.setAttribute('viewBox', '0 0 ' + w + ' ' + h); s.setAttribute('class', 'op-quad'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', '病房四格圖：橫軸有紀錄月數，縱軸每個有紀錄月的件數');
  var el = function (t, a, txt) { var e = document.createElementNS(ns, t); Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); if (txt !== undefined) e.textContent = txt; s.appendChild(e); return e; };
  var qx = X(R.am), qy = Y(R.dm);
  el('rect', { x: L, y: T, width: qx - L, height: qy - T, fill: '#fffaf0' }); el('rect', { x: qx, y: T, width: L + pw - qx, height: qy - T, fill: '#faf5ff' });
  el('rect', { x: L, y: qy, width: qx - L, height: T + ph - qy, fill: '#fffff0' }); el('rect', { x: qx, y: qy, width: L + pw - qx, height: T + ph - qy, fill: '#ebf8ff' });
  el('line', { x1: L, y1: T + ph, x2: L + pw, y2: T + ph, stroke: '#a0aec0' }); el('line', { x1: L, y1: T, x2: L, y2: T + ph, stroke: '#a0aec0' });
  el('line', { x1: qx, y1: T, x2: qx, y2: T + ph, stroke: '#4a5568', 'stroke-dasharray': '4 3' }); el('line', { x1: L, y1: qy, x2: L + pw, y2: qy, stroke: '#4a5568', 'stroke-dasharray': '4 3' });
  for (var i = x0; i <= xm; i += 2) el('text', { x: X(i), y: T + ph + 14, 'font-size': 10, 'text-anchor': 'middle', fill: '#4a5568' }, String(i));
  for (var j = 0; j <= ym; j++) el('text', { x: L - 6, y: Y(j) + 3, 'font-size': 10, 'text-anchor': 'end', fill: '#4a5568' }, String(j));
  el('text', { x: L + pw / 2, y: h - 6, 'font-size': 11, 'text-anchor': 'middle', fill: '#2d3748' }, '藥師投入：12 個月中有紀錄的月數（右＝常去）');
  if (x0 > 0) el('text', { x: L + 2, y: T + ph + 28, 'font-size': 9, fill: '#718096' }, '橫軸自 ' + x0 + ' 個月起'); var yl = el('text', { x: 12, y: T + ph / 2, 'font-size': 11, 'text-anchor': 'middle', fill: '#2d3748', transform: 'rotate(-90 12 ' + (T + ph / 2) + ')' }, '問題密度：有紀錄月平均件數');
  var lab = [['增加照護班次', L + 6, T + 14, 'start'], ['維持（常去、問題多）', L + pw - 6, T + 14, 'end'], ['先照護兩週', L + 6, T + ph - 6, 'start'], ['可減少', L + pw - 6, T + ph - 6, 'end']];
  lab.forEach(function (t) { el('text', { x: t[1], y: t[2], 'font-size': 11, 'font-weight': 700, 'text-anchor': t[3], fill: '#4a5568' }, t[0]); });
  var info = axEl('p', 'vz-qinfo', '點一個病房，看它的數字與建議。'), LY = {}, col = {};
  R.el.forEach(function (r) { (col[r.a] = col[r.a] || []).push(r); });
  Object.keys(col).forEach(function (a) { var prev = -1e9; col[a].sort(function (p, q) { return Y(p.d) - Y(q.d); }).forEach(function (r) { var y = Math.max(Y(r.d) + 3, prev + 11); LY[r.u] = y; prev = y; }); });
  R.el.forEach(function (r) {
    var cx = X(r.a), cy = Y(r.d);
    var cc = el('circle', { cx: cx, cy: cy, r: 6, fill: MQR_COL[r.c] || '#718096', stroke: r.safe && r.sr > R.sm ? '#c53030' : '#fff', 'stroke-width': r.safe && r.sr > R.sm ? 2.5 : 1, style: 'cursor:pointer' }); cc.appendChild(document.createElementNS(ns, 'title')).textContent = r.u + '：' + r.n + ' 件／' + r.a + ' 個月（每月 ' + r.d.toFixed(1) + '）→ ' + MQR[r.c];
    (function (r) { cc.addEventListener('click', function () { info.textContent = r.u + '：12 個月 ' + r.n + ' 件，其中 ' + r.a + ' 個月有紀錄（有紀錄的月份平均 ' + r.d.toFixed(1) + ' 件）；高警訊 ' + r.hr + '、不接受 ' + r.rej + '、未解決 ' + r.o3 + ' → ' + MQR[r.c] + (r.why ? '（' + r.why + '）' : '') + (r.fillTxt ? '；待補：' + r.fillTxt : ''); }); })(r);
    if (Math.abs(LY[r.u] - cy - 3) > 1) el('line', { x1: cx + 6, y1: cy, x2: cx + 9, y2: LY[r.u] - 3, stroke: '#a0aec0', 'stroke-width': 0.8 }); el('text', { x: cx + 10, y: LY[r.u], 'font-size': 10, fill: '#1a202c' }, r.u);
  });
  var w0 = axEl('div', 'op-quadw'); w0.appendChild(s); w0.appendChild(axEl('p', 'vz-cap', '紅框＝高警訊、不接受與未解決占件數的比例高於各病房中位數。')); w0.appendChild(info); host.appendChild(w0); return w0;
}
