// 🎳 볼링 손 그림 — 그립(손가락이 들어가는 깊이)과 놓는 순간 손 위치(시계 방향)를 직접 그린 그림.
// 위치는 출처 그대로: 훅 = 엄지 10~12시·손가락 4~6시(위키 Hook), 풀 롤러 = 엄지 9시·손가락 3시(위키 Bowling form).
// 그림 자체는 모식도라 손 크기·모양은 실제와 다를 수 있다.
const BOWL_ART = (() => {
  const SKIN = '#f2c39b', SKIN2 = '#d99a6c', LINE = '#7a4a2a';
  const BALL = (cx, cy, r, fill = '#3b2f87') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="#a78bfa" stroke-width="2"/>`;
  const rad = (clock) => ((clock % 12) * 30 - 90) * Math.PI / 180;           // 12시 = 위
  const pt = (cx, cy, r, clock) => [cx + r * Math.cos(rad(clock)), cy + r * Math.sin(rad(clock))];
  // 손가락 하나(둥근 막대 + 마디 주름)
  const finger = (x1, y1, x2, y2, w, knuckles = []) => {
    const ang = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(ang) * w * 0.45, ny = Math.cos(ang) * w * 0.45;
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${LINE}" stroke-width="${w + 2.4}" stroke-linecap="round"/>
      <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${SKIN}" stroke-width="${w}" stroke-linecap="round"/>
      ${knuckles.map((t) => { const kx = x1 + (x2 - x1) * t, ky = y1 + (y2 - y1) * t; return `<line x1="${kx - nx}" y1="${ky - ny}" x2="${kx + nx}" y2="${ky + ny}" stroke="${SKIN2}" stroke-width="1.4" stroke-linecap="round"/>`; }).join('')}`;
  };

  // ① 놓는 순간, 공 뒤에서 본 손(오른손). thumb/fing = 시계 위치, rot = 회전 화살표(ccw/cw/none)
  function clock(o) {
    const cx = 80, cy = 80, R = 52, W = 160;
    const [tx, ty] = pt(cx, cy, R * 0.55, o.thumb), [fx, fy] = pt(cx, cy, R * 0.5, o.fing);
    const fa = rad(o.fing), off = 7, [f1x, f1y] = [fx - Math.sin(fa) * off, fy + Math.cos(fa) * off], [f2x, f2y] = [fx + Math.sin(fa) * off, fy - Math.cos(fa) * off];
    // 손바닥: 엄지 구멍과 손가락 구멍 사이를 덮는 둥근 판(공 뒤쪽에 댄 손)
    const mx = (tx + fx) / 2, my = (ty + fy) / 2, ang = Math.atan2(fy - ty, fx - tx) * 180 / Math.PI;
    const nums = [12, 3, 6, 9].map((h) => { const [x, y] = pt(cx, cy, R + 11, h); return `<text x="${x}" y="${y + 4}" font-size="11" fill="#cbd5e1" text-anchor="middle" font-weight="700">${h}</text>`; }).join('');
    const ticks = Array.from({ length: 12 }, (_, h) => { const [a, b] = pt(cx, cy, R - 2, h), [c, d] = pt(cx, cy, R - 7, h); return `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="#c4b5fd" stroke-width="${h % 3 ? 1 : 2}"/>`; }).join('');
    const arrow = o.rot === 'ccw' ? `<path d="M${cx + 46} ${cy - 44} A64 64 0 0 0 ${cx - 30} ${cy - 62}" fill="none" stroke="#34d399" stroke-width="3.5" marker-end="url(#ah)"/>`
      : o.rot === 'cw' ? `<path d="M${cx - 46} ${cy - 44} A64 64 0 0 1 ${cx + 30} ${cy - 62}" fill="none" stroke="#fb923c" stroke-width="3.5" marker-end="url(#ah2)"/>` : '';
    return `<figure><svg viewBox="0 0 ${W} 170" width="${W}" height="170" aria-label="${o.cap}">
      <defs><marker id="ah" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#34d399"/></marker>
        <marker id="ah2" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#fb923c"/></marker></defs>
      ${BALL(cx, cy, R)}${ticks}${nums}
      <ellipse cx="${mx}" cy="${my}" rx="${R * 0.62}" ry="${R * 0.4}" transform="rotate(${ang} ${mx} ${my})" fill="${SKIN}" opacity=".88" stroke="${LINE}" stroke-width="1.5"/>
      <circle cx="${tx}" cy="${ty}" r="8" fill="#0b1020" stroke="${LINE}" stroke-width="1.5"/>
      <circle cx="${f1x}" cy="${f1y}" r="6.5" fill="#0b1020" stroke="${LINE}" stroke-width="1.5"/><circle cx="${f2x}" cy="${f2y}" r="6.5" fill="#0b1020" stroke="${LINE}" stroke-width="1.5"/>
      <text x="${tx}" y="${ty + 3.5}" font-size="9" fill="#fde047" text-anchor="middle" font-weight="900">엄지</text>
      <text x="${fx}" y="${fy + 3.5}" font-size="8.5" fill="#93c5fd" text-anchor="middle" font-weight="900">손가락</text>
      ${arrow}
      <text x="${cx}" y="164" font-size="10.5" fill="#e2e8f0" text-anchor="middle" font-weight="800">${o.label}</text>
    </svg><figcaption>${o.cap}</figcaption></figure>`;
  }

  // ② 그립 깊이: 공 표면을 잘라 옆에서 본 모습(공 위에 손을 얹은 상태). 왼쪽 = 엄지 구멍, 오른쪽 = 손가락 구멍
  //    fdepth: 손가락이 들어가는 마디 수(2 = 둘째 마디까지, 1 = 첫째 마디까지), tdepth: 엄지(1 = 끝까지, 0.5 = 첫 마디까지, 0 = 안 넣음)
  function grip(o) {
    const SURF = 112, L = 25, tx = 44, mcp = [100, 92];          // 손가락 뿌리 마디(손바닥 끝)
    // 손가락 마디: 뿌리 → (둘째 마디) → (첫째 마디) → 끝. 구멍 위쪽에서 아래로 꺾여 들어간다
    let joints;
    if (o.fdepth === 2) { const hx = mcp[0] + 22; joints = [mcp, [hx, SURF], [hx, SURF + L], [hx, SURF + 2 * L - 4]]; }
    else { const hx = mcp[0] + 46; joints = [mcp, [mcp[0] + 24, SURF - 6], [hx, SURF], [hx, SURF + L - 2]]; }
    const fx = joints[2][0] * (o.fdepth === 2 ? 0 : 1) + joints[1][0] * (o.fdepth === 2 ? 1 : 0);   // 구멍 x
    const tDepth = o.tdepth >= 1 ? 56 : o.tdepth > 0 ? 24 : 0;
    const seg = (a, b, w) => finger(a[0], a[1], b[0], b[1], w);
    const knot = ([x, y], t, left) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#fde047" stroke="#7a4a2a" stroke-width="1"/><text x="${left ? x - 6 : x + 7}" y="${left ? y - 7 : y + 3}" font-size="9" fill="#fde047" font-weight="800" text-anchor="${left ? 'end' : 'start'}">${t}</text>`;
    return `<figure><svg viewBox="0 0 200 200" width="180" height="180" aria-label="${o.cap}">
      <path d="M0 ${SURF} Q100 ${SURF - 8} 200 ${SURF} L200 200 L0 200 Z" fill="#3b2f87" stroke="#a78bfa" stroke-width="2"/>
      <text x="186" y="192" font-size="9.5" fill="#c4b5fd" text-anchor="end">공(잘라서 본 모습)</text>
      ${tDepth ? `<rect x="${tx - 9}" y="${SURF - 6}" width="18" height="62" fill="#0b1020"/>` : ''}
      <rect x="${fx - 8}" y="${SURF - 6}" width="16" height="${o.fdepth === 2 ? 58 : 34}" fill="#0b1020"/>
      <path d="M${tx - 12} ${SURF - 10} Q${tx - 14} 66 ${tx + 10} 60 L${mcp[0] - 4} 66 Q${mcp[0] + 10} ${mcp[1] - 8} ${mcp[0] + 2} ${mcp[1] + 9} L${tx + 10} ${SURF - 8} Z" fill="${SKIN}" stroke="${LINE}" stroke-width="1.8"/>
      <text x="${(tx + mcp[0]) / 2 + 4}" y="84" font-size="10" fill="#7c2d12" text-anchor="middle" font-weight="900">손바닥</text>
      ${o.tdepth > 0 ? seg([tx, SURF - 14], [tx, SURF - 6 + tDepth], 14) : seg([tx - 2, SURF - 14], [tx - 30, SURF - 4], 14)}
      ${seg(joints[0], joints[1], 12)}${seg(joints[1], joints[2], 12)}${seg(joints[2], joints[3], 11)}
      ${o.fdepth === 2 ? knot(joints[1], '둘째 마디', true) + knot(joints[2], '첫째 마디') : knot(joints[1], '둘째 마디', true) + knot(joints[2], '첫째 마디')}
      <line x1="${fx - 14}" y1="${SURF + 2}" x2="${fx - 14}" y2="${joints[3][1]}" stroke="#34d399" stroke-width="2"/>
      <text text-anchor="end" x="${fx - 18}" y="${(SURF + joints[3][1]) / 2 + 4}" font-size="9.5" fill="#34d399" font-weight="800">${o.fdepth === 2 ? '깊게' : '얕게'}</text>
      <text x="${o.tdepth > 0 ? tx - 14 : tx - 30}" y="${o.tdepth > 0 ? SURF + 74 : SURF + 18}" font-size="9.5" fill="${o.tdepth > 0 ? '#fde047' : '#fca5a5'}" font-weight="800">${o.tdepth >= 1 ? '엄지 끝까지' : o.tdepth > 0 ? '엄지 첫 마디까지' : '엄지는 구멍 밖'}</text>
      <line x1="${tx}" y1="30" x2="${fx}" y2="30" stroke="#94a3b8" stroke-width="1.2" marker-start="url(#sp)" marker-end="url(#sp)"/>
      <defs><marker id="sp" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M5 0V10" stroke="#94a3b8" stroke-width="2"/></marker></defs>
      <text x="${(tx + fx) / 2}" y="24" font-size="9.5" fill="#cbd5e1" text-anchor="middle">엄지~손가락 구멍 거리(스팬) ${o.fdepth === 2 ? '짧음' : '김'}</text>
      <text x="100" y="14" font-size="11.5" fill="#e2e8f0" text-anchor="middle" font-weight="900">${o.label}</text>
    </svg><figcaption>${o.cap}</figcaption></figure>`;
  }

  // ③ 두 손(투핸드): 던지는 손은 구멍에, 받치는 손은 공 옆에 — 공 뒤에서 본 모습
  function twoHand() {
    const cx = 80, cy = 80, R = 52;
    return `<figure><svg viewBox="0 0 160 170" width="160" height="170" aria-label="투핸드 손 위치">
      ${BALL(cx, cy, R)}
      <ellipse cx="${cx + 14}" cy="${cy + 26}" rx="34" ry="20" transform="rotate(-20 ${cx + 14} ${cy + 26})" fill="${SKIN}" opacity=".9" stroke="${LINE}" stroke-width="1.5"/>
      <circle cx="${cx + 4}" cy="${cy + 30}" r="6.5" fill="#0b1020" stroke="${LINE}"/><circle cx="${cx + 20}" cy="${cy + 22}" r="6.5" fill="#0b1020" stroke="${LINE}"/>
      <ellipse cx="${cx - 44}" cy="${cy - 6}" rx="16" ry="32" fill="${SKIN}" opacity=".95" stroke="${LINE}" stroke-width="1.5"/>
      <text x="${cx - 44}" y="${cy - 2}" font-size="9" fill="#7c2d12" text-anchor="middle" font-weight="900">받치는</text><text x="${cx - 44}" y="${cy + 9}" font-size="9" fill="#7c2d12" text-anchor="middle" font-weight="900">손</text>
      <text x="${cx + 12}" y="${cy + 56}" font-size="9" fill="#93c5fd" text-anchor="middle" font-weight="900">두 손가락만</text>
      <text x="${cx + 8}" y="${cy - 26}" font-size="9.5" fill="#fca5a5" text-anchor="middle" font-weight="900">엄지 구멍 없음</text>
      <text x="${cx}" y="164" font-size="10.5" fill="#e2e8f0" text-anchor="middle" font-weight="800">놓기 직전 받치는 손을 뗌</text>
    </svg><figcaption>투핸드(오른손, 공 뒤에서 본 모습)</figcaption></figure>`;
  }

  // ④ 스피너: 위에서 본 공 — 손가락이 공 옆을 감아 팽이처럼 돌림
  function spinner() {
    const cx = 80, cy = 84, R = 40;
    return `<figure><svg viewBox="0 0 160 170" width="160" height="170" aria-label="스피너 회전">
      <defs><marker id="ah3" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#34d399"/></marker></defs>
      ${BALL(cx, cy, R)}
      <path d="M${cx + 52} ${cy} A52 52 0 1 0 ${cx + 26} ${cy + 45}" fill="none" stroke="#34d399" stroke-width="3.5" marker-end="url(#ah3)"/>
      <circle cx="${cx}" cy="${cy}" r="5" fill="#fde047"/><text x="${cx}" y="${cy + 18}" font-size="9.5" fill="#fde047" text-anchor="middle" font-weight="800">세로 축</text>
      <text x="8" y="14" font-size="9.5" fill="#94a3b8">↑ 핀 쪽</text>
      <text x="${cx}" y="164" font-size="10.5" fill="#e2e8f0" text-anchor="middle" font-weight="800">위에서 보면 반시계, 팽이처럼</text>
    </svg><figcaption>스피너(오른손, 위에서 본 회전)</figcaption></figure>`;
  }

  // ⑤ 사진(위키미디어 공용): 컨벤셔널·핑거팁 구멍 배치
  const photo = (src, cap, credit) => `<figure style="max-width:46%"><img src="${src}" alt="${cap}" loading="lazy" style="width:100%;border-radius:12px;display:block"><figcaption>${cap}<br><span style="font-size:.66rem">${credit}</span></figcaption></figure>`;

  return { clock, grip, twoHand, spinner, photo };
})();
