// 🎳 볼링 — 점수 계산법 · 스핀 넣는 법 · 볼링공 종류 (2026-12-09 작성)
// 모든 내용은 아래 sources 의 자료에 있는 것만 썼다. 숫자는 출처 그대로(파운드 → kg 은 1 lb = 0.4536 kg 로 환산).
// 그림(레인 위 공 길)은 이해를 돕는 모식도이고, 오른손 볼러 기준이다(왼손은 좌우가 반대).
(() => {
  // ───────── 점수 계산 엔진(전통 방식, USBC) ─────────
  // 한 구 = { n: 넘어뜨린 핀 수(파울이면 0), f: 파울 여부 }
  const parse = (s) => { const out = []; for (const t of s.trim().split(/\s+/)) {
    if (t === 'X') out.push({ n: 10 }); else if (t === '-') out.push({ n: 0 }); else if (t === 'F') out.push({ n: 0, f: true });
    else if (t === '/') out.push({ n: 10 - out[out.length - 1].n }); else out.push({ n: Number(t) }); } return out; };
  // 프레임 나누기: fr[k] = { st: 첫 구 번호, len, kind: X / spare / open / ten / part(진행 중) }, cur = 다음 구 정보
  function walk(R) {
    const fr = []; let i = 0;
    for (let f = 0; f < 10; f++) {
      const st = i, a = R[i], b = R[i + 1], c = R[i + 2];
      if (f < 9) {
        if (!a) return { fr, cur: { f, ball: 0, max: 10, fresh: true } };
        if (a.n === 10) { fr.push({ st, len: 1, kind: 'X' }); i++; continue; }
        if (!b) { fr.push({ st, len: 1, kind: 'part' }); return { fr, cur: { f, ball: 1, max: 10 - a.n, fresh: false } }; }
        fr.push({ st, len: 2, kind: a.n + b.n === 10 ? 'spare' : 'open' }); i += 2; continue;
      }
      if (!a) return { fr, cur: { f: 9, ball: 0, max: 10, fresh: true } };
      if (!b) { fr.push({ st, len: 1, kind: 'part' }); return { fr, cur: { f: 9, ball: 1, max: a.n === 10 ? 10 : 10 - a.n, fresh: a.n === 10 } }; }
      const third = a.n === 10 || a.n + b.n === 10;
      if (!third) { fr.push({ st, len: 2, kind: 'ten' }); return { fr, cur: null }; }
      if (!c) { const fresh = a.n === 10 ? b.n === 10 : true; fr.push({ st, len: 2, kind: 'part' }); return { fr, cur: { f: 9, ball: 2, max: fresh ? 10 : 10 - b.n, fresh } }; }
      fr.push({ st, len: 3, kind: 'ten' }); return { fr, cur: null };
    }
    return { fr, cur: null };
  }
  // 프레임 점수(아직 정해지지 않았으면 null) + 계산식
  function frameScore(R, x, k) {
    const r = (j) => R[j] && R[j].n, has = (j) => !!R[j];
    if (x.kind === 'part') return null;
    if (k === 9) { const v = R.slice(x.st, x.st + x.len).map((q) => q.n); return { v: v.reduce((s, n) => s + n, 0), how: v.join(' + ') }; }
    if (x.kind === 'X') return has(x.st + 2) ? { v: 10 + r(x.st + 1) + r(x.st + 2), how: `10 + ${r(x.st + 1)} + ${r(x.st + 2)}` } : null;
    if (x.kind === 'spare') return has(x.st + 2) ? { v: 10 + r(x.st + 2), how: `10 + ${r(x.st + 2)}` } : null;
    return { v: r(x.st) + r(x.st + 1), how: `${r(x.st)} + ${r(x.st + 1)}` };
  }
  const mk = (q) => (q.f ? 'F' : q.n === 0 ? '-' : String(q.n));
  function marks(R, x, k) {
    const a = R[x.st], b = x.len > 1 ? R[x.st + 1] : null, c = x.len > 2 ? R[x.st + 2] : null;
    if (k < 9) { if (a.n === 10) return ['', 'X']; return [mk(a), b ? (a.n + b.n === 10 ? '/' : mk(b)) : '']; }
    const m1 = a.n === 10 ? 'X' : mk(a);
    const m2 = !b ? '' : a.n === 10 ? (b.n === 10 ? 'X' : mk(b)) : (a.n + b.n === 10 ? '/' : mk(b));
    let m3 = '';
    if (c) { const fresh = a.n === 10 ? b.n === 10 : true; m3 = fresh ? (c.n === 10 ? 'X' : mk(c)) : (b.n + c.n === 10 ? '/' : mk(c)); }
    return [m1, m2, m3];
  }
  // 점수표 HTML. fresh: 이번에 새로 정해진 프레임 번호들(반짝임)
  function sheet(R, fresh = new Set()) {
    const w = walk(R); let run = 0, ok = true;
    const cls = (m) => (m === 'X' ? 'x' : m === '/' ? 'sp' : m === 'F' ? 'f' : '');
    let html = '';
    for (let k = 0; k < 10; k++) {
      const x = w.fr[k];
      const ms = x ? marks(R, x, k) : k < 9 ? ['', ''] : ['', '', ''];
      let tt = '', wait = false;
      if (x) { const s = frameScore(R, x, k); if (s && ok) { run += s.v; tt = run; } else { ok = false; tt = '?'; wait = true; } }
      const cur = w.cur && w.cur.f === k;
      html += `<div class="fr${k === 9 ? ' ten' : ''}${cur ? ' cur' : ''}${fresh.has(k) ? ' new' : ''}"><div class="no">${k + 1}</div><div class="rl">${ms.map((m) => `<span class="${cls(m)}">${m}</span>`).join('')}</div><div class="tt${wait ? ' wait' : ''}">${tt}</div></div>`;
    }
    return `<div class="sheet">${html}</div>`;
  }
  // 방금 던진 구 설명(자동): 어떤 구였는지 + 이번에 점수가 정해진 프레임 + 아직 기다리는 프레임
  function explain(R) {
    const j = R.length - 1, w = walk(R), prev = walk(R.slice(0, j));
    const k = w.fr.findIndex((x) => j >= x.st && j < x.st + x.len), x = w.fr[k], ball = j - x.st, m = marks(R, x, k)[k < 9 && R[x.st].n === 10 ? 1 : ball];
    const what = m === 'X' ? '<b>스트라이크!</b>' : m === '/' ? `<b>스페어!</b> (남은 ${R[j].n}개를 모두)` : m === 'F' ? '<b>파울</b> — 공은 던진 것으로 치지만 핀은 0개로 셈' : m === '-' ? '하나도 못 맞힘(0개)' : `${R[j].n}개`;
    const out = [`${j + 1}구째 · ${k + 1}프레임 ${ball + 1}구: ${what}`];
    w.fr.forEach((y, q) => {
      const s = frameScore(R, y, q), was = prev.fr[q] ? frameScore(R.slice(0, j), prev.fr[q], q) : null;
      if (s && !was) out.push(`✅ ${q + 1}프레임 점수 확정: ${s.how} = <b>${s.v}</b>${y.kind === 'X' && q < 9 ? ' (스트라이크는 다음 2구까지 더함)' : y.kind === 'spare' && q < 9 ? ' (스페어는 다음 1구까지 더함)' : ''}`);
      else if (!s && y.kind === 'X' && q < 9) { const need = 2 - (R.length - 1 - y.st); out.push(`⏳ ${q + 1}프레임(스트라이크)은 다음 ${need}구를 더 봐야 해서 아직 '?'`); }
      else if (!s && y.kind === 'spare' && q < 9) out.push(`⏳ ${q + 1}프레임(스페어)은 다음 1구를 더 봐야 해서 아직 '?'`);
    });
    if (!w.cur) out.push('🏁 게임 끝');
    return out.join('<br>');
  }
  const scoredSet = (R) => { const w = walk(R), s = new Set(); w.fr.forEach((x, q) => { if (frameScore(R, x, q)) s.add(q); }); return s; };

  // 한 구씩 보기
  function demo(el, o) {
    const R = parse(o.rolls); let n = o.start || 0;
    const draw = () => {
      const before = scoredSet(R.slice(0, Math.max(0, n - 1))), now = scoredSet(R.slice(0, n)), fresh = new Set([...now].filter((q) => !before.has(q)));
      el.innerHTML = `${sheet(R.slice(0, n), fresh)}
        <div class="step-cap">${n === 0 ? '▶ <b>다음 구</b>를 눌러 한 구씩 던져 보세요. 점수가 언제 정해지는지 보입니다.' : (n === (o.start || 0) && o.startNote ? o.startNote + '<br>' : '') + explain(R.slice(0, n))}</div>
        <div class="step-ctl"><button class="btn" data-a="reset">⏮ 처음</button><button class="btn" data-a="back"${n <= (o.start || 0) ? ' disabled' : ''}>◀ 이전</button><button class="btn pri" data-a="next"${n >= R.length ? ' disabled' : ''}>다음 구 ▶</button><span class="cnt">${n} / ${R.length}구</span></div>`;
      el.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { const a = b.dataset.a; n = a === 'reset' ? o.start || 0 : a === 'back' ? n - 1 : n + 1; draw(); }; });
    };
    draw();
  }
  // 직접 계산해 보기
  function calc(el) {
    const R = [];
    const draw = () => {
      const w = walk(R), c = w.cur;
      const btn = (lab, cls, ok, v) => `<button class="${cls}" ${ok ? '' : 'disabled'} data-v="${v}">${lab}</button>`;
      const pad = c ? [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => btn(d, '', d < c.max, d)).join('') + btn('X', 'x', c.fresh, 'X') + btn('/', 'sp', !c.fresh, '/') + btn('-', '', true, '-') + btn('F', 'f', true, 'F')
        + btn('↩', '', R.length > 0, 'undo') + btn('지움', '', R.length > 0, 'clear') : btn('↩', '', true, 'undo') + btn('지움', '', true, 'clear');
      el.innerHTML = `${sheet(R, scoredSet(R))}
        <div class="calc-msg">${R.length ? explain(R) : '내 게임을 넣어 보세요. 숫자 = 넘어뜨린 핀 수, <b>X</b> 스트라이크, <b>/</b> 스페어, <b>-</b> 0개, <b>F</b> 파울'}</div>
        ${c ? `<div class="calc-msg">지금: <b>${c.f + 1}프레임 ${c.ball + 1}구</b> · 서 있는 핀 ${c.max}개</div>` : ''}
        <div class="pad">${pad}</div>`;
      el.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => {
        const v = b.dataset.v, cc = walk(R).cur;
        if (v === 'undo') R.pop(); else if (v === 'clear') R.length = 0;
        else if (v === 'X') R.push({ n: 10 }); else if (v === '/') R.push({ n: cc.max }); else if (v === '-') R.push({ n: 0 }); else if (v === 'F') R.push({ n: 0, f: true }); else R.push({ n: +v });
        draw();
      }; });
    };
    draw();
  }

  // ───────── 그림 ─────────
  // 레인 위 공 길(위에서 본 모식도, 오른손). p = SVG path(레인 폭 0~60, 파울라인 y=300, 헤드핀 y=40)
  const PINS = [[30, 40], [25, 32], [35, 32], [20, 24], [30, 24], [40, 24], [15, 16], [25, 16], [35, 16], [45, 16]];
  const PATHS = {   // 옆으로 휘는 정도는 알아보기 쉽게 과장했다
    straight: 'M33 292 L33 46',
    small: 'M40 292 C43 200 46 140 44 100 S36 56 33 44',
    hook: 'M42 292 C47 210 52 150 50 110 S38 58 33 44',
    full: 'M42 292 C48 210 53 140 50 100 S37 56 33 44',
    big: 'M46 292 C51 220 55 160 54 120 C53 84 40 58 33 44',
    angular: 'M48 292 C52 220 55 170 54 130 C53 100 42 64 33 44',
    backup: 'M18 292 C13 210 8 150 10 110 S22 58 27 44',
    spin: 'M20 292 L33 46',
    early: 'M42 292 C48 230 51 180 47 140 S36 64 33 44',
    late: 'M44 292 C49 210 53 150 53 112 C53 84 42 58 33 44',
  };
  const lane = (kind, cap, opt = {}) => `<figure><svg viewBox="0 0 60 300" width="${opt.w || 64}" height="${(opt.w || 64) * 5}" aria-label="${esc(cap)}">
      <rect x="0" y="0" width="60" height="300" rx="3" fill="#d6a86b"/><rect x="0" y="0" width="4" height="300" fill="#3b2a1a"/><rect x="56" y="0" width="4" height="300" fill="#3b2a1a"/>
      ${opt.oil !== false ? '<rect x="4" y="150" width="52" height="150" fill="#7dd3fc" opacity=".22"/>' : ''}
      ${[[19, 230], [25, 226], [30, 222], [35, 226], [41, 230]].map(([x, y]) => `<path d="M${x} ${y} l-1.6 3 h3.2z" fill="#5b3a1c"/>`).join('')}
      <line x1="4" y1="292" x2="56" y2="292" stroke="#b91c1c" stroke-width="1.2"/>
      ${PINS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#fff" stroke="#9ca3af" stroke-width=".6"/>`).join('')}
      <path d="${PATHS[kind]}" fill="none" stroke="#7c3aed" stroke-width="2" stroke-linecap="round" stroke-dasharray="${opt.dash || '0'}"/>
      <circle cx="${PATHS[kind].match(/M(\d+) (\d+)/)[1]}" cy="288" r="4" fill="#4c1d95"/></svg><figcaption>${cap}</figcaption></figure>`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LANE_NOTE = '<figure style="max-width:150px;text-align:left"><figcaption style="text-align:left;line-height:1.5">보라 선 = 공이 가는 길(위에서 본 모식도, 오른손 기준)<br>하늘색 = 기름(오일)이 칠해진 앞부분<br>빨간 선 = 파울 라인</figcaption></figure>';
  // 손 모양(공을 뒤에서 본 모습): 엄지가 먼저 빠지고, 두 손가락이 반시계 방향으로 들어 올림
  const HAND = `<figure><svg viewBox="0 0 120 120" width="120" height="120" aria-label="훅 릴리스">
      <circle cx="60" cy="60" r="44" fill="#1e1b4b" stroke="#a78bfa" stroke-width="2"/>
      <circle cx="44" cy="44" r="6" fill="#0b1020"/><text x="44" y="64" fill="#fde047" font-size="9" text-anchor="middle">엄지</text>
      <circle cx="70" cy="74" r="5" fill="#0b1020"/><circle cx="80" cy="62" r="5" fill="#0b1020"/><text x="96" y="90" fill="#93c5fd" font-size="9" text-anchor="middle">손가락</text>
      <path d="M100 40 A48 48 0 0 0 30 18" fill="none" stroke="#34d399" stroke-width="3" marker-end="url(#ar)"/>
      <defs><marker id="ar" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="#34d399"/></marker></defs></svg>
      <figcaption>① 엄지 먼저 빠짐 → ② 두 손가락이<br>반시계 방향으로 들어 올림(오른손)</figcaption></figure>`;
  // 공 단면(코어 모양)
  const core = (asym) => `<figure><svg viewBox="0 0 110 110" width="104" height="104"><circle cx="55" cy="55" r="48" fill="#312e81" stroke="#a78bfa" stroke-width="2"/>
      ${asym ? '<path d="M42 22 C70 18 78 40 66 56 C80 66 74 92 52 90 C34 88 30 70 42 58 C28 46 26 26 42 22z" fill="#fbbf24"/>' : '<path d="M45 20 h20 v14 c10 6 10 36 0 42 v14 h-20 v-14 c-10 -6 -10 -36 0 -42z" fill="#fbbf24"/>'}
      </svg><figcaption>${asym ? '비대칭 코어(모식도)' : '대칭 코어(모식도)'}</figcaption></figure>`;

  TOPICS.push({
    id: 'bowling', emo: '🎳', name: '볼링', sub: '점수 계산 · 스핀 · 공 종류',
    intro: '헷갈리는 점수 계산은 <b>한 구씩 던져 보며</b> 확인하고,<br>스핀 넣는 법은 <b>방법별로 모두</b> 비교해 골라 보세요.',
    widgets: { demo, calc },
    sources: {
      usbc: { t: 'USBC 공식 경기 규칙(Playing Rules)', url: 'https://bowl.com/getmedia/cabf49db-8cc5-4ce4-abc0-dfca1a1d7706/071724_USBC-Playing-Rules.pdf' },
      wTen: { t: '위키백과(영문) Ten-pin bowling', url: 'https://en.wikipedia.org/wiki/Ten-pin_bowling' },
      wStrike: { t: '위키백과(영문) Strike (bowling)', url: 'https://en.wikipedia.org/wiki/Strike_(bowling)' },
      wGloss: { t: '위키백과(영문) Glossary of bowling', url: 'https://en.wikipedia.org/wiki/Glossary_of_bowling' },
      wForm: { t: '위키백과(영문) Bowling form', url: 'https://en.wikipedia.org/wiki/Bowling_form' },
      wHook: { t: '위키백과(영문) Hook (bowling)', url: 'https://en.wikipedia.org/wiki/Hook_(bowling)' },
      wBall: { t: '위키백과(영문) Bowling ball', url: 'https://en.wikipedia.org/wiki/Bowling_ball' },
      bmScore: { t: 'BowlersMart — How Bowling Scoring Works', url: 'https://www.bowlersmart.com/learn/tips/how-bowling-scoring-works/' },
      bcTypes: { t: 'Bowling.com — Bowler Types Explained', url: 'https://www.bowling.com/knowledge-hub/bowling-balls/bowler-types/all' },
      bcCover: { t: 'Bowling.com — Different Types of Bowling Balls', url: 'https://www.bowling.com/knowledge-hub/bowling-balls/simple-guide-to-understanding-bowling-ball-coverstocks' },
      bcGrip: { t: 'Bowling.com — What is a fingertip grip?', url: 'https://www.bowling.com/knowledge-hub/bowling-tips/what-is-a-fingertip-grip-in-bowling-step-by-step-guide' },
      wmConv: { t: '사진: RCraig09, CC BY-SA 4.0 (위키미디어 공용) — 컨벤셔널 그립 공', url: 'https://commons.wikimedia.org/wiki/File:20190118A_Plastic_house_bowling_ball_conventional_grip.jpg' },
      wmTip: { t: '사진: RCraig09, CC BY-SA 4.0 (위키미디어 공용) — 핑거팁 그립 공', url: 'https://commons.wikimedia.org/wiki/File:20190118B_Plastic_bowling_ball_fingertip_grip.jpg' },
      btRel: { t: 'Bowling-Tips.net — Bowling Release Tips', url: 'https://www.bowling-tips.net/bowling-release-tips.html' },
      asg: { t: 'ActiveSG Circle — How do I make a bowling ball curl?', url: 'https://www.activesgcircle.gov.sg/learn/bowling/how-to-make-a-bowling-ball-curl' },
      joanie: { t: "Joanie B's Bowling Blog — How Do You Release a Bowling Ball?", url: 'https://www.bowlingtipsbyjoanie.com/blog/how-do-i-release-the-bowling-ball' },
      bcWeight: { t: 'Bowling.com — What weight bowling ball should I use?', url: 'https://www.bowling.com/knowledge-hub/bowling-balls/choose-a-ball-weight' },
    },
    sections: [
      { id: 'score', emo: '🧮', name: '점수 계산법', sub: '스트라이크가 바로 점수가 안 나오는 이유부터', cards: [
        { emo: '📋', title: '기본 규칙', short: '기본 규칙', lead: '한 게임은 <b>10프레임</b>. 한 프레임에 공을 <b>2번</b> 던지고(스트라이크면 1번), <b>10프레임만 최대 3번</b>까지 던집니다.',
          facts: [['핀', '10개 (한 변에 4개인 정삼각형)'], ['레인 길이', '파울 라인 ~ 헤드핀 18.29 m (60 ft)'], ['만점', '300점 (스트라이크 12번 연속)']],
          table: { head: ['결과', '표시', '그 프레임 점수'], rows: [
            ['스트라이크 — 1구에 10개 모두', '<b style="color:#f87171">X</b>', '10 + <b>다음 2구</b>에서 넘어뜨린 핀'],
            ['스페어 — 2구까지 10개 모두', '<b style="color:#60a5fa">/</b>', '10 + <b>다음 1구</b>에서 넘어뜨린 핀'],
            ['오픈 — 2구 다 던져도 남음', '숫자', '두 구에서 넘어뜨린 핀의 합'],
            ['하나도 못 맞힘', '-', '0'],
            ['파울 — 몸이 파울 라인을 넘음', 'F', '그 구는 던진 것으로 치되 핀은 0개'],
          ] },
          blocks: [{ h: '스플릿 표시', p: '1구 뒤에 핀이 사이가 벌어진 채 2개 이상 남으면(스플릿) 숫자에 동그라미를 칩니다. 점수 계산에는 영향이 없어요.' }],
          src: ['usbc', 'wTen', 'bmScore'] },
        { emo: '⏳', title: '스트라이크 점수가 바로 안 나오는 이유', short: '왜 바로 안 나와?', lead: '스트라이크는 <b>다음 2구</b>를 더해야 점수가 정해집니다. 그래서 다음 2구를 던질 때까지 그 칸은 비어(?) 있어요.',
          widget: { type: 'demo', rolls: 'X 3 4 5 2' },
          blocks: [{ h: '순서대로 보면', ol: ['1프레임 스트라이크 → 아직 모름(?)', '2프레임 1구 3개 → 아직 1구가 모자람(?)', '2프레임 2구 4개 → 이제 1프레임 = 10 + 3 + 4 = <b>17</b>, 2프레임 = 3 + 4 = 7 → 누적 <b>24</b>'] }],
          tip: '스페어는 다음 <b>1구</b>, 스트라이크는 다음 <b>2구</b>. 이 두 가지만 기억하면 모든 계산이 풀립니다.', src: ['wTen', 'bmScore'] },
        { emo: '🦃', title: '스트라이크가 연달아 나올 때', short: '연속 스트라이크', lead: '스트라이크 뒤에 또 스트라이크가 오면, 앞 프레임은 <b>뒤의 스트라이크 핀까지</b> 보너스로 받습니다. 그래서 몇 프레임이 한꺼번에 기다리게 돼요.',
          widget: { type: 'demo', rolls: 'X X X 7 2' },
          blocks: [{ h: '결과', ul: ['1프레임 = 10 + 10 + 10 = <b>30</b> (3구째에 정해짐)', '2프레임 = 10 + 10 + 7 = <b>27</b> (4구째에 정해짐)', '3프레임 = 10 + 7 + 2 = <b>19</b> (5구째에 정해짐)', '4프레임 = 7 + 2 = 9 → 누적 <b>85</b>'] },
            { h: '연속 스트라이크 부르는 말', ul: ['2번 연속: <b>더블</b>(double)', '3번 연속: <b>터키</b>(turkey)', '4번 연속: 햄본(hambone)·포배거(four-bagger)', '5번 연속: 니클(nickel)', '6번: 와일드 터키, 9번: 골든 터키'] }],
          tip: '스트라이크 한 프레임의 최대 점수는 30점(10 + 10 + 10)입니다.', src: ['wTen', 'wStrike', 'wGloss'] },
        { emo: '🎯', title: '스페어 다음에 오는 공', short: '스페어 다음', lead: '스페어는 <b>다음 1구</b>만 더합니다. 다음 구가 스트라이크면 스페어 프레임은 10 + 10 = 20점.',
          widget: { type: 'demo', rolls: '7 / X 5 3' },
          blocks: [{ h: '결과', ul: ['1프레임(7 /) = 10 + 10 = <b>20</b>', '2프레임(X) = 10 + 5 + 3 = <b>18</b>', '3프레임 = 5 + 3 = 8 → 누적 <b>46</b>'] }],
          src: ['wTen', 'bmScore'] },
        { emo: '🤔', title: '스트라이크 다음 0개 → 스페어', short: '헷갈리는 경우', lead: '스트라이크 다음 프레임이 <b>0개(-) 후 10개(/)</b>면? 스트라이크 보너스는 다음 2구의 핀 수 = 0 + 10 = 10 → 1프레임은 <b>20점</b>.',
          widget: { type: 'demo', rolls: 'X - / 6 2' },
          blocks: [{ h: '헷갈리는 점', p: ['스트라이크 보너스는 “다음 프레임 점수”가 아니라 “다음 2구에서 넘어뜨린 핀 수”입니다.', '그래서 2프레임 스페어의 보너스(6)는 1프레임에 들어가지 않아요. 1프레임 = 10 + 0 + 10 = 20, 2프레임 = 10 + 6 = 16.'] }],
          src: ['wTen'] },
        { emo: '🚫', title: '파울(F)', short: '파울', lead: '던질 때 몸이 <b>파울 라인을 넘으면</b> 파울. 그 구는 던진 것으로 치지만 <b>넘어뜨린 핀은 하나도 인정되지 않습니다</b>.',
          widget: { type: 'demo', rolls: 'F 7 9 F X 4 4' },
          blocks: [{ h: '정리', ul: ['1구 파울 + 2구 7개 → 그 프레임 7점(오픈)', '2구 파울 → 1구 핀만 인정(9 F = 9점)', '대회·리그에선 센서로 파울을 잡아 그 구를 0점 처리합니다'] }],
          src: ['usbc', 'wTen', 'bmScore'] },
        { emo: '🔟', title: '10프레임은 왜 3번 던지나', short: '10프레임', lead: '10프레임 뒤에는 보너스를 줄 11프레임이 없어서, 스트라이크나 스페어를 하면 <b>그 자리에서 보너스 공</b>을 더 던집니다.',
          widget: { type: 'demo', rolls: '9 - 9 - 9 - 9 - 9 - 9 - 9 - 9 - 9 - X 9 /', start: 18, startNote: '1~9프레임은 모두 9개씩(누적 81) 던져 둔 상태에서 시작합니다.' },
          table: { head: ['10프레임', '던지는 수', '10프레임 점수'], rows: [['X X X', '3구', '30'], ['X 9 /', '3구', '20'], ['9 / X', '3구', '20'], ['9 / 7', '3구', '17'], ['7 2', '2구(보너스 없음)', '9']] },
          blocks: [{ p: '10프레임에서는 던진 핀을 그대로 더할 뿐, 그 위에 보너스를 또 얹지 않습니다.' }],
          src: ['usbc', 'wTen', 'bmScore'] },
        { emo: '💯', title: '퍼펙트 게임 300점', short: '300점', lead: '1~10프레임 모두 스트라이크 + 10프레임 보너스 2구도 스트라이크 = <b>12번 연속 스트라이크</b> → 300점.',
          widget: { type: 'demo', rolls: 'X X X X X X X X X X X X', start: 9, startNote: '9번 연속 스트라이크(골든 터키)를 쳐 둔 상태에서 시작합니다.' },
          src: ['wTen', 'wStrike'] },
        { emo: '🇳🇱', title: '더치 200', short: '더치 200', lead: '<b>스트라이크와 스페어를 번갈아</b> 하면 점수는 언제나 정확히 <b>200점</b>. 모든 프레임이 20점씩이기 때문입니다.',
          widget: { type: 'demo', rolls: 'X 9 / X 9 / X 9 / X 9 / X 9 / X' },
          src: ['wGloss'] },
        { emo: '✍️', title: '직접 계산해 보기', short: '계산기', lead: '오늘 친 게임을 한 구씩 넣어 보세요. 언제 어느 프레임 점수가 정해지는지 알려 줍니다.',
          widget: { type: 'calc' }, src: ['wTen'] },
        { emo: '🆕', title: '새 방식: 커런트 프레임 점수', short: '새 점수 방식', sub: '세계볼링연맹(World Bowling) 방식',
          lead: '기다릴 필요 없이 <b>그 프레임 안에서 점수가 바로 정해지는</b> 방식도 있습니다. 대회 중계용으로 쓰입니다.',
          table: { head: ['', '전통 방식(보통 볼링장)', '커런트 프레임 방식'], rows: [
            ['스트라이크', '10 + 다음 2구', '<b>무조건 30점</b>'], ['스페어', '10 + 다음 1구', '10 + <b>이번 프레임 1구</b> 핀 수 (7 / → 17)'],
            ['만점', '300 (스트라이크 12번)', '300 (스트라이크 <b>10번</b>)'], ['10프레임 보너스 공', '있음', '없음']] },
          blocks: [{ p: '우리가 볼링장에서 보는 점수판은 대부분 전통 방식입니다. 점수가 다르게 나오면 어느 방식인지 먼저 확인하세요.' }],
          src: ['wTen'] },
        { emo: '📖', title: '점수판·핀 용어', short: '용어', table: { head: ['용어', '뜻'], rows: [
            ['마크(mark)', '스트라이크나 스페어'], ['오픈(open)', '스트라이크도 스페어도 못 한 프레임'], ['클린 게임', '10프레임 모두 마크'],
            ['헤드핀', '맨 앞 1번 핀'], ['포켓', '스트라이크 확률이 가장 높은 곳(오른손 1·3번 사이, 왼손 1·2번 사이)'], ['브루클린', '공이 반대쪽 포켓으로 들어감'],
            ['베이비 스플릿', '공 하나로 두 핀을 다 맞힐 수 있는 스플릿 (3-10, 2-7, 4-5)'], ['빅 포', '4·6·7·10번만 남은 스플릿'], ['버킷', '2-4-5-8 또는 3-5-6-9가 남은 모양']] },
          src: ['wGloss', 'wStrike'] },
      ] },
      { id: 'spin', emo: '🌀', name: '스핀 넣는 법', sub: '훅의 원리 · 그립 · 던지는 방법 10가지 비교', cards: [
        { emo: '🔬', title: '공이 휘는 원리', short: '원리', lead: '레인 앞쪽에는 <b>기름(오일)</b>이 칠해져 있어 공이 미끄러지고, 기름이 없는 뒤쪽에서 <b>회전이 바닥을 붙잡으며</b> 휘어 들어갑니다.',
          fig: lane('hook', '훅') + LANE_NOTE,
          blocks: [{ h: '공이 지나가는 3단계', ol: ['<b>스키드</b>(미끄러짐): 기름 구간을 미끄러져 나감', '<b>훅</b>(휨): 마른 구간에서 바닥을 붙잡으며 휘기 시작', '<b>롤</b>(구름): 미끄러짐 없이 굴러 핀으로'] },
            { h: '얼마나 휘는지를 정하는 것', ul: ['<b>회전수(rev, RPM)</b> — 많을수록 크게 휨', '<b>축 회전(axis rotation)</b> — 옆으로 도는 정도. 클수록 옆으로 휨', '<b>축 기울기(axis tilt)</b> — 팽이처럼 눕는 정도. 클수록 늦게·적게 휨', '<b>공 속도</b>, 레인 <b>기름 양</b>, 공 <b>표면(커버스톡)</b>'] },
            { h: '왜 휘게 던지나', p: '훅 볼은 똑바로 굴린 공보다 <b>덜 정확하게 맞아도 스트라이크</b>가 나기 쉽습니다. 오른손은 1·3·5·9번 핀을 차례로 맞히는 각도가 이상적이에요.' }],
          src: ['wHook', 'wForm', 'wStrike'] },
        { emo: '✋', title: '먼저 그립부터: 컨벤셔널 vs 핑거팁', short: '그립', lead: '스핀의 크기는 손가락을 얼마나 깊이 넣느냐(그립)에서 시작합니다.',
          fig: BOWL_ART.grip({ fdepth: 2, tdepth: 1, label: '컨벤셔널', cap: '손가락을 둘째 마디까지 깊게' }) + BOWL_ART.grip({ fdepth: 1, tdepth: 1, label: '핑거팁', cap: '손가락은 첫째 마디까지만' }) + BOWL_ART.photo('assets/img/grip-conventional.jpg', '컨벤셔널 공: 엄지·손가락 구멍이 가까움', 'RCraig09 · CC BY-SA 4.0') + BOWL_ART.photo('assets/img/grip-fingertip.jpg', '핑거팁 공: 구멍 사이가 더 멂', 'RCraig09 · CC BY-SA 4.0'),
          table: { head: ['', '컨벤셔널(conventional)', '핑거팁(fingertip)'], rows: [
            ['손가락(중지·약지)', '<b>둘째 마디</b>까지', '<b>첫째 마디</b>까지만'], ['엄지', '끝까지', '끝까지'],
            ['특징', '안정감·조절이 쉬움', '엄지가 먼저 빠진 뒤 손가락으로 들어 올려 회전이 훨씬 많아짐'],
            ['맞는 사람', '처음 배우는 사람, 스페어를 똑바로 던질 때', '훅을 제대로 배우려는 사람(리액티브 공과 함께)']] },
          blocks: [{ h: '변형', ul: ['<b>하프 썸</b>: 엄지를 첫 마디까지만 넣음 — 공을 거의 손가락으로만 던지고 엄지는 백스윙 때 조절만', '<b>덤리스(엄지 없이)</b>: 엄지를 아예 넣지 않음 — 아래 ‘덤리스’ 카드'] }],
          tip: '핑거팁은 프로숍에서 손에 맞게 지공해야 합니다. 구멍이 안 맞으면 물집이 생기거나 릴리스가 들쭉날쭉해져요.',
          src: ['bcGrip', 'wBall', 'wForm', 'wmConv', 'wmTip'] },
        { emo: '🤝', title: '기본 훅 릴리스', short: '훅 기본', sub: '대부분의 스타일이 이 동작에서 출발',
          fig: BOWL_ART.clock({ thumb: 12, fing: 6, rot: 'none', label: '스윙 중(돌리기 전)', cap: '손바닥이 핀 쪽, 손가락은 아래' }) + BOWL_ART.clock({ thumb: 10, fing: 4, rot: 'ccw', label: '놓는 순간', cap: '엄지 10시 · 손가락 4시(악수하는 손)' }) + lane('hook', '기본 훅'),
          blocks: [{ h: '동작 순서(오른손)', ol: ['스윙하며 공을 앞으로 보낸다', '놓기 직전, 손 전체를 <b>반시계 방향</b>으로 돌리기 시작', '<b>엄지가 먼저</b> 빠진다', '곧바로 중지·약지가 반시계 방향으로 공을 <b>들어 올리며(lift)</b> 빠진다 → 이 들어 올림이 회전을 만든다'] }],
          tip: '시계 그림은 <b>공 뒤에서(내 쪽에서) 본 모습</b>입니다. 놓는 순간 엄지는 10~12시, 두 손가락은 4~6시 사이 — 10시·4시 쪽으로 갈수록 옆 회전이 커집니다. 왼손은 모든 방향이 반대(엄지 2시·손가락 8시, 시계 방향).', src: ['wHook', 'btRel', 'bcGrip'] },
        { emo: '➖', title: '스트레이트', short: '스트레이트', sub: 'Straight · 거의 안 휨',
          fig: BOWL_ART.clock({ thumb: 12, fing: 6, rot: 'none', label: '손을 돌리지 않음', cap: '엄지 위 · 손가락 아래(손바닥이 핀 쪽)' }) + lane('straight', '스트레이트'),
          facts: [['회전수', '200 RPM 미만'], ['공 속도', '시속 12~16 mph (19~26 km/h)'], ['그립', '컨벤셔널, 팔을 곧게 스윙']],
          pc: { pro: ['단순하고 정확함', '스페어 처리에 좋음'], con: ['휘는 힘이 거의 없어 핀 액션이 약함'] },
          tip: '손을 돌리지 않고 평평하게 유지한 채 놓습니다.',
          blocks: [{ h: '어울리는 곳', p: '마른 레인' }], src: ['bcTypes', 'joanie'] },
        { emo: '🎻', title: '스트로커', short: '스트로커', sub: 'Stroker · 부드럽고 정확하게',
          fig: lane('small', '스트로커'),
          facts: [['회전수', '200~300 RPM (위키: 보통 300 미만)'], ['공 속도', '14~18 mph (23~29 km/h)'], ['그립', '컨벤셔널(엄지·중지·약지)']],
          blocks: [{ h: '던지는 법', ul: ['어깨를 파울 라인과 <b>평행(정면)</b>으로', '백스윙은 대체로 <b>바닥과 평행</b>보다 많이 올리지 않음', '힘보다 <b>정확한 위치·부드러운 릴리스</b>'] }, { h: '어울리는 곳', p: '레인 가운데나 바깥쪽의 곧은 라인' }],
          pc: { pro: ['정확하고 꾸준함'], con: ['폭발적인 힘이 부족'] }, src: ['wForm', 'bcTypes'] },
        { emo: '⚖️', title: '트위너', short: '트위너', sub: 'Tweener · 스트로커와 크랭커 사이',
          fig: lane('hook', '트위너'),
          facts: [['회전수', '300~400 RPM (위키: 300~370)'], ['공 속도', '15~19 mph (24~31 km/h)'], ['대표 선수', '브라이언 보스, 미카 코이부니에미']],
          blocks: [{ h: '던지는 법', ul: ['스트로커보다 <b>백스윙을 높게</b>, 또는', '크랭커보다 <b>손목을 덜</b> 쓰는 방식', '오일 패턴에 따라 라인을 바꾸기 쉬움'] }],
          pc: { pro: ['레인 조건이 바뀌어도 대응하기 좋음'], con: ['힘·조절 모두 중간'] }, src: ['wForm', 'bcTypes'] },
        { emo: '💪', title: '크랭커', short: '크랭커', sub: 'Cranker · 파워 플레이어',
          fig: lane('big', '크랭커'),
          facts: [['회전수', '400~600+ RPM (위키: 400 이상)'], ['공 속도', '16~20 mph (26~32 km/h)']],
          blocks: [{ h: '던지는 법', ul: ['손목을 <b>안으로 굽혀(컵)</b> 회전을 만듦', '<b>높은 백스윙</b>, 어깨를 열어 속도를 냄', '‘늦은 타이밍’: 마지막 걸음에서 거의 미끄러지지 않고 발을 딛고(plant) 끌어올림(pull)'] }, { h: '어울리는 곳', p: '레인 안쪽 깊이 서서 크게 휘어 들어가는 라인' }],
          pc: { pro: ['핀을 세게 흩어 빗맞아도 스트라이크가 잘 남'], con: ['스플릿 위험이 큼'] }, src: ['wForm', 'bcTypes'] },
        { emo: '🌊', title: '파워 스트로커', short: '파워 스트로커', sub: 'Power stroker · 크랭커의 힘 + 스트로커의 타이밍',
          fig: lane('full', '파워 스트로커'),
          blocks: [{ h: '던지는 법', ul: ['<b>높은 백스윙</b>과 열린 어깨로 속도·큰 훅', '타이밍은 <b>스트로커처럼</b> 부드럽게', '팔 힘이 아니라 <b>손가락 튕김</b>으로 회전', '축 회전은 크게, 축 기울기는 아주 작게'] }],
          src: ['wForm'] },
        { emo: '🙌', title: '투핸드', short: '투핸드', sub: 'Two-handed · 두 손으로',
          fig: BOWL_ART.twoHand() + lane('angular', '투핸드'),
          facts: [['회전수', '500~700+ RPM (위키: 최대 약 600 — 정상급 한 손 선수보다 최대 17% 많음)'], ['공 속도', '17~22 mph (27~35 km/h)'], ['대표 선수', '제이슨 벨몬테, 오스쿠 팔레르마, 예스퍼 스벤손, 카일 트룹, 앤서니 시몬센']],
          blocks: [{ h: '던지는 법', ul: ['던지는 손을 공에 넣고, <b>반대 손도 공에</b> 대고 어프로치', '두 손가락만 넣고 <b>엄지는 넣지 않음</b>', '놓기 직전 받치던 손을 떼어 결국 <b>한 손으로</b> 놓음', '몸을 더 앞으로 숙이고 엉덩이를 더 돌림'] }],
          pc: { pro: ['아주 많은 회전과 속도', '각이 큰 훅'], con: ['허리(척추) 비틀림 부담이 큼', '익숙하지 않은 방식'] }, src: ['wForm', 'bcTypes'] },
        { emo: '🌪️', title: '스피너(헬리콥터·UFO)', short: '스피너', sub: 'Spinner · 팽이처럼',
          fig: BOWL_ART.spinner() + lane('spin', '스피너'),
          facts: [['회전수', '200~350 RPM'], ['공 속도', '13~17 mph (21~27 km/h)'], ['공', '주로 가벼운 플라스틱 공(10~12 lb, 4.5~5.4 kg)'], ['대표 선수', '대만 쩡수펑·양젠밍, 중국 두젠차오']],
          blocks: [{ h: '던지는 법·공의 움직임', ul: ['공이 <b>세로축을 중심으로 팽이처럼</b> 돌게 놓음(오른손: 위에서 보면 반시계)', '축 기울기 약 90도, 옆 회전은 거의 없음', '대개 <b>왼쪽에서 오른쪽으로</b> 비스듬히 가서 1번 핀 오른쪽을 맞힘 → 핀이 도미노처럼 넘어짐'] }, { h: '어울리는 곳', p: '마른 레인, 스페어 처리' }],
          pc: { pro: ['정확도가 좋음'], con: ['크랭커보다 힘이 약함'] }, src: ['wForm', 'bcTypes'] },
        { emo: '👍', title: '덤리스(엄지 없이 한 손)', short: '덤리스', sub: 'No-thumb · 하프 썸 포함',
          fig: BOWL_ART.grip({ fdepth: 1, tdepth: 0, label: '덤리스', cap: '손가락 두 개만, 엄지는 밖' }) + BOWL_ART.grip({ fdepth: 1, tdepth: 0.5, label: '하프 썸', cap: '엄지를 첫 마디까지만' }),
          facts: [['대표 선수', '마이크 밀러, 톰 도허티'], ['하프 썸 대표', '톰 스몰우드(2009 PBA 월드 챔피언십 우승)']],
          blocks: [{ h: '던지는 법', ul: ['손가락 <b>두 개만</b> 넣고 엄지는 공 바깥에', '손목을 크게 굽히거나, 공을 팔뚝에 얹고 팔꿈치를 굽혀 던짐', '<b>하프 썸</b>: 엄지를 첫 마디까지만 넣어 백스윙 때만 조절'] }],
          tip: '엄지를 넣는 공보다 <b>1~3파운드(약 0.5~1.4 kg) 가벼운 공</b>이 필요합니다.', src: ['wForm'] },
        { emo: '🧳', title: '풀 롤러', short: '풀 롤러', sub: 'Full roller · 옛 방식',
          fig: BOWL_ART.clock({ thumb: 9, fing: 3, rot: 'ccw', label: '수트케이스 손', cap: '엄지 9시 · 손가락 3시' }) + lane('full', '풀 롤러'),
          facts: [['대표 선수', '빌리 하드윅, 데이브 이월드, 톰 스몰우드']],
          blocks: [{ h: '던지는 법(오른손)', ul: ['놓는 순간 <b>가방 들 듯한(수트케이스) 손</b>: 엄지 9시, 손가락 3시 방향', '엄지가 먼저 빠지고, 3시의 손가락이 들어 올리며 옆 회전', '공이 <b>둘레 전체</b>로 굴러감(엄지와 손가락 구멍 사이를 지나는 길)'] }],
          src: ['wForm'] },
        { emo: '↩️', title: '백업볼(역훅)', short: '백업볼', sub: 'Backup ball · 반대로 휨',
          fig: BOWL_ART.clock({ thumb: 2, fing: 8, rot: 'cw', label: '시계 방향으로 돌림', cap: '기본 훅과 반대로 돌린 모습(위치는 예시)' }) + lane('backup', '백업볼'),
          blocks: [{ h: '던지는 법·움직임', ul: ['오른손인데 손목을 <b>시계 방향</b>으로 돌림(보통 훅과 반대)', '오른손 공이 <b>왼쪽 → 오른쪽</b>으로 휨'] }, { h: '언제 쓰나', p: '일부러 쓰는 경우는 드물고, 특정 스페어나 까다로운 레인에서 쓰기도 합니다.' }],
          pc: { pro: ['특정 스페어 처리에 쓸 수 있음'], con: ['손·손목 움직임이 부자연스러움', '보통 훅보다 나은 점이 특별히 없음'] }, src: ['wHook'] },
        { emo: '🏋️', title: '연습 순서 — 그림 보며 따라 하기', short: '연습', lead: '훅 릴리스의 세 가지 동작: <b>① 엄지 먼저 빠지기 ② 손가락으로 들어 올리기 ③ 손·손목을 반시계로 돌리기</b>(오른손).',
          fig: BOWL_ART.grip({ fdepth: 1, tdepth: 1, label: '핑거팁', cap: '손가락은 첫째 마디까지만' }) + BOWL_ART.clock({ thumb: 10, fing: 4, rot: 'ccw', label: '놓는 순간', cap: '엄지 10시 · 손가락 4시' }),
          blocks: [{ h: '1단계: 테니스공으로 손 모양 익히기', ul: ['테니스공을 <b>아래로 던지며 나선형(언더핸드 스파이럴)</b>으로 회전을 걸어 봅니다', '처음엔 곧게 가다가 튀는 순간 <b>옆으로 확 꺾이면</b> 성공'] },
            { h: '2단계: 볼링공으로', ol: ['엄지에 힘을 빼서 <b>엄지가 먼저 빠지게</b> 합니다', '손가락 끝에 공 무게를 느끼며, 놓기 직전 <b>손가락으로 들어 올립니다</b>', '들어 올리면서 손·손목을 반시계 방향, <b>악수하는 손</b> 모양으로 돌립니다', '놓은 뒤 팔을 몸 가까이 붙여 위로 — 손이 <b>오른쪽 어깨에 닿을 만큼</b> 올라가면 들어 올림이 잘 된 것'] },
            { h: '조심할 것', ul: ['공 무게에 손목이 <b>뒤로 꺾이지 않게</b>', '처음엔 <b>작게 휘는 것</b>부터 — 크게 휠수록 힘은 커지지만 실수도 커집니다', '멋있게 던지는 것보다 <b>매번 같게</b> 던지는 것이 중요'] }],
          tip: '왼손은 방향이 모두 반대(시계 방향)입니다.', src: ['asg', 'joanie', 'btRel', 'wHook'] },
        { emo: '📊', title: '한눈에 비교 — 나에게 맞는 방법', short: '비교', lead: '숫자는 Bowling.com 기준 범위(위키 값은 괄호). 처음이면 <b>기본 훅(스트로커)</b>부터 익히고, 회전을 늘리고 싶을 때 트위너·크랭커·투핸드로 넘어가는 경우가 많습니다.',
          table: { head: ['방법', '회전수(RPM)', '공 속도(mph)', '특징'], rows: [
            ['스트레이트', '200 미만', '12~16', '단순·정확, 휨 거의 없음'], ['스트로커', '200~300 (300 미만)', '14~18', '부드럽고 정확'],
            ['트위너', '300~400 (300~370)', '15~19', '중간, 적응력'], ['크랭커', '400~600+ (400 이상)', '16~20', '손목 컵, 강한 힘'],
            ['투핸드', '500~700+ (최대 약 600)', '17~22', '두 손 어프로치, 엄지 안 넣음'], ['스피너', '200~350', '13~17', '팽이 회전, 가벼운 공'],
            ['파워 스트로커', '자료 없음', '자료 없음', '높은 백스윙 + 부드러운 타이밍'], ['덤리스·하프 썸', '자료 없음', '자료 없음', '엄지 없이/반만'],
            ['풀 롤러', '자료 없음', '자료 없음', '수트케이스 그립'], ['백업볼', '자료 없음', '자료 없음', '반대로 휨']] },
          blocks: [{ p: '1 mph ≈ 1.61 km/h. ‘처음엔 기본 훅부터’는 그립 자료(컨벤셔널 → 핑거팁 단계)를 따른 정리입니다.' }],
          src: ['bcTypes', 'wForm', 'bcGrip'] },
      ] },
      { id: 'ball', emo: '🎳', name: '볼링공 종류', sub: '표면(커버스톡) · 속(코어) · 그립 · 무게', cards: [
        { emo: '📏', title: '볼링공의 구조와 규격', short: '규격', lead: '볼링공은 겉껍질인 <b>커버스톡</b>과 속의 무게 덩어리인 <b>코어</b>로 이뤄집니다. 겉은 레인을 붙잡는 힘(마찰), 속은 공이 도는 모양을 정해요.',
          facts: [['무게', '최대 16 lb (7.3 kg)'], ['지름', '21.59 ~ 21.83 cm (8.500~8.595 in)'], ['RG', '2.46 ~ 2.80'], ['RG 차이(디퍼렌셜)', '0.06 이하'], ['마찰 계수', '0.32 이하'], ['밸런스 홀', '2020년 8월 1일부터 USBC 대회에서 금지']],
          src: ['wBall', 'usbc'] },
        { emo: '🗂️', title: '커버스톡(표면) 한눈에', short: '표면 한눈에', fig: lane('straight', '플라스틱', { w: 46 }) + lane('early', '우레탄', { w: 46 }) + lane('hook', '리액티브', { w: 46 }),
          table: { head: ['종류', '등장', '휘는 정도', '어울리는 곳'], rows: [
            ['플라스틱(폴리에스터)', '1959년', '거의 안 휨', '스페어, 아주 마른 레인, 입문'], ['우레탄', '1980년대 초', '부드럽고 예측 쉬운 곡선', '기름 적은·마른 레인'],
            ['리액티브 레진', '1990년대 초', '많이 휨(솔리드·펄·하이브리드)', '보통~많은 기름'], ['파티클', '1990년대 말', '가장 강하게 붙잡음', '아주 많은 기름']] },
          src: ['wBall', 'bcCover'] },
        { emo: '⚪', title: '플라스틱(폴리에스터)', short: '플라스틱', fig: lane('straight', '플라스틱'),
          lead: '가장 단단하고 표면이 매끈해 <b>거의 똑바로</b> 갑니다.',
          facts: [['휨', '아주 적음'], ['레인', '스페어 처리, 아주 마른 레인'], ['가격 예', '약 $60~106 (Bowling.com 판매가)']],
          blocks: [{ h: '이런 사람에게', ul: ['완전 처음 시작하는 사람', '<b>스페어용 공</b> — 특히 7번·10번 같은 구석 핀을 똑바로 노릴 때'] }], src: ['bcCover', 'wBall'] },
        { emo: '🟤', title: '우레탄', short: '우레탄', fig: lane('early', '우레탄'),
          lead: '플라스틱보다 잘 붙잡지만, <b>부드럽고 예측하기 쉬운</b> 곡선을 그립니다.',
          facts: [['휨', '리액티브보다 일찍, 덜 날카롭게'], ['레인', '기름 적은 레인, 마른 레인, 기름이 닳은 후반'], ['가격 예', '약 $127~170']],
          blocks: [{ h: '이런 사람에게', p: '기름이 적은 레인에서 예측 가능한 움직임을 원하거나, 리액티브 공이 너무 급하게 꺾일 때' }], src: ['bcCover'] },
        { emo: '🟣', title: '리액티브 — 솔리드', short: '솔리드', fig: lane('early', '솔리드'),
          lead: '리액티브 레진은 표면에 <b>기름을 빨아들이는 아주 작은 구멍</b>이 있어 더 잘 붙잡고 더 많이 휩니다. 그중 솔리드는 구멍이 <b>가장 많아</b> 가장 일찍 붙잡아요.',
          facts: [['휨', '가장 이른 훅, 중간 구간에서 강하게 붙잡는 부드러운 곡선'], ['레인', '기름이 보통~많은 레인'], ['가격 예', '약 $94~188']], src: ['bcCover', 'wBall'] },
        { emo: '✨', title: '리액티브 — 펄', short: '펄', fig: lane('late', '펄'),
          lead: '리액티브에 <b>운모(마이카)</b>를 섞어 반짝이는 표면. 앞쪽을 <b>길게 미끄러지다가 뒤에서 날카롭게</b> 꺾입니다.',
          facts: [['휨', '긴 스키드 → 각진 백엔드'], ['레인', '기름이 보통~적은 레인, 기름이 닳은 후반'], ['가격 예', '약 $79~184']], src: ['bcCover'] },
        { emo: '🔀', title: '리액티브 — 하이브리드', short: '하이브리드', fig: lane('hook', '하이브리드'),
          lead: '솔리드와 펄을 섞은 것. 솔리드처럼 중간 구간을 붙잡으면서 뒤쪽 꺾임도 더해집니다.',
          facts: [['휨', '중간 구간 + 백엔드 균형'], ['레인', '일반 볼링장 레인(하우스 샷), 기름이 닳는 구간'], ['가격 예', '약 $94~210']],
          blocks: [{ h: '이런 사람에게', p: '여러 레인에서 두루 쓸 공 하나를 원할 때' }], src: ['bcCover'] },
        { emo: '🧲', title: '파티클(프로액티브)', short: '파티클', fig: lane('early', '파티클'),
          lead: '리액티브 표면에 <b>아주 작은 입자</b>를 박아 넣어 기름이 아주 많은 레인에서도 붙잡게 만든 공입니다.',
          facts: [['등장', '1990년대 말'], ['레인', '기름이 가장 많은 레인']], src: ['wBall', 'bcCover'] },
        { emo: '🌰', title: '코어(속): 대칭 vs 비대칭', short: '코어', fig: core(false) + core(true),
          blocks: [{ h: '용어', ul: ['<b>RG</b>: 무게가 바깥(표면) 쪽에 많을수록 높음 → 굴러가는 단계에 늦게 들어감', '<b>디퍼렌셜</b>: 축 방향에 따른 RG의 최대·최소 차이 → 클수록 휘는 힘(플레어)이 큼', '<b>중간 디퍼렌셜</b>: 비대칭 정도. .008~.020은 낮음, .021~.037은 높음'] },
            { h: '어떤 공에 쓰이나', ul: ['<b>대칭 코어</b>: RG가 낮은 편, 펄·우레탄과 짝지어 마른 레인용, 입문용 리액티브', '<b>비대칭 코어</b>: 디퍼렌셜이 큼, 솔리드 리액티브와 짝지어 기름 많은 레인·강한 백엔드용 고성능 공'] }],
          src: ['wBall', 'bcCover'] },
        { emo: '🕳️', title: '지공(구멍 뚫기)과 레이아웃', short: '지공', lead: '같은 공도 <b>구멍을 어디에·얼마나 깊게</b> 뚫느냐에 따라 움직임이 달라집니다.',
          fig: BOWL_ART.photo('assets/img/grip-conventional.jpg', '컨벤셔널 공: 엄지·손가락 구멍이 가까움', 'RCraig09 · CC BY-SA 4.0') + BOWL_ART.photo('assets/img/grip-fingertip.jpg', '핑거팁 공: 구멍 사이가 더 멂', 'RCraig09 · CC BY-SA 4.0'),
          table: { head: ['구분', '내용'], rows: [
            ['컨벤셔널 그립', '손가락을 둘째 마디까지'], ['핑거팁 그립', '손가락을 첫째 마디까지만 → 회전을 만드는 힘이 큼'],
            ['핀 다운 레이아웃', '더 일찍 휘고, 뒤쪽 꺾임은 부드러움'], ['핀 업 레이아웃', '더 길게 미끄러지고, 뒤쪽에서 각지게 꺾임']] },
          tip: '핑거팁은 프로숍에서 손에 맞춰 뚫어야 물집·불안정한 릴리스를 막을 수 있습니다.', src: ['wBall', 'bcGrip', 'wmConv', 'wmTip'] },
        { emo: '⚖️', title: '무게 고르기', short: '무게', lead: '출발점은 <b>몸무게의 약 10%</b>, 최대 16 lb(7.3 kg). 실제로는 스윙해 보고 <b>편하게 조절되는 무게</b>가 우선입니다.',
          table: { head: ['몸무게', '시작 무게(10% 기준)'], rows: [['약 54 kg (120 lb)', '12 lb (5.4 kg)'], ['약 68 kg (150 lb)', '15 lb (6.8 kg)'], ['약 82 kg (180 lb)', '15~16 lb (6.8~7.3 kg)']] },
          blocks: [{ h: '참고', ul: ['성인 남성은 14~16 lb, 성인 여성은 10~14 lb를 편하게 쓰는 경우가 많지만, 성별보다 힘·체격·경험이 중요', '체력·볼링 횟수·손목 힘에 따라 달라짐', '엄지를 넣지 않는 방식(덤리스·투핸드)은 1~3 lb 가벼운 공이 필요(덤리스 기준)'] }],
          src: ['bcWeight', 'wBall', 'wForm'] },
        { emo: '🧭', title: '공 고르는 순서(정리)', short: '고르는 순서', lead: '위 카드 내용을 순서대로 묶었습니다.',
          blocks: [{ ol: ['<b>무게</b>: 몸무게 10%에서 시작해 스윙해 보고 정하기', '<b>처음·스페어용</b>: 플라스틱 공 + 컨벤셔널 그립 → 똑바로 던지기 연습', '<b>훅을 배울 때</b>: 핑거팁 그립(프로숍 지공) + 리액티브 공', '<b>레인에 맞춰</b>: 기름 많음 → 솔리드·파티클, 보통 → 하이브리드, 적음·마름 → 펄·우레탄', '<b>스페어용 플라스틱 공</b>은 따로 하나 — 구석 핀(7·10번)을 똑바로'] }],
          src: ['bcCover', 'bcGrip', 'bcWeight'] },
      ] },
    ],
  });
})();
