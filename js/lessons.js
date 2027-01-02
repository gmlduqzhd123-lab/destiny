/**
 * [Lessons] 📚 수업 자료실 — 선생님 첫 화면에서 여는 수업안 7종과 전자칠판 활동
 * - 처음 열 때만 불러옵니다(js/ui.js). 목록 → 자료(화면 활동 · 활동지 · 수업 흐름)
 * - 화면에 넣은 점수·사람 수는 저장하지 않고, 닫으면 사라집니다.
 */
const Lessons = (() => {
    const $ = id => document.getElementById(id);
    const esc = LessonSheets.esc, L = LessonLogic, S = LessonSheets;
    const MAIN = ['춘분', '입하', '하지', '입추', '추분', '입동', '동지', '입춘'];
    let cur = null;
    let timer = null;
    let st = {};

    const stage = () => $('lessonStage');
    const btn = (act, text, cls = 'btn-ghost', attrs = '') => `<button type="button" class="btn btn-sm ${cls}" data-act="${act}" ${attrs}>${text}</button>`;
    const stopTimer = () => { clearInterval(timer); timer = null; };

    // ---------- ② 점괘는 왜 맞는 것 같을까 ----------
    const barnum = {
        init() { st = { step: 0, n: [0, 0, 0, 0, 0, 0], open: [] }; },
        draw() {
            const { total, mean } = L.tallyMean(st.n), max = Math.max(1, ...st.n);
            const tabs = ['① 점수 모으기', '② 공개하기', '③ 문장 나누기'].map((t, i) => btn('step', t, st.step === i ? 'btn-gold' : 'btn-ghost', `data-v="${i}" aria-pressed="${st.step === i}"`)).join('');
            let body;
            if (st.step === 0) {
                body = `<p>카드가 나와 맞는 정도는 몇 점인가요? 손을 든 사람 수를 넣어요.</p>
                    <div class="ls-tally">${st.n.map((n, i) => `<div><b>${i}점</b><span class="track"><i style="width:${n / max * 100}%"></i></span>
                        <button type="button" data-act="minus" data-v="${i}" aria-label="${i}점 한 명 빼기">−</button><output>${n}</output>
                        <button type="button" data-act="plus" data-v="${i}" aria-label="${i}점 한 명 더하기">＋</button></div>`).join('')}</div>
                    <p class="ls-big" aria-live="polite">${total ? `${total}명의 평균 <b>${mean.toFixed(1)}점</b>` : '아직 모은 점수가 없어요'}</p>`;
            } else if (st.step === 1) {
                body = `<p class="ls-big">사실 모든 카드의 글은 <b>똑같았어요!</b></p><ul class="ls-list">${LessonData.barnumText.map(t => `<li>${t}</li>`).join('')}</ul>
                    <p>${total ? `우리 반 평균은 ${mean.toFixed(1)}점이에요. ` : ''}1949년에 발표된 실험에서도 학생 39명이 모두 같은 글을 받고 평균 4.26점(5점 만점)을 주었어요. 누구에게나 맞는 말을 ‘나만의 이야기’로 느끼는 것을 <b>바넘 효과</b>라고 해요.</p>`;
            } else {
                body = `<p>문장을 누르면 답이 나와요. 먼저 손으로 ○(확인할 수 있다) ✕(누구에게나 맞다)를 만들어 보세요.</p>
                    <div class="ls-sort">${LessonData.barnumSort.map(([t, k, why], i) => `<button type="button" data-act="sort" data-v="${i}" aria-expanded="${st.open.includes(i)}"><b>${t}</b>${st.open.includes(i) ? `<span>${k === 'any' ? '✕ 누구에게나 맞는 말' : '○ 확인할 수 있는 말'} · ${why}</span>` : '<span>눌러서 확인</span>'}</button>`).join('')}</div>`;
            }
            return `<div class="ls-tabs">${tabs}</div>${body}`;
        },
        act(a, v) {
            if (a === 'step') st.step = +v;
            if (a === 'plus') st.n[v]++;
            if (a === 'minus') st.n[v] = Math.max(0, st.n[v] - 1);
            if (a === 'sort') st.open = st.open.includes(+v) ? st.open.filter(x => x !== +v) : [...st.open, +v];
        },
        sheets: [['풀이 카드 (잘라서 쓰기)', S.barnumCards], ['학생 활동지', S.barnum]]
    };

    // ---------- ③ 낮의 길이 ----------
    function termRows(year) {
        return SolarSim.termDates(year).filter(t => MAIN.includes(t.name.split('(')[0])).map(t => {
            const i = SolarSim.dayInfo(year, t.month, t.day);
            return { name: t.name.split('(')[0], date: `${t.month}월 ${t.day}일`, min: i.dayMinutes, day: `${Math.floor(i.dayMinutes / 60)}시간 ${i.dayMinutes % 60}분`, alt: `${i.noonAlt.toFixed(1)}°` };
        });
    }
    const daylight = {
        init() { const year = new Date().getFullYear(); st = { year, rows: termRows(year), open: [], line: false }; },
        draw() {
            const W = 640, H = 220, x = i => 50 + 74 * i + 20, y = m => 190 - (m / 60 - 9) / 6 * 165;
            const grid = [9, 10, 11, 12, 13, 14, 15].map(h => `<line x1="44" x2="630" y1="${y(h * 60)}" y2="${y(h * 60)}" stroke="var(--line)"/><text x="38" y="${y(h * 60) + 4}" text-anchor="end">${h}</text>`).join('');
            const dots = st.rows.map((r, i) => `<text x="${x(i)}" y="212" text-anchor="middle">${r.name}</text>${st.open.includes(i) ? `<circle cx="${x(i)}" cy="${y(r.min)}" r="6" fill="var(--gold)"/>` : ''}`).join('');
            return `<p>서울의 ${st.year}년 절기예요. 낮이 얼마나 길지 예상한 뒤 하나씩 눌러 열어 보세요.</p>
                <div class="ls-terms">${st.rows.map((r, i) => `<button type="button" data-act="open" data-v="${i}" aria-expanded="${st.open.includes(i)}"><b>${r.name}</b><small>${r.date}</small>${st.open.includes(i) ? `<span>낮 ${r.day}</span><span>남중 고도 ${r.alt}</span>` : '<span>?</span>'}</button>`).join('')}</div>
                <svg class="ls-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="절기별 낮의 길이 그래프">${grid}${st.line ? `<polyline points="${st.rows.map((r, i) => `${x(i)},${y(r.min)}`).join(' ')}" fill="none" stroke="var(--gold)" stroke-width="3"/>` : ''}${dots}<text x="4" y="14">(시간)</text></svg>
                <div class="btn-row">${btn('all', st.open.length === 8 ? '모두 가리기' : '모두 열기')}${btn('line', st.line ? '선 지우기' : '선으로 잇기')}<button type="button" class="btn btn-sm btn-gold" data-open-sim>☀️ 24절기 시뮬레이터</button></div>`;
        },
        act(a, v) {
            if (a === 'open') st.open = st.open.includes(+v) ? st.open.filter(x => x !== +v) : [...st.open, +v];
            if (a === 'all') st.open = st.open.length === 8 ? [] : st.rows.map((_, i) => i);
            if (a === 'line') { st.line = !st.line; if (st.line) st.open = st.rows.map((_, i) => i); }
        },
        sheets: [['학생 활동지', () => S.daylight(st.rows, st.year)]],
        answer: () => S.table(['절기', '날짜', '낮의 길이', '남중 고도'], st.rows.map(r => [r.name, r.date, r.day, r.alt])) + '<p>서울(북위 37.57°) 기준 계산값</p>'
    };

    // ---------- ④ 친구 알기 ----------
    const friends = {
        init() { st = { q: null, left: 60, used: [] }; },
        draw() {
            return `<p>질문을 뽑아 짝과 1분씩 이야기해요. 대답하기 싫으면 “통과!”라고 말해도 돼요.</p>
                <p class="ls-question" aria-live="polite">${st.q === null ? '질문을 뽑아 주세요' : LessonData.questions[st.q]}</p>
                <p class="ls-clock" id="lsClock" role="timer">${st.left}초</p>
                <div class="btn-row">${btn('pick', '🎲 질문 뽑기', 'btn-gold')}${btn('timer', timer ? '⏸ 멈추기' : '⏱️ 1분 시작')}</div>`;
        },
        act(a) {
            if (a === 'pick') {
                if (st.used.length === LessonData.questions.length) st.used = [];
                const rest = LessonData.questions.map((_, i) => i).filter(i => !st.used.includes(i) && i !== st.q);
                st.q = rest[Math.floor(Math.random() * rest.length)];
                st.used.push(st.q); st.left = 60; stopTimer();
            }
            if (a === 'timer') {
                if (timer) { stopTimer(); return; }
                if (st.left <= 0) st.left = 60;
                timer = setInterval(() => {
                    st.left--;
                    if ($('lsClock')) $('lsClock').textContent = st.left > 0 ? `${st.left}초` : '⏰ 바꿔 주세요!';
                    if (st.left <= 0) { stopTimer(); draw(); $('lsClock').textContent = '⏰ 바꿔 주세요!'; }
                }, 1000);
            }
        },
        sheets: [['친구 찾기 빙고 (4가지)', () => [1, 2, 3, 4].map(i => S.bingo(`${Engine.ymd(new Date())}-${i}`)).join('')], ['짝 강점 인터뷰', S.interview], ['칭찬 릴레이', S.praise]]
    };

    // ---------- ⑤ 60갑자 톱니바퀴 ----------
    function gear(cx, r, items, turn, side) {
        const step = 360 / items.length, k0 = ((turn % items.length) + items.length) % items.length;
        const dir = side === 'right' ? 0 : 180;          // 두 톱니가 만나는 쪽
        const sign = side === 'right' ? 1 : -1;          // 맞물려 서로 반대로 돌아감
        const g = items.map((it, k) => {
            const a = (dir + sign * (k - turn) * step) * Math.PI / 180;
            const x = cx + r * Math.cos(a), y = 130 + r * Math.sin(a), on = k === k0;
            return `<circle cx="${x}" cy="${y}" r="17" fill="${on ? 'var(--gold)' : 'var(--surface-2)'}" stroke="var(--gold-deep)"/><text x="${x}" y="${y + 6}" text-anchor="middle" style="fill:${on ? 'var(--on-gold, #1a1408)' : 'var(--text)'}">${it.kor}</text>`;
        }).join('');
        return `<circle cx="${cx}" cy="130" r="${r}" fill="none" stroke="var(--line)" stroke-width="8"/>${g}<text x="${cx}" y="136" text-anchor="middle" class="c">${items.length}칸</text>`;
    }
    const gapja = {
        init() { st = { n: 0, year: new Date().getFullYear(), open: [] }; },
        draw() {
            const s = Saju.STEMS[st.n % 10], b = Saju.BRANCHES[st.n % 12], y = L.yearGanji(st.year);
            return `<p>톱니를 한 칸씩 돌려 보세요. 처음 자리 <b>갑자</b>로 함께 돌아오는 것은 몇 칸 뒤일까요?</p>
                <svg class="ls-gears" viewBox="0 0 500 260" role="img" aria-label="${st.n}칸 돌린 모습, ${s.kor}${b.kor}">${gear(112, 84, Saju.STEMS, st.n, 'right')}${gear(354, 104, Saju.BRANCHES, st.n, 'left')}</svg>
                <p class="ls-big" aria-live="polite">${st.n}칸 · <b>${s.kor}${b.kor}(${s.hanja}${b.hanja})</b>${st.n === 60 ? ' 🎉 60칸 만에 다시 만났어요!' : ''}</p>
                <div class="btn-row">${btn('prev', '◀ 한 칸')}${btn('next', '한 칸 ▶', 'btn-gold')}${btn('play', timer ? '⏸ 멈추기' : '⏩ 60칸까지')}${btn('reset', '처음으로')}</div>
                <h4>연도의 이름 찾기</h4>
                <div class="ls-year"><label for="lsYear">연도</label><input type="number" id="lsYear" min="1" max="2200" value="${st.year}" inputmode="numeric"><output id="lsYearOut" aria-live="polite">${y.kor}년(${y.hanja}) · ${y.animal}띠 해</output></div>
                <h4>역사 사건의 이름</h4>
                <div class="ls-sort">${LessonData.events.map(([yr, n], i) => `<button type="button" data-act="ev" data-v="${i}" aria-expanded="${st.open.includes(i)}"><b>${yr}년</b><span>${st.open.includes(i) ? `${L.yearGanji(yr).kor}년 → ${n}` : '무슨 해일까요? 눌러서 확인'}</span></button>`).join('')}</div>`;
        },
        act(a, v) {
            if (a === 'prev') st.n = Math.max(0, st.n - 1);
            if (a === 'next') st.n = st.n >= 60 ? 1 : st.n + 1;
            if (a === 'reset') { stopTimer(); st.n = 0; }
            if (a === 'ev') st.open = st.open.includes(+v) ? st.open.filter(x => x !== +v) : [...st.open, +v];
            if (a === 'play') {
                if (timer) { stopTimer(); return; }
                if (st.n >= 60) st.n = 0;
                timer = setInterval(() => { st.n++; if (st.n >= 60) stopTimer(); draw(); }, 220);
            }
        },
        input(el) {
            if (el.id !== 'lsYear') return;
            const v = Math.floor(+el.value);
            if (!(v >= 1 && v <= 2200)) { $('lsYearOut').textContent = '1~2200년 사이로 넣어 주세요'; return; }
            st.year = v;
            const y = L.yearGanji(v);
            $('lsYearOut').textContent = `${y.kor}년(${y.hanja}) · ${y.animal}띠 해`;
        },
        sheets: [['학생 활동지', S.gapja]],
        answer: () => `<p>10과 12의 최소공배수는 60. 갑자 → 을축 → 병인 → 정묘 → 무진 → 기사</p>${S.table(['사건', '연도', '해의 이름', '60년 뒤'], LessonData.events.map(([y, n]) => [n, y, L.yearGanji(y).kor, y + 60]))}`
    };

    // ---------- ⑥ 우리 반 그래프 ----------
    const COLORS = ['#e8a33d', '#4f9d69', '#4a86c5', '#c9605a', '#8a6fc0', '#7d8a99'];
    function classItems(kind) {
        const people = typeof Classroom !== 'undefined' ? Classroom.people() : [];
        if (!people.length) return null;
        const d = ClassroomLogic.distribution(people);
        if (kind === 'season') return Object.entries(d.seasons).map(([label, n]) => ({ label, n }));
        return Saju.EL.map(el => ({ label: { wood: '나무', fire: '불', earth: '흙', metal: '쇠', water: '물' }[el] + ' 기운', n: d.els[el] }));
    }
    const graph = {
        init() { st = { src: 'own', title: '좋아하는 계절', own: [['봄', 7], ['여름', 6], ['가을', 8], ['겨울', 3], ['', 0]], view: 'bar', show: false, group: true }; },
        items() {
            const raw = (st.src === 'own' ? st.own.map(([label, n]) => ({ label: label.trim(), n })).filter(x => x.label && x.n > 0) : classItems(st.src)) || [];
            return st.group ? L.groupSmall(raw) : raw.filter(x => x.n > 0);
        },
        name() { return { own: st.title || '우리 반 조사', season: '태어난 계절', el: '다섯 가지 자연 기운' }[st.src]; },
        chart() {
            const items = graph.items(), pct = L.percents(items.map(x => x.n)), max = Math.max(1, ...items.map(x => x.n));
            if (!items.length) return '<p>항목과 사람 수를 넣어 주세요.</p>';
            const val = i => st.show ? `${pct[i]}%` : `${items[i].n}명`;
            const legend = `<ul class="ls-legend">${items.map((x, i) => `<li><i style="background:${COLORS[i % 6]}"></i>${esc(x.label)} ${val(i)}</li>`).join('')}</ul>`;
            if (st.view === 'bar') return `<div class="ls-bars">${items.map((x, i) => `<div><span>${esc(x.label)}</span><span class="track"><i style="width:${x.n / max * 100}%;background:${COLORS[i % 6]}"></i></span><b>${val(i)}</b></div>`).join('')}</div>`;
            if (st.view === 'strip') return `<div class="ls-strip" role="img" aria-label="띠그래프">${items.map((x, i) => `<i style="flex:${x.n};background:${COLORS[i % 6]}"></i>`).join('')}</div>${legend}`;
            let at = 0;
            const total = items.reduce((a, x) => a + x.n, 0);
            const stops = items.map((x, i) => { const from = at; at += x.n / total * 100; return `${COLORS[i % 6]} ${from}% ${at}%`; }).join(', ');
            return `<div class="ls-pie" role="img" aria-label="원그래프" style="background:conic-gradient(${stops})"></div>${legend}`;
        },
        draw() {
            const has = typeof Classroom !== 'undefined' && Classroom.people().length > 0;
            return `<div class="ls-tabs">${[['own', '직접 조사한 것'], ['season', '태어난 계절'], ['el', '자연 기운']].map(([k, t]) => btn('src', t, st.src === k ? 'btn-gold' : 'btn-ghost', `data-v="${k}" aria-pressed="${st.src === k}"`)).join('')}</div>
                ${st.src === 'own' ? `<p>예시 수가 들어 있어요. 우리 반에서 조사한 수로 바꿔 주세요.</p><label class="ls-field">조사한 것 <input type="text" id="lsTitle" maxlength="20" value="${esc(st.title)}"></label>
                    <div class="ls-own">${st.own.map(([t, n], i) => `<div><input type="text" maxlength="10" data-own="${i}" value="${esc(t)}" placeholder="항목 ${i + 1}" aria-label="항목 ${i + 1} 이름"><input type="number" min="0" max="99" data-num="${i}" value="${n || ''}" inputmode="numeric" aria-label="항목 ${i + 1} 사람 수"></div>`).join('')}</div>`
                : has ? '<p>우리 반 명렬표로 센 수예요. 이름은 나오지 않아요.</p>' : '<p>먼저 <b>우리 반 도구</b>에서 명렬표를 불러오면 우리 반의 수가 나와요. 지금은 ‘직접 조사한 것’을 써 주세요.</p>'}
                <div id="lsChart">${graph.chart()}</div>
                <div class="ls-tabs">${[['bar', '막대'], ['strip', '띠'], ['pie', '원']].map(([k, t]) => btn('view', t + '그래프', st.view === k ? 'btn-gold' : 'btn-ghost', `data-v="${k}" aria-pressed="${st.view === k}"`)).join('')}${btn('show', st.show ? '사람 수로 보기' : '백분율 열기')}</div>
                <label class="check"><input type="checkbox" id="lsGroup" ${st.group ? 'checked' : ''}> 2명 이하 항목은 ‘기타’로 묶기 (누구인지 드러나지 않게)</label>`;
        },
        act(a, v) { if (a === 'src') st.src = v; if (a === 'view') st.view = v; if (a === 'show') st.show = !st.show; },
        input(el) {
            if (el.id === 'lsTitle') st.title = el.value;
            else if (el.id === 'lsGroup') st.group = el.checked;
            else if (el.dataset.own) st.own[el.dataset.own][0] = el.value;
            else if (el.dataset.num) st.own[el.dataset.num][1] = Math.max(0, Math.min(99, Math.floor(+el.value) || 0));
            $('lsChart').innerHTML = graph.chart();
        },
        sheets: [['학생 활동지', () => graph.items().length ? S.graph(graph.name(), graph.items()) : null]],
        answer: () => { const it = graph.items(), p = L.percents(it.map(x => x.n)); return it.length ? `<p>${esc(graph.name())}</p>` + S.table(['항목', '사람 수', '백분율'], it.map((x, i) => [esc(x.label), x.n, p[i] + '%'])) + '<p>백분율은 합이 100이 되도록 맞춘 값이라 반올림한 값과 1 차이가 날 수 있습니다.</p>' : ''; }
    };

    // ---------- ⑦ 명언 ----------
    const quote = {
        init() { st = { i: 2, show: false }; },
        draw() {
            const q = ExtraData.quotes[st.i];
            return `<label class="ls-field">구절 고르기 <select id="lsQuote">${ExtraData.quotes.map((x, i) => `<option value="${i}" ${i === st.i ? 'selected' : ''}>${x.hanmun} (${x.src})</option>`).join('')}</select></label>
                <p class="ls-hanmun">${q.hanmun}</p><p class="muted">${q.src}</p>
                <p class="ls-question" aria-live="polite">${st.show ? q.kor : '무슨 뜻일까요?'}</p>
                ${st.show && q.tip ? `<p>🌱 ${q.tip}</p>` : ''}
                <div class="btn-row">${btn('show', st.show ? '뜻 가리기' : '뜻 열기', 'btn-gold')}${btn('rand', '🎲 다른 구절')}</div>`;
        },
        act(a) { if (a === 'show') st.show = !st.show; if (a === 'rand') { st.i = (st.i + 1 + Math.floor(Math.random() * (ExtraData.quotes.length - 1))) % ExtraData.quotes.length; st.show = false; } },
        change(el) { if (el.id === 'lsQuote') { st.i = +el.value; st.show = false; draw('lsQuote'); } },
        sheets: [['고른 구절 활동지', () => S.quote(ExtraData.quotes[st.i])]]
    };

    // ---------- ⑧ 해시계 ----------
    const HOURS = [10, 11, 12, 13, 14, 15];
    const two = n => String(n).padStart(2, '0');
    const sundial = {
        init() { const d = new Date(); st = { place: 'seoul', date: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, stick: 50, show: false }; },
        calc() {
            const [y, m, d] = st.date.split('-').map(Number);
            const noon = L.solarNoon(st.place, y, m, d);
            return { noon, rows: HOURS.map(h => { const alt = L.sunAt(st.place, y, m, d, h * 60); const s = L.shadow(st.stick, alt); return { h, alt, s }; }), min: L.shadow(st.stick, noon.alt) };
        },
        table(c) { return S.table(['시각', '태양 고도', '그림자 길이'], c.rows.map(r => [`${r.h}시`, `${r.alt.toFixed(1)}°`, r.s ? `${r.s.toFixed(0)}cm` : '너무 길어요'])); },
        draw() {
            const c = sundial.calc();
            const places = Saju.PLACES.filter(g => g.group !== '북한').map(g => `<optgroup label="${g.group}">${g.list.map(([id, n]) => `<option value="${id}" ${id === st.place ? 'selected' : ''}>${n}</option>`).join('')}</optgroup>`).join('');
            return `<p class="ls-warn">⚠️ 해를 맨눈으로 직접 보지 마세요. 그림자만 봅니다.</p>
                <div class="ls-form"><label>지역 <select id="lsPlace">${places}</select></label><label>날짜 <input type="date" id="lsDate" value="${st.date}" required></label><label>막대 길이(cm) <input type="number" id="lsStick" min="10" max="200" value="${st.stick}" inputmode="numeric"></label></div>
                ${st.show ? `<p class="ls-big" aria-live="polite">해가 가장 높은 때 <b>${L.clock(c.noon.minutes)}</b><br>태양 고도 ${c.noon.alt.toFixed(1)}° · 그림자 ${c.min.toFixed(0)}cm</p>${sundial.table(c)}`
                    : '<p class="ls-question">해가 가장 높은 때는 몇 시 몇 분일까요?</p>'}
                <div class="btn-row">${btn('show', st.show ? '계산값 가리기' : '계산값 열기', 'btn-gold')}</div>`;
        },
        act(a) { if (a === 'show') st.show = !st.show; },
        change(el) {
            if (el.id === 'lsPlace') st.place = el.value;
            else if (el.id === 'lsDate') { if (!/^\d{4}-\d\d-\d\d$/.test(el.value)) return; st.date = el.value; }
            else if (el.id === 'lsStick') st.stick = Math.max(10, Math.min(200, Math.floor(+el.value) || 50));
            else return;
            draw(el.id);
        },
        sheets: [['학생 활동지', () => S.sundial(Saju.PLACE_MAP[st.place].name)]],
        answer: () => { const c = sundial.calc(); return `<p>${esc(Saju.PLACE_MAP[st.place].name)} · ${st.date} · 막대 ${st.stick}cm — 남중 ${L.clock(c.noon.minutes)}, 고도 ${c.noon.alt.toFixed(1)}°, 그림자 ${c.min.toFixed(0)}cm</p>${sundial.table(c)}`; }
    };

    const ACTS = { barnum, daylight, friends, gapja, graph, quote, sundial };

    // ---------- 그리기 ----------
    function draw(focusId) {
        const a = document.activeElement;
        const key = focusId ? null : a && stage().contains(a) && a.dataset.act ? `[data-act="${a.dataset.act}"]${a.dataset.v !== undefined ? `[data-v="${a.dataset.v}"]` : ''}` : null;
        stage().innerHTML = ACTS[cur.id].draw();
        const back = focusId ? $(focusId) : key && stage().querySelector(key);
        if (back) back.focus({ preventScroll: true });
    }

    function renderList() {
        $('lessonList').innerHTML = LessonData.list.map(l => `<button type="button" class="ls-item" data-lesson="${l.id}"><span class="ic" aria-hidden="true">${l.icon}</span>
            <span><b>${l.title}</b><small>${l.subject} · ${l.grade} · ${l.time}</small><span>${l.goal}</span></span></button>`).join('');
    }

    function show(id) {
        cur = LessonData.list.find(l => l.id === id);
        stopTimer();
        ACTS[id].init();
        const topic = cur.edu && ExtraData.eduTopics[cur.edu];
        const ul = a => `<ul class="ls-list">${a.map(x => `<li>${x}</li>`).join('')}</ul>`;
        $('lessonBody').innerHTML = `<h4 class="ls-title" id="lessonTitle" tabindex="-1">${cur.icon} ${cur.title}</h4>
            <p class="muted">${cur.subject} · ${cur.grade} · ${cur.time}</p>
            <section class="ls-stage-wrap" id="lessonStageWrap" aria-label="화면 활동"><div class="ls-stage" id="lessonStage"></div></section>
            <div class="btn-row">${btn('full', '⛶ 전자칠판 전체 화면')}</div>
            <h5>🖨️ 인쇄 (A4)</h5><div class="ls-prints">${ACTS[id].sheets.map(([t], i) => btn('print', t, 'btn-gold', `data-v="${i}"`)).join('')}${btn('plan', '교사용 수업안')}${btn('copy', '📋 수업 흐름 복사')}</div>
            <h5>배움 목표</h5><p>${cur.goal}</p>
            ${cur.std.length ? `<h5>성취기준 (2022 개정)</h5>${ul(cur.std.map(([c, t]) => `[${c}] ${t}`))}` : ''}
            <h5>수업 흐름</h5><ol class="ls-flow">${cur.flow.map(([a, m, t]) => `<li><b>${a}<small>${m}분</small></b><span>${t}</span></li>`).join('')}</ol>
            <h5>발문</h5>${ul(cur.ask)}<h5>지도 유의점</h5>${ul(cur.care)}
            ${cur.note ? `<h5>참고</h5><p>${cur.note}</p>` : ''}
            ${topic ? `<details class="more"><summary>📚 읽기 자료 · ${topic.title}</summary><div class="edu-body">${topic.body}</div></details>` : ''}`;
        draw();
        $('lessonHome').hidden = true;
        $('lessonDetail').hidden = false;
        $('lessonView').querySelector('.modal-card').scrollTop = 0;
        $('lessonTitle').focus({ preventScroll: true });
    }

    function planText() {
        return [`[${cur.title}] ${cur.subject} · ${cur.grade} · ${cur.time}`, `목표: ${cur.goal}`, ...cur.std.map(([c, t]) => `[${c}] ${t}`), `준비물: ${cur.prep}`, '',
            ...cur.flow.map(([a, m, t]) => `${a}(${m}분) ${t}`), '', '발문', ...cur.ask.map(x => `- ${x}`), '', '유의점', ...cur.care.map(x => `- ${x}`)].join('\n');
    }

    function onClick(e) {
        const item = e.target.closest('[data-lesson]');
        if (item) { show(item.dataset.lesson); return; }
        const b = e.target.closest('[data-act]');
        if (!b || !cur) return;
        const { act, v } = b.dataset, A = ACTS[cur.id];
        if (act === 'print') {
            const html = A.sheets[v][1]();
            if (!html) { UI.toast('먼저 항목과 사람 수를 넣어 주세요.'); return; }
            Printer.print(html, `${cur.title} ${A.sheets[v][0]}`);
        } else if (act === 'plan') Printer.print(S.plan(cur, A.answer ? A.answer() : ''), `${cur.title} 수업안`);
        else if (act === 'copy') UI.copyText(planText(), '📋 수업 흐름이 복사되었어요. 수업안에 붙여 넣어 보세요.');
        else if (act === 'full') {
            const w = $('lessonStageWrap');
            if (w.requestFullscreen) w.requestFullscreen().catch(() => UI.toast('이 브라우저는 전체 화면을 지원하지 않아요.'));
            else UI.toast('이 브라우저는 전체 화면을 지원하지 않아요.');
        } else { A.act(act, v); draw(); }
    }

    function home() {
        stopTimer();
        if (document.fullscreenElement) document.exitFullscreen();
        cur = null;
        $('lessonDetail').hidden = true;
        $('lessonHome').hidden = false;
    }

    function close() { home(); $('lessonView').hidden = true; }

    function open() {
        if (App.isKiosk()) { UI.toast('공용 기기 모드에서는 수업 자료실을 열 수 없어요.'); return; }
        home();
        $('lessonView').hidden = false;
        $('lessonClose').focus();
    }

    function init() {
        renderList();
        const view = $('lessonView');
        view.addEventListener('click', e => { if (e.target === view) close(); else onClick(e); });
        view.addEventListener('input', e => { const A = cur && ACTS[cur.id]; if (A && A.input) A.input(e.target); });
        view.addEventListener('change', e => { const A = cur && ACTS[cur.id]; if (A && A.change) A.change(e.target); });
        $('lessonClose').addEventListener('click', close);
        $('lessonBack').addEventListener('click', home);
        document.addEventListener('keydown', e => {
            if (e.key !== 'Escape' || view.hidden || !$('simView').hidden) return;
            if (cur) home(); else close();
        });
    }

    init();
    return { open, close, home, show };
})();
