// 궁금 백서 — 배우고 싶은 것·궁금한 것을 주제별 카드로 정리하는 앱(카드도감과 같은 구성: 홈 → 주제 → 분야 → 카드 넘기기)
// 주제 하나 = assets/topics/<id>.js 파일 하나. 그 파일이 TOPICS.push({...}) 로 등록한다(형식은 아래 renderCard 참고).
// 원칙: 출처가 있는 내용만 쓰고, 카드마다 출처를 단다. 수치·주장은 출처에 있는 그대로.
const BUILD = 'v1';
const TOPICS = [];
const APP = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ── 길 찾기: #/ (홈) · #/<주제> · #/<주제>/<분야>/<카드번호> ──
function route() {
  const [t, s, n] = location.hash.replace(/^#\/?/, '').split('/');
  const topic = TOPICS.find((x) => x.id === t);
  if (!topic) return renderHome();
  const sec = topic.sections.find((x) => x.id === s);
  if (!sec) return renderTopic(topic);
  renderDeck(topic, sec, Math.max(0, Math.min(sec.cards.length - 1, (Number(n) || 1) - 1)));
}
const go = (h) => { location.hash = h; };
addEventListener('hashchange', route);

function renderHome() {
  document.title = '궁금 백서';
  const count = (t) => t.sections.reduce((n, s) => n + s.cards.length, 0);
  APP.innerHTML = `<div class="home">
    <h1>📖 궁금 백서 <sup class="ver">${BUILD}</sup></h1>
    <p class="home-sub">배우고 싶은 것, 궁금한 것을<br>주제별 카드로 차근차근 정리해 둔 백서예요.</p>
    <div class="home-grid">
      ${TOPICS.map((t) => `<button class="home-card" data-t="${t.id}"><span class="hc-emo">${t.emo}</span><b>${esc(t.name)}</b><small>${esc(t.sub)} · 카드 ${count(t)}장</small></button>`).join('')}
      <div class="home-card soon"><span class="hc-emo">＋</span><b>다음 주제</b><small>궁금한 것이 생기면 추가</small></div>
    </div></div>`;
  APP.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => go('#/' + b.dataset.t); });
}

function renderTopic(t) {
  document.title = t.name + ' · 궁금 백서';
  APP.innerHTML = `<div class="bar"><button class="bar-btn" id="back">‹ 홈</button><div class="bar-title">${t.emo} ${esc(t.name)}</div></div>
    <div class="topic-hero"><div class="emo">${t.emo}</div><p>${t.intro}</p></div>
    <div class="sec-list">${t.sections.map((s) => `<button class="sec-tile" data-s="${s.id}"><span class="emo">${s.emo}</span><span><b>${esc(s.name)}</b><small>${esc(s.sub)} · ${s.cards.length}장</small></span><span class="go">›</span></button>`).join('')}</div>`;
  $('back').onclick = () => go('#/');
  APP.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => go(`#/${t.id}/${b.dataset.s}/1`); });
}
const $ = (id) => document.getElementById(id);

