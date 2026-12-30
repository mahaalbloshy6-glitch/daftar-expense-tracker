'use strict';
/* Small SVG chart kit: columns and lines, with tooltip, keyboard control and a table view. */

const Charts = (() => {
  const tip = document.getElementById('tooltip');
  let observers = [];
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  /* One style per axis: compact only when the axis reaches 10,000. */
  const compact = (n, max) => n && max >= 1e4 ? new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n) : n.toLocaleString('en');

  function niceStep(max) {
    if (max <= 0) return 25;
    const p = 10 ** Math.floor(Math.log10(max / 4));
    return [1, 2, 2.5, 5, 10].map(m => m * p).find(s => s * 4 >= max * .999);
  }

  let clearActive = null;
  const hideTip = () => { tip.hidden = true; };
  const dismiss = () => { clearActive?.(); clearActive = null; hideTip(); };

  function showTip(title, rows, x, y, hint) {
    tip.innerHTML = `<strong>${esc(title)}</strong>` + rows.map(r =>
      `<div><i class="key" style="background:${r.color}"></i>${esc(r.name)}<b>${esc(r.value)}</b></div>`).join('') + (hint ? `<small>${esc(hint)}</small>` : '');
    tip.hidden = false;
    const { width, height } = tip.getBoundingClientRect();
    let left = x + 14;
    if (left + width > innerWidth - 8) left = x - width - 14;
    tip.style.left = Math.max(8, left) + 'px';
    tip.style.top = Math.max(8, Math.min(y - height / 2, innerHeight - height - 8)) + 'px';
  }

  /* o: { kind, label, labels, titles, series:[{name,color,values}], format, height, onPick } */
  function mount(host, o) {
    const titles = o.titles || o.labels;
    const n = o.labels.length;
    host.innerHTML = `${o.series.length > 1 ? `<div class="legend">${o.series.map(s => `<span><i class="key" style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>` : ''}
      <div class="chart${o.onPick ? ' pickable' : ''}"></div>
      <div class="table-wrap" hidden tabindex="0" role="region" aria-label="${esc(o.label)} table"><table>
        <thead><tr><th scope="col">${esc(o.axis || 'Date')}</th>${o.series.map(s => `<th scope="col">${esc(s.name)}</th>`).join('')}</tr></thead>
        <tbody>${titles.map((t, i) => `<tr><th scope="row">${esc(t)}</th>${o.series.map(s => `<td>${s.values[i] == null ? '–' : esc(o.format(s.values[i]))}</td>`).join('')}</tr>`).join('')}</tbody>
      </table></div>`;
    const el = host.querySelector('.chart');
    let geo = null, active = -1, lastWidth = 0, touch = false, secondTap = false;

    function draw() {
      const W = Math.round(el.clientWidth), H = o.height || 240;
      if (!W || W === lastWidth) return;
      lastWidth = W;
      const step = niceStep(Math.max(0, ...o.series.flatMap(s => s.values.map(v => v || 0))));
      const max = step * 4;
      const left = Math.max(...[1, 2, 3, 4].map(i => compact(step * i, max).length)) * 7 + 12;
      const top = 10, bottom = 26, right = 8;
      const pw = W - left - right, ph = H - top - bottom, band = pw / n;
      const y = v => top + ph - (v / max) * ph;
      const cx = i => left + band * (i + .5);
      geo = { left, band, cx, y, top, ph };

      let s = '';
      for (let i = 0; i <= 4; i++) {
        const gy = Math.round(y(step * i)) + .5;
        s += `<line class="${i ? 'gridline' : 'baseline'}" x1="${left}" x2="${W - right}" y1="${gy}" y2="${gy}"/>
              <text x="${left - 8}" y="${gy + 4}" text-anchor="end">${compact(step * i, max)}</text>`;
      }
      const widest = Math.max(...o.labels.map(l => l.length)) * 7 + 12;
      const every = Math.max(1, Math.ceil(widest / band));
      o.labels.forEach((l, i) => {
        if (i % every === 0 && cx(i) + widest / 2 < W + 10) s += `<text x="${cx(i)}" y="${H - 6}" text-anchor="middle">${esc(l)}</text>`;
      });

      if (o.kind === 'columns') {
        s += `<rect class="band" y="${top}" height="${ph}" width="${band}" rx="4"/>`;
        const k = o.series.length;
        const bw = Math.max(2, Math.min(24, (band * .7 - 2 * (k - 1)) / k));
        o.series.forEach((ser, j) => ser.values.forEach((v, i) => {
          if (!v) return;
          const x = cx(i) - (bw * k + 2 * (k - 1)) / 2 + j * (bw + 2);
          const base = top + ph, h = Math.max(2, base - y(v)), r = Math.min(4, bw / 2, h);
          s += `<path fill="${ser.color}" d="M${x} ${base}V${base - h + r}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${base}z"/>`;
        }));
      } else {
        s += `<line class="cross" y1="${top}" y2="${top + ph}" visibility="hidden"/>`;
        [...o.series].reverse().forEach(ser => {
          const pts = ser.values.map((v, i) => v == null ? null : [cx(i), y(v)]).filter(Boolean);
          if (!pts.length) return;
          const line = 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L');
          const end = pts[pts.length - 1];
          if (ser.area) s += `<path fill="${ser.color}" opacity=".1" d="${line}L${end[0]} ${top + ph}L${pts[0][0]} ${top + ph}z"/>`;
          s += `<path fill="none" stroke="${ser.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" d="${line}"/>
                <circle cx="${end[0]}" cy="${end[1]}" r="4.5" fill="${ser.color}" stroke="var(--surface)" stroke-width="2"/>`;
        });
        o.series.forEach(ser => { s += `<circle class="dot" r="4.5" fill="${ser.color}" stroke="var(--surface)" stroke-width="2" visibility="hidden"/>`; });
      }
      el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" tabindex="0" role="img" aria-label="${esc(o.label)}. Use the arrow keys to read values, or switch to the table.">${s}</svg>`;
    }

    function activate(i, clientY) {
      const svg = el.firstElementChild;
      if (!svg || !geo) return;
      active = i;
      if (o.kind === 'columns') {
        const b = svg.querySelector('.band');
        b.setAttribute('x', geo.left + geo.band * i);
        b.classList.toggle('on', i >= 0);
      } else {
        const cross = svg.querySelector('.cross');
        cross.setAttribute('visibility', i >= 0 ? 'visible' : 'hidden');
        if (i >= 0) { cross.setAttribute('x1', geo.cx(i)); cross.setAttribute('x2', geo.cx(i)); }
        svg.querySelectorAll('.dot').forEach((d, j) => {
          const v = o.series[j].values[i];
          d.setAttribute('visibility', i >= 0 && v != null ? 'visible' : 'hidden');
          if (v != null) { d.setAttribute('cx', geo.cx(i)); d.setAttribute('cy', geo.y(v)); }
        });
      }
      if (i < 0) return hideTip();
      clearActive = () => activate(-1);
      const box = svg.getBoundingClientRect();
      const rows = o.series.filter(s => s.values[i] != null).map(s => ({ name: s.name, color: s.color, value: o.format(s.values[i]) }));
      showTip(titles[i], rows, box.left + geo.cx(i), clientY ?? box.top + box.height / 2, touch && o.onPick ? 'Tap again for transactions' : '');
    }
    const indexAt = e => {
      const i = Math.floor((e.clientX - el.getBoundingClientRect().left - geo.left) / geo.band);
      return i >= 0 && i < n ? i : -1;
    };
    /* Touch: the first tap or a sideways drag reads a value, and a second tap on it opens the detail. */
    el.addEventListener('pointerdown', e => {
      touch = e.pointerType === 'touch';
      if (!touch || !geo) return;
      const i = indexAt(e);
      secondTap = i >= 0 && i === active;
      activate(i, e.clientY - 50);
    });
    el.addEventListener('pointermove', e => {
      if (!geo) return;
      touch = e.pointerType === 'touch';
      const i = indexAt(e);
      if (touch && i !== active) secondTap = false;
      activate(i, e.clientY - (touch ? 50 : 0));
    });
    el.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') activate(-1); });
    el.addEventListener('focusout', () => activate(-1));
    el.addEventListener('click', e => {
      const i = indexAt(e);
      if (o.onPick && i >= 0 && (!touch || secondTap)) { hideTip(); o.onPick(i); }
    });
    el.addEventListener('keydown', e => {
      const move = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (move) { e.preventDefault(); activate(Math.max(0, Math.min(n - 1, active < 0 ? (move > 0 ? 0 : n - 1) : active + move))); }
      else if (e.key === 'Escape') activate(-1);
      else if (e.key === 'Enter' && o.onPick && active >= 0) { hideTip(); o.onPick(active); }
    });

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    observers.push(ro);
  }

  function reset() { observers.forEach(r => r.disconnect()); observers = []; clearActive = null; hideTip(); }
  addEventListener('scroll', dismiss, { passive: true });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.chart')) dismiss(); });
  return { mount, reset, esc };
})();
