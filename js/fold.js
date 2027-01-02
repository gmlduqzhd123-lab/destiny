/**
 * [Fold] 결과 카드 접기·펼치기 — 결과 화면을 짧게 해서 핵심(요약)을 먼저 보고, 궁금한 카드만 펼쳐 봅니다.
 * - 카드에 data-fold="이름"을 붙이면 제목 아래 내용이 접히고, 제목을 누르면 펼쳐집니다.
 * - data-fold-open="teacher|student|all|wide": 그 모드(또는 넓은 화면)에서는 처음부터 펼쳐 둡니다.
 * - 사용자가 직접 펼치거나 접은 카드는 이번 접속 동안 그대로 둡니다 (모드를 바꿔도 유지).
 */
const Fold = (() => {
    const touched = new Map(); // 이름 → 사용자가 고른 상태(true=펼침)
    let mode = 'student';
    // 넓은 화면(2단)에서는 오른쪽 단이 비어 보이지 않도록 첫 카드를 펼쳐 둡니다
    const wide = typeof matchMedia === 'function' ? matchMedia('(min-width: 1024px)') : { matches: false };
    const LABELS = { ko: ['펼치기', '접기'], en: ['More', 'Less'], zh: ['展开', '收起'], vi: ['Mở', 'Thu gọn'] };
    const label = open => (LABELS[typeof I18n !== 'undefined' ? I18n.lang() : 'ko'] || LABELS.ko)[open ? 1 : 0];

    function cards() { return [...document.querySelectorAll('[data-fold]')]; }

    function defaultOpen(card) {
        const v = card.dataset.foldOpen;
        return v === 'all' || v === mode || (v === 'wide' && wide.matches);
    }

    function set(card, open) {
        card.classList.toggle('folded', !open);
        const btn = card.querySelector(':scope > .card-title .fold-btn');
        if (btn) {
            btn.setAttribute('aria-expanded', String(open));
            btn.querySelector('.fold-label').textContent = label(open);
        }
        const body = card.querySelector(':scope > .fold-body');
        if (body) body.hidden = !open;
        if (open) card.dispatchEvent(new CustomEvent('fold:open', { bubbles: true }));
    }

    function isOpen(card) { return !card.classList.contains('folded'); }

    /** 카드(요소 또는 이름)를 펼칩니다. 읽어 주기·바로 가기에서 씁니다. */
    function open(target) {
        const card = typeof target === 'string' ? document.querySelector(`[data-fold="${target}"]`) : target;
        if (card && card.dataset.fold && !isOpen(card)) set(card, true);
    }

    function toggle(card) {
        const next = !isOpen(card);
        touched.set(card.dataset.fold, next);
        set(card, next);
    }

    /** 학생용/선생님용이 바뀌면 기본 상태를 다시 맞춥니다 (사용자가 고른 카드는 그대로). */
    function setMode(m) {
        mode = m;
        cards().forEach(card => set(card, touched.has(card.dataset.fold) ? touched.get(card.dataset.fold) : defaultOpen(card)));
    }

    /** 다음 사람(공용 기기)이나 다른 사람 보기에서는 처음 상태로. */
    function reset() {
        touched.clear();
        setMode(mode);
    }

    function setup(card, i) {
        const title = card.querySelector(':scope > .card-title');
        if (!title || card.querySelector(':scope > .fold-body')) return;
        const body = document.createElement('div');
        body.className = 'fold-body';
        body.id = `fold-${card.dataset.fold || i}`;
        while (title.nextSibling) body.appendChild(title.nextSibling);
        card.appendChild(body);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'fold-btn';
        btn.setAttribute('aria-controls', body.id);
        btn.innerHTML = '<span class="fold-label">펼치기</span><span class="fold-icon" aria-hidden="true">▾</span>';
        title.appendChild(btn);
        // 제목 어디를 눌러도 펼치고 접기 (제목 안의 ?·🔊 같은 다른 버튼은 제외)
        title.addEventListener('click', e => {
            const b = e.target.closest('button, a, select, input');
            if (b && b !== btn) return;
            toggle(card);
        });
    }

    /** 화면 언어가 바뀌면 펼치기·접기 글자를 다시 씁니다. */
    function relabel() {
        cards().forEach(card => { const l = card.querySelector(':scope > .card-title .fold-label'); if (l) l.textContent = label(isOpen(card)); });
    }

    function init() {
        cards().forEach(setup);
        setMode(document.body.dataset.mode === 'teacher' ? 'teacher' : 'student');
        document.addEventListener('starcompass:reset', reset);
        if (wide.addEventListener) wide.addEventListener('change', () => setMode(mode));
    }

    if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', init);

    return { open, setMode, reset, isOpen, relabel };
})();
