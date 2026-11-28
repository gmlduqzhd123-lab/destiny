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

    if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', initMoreMenu);

    return { $, toast, appUrl, escapeHtml, copyText, shareOrCopy, dateLabel, setMenu };
})();
