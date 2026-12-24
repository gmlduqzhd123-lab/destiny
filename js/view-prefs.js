/**
 * [ViewPrefs] ☀️ 밝은 화면 · 🔍 크게 보기(전자칠판) — 맨 위 🌐 ⋯ 메뉴에서 켜고 끕니다.
 * - 밝은 화면: 밝은 교실에서 프로젝터·전자칠판에 띄워도 잘 보이도록 밝은 바탕과 진한 글자로
 * - 크게 보기: 글자와 버튼을 1.3배로, 넓은 화면에서는 본문 폭도 넓게
 * - 기기마다 고르는 화면 설정이라 이 기기에만 기억합니다(공용 기기 모드에서도 유지).
 */
const ViewPrefs = (() => {
    const $ = id => document.getElementById(id);
    const KEY = 'starcompass_view_v1';
    const st = { light: false, big: false };
    const LABELS = {
        light: { on: '🌙 어두운 화면으로', off: '☀️ 밝은 화면 (밝은 교실·프로젝터)' },
        big: { on: '🔍 보통 크기로', off: '🔍 크게 보기 (전자칠판)' }
    };

    function load() {
        try { Object.assign(st, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* 기본값 */ }
    }
    function save() {
        try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* 저장이 막힌 기기 */ }
    }

    function themeColor() {
        const c = getComputedStyle(document.body).getPropertyValue('--bg').trim();
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta && c) meta.setAttribute('content', c);
    }

    function apply() {
        document.documentElement.classList.toggle('theme-light', st.light);
        document.documentElement.classList.toggle('view-big', st.big);
        ['light', 'big'].forEach(k => {
            const b = $(k === 'light' ? 'moreLight' : 'moreBig');
            if (!b) return;
            b.setAttribute('aria-pressed', String(st[k]));
            // 다른 언어 화면에서는 번역 글자를 유지 (I18n이 다시 씀)
            if (typeof I18n === 'undefined' || I18n.lang() === 'ko') b.textContent = st[k] ? LABELS[k].on : LABELS[k].off;
        });
        themeColor();
    }

    function toggle(k) {
        st[k] = !st[k];
        save();
        apply();
        if (typeof UI !== 'undefined') UI.toast(k === 'light' ? (st.light ? '☀️ 밝은 화면으로 바꿨어요.' : '🌙 어두운 화면으로 바꿨어요.') : (st.big ? '🔍 글자를 크게 했어요.' : '보통 크기로 돌아왔어요.'));
    }

    // 깜빡임 없이: 스크립트를 읽자마자 html에 먼저 적용
    load();
    if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('theme-light', st.light);
        document.documentElement.classList.toggle('view-big', st.big);
        document.addEventListener('DOMContentLoaded', () => {
            $('moreLight').addEventListener('click', () => toggle('light'));
            $('moreBig').addEventListener('click', () => toggle('big'));
            apply();
        });
    }

    return { apply, isLight: () => st.light, isBig: () => st.big, themeColor };
})();
