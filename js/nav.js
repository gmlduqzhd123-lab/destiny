/**
 * [Nav] ◀ 뒤로 가기 — 휴대폰 뒤로 가기·브라우저 뒤로를 눌러도 앱이 꺼지지 않고 앱 안에서 한 단계씩 돌아갑니다.
 *   창(도감 QR·기록 옮기기·용어 풀이·24절기 등) 닫기 → 오늘 탭 → 입력 화면 → (첫 화면에서만) 앱 나가기
 * - 화면: 입력(input) · 결과(result, 탭) · 우리 반 도구(class)를 방문 기록에 한 칸씩 남깁니다.
 *   결과의 다른 탭은 '오늘' 위에 한 칸만 쌓여, 뒤로 가면 오늘 탭으로 돌아옵니다.
 * - 창: 열릴 때 한 칸을 쌓고, 뒤로 가기로 닫히며, 닫기 버튼으로 닫으면 쌓은 칸을 되돌립니다.
 * - 주소(URL)는 바꾸지 않습니다. 기록에는 화면 이름만 담고 이름·생일 같은 정보는 담지 않습니다.
 */
const Nav = (() => {
    const $ = id => document.getElementById(id);
    let applying = false;   // 뒤로 가기를 처리하는 중에는 새 칸을 쌓지 않습니다
    let traversing = false; // 앱이 스스로 뒤로 돌아가는 중(닫기 버튼·다른 사람 보기)
    const queue = [];       // 돌아가는 동안 들어온 기록 요청은 끝난 뒤 차례로

    /** 앱이 스스로 n칸 뒤로 돌아갑니다. 끝나기 전에 들어온 요청은 기다렸다 처리합니다. */
    function goBack(n = 1) {
        traversing = true;
        history.go(-n);
        // 돌아갈 칸이 없어 popstate가 오지 않는 경우를 대비해 잠시 뒤 풀어 줍니다
        clearTimeout(goBack.t);
        goBack.t = setTimeout(() => { if (traversing) { traversing = false; while (queue.length && !traversing) queue.shift()(); } }, 1000);
    }
    function wait(fn) { if (traversing) { queue.push(fn); return true; } return false; }

    // 창 목록: 열려 있는지 · 닫는 방법
    const LAYERS = {
        dexQrModal: { open: () => !$('dexQrModal').hidden, close: () => { $('dexQrModal').hidden = true; } },
        scanModal: { open: () => !$('scanModal').hidden, close: () => Scanner.close() },
        backupModal: { open: () => !$('backupModal').hidden, close: () => { $('backupModal').hidden = true; } },
        bdayModal: { open: () => !$('bdayModal').hidden, close: () => { $('bdayModal').hidden = true; } },
        lessonDetail: { open: () => !$('lessonView').hidden && !$('lessonDetail').hidden, close: () => Lessons.home() },
        lessonView: { open: () => !$('lessonView').hidden, close: () => Lessons.close() },
        simView: { open: () => !$('simView').hidden, close: () => { if (typeof SolarSim !== 'undefined') SolarSim.close(); else $('simView').hidden = true; } },
        sheet: { open: () => $('sheet').classList.contains('show'), close: () => { $('sheet').classList.remove('show'); $('sheetDim').classList.remove('show'); } },
        moreMenu: { open: () => !$('moreMenu').hidden, close: () => UI.setMenu(false) },
        onboard: { open: () => !$('onboard').hidden, close: () => { $('onboard').hidden = true; } },
        yq: { open: () => !!document.querySelector('.yq-back'), close: () => { const b = document.querySelector('.yq-back .yq-close'); if (b) b.click(); } }
    };

    // 창 위에 창이 열릴 수 있어(수업 자료실 → 자료 → 시뮬레이터) 열린 순서대로 쌓아 둡니다
    const top = s => (s.layers || [])[(s.layers || []).length - 1];
    const cur = () => history.state && history.state.sc ? history.state : { sc: 'input', depth: 0 };

    function push(state) {
        if (applying) return;
        if (wait(() => push(state))) return;
        const base = cur();
        const next = state.layer ? { ...base, layers: [...(base.layers || []), state.layer] } : { ...state, layers: [] };
        history.pushState({ ...next, depth: (base.depth || 0) + 1 }, '');
    }

    // ---------- 화면 ----------
    function showResult() {
        if (applying || wait(showResult)) return;
        const c = cur();
        if (c.sc === 'result') history.replaceState({ ...c, tab: 'today', layers: [] }, '');
        else push({ sc: 'result', tab: 'today' });
    }

    function tab(name) {
        if (applying || wait(() => tab(name))) return;
        const c = cur();
        if (c.sc !== 'result') return;
        if (name === 'today') {
            if (c.tab !== 'today') goBack(); // 오늘 탭으로 돌아오면 쌓은 칸을 되돌림
            return;
        }
        if (c.tab === 'today') push({ sc: 'result', tab: name });
        else history.replaceState({ ...c, tab: name }, '');
    }

    function toInput() {
        if (applying || wait(toInput)) return;
        const c = cur();
        if (c.sc === 'input' || !c.depth) { history.replaceState({ sc: 'input', depth: 0 }, ''); return; }
        goBack(c.depth);
    }

    function openClass() { if (!applying && !wait(openClass) && cur().sc !== 'class') push({ sc: 'class' }); }
    function closeClass() { if (!applying && !wait(closeClass) && cur().sc === 'class') goBack(); }

    // ---------- 창 ----------
    function watchLayers() {
        const opened = new Set();
        const check = () => {
            Object.entries(LAYERS).forEach(([id, L]) => {
                let isOpen = false;
                try { isOpen = L.open(); } catch (e) { return; }
                if (isOpen && !opened.has(id)) {
                    opened.add(id);
                    if (!applying) push({ layer: id }); // push가 지금 화면 정보를 붙임
                } else if (!isOpen && opened.has(id)) {
                    opened.delete(id);
                    // 닫기 버튼으로 닫았으면 쌓았던 칸을 되돌립니다
                    if (!applying && !wait(() => { if (top(cur()) === id) goBack(); }) && top(cur()) === id) goBack();
                }
            });
        };
        new MutationObserver(check).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class'] });
    }

    // ---------- 뒤로 가기 처리 ----------
    function onPop(e) {
        if (traversing) {
            // 앱이 스스로 돌아간 것이므로 화면은 이미 맞습니다. 기다리던 요청을 처리합니다.
            traversing = false;
            while (queue.length && !traversing) queue.shift()();
            return;
        }
        if (applying) return;
        const s = e.state && e.state.sc ? e.state : { sc: 'input', depth: 0 };
        applying = true;
        try {
            // 1) 기록에 없는 창은 닫기
            Object.entries(LAYERS).forEach(([id, L]) => { try { if (L.open() && !(s.layers || []).includes(id)) L.close(); } catch (err) { /* 없는 창 */ } });
            // 2) 화면 맞추기
            const inClass = $('classView').style.display === 'block';
            const inResult = $('resultView').style.display === 'block';
            if (s.sc === 'input') {
                if (inClass) Classroom.close();
                if ($('resultView').style.display === 'block') App.showInput();
            } else if (s.sc === 'result') {
                if (inClass) Classroom.close();
                if ($('resultView').style.display !== 'block' || !App.state.user) {
                    // 결과가 없으면(다음 친구 등) 입력 화면에 머뭅니다
                    history.replaceState({ sc: 'input', depth: 0 }, '');
                } else if (App.state.tab !== s.tab) App.switchTab(s.tab || 'today');
            } else if (s.sc === 'class' && !inClass) {
                Classroom.open();
            }
            void inResult;
        } finally {
            setTimeout(() => { applying = false; }, 0);
        }
    }

    function init() {
        // 새로 열거나 새로고침하면 언제나 입력 화면에서 시작합니다
        history.replaceState({ sc: 'input', depth: 0 }, '');
        window.addEventListener('popstate', onPop);
        watchLayers();
    }

    if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', init);

    return { showResult, tab, toInput, openClass, closeClass };
})();