// ── 카드 덱: 옆으로 넘기기 · 위쪽 목차 칩 · 아래 점 ──
function renderDeck(t, sec, i) {
  document.title = sec.name + ' · ' + t.name;
  const c = sec.cards[i], dx = renderDeck.last && renderDeck.last.sec === sec ? (i > renderDeck.last.i ? '40px' : '-40px') : '0px';
  renderDeck.last = { sec, i };
  APP.innerHTML = `<div class="bar"><button class="bar-btn" id="back">‹ ${esc(t.name)}</button><div class="bar-title">${sec.emo} ${esc(sec.name)}</div><div class="bar-count">${i + 1} / ${sec.cards.length}</div></div>
    <div class="toc" id="toc">${sec.cards.map((x, k) => `<button data-k="${k}" class="${k === i ? 'on' : ''}">${esc(x.short || x.title)}</button>`).join('')}</div>
    <div class="deck" id="deck"><div class="cardface" style="--dx:${dx}">${renderCard(t, c)}</div></div>
    <div class="nav"><button class="nav-btn" id="prev"${i === 0 ? ' disabled' : ''}>‹</button>
      <div class="dots">${sec.cards.map((_, k) => `<i data-k="${k}" class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
      <button class="nav-btn" id="next"${i === sec.cards.length - 1 ? ' disabled' : ''}>›</button></div>
    <div class="hint">👉 옆으로 넘기면 다음 카드 · 위의 목차를 누르면 바로 이동</div>`;
  const to = (k) => { if (k >= 0 && k < sec.cards.length) location.replace(`#/${t.id}/${sec.id}/${k + 1}`); };
  $('back').onclick = () => go('#/' + t.id);
  $('prev').onclick = () => to(i - 1); $('next').onclick = () => to(i + 1);
  APP.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => to(+b.dataset.k); });
  APP.querySelector('#toc .on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  let sx = 0, sy = 0, on = false;
  const deck = $('deck');
  deck.addEventListener('pointerdown', (e) => { if (e.target.closest('button, .sheet, .tbl-wrap')) return; sx = e.clientX; sy = e.clientY; on = true; });
  deck.addEventListener('pointerup', (e) => { if (!on) return; on = false; const ddx = e.clientX - sx, ddy = e.clientY - sy; if (Math.abs(ddx) > 50 && Math.abs(ddx) > Math.abs(ddy) * 1.3) to(i + (ddx < 0 ? 1 : -1)); });
  if (c.widget && t.widgets?.[c.widget.type]) t.widgets[c.widget.type](deck.querySelector('.widget'), c.widget);
  scrollTo(0, 0);
}

// 카드 한 장 그리기. 쓸 수 있는 칸(모두 선택):
//  emo, title, sub, lead(요약 한두 줄), facts[[이름,값]], fig(그림 HTML), widget{type,...}(주제 파일의 widgets 가 그림),
//  blocks[{h, p | ol[] | ul[]}], table{head[], rows[[]]}, pc{pro[], con[]}, tip, src[출처 키]
function renderCard(t, c) {
  const list = (tag, a) => `<${tag}>${a.map((x) => `<li>${x}</li>`).join('')}</${tag}>`;
  return `<div class="c-head"><span class="emo">${c.emo || ''}</span><div><h2>${c.title}</h2>${c.sub ? `<small>${c.sub}</small>` : ''}</div></div>
    ${c.lead ? `<p class="lead">${c.lead}</p>` : ''}
    ${c.facts ? `<dl class="facts">${c.facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>` : ''}
    ${c.fig ? `<div class="fig">${c.fig}</div>` : ''}
    ${c.widget ? '<div class="widget"></div>' : ''}
    ${(c.blocks || []).map((b) => `<div class="blk">${b.h ? `<h3>${b.h}</h3>` : ''}${b.p ? [].concat(b.p).map((x) => `<p>${x}</p>`).join('') : ''}${b.ol ? list('ol', b.ol) : ''}${b.ul ? list('ul', b.ul) : ''}</div>`).join('')}
    ${c.table ? `<div class="tbl-wrap"><table class="tbl"><tr>${c.table.head.map((h) => `<th>${h}</th>`).join('')}</tr>${c.table.rows.map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>` : ''}
    ${c.pc ? `<div class="pc"><div class="pro"><b>👍 좋은 점</b>${c.pc.pro.join('<br>')}</div><div class="con"><b>👎 아쉬운 점</b>${c.pc.con.join('<br>')}</div></div>` : ''}
    ${c.tip ? `<div class="tip">💡 ${c.tip}</div>` : ''}
    ${c.src ? `<div class="src">출처: ${c.src.map((k) => { const s = t.sources[k]; return s ? `<a href="${s.url}" target="_blank" rel="noopener">${esc(s.t)}</a>` : esc(k); }).join(' · ')}</div>` : ''}`;
}

function start() {
  route();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
}
