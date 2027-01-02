/**
 * [UI] 화면 공용 도우미 — 알림(토스트), 복사, 공유, 앱 주소, HTML 이스케이프.
 * 다른 화면 모듈이 서로를 몰라도 쓸 수 있도록 상태 없이 둡니다.
 */
const UI = (() => {
    const $ = id => document.getElementById(id);
    let toastTimer = null;

    function toast(msg) {
        const el = $('toast');
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
    }

    function appUrl() {
        return location.origin + location.pathname;
    }

    function escapeHtml(str) {
        return String(str).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    }

    async function copyText(text, okMsg) {
        try {
            await navigator.clipboard.writeText(text);
            toast(okMsg);
        } catch (e) {
            toast('이 환경에서는 복사가 지원되지 않습니다.');
        }
    }

    async function shareOrCopy(title, text, url) {
        if (navigator.share) {
            try {
                await navigator.share({ title, text, url });
                return;
            } catch (e) {
                if (e.name === 'AbortError') return;
            }
        }
        copyText(`${text}\n${url}`, '링크가 복사되었습니다. 원하는 곳에 붙여 넣어 주세요.');
    }

    function dateLabel(d) {
        return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    }

    // ---------- 필요할 때 불러오기 (첫 화면을 가볍게) ----------
    const loading = {};
    /** 스크립트를 한 번만 불러옵니다. 서비스 워커가 미리 저장해 두므로 오프라인에서도 열립니다. */
    function loadScript(src) {
        if (!loading[src]) {
            loading[src] = new Promise((resolve, reject) => {
                const s = document.createElement('script');
                s.src = src;
                s.onload = () => resolve();
                s.onerror = () => { delete loading[src]; reject(new Error(src)); };
                document.body.appendChild(s);
            });
        }
        return loading[src];
    }

    /** 버튼 역할을 하는 div(role="button")도 키보드 Enter·Space로 누를 수 있게 합니다. */
    function initKeyboardButtons() {
        document.addEventListener('keydown', e => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            const el = e.target;
            if (!el || el.getAttribute('role') !== 'button' || /^(BUTTON|A|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(el.tagName)) return;
            e.preventDefault();
            el.click();
        });
    }

    function initLazy() {
        // 📚 수업 자료실: 처음 누를 때 필요한 파일을 차례로 불러옵니다
        const LESSON_FILES = ['js/solarsim.js', 'js/data/lesson-data.js', 'js/lesson-logic.js', 'js/lesson-sheets.js', 'js/lessons.js'];
        document.addEventListener('click', e => {
            if (!e.target.closest('[data-open-lessons]')) return;
            e.preventDefault();
            LESSON_FILES.reduce((p, f) => p.then(() => loadScript(f)), Promise.resolve())
                .then(() => Lessons.open()).catch(() => toast('수업 자료실을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'));
        });
        // ☀️ 24절기 태양 여행: 처음 누를 때 시뮬레이터를 불러와 엽니다 (그다음부터는 시뮬레이터가 직접 처리)
        document.addEventListener('click', e => {
            if (!e.target.closest('[data-open-sim]') || typeof SolarSim !== 'undefined') return;
            e.preventDefault();
            loadScript('js/solarsim.js').then(() => SolarSim.open()).catch(() => toast('시뮬레이터를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'));
        });
    }

    // ---------- 🌐 ⋯ 더보기 메뉴 (언어·앱 설치·QR·기록 옮기기·공용 기기 모드) ----------
    function setMenu(open, focusBack) {
        const menu = $('moreMenu'), btn = $('btnMore');
        if (!menu) return;
        menu.hidden = !open;
        btn.setAttribute('aria-expanded', String(open));
        if (open) (menu.querySelector('select, button:not([hidden])') || menu).focus();
        else if (focusBack) btn.focus();
    }

    function initMoreMenu() {
        const menu = $('moreMenu'), btn = $('btnMore');
        if (!menu) return;
        btn.addEventListener('click', () => setMenu(menu.hidden));
        // 항목을 고르면 메뉴를 닫습니다 (각 항목의 동작은 원래 모듈이 처리).
        menu.addEventListener('click', e => { if (e.target.closest('button')) setMenu(false); });
        $('langSelect').addEventListener('change', () => setMenu(false, true));
        document.addEventListener('click', e => { if (!menu.hidden && !e.target.closest('.more-wrap')) setMenu(false); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) setMenu(false, true); });
    }

    if (typeof document !== 'undefined') {
        document.addEventListener('DOMContentLoaded', initMoreMenu);
        document.addEventListener('DOMContentLoaded', initLazy);
        document.addEventListener('DOMContentLoaded', initKeyboardButtons);
    }

    return { $, toast, appUrl, escapeHtml, copyText, shareOrCopy, dateLabel, setMenu, loadScript };
})();
