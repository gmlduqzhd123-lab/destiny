/**
 * [LessonSheets] 🖨️ 수업 자료실 활동지와 교사용 수업안 (A4 HTML을 만드는 순수 함수). 인쇄는 Printer가 맡습니다.
 * 학생 답은 종이에만 쓰고 앱에는 남기지 않습니다.
 */
const LessonSheets = (() => {
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const lines = n => `<div class="ws-lines">${'<p></p>'.repeat(n)}</div>`;
    const label = t => `<p class="ws-label">${t}</p>`;
    const sheet = (title, guide, body) => `<section class="print-sheet ws ls-sheet"><div class="ws-head"><h1>${title}</h1>
        <div class="ws-who"><span>날짜: ________</span><span>이름: ______________</span></div></div>
        <p class="ws-guide">${guide}</p>${body}<p class="print-foot">별빛 나침반 수업 자료실</p></section>`;
    const table = (head, rows, cls = '') => `<table class="ls-table ${cls}"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th>${c}</th>`).join('')}</tr>`).join('')}</tbody></table>`;

    /** 빈 꺾은선그래프 모눈 */
    function grid(xs, yMin, yMax, yStep, yUnit, xUnit) {
        const W = 640, H = 250, L = 52, B = 34, T = 20, R = 14;
        const x = i => L + (W - L - R) * (i + 0.5) / xs.length;
        const y = v => T + (H - T - B) * (1 - (v - yMin) / (yMax - yMin));
        let s = '';
        for (let v = yMin; v <= yMax + 1e-9; v += yStep) s += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#bbb"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="12">${v}</text>`;
        xs.forEach((t, i) => { s += `<line x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${H - B}" stroke="#ddd"/><text x="${x(i)}" y="${H - B + 17}" text-anchor="middle" font-size="12">${esc(t)}</text>`; });
        return `<svg class="ls-grid" viewBox="0 0 ${W} ${H}" role="img" aria-label="빈 그래프 모눈"><text x="4" y="12" font-size="11">(${yUnit})</text>${s}
            <path d="M${L},${T} V${H - B} H${W - R}" fill="none" stroke="#333" stroke-width="1.5"/><text x="${W - R}" y="${H - 2}" text-anchor="end" font-size="11">(${xUnit})</text></svg>`;
    }

    // ---------- ② ----------
    function barnumCards() {
        const text = LessonData.barnumText.map(t => `<li>${t}</li>`).join('');
        const card = n => `<div class="ls-slip"><h2>성격 풀이 카드 ${n}번</h2><ul>${text}</ul><p>나와 맞는 정도 (0~5점): ______점</p></div>`;
        const page = from => `<section class="print-sheet ws ls-slips">${[0, 1, 2, 3, 4].map(i => card(from + i)).join('')}</section>`;
        return page(0) + page(5);
    }
    function barnum() {
        return sheet('🔍 점괘는 왜 맞는 것 같을까?', '성격 풀이 카드를 혼자 읽고 답해 보세요. 점수에는 정답이 없어요.',
            `${label('1. 카드가 나와 맞는 정도에 ○표 하세요. (0: 전혀 아니다 ~ 5: 아주 잘 맞는다)')}<p class="ls-scale">0 · 1 · 2 · 3 · 4 · 5</p>
            ${label('2. 가장 잘 맞는다고 느낀 문장과 그 까닭')}${lines(3)}
            ${label('3. 짝의 카드와 비교해 알게 된 점')}${lines(2)}
            ${label('4. 문장을 나누어 보세요.')}${table(['문장', '누구에게나 맞는 말', '확인할 수 있는 말'], LessonData.barnumSort.map(x => [x[0], '', '']))}
            ${label('5. “당신은 가끔 걱정이 많습니다.”를 확인할 수 있는 문장으로 바꿔 쓰기')}${lines(1)}
            ${label('6. 점·성격 검사·광고를 볼 때 스스로 물어볼 질문 세 가지')}${lines(3)}`);
    }

    // ---------- ③ ---------- rows: [{name, date, day, alt}]
    function daylight(rows, year) {
        return sheet('☀️ 낮의 길이는 왜 달라질까?', `서울의 ${year}년 자료입니다. 화면을 보고 표를 채운 뒤 꺾은선그래프를 그려 보세요.`,
            `${label('1. 낮이 가장 길 것 같은 절기: ____________ / 가장 짧을 것 같은 절기: ____________')}
            ${table(['절기', '날짜', '낮의 길이', '남중 고도'], rows.map(r => [r.name, r.date, '　　시간 　　분', '　　　°']))}
            ${label('2. 낮의 길이를 꺾은선그래프로 나타내세요.')}${grid(rows.map(r => r.name), 9, 15, 1, '시간', '절기')}
            ${label('3. 남중 고도가 높을수록 낮의 길이는 어떻게 되나요? 표의 수를 들어 쓰세요.')}${lines(2)}
            ${label('4. 계절이 달라지는 까닭을 ‘자전축’, ‘공전’을 넣어 설명하세요.')}${lines(2)}`);
    }

    // ---------- ④ ----------
    function bingo(seed) {
        const words = Engine.shuffle(LessonData.bingo.slice(), Engine.prng('bingo-' + seed)).slice(0, 16);
        return sheet('🤝 친구 찾기 빙고', '칸에 맞는 친구를 찾아 이름을 받으세요. 한 친구에게는 한 칸만! 대답하기 싫으면 “통과”라고 말해도 돼요.',
            `<div class="ls-bingo">${words.map(w => `<div><span>${w}</span><i></i></div>`).join('')}</div>
            ${label('오늘 새로 알게 된 친구와 알게 된 점')}${lines(3)}`);
    }
    function interview() {
        return sheet('🎤 짝 강점 인터뷰', '1분씩 번갈아 묻고, 들은 말을 짧게 적어 보세요.',
            `${label('내 짝의 이름: ______________________')}
            ${['좋아하는 것과 그 까닭', '스스로 칭찬하고 싶은 점', '모둠에서 맡고 싶은 역할', '새로 배워 보고 싶은 것'].map((q, i) => label(`${i + 1}. ${q}`) + lines(3)).join('')}
            ${label('제 짝은 ____________________을(를) 잘하고 ____________________을(를) 좋아해요.')}
            <div class="ws-draw big">짝을 나타내는 그림이나 기호</div>`);
    }
    function praise() {
        return sheet('💛 칭찬 릴레이', '이 종이의 주인에게 고마웠던 일이나 잘하는 점을 구체적으로 쓰고 다음 친구에게 넘겨 주세요.',
            `${label('예) “체육 시간에 공을 먼저 양보해 줘서 고마웠어.”')}${table(['순서', '칭찬하는 말', '쓴 사람'], Array.from({ length: 10 }, (_, i) => [i + 1, '', '']), 'tall')}
            ${label('받은 칭찬을 읽고 든 생각')}${lines(3)}`);
    }

    // ---------- ⑤ ----------
    function gapja() {
        const names = (arr) => arr.map(x => `${x.kor}<br>${x.hanja}`);
        return sheet('⚙️ 60갑자 톱니바퀴', '하늘의 글자 10개와 땅의 글자 12개가 한 칸씩 함께 돌아갑니다.',
            `${table(['10간', ...names(Saju.STEMS)], [], 'mini')}${table(['12지', ...names(Saju.BRANCHES)], [], 'mini')}
            ${label('1. 두 톱니가 처음 자리(갑자)로 함께 돌아오는 것은 몇 칸 뒤일까요?　예상: ______칸　확인: ______칸')}
            ${label('2. 10의 배수')}${lines(1)}${label('　 12의 배수')}${lines(1)}
            ${label('　 공배수: ____________________　　최소공배수: __________')}
            ${label('3. 갑자 다음 이름을 이어 쓰세요.　갑자 → 을축 → ________ → ________ → ________ → ________')}
            ${label('4. 역사 사건의 해와, 같은 이름의 해가 다시 오는 연도를 쓰세요.')}
            ${table(['사건', '연도', '해의 이름', '60년 뒤'], LessonData.events.map(([y, n]) => [n, y, '', '']))}
            ${label('5. 이름이 120개가 아니라 60개인 까닭을 최소공배수로 설명하세요.')}${lines(3)}`);
    }

    // ---------- ⑥ ---------- items: [{label,n}]
    function graph(title, items) {
        const total = items.reduce((a, x) => a + x.n, 0);
        const ticks = Array.from({ length: 21 }, (_, i) => `<line x1="${20 + i * 30}" x2="${20 + i * 30}" y1="${i % 2 ? 22 : 16}" y2="62" stroke="${i % 20 ? '#bbb' : '#333'}"/>${i % 2 ? '' : `<text x="${20 + i * 30}" y="12" text-anchor="middle" font-size="11">${i * 5}</text>`}`).join('');
        const spokes = Array.from({ length: 20 }, (_, i) => { const a = (i * 18 - 90) * Math.PI / 180; return `<line x1="${120 + 92 * Math.cos(a)}" y1="${120 + 92 * Math.sin(a)}" x2="${120 + 100 * Math.cos(a)}" y2="${120 + 100 * Math.sin(a)}" stroke="#555"/>${i % 5 ? '' : `<text x="${120 + 112 * Math.cos(a)}" y="${124 + 112 * Math.sin(a)}" text-anchor="middle" font-size="10">${i * 5}</text>`}`; }).join('');
        return sheet('📊 우리 반 그래프', `조사한 것: ${esc(title)} (모두 ${total}명)`,
            `${label('1. 백분율을 계산해 표를 완성하세요.')}${table(['항목', '사람 수', '계산', '백분율(%)'], [...items.map(x => [esc(x.label), x.n, '', '']), ['합계', total, '', '']])}
            ${label('2. 띠그래프')}<svg class="ls-grid" viewBox="0 0 640 66" role="img" aria-label="빈 띠그래프"><rect x="20" y="22" width="600" height="40" fill="none" stroke="#333"/>${ticks}</svg>
            <div class="ls-two"><div>${label('3. 원그래프')}<svg viewBox="0 0 240 240" role="img" aria-label="빈 원그래프"><circle cx="120" cy="120" r="100" fill="none" stroke="#333"/>${spokes}<circle cx="120" cy="120" r="2"/></svg></div>
            <div>${label('4. 그래프를 보고 알 수 있는 사실')}${lines(3)}${label('5. 그래프만으로는 알 수 없는 것')}${lines(3)}</div></div>`);
    }

    // ---------- ⑦ ----------
    function quote(q) {
        const ch = [...q.hanmun].filter(c => c.trim());
        return sheet('🖌️ 명언 한 구절 필사', `${esc(q.src)}에 나오는 말입니다. 흐린 글자를 따라 쓰고 빈칸에 한 번 더 써 보세요.`,
            `<div class="ls-hanja">${ch.map(c => `<div><b>${c}</b><i></i><small>음·뜻</small></div>`).join('')}</div>
            ${label('1. 뜻을 따라 쓰기')}<p class="ls-trace">${esc(q.kor)}</p>${lines(2)}
            ${label('2. 이 말을 내 말로 바꾸면?')}${lines(2)}
            ${label('3. 이 말이 떠오르는 나의 경험')}${lines(3)}
            ${label('4. 생각 씨앗')}<p class="ws-guide">${esc(q.tip || '이번 주에 해 볼 수 있는 일을 정해 보세요.')}</p>${lines(2)}`);
    }

    // ---------- ⑧ ----------
    function sundial(place) {
        const t = ['10시', '11시', '12시', '13시', '14시', '15시'];
        return sheet('📏 우리 학교 해시계', '⚠️ 해를 맨눈으로 직접 보지 마세요. 막대를 똑바로 세우고 그림자 끝에 점을 찍어 길이를 재요.',
            `${label(`장소: ${esc(place)} 　________________　　날씨: __________　　막대 길이: ________ cm`)}
            ${label('1. 그림자가 가장 짧을 것 같은 시각: ____시 ____분')}
            ${table(['시각', ...t], [['그림자 길이(cm)', ...t.map(() => '')], ['그림자 방향', ...t.map(() => '')], ['태양 고도(°)', ...t.map(() => '')]], 'mini')}
            ${label('2. 그림자 길이를 꺾은선그래프로 나타내세요. (세로 눈금의 수는 직접 정하기)')}${grid(t, 0, 5, 1, '칸', '시각')}
            ${label('3. 태양 고도와 그림자 길이의 관계')}${lines(2)}
            ${label('4. 화면의 계산값과 비교하고, 차이가 난 까닭을 생각해 보세요.')}${lines(2)}`);
    }

    // ---------- 교사용 수업안 ----------
    function plan(l, answer = '') {
        const ul = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
        return `<section class="print-sheet ws"><div class="ws-head"><h1>${l.icon} ${esc(l.title)}</h1><div class="ws-who"><span>교사용</span></div></div>
            <p class="ws-guide">${esc(l.subject)} · ${esc(l.grade)} · ${esc(l.time)}</p>
            <h2>배움 목표</h2><p>${esc(l.goal)}</p>
            ${l.std.length ? `<h2>성취기준 (2022 개정)</h2>${ul(l.std.map(([c, t]) => `[${c}] ${t}`))}` : ''}
            <h2>준비물</h2><p>${esc(l.prep)}</p>
            <h2>수업 흐름</h2>${table(['단계', '시간', '활동'], l.flow.map(([a, m, t]) => [a, `${m}분`, esc(t)]), 'plan')}
            <h2>발문</h2>${ul(l.ask)}<h2>지도 유의점</h2>${ul(l.care)}
            ${l.note ? `<h2>참고</h2><p>${esc(l.note)}</p>` : ''}${answer ? `<h2>확인 자료</h2>${answer}` : ''}
            <p class="print-foot">별빛 나침반 수업 자료실 · 사주·MBTI로 학생을 단정하거나 평가하지 않습니다.</p></section>`;
    }

    return { esc, table, barnumCards, barnum, daylight, bingo, interview, praise, gapja, graph, quote, sundial, plan };
})();
