/**
 * [CharArt] 🎨 자연물 캐릭터 그림 10종 — 학생용 화면에서 한자 대신 알아보기 쉬운 그림으로 보여 줍니다.
 * 이 앱을 위해 직접 그린 SVG이며, 순서는 일간(甲乙丙丁戊己庚辛壬癸)과 같습니다.
 * 그림 옆에는 늘 이름이 함께 있으므로 읽어 주기 도구에는 숨깁니다(aria-hidden).
 */
const CharArt = (() => {
    const face = (x, y, s = 1, ink = '#3b2a20') => `<g fill="${ink}"><circle cx="${x - 5 * s}" cy="${y}" r="${1.9 * s}"/><circle cx="${x + 5 * s}" cy="${y}" r="${1.9 * s}"/></g>
        <path d="M${x - 3 * s} ${y + 3.6 * s}q${3 * s} ${3.4 * s} ${6 * s} 0" fill="none" stroke="${ink}" stroke-width="${1.6 * s}" stroke-linecap="round"/>
        <g fill="#ff8a8a" opacity=".55"><circle cx="${x - 9 * s}" cy="${y + 3.4 * s}" r="${2 * s}"/><circle cx="${x + 9 * s}" cy="${y + 3.4 * s}" r="${2 * s}"/></g>`;
    const ART = [
        // 큰 나무
        `<path d="M28 40h8l2 19H26z" fill="#9a6238"/><path d="M32 49l6-6" stroke="#9a6238" stroke-width="3" stroke-linecap="round"/>
         <g fill="#3fa564"><circle cx="20" cy="30" r="12"/><circle cx="44" cy="30" r="12"/><circle cx="32" cy="19" r="14"/><circle cx="32" cy="33" r="13"/></g>
         <g fill="#62c584"><circle cx="26" cy="13" r="4"/><circle cx="16" cy="26" r="3"/></g>${face(32, 27)}`,
        // 풀과 꽃
        `<path d="M32 36v24" stroke="#3fa564" stroke-width="4" stroke-linecap="round"/><path d="M32 54c-9 1-14-4-15-10 8-1 14 3 15 10zM32 50c9 1 14-4 15-10-8-1-14 3-15 10z" fill="#62c584"/>
         <g fill="#ff9fc0"><circle cx="32" cy="10.5" r="7.5"/><circle cx="43.5" cy="19" r="7.5"/><circle cx="39" cy="32" r="7.5"/><circle cx="25" cy="32" r="7.5"/><circle cx="20.5" cy="19" r="7.5"/></g>
         <circle cx="32" cy="22.5" r="10.5" fill="#ffd95e"/>${face(32, 21, 0.85)}`,
        // 태양
        `<g stroke="#ff9d2e" stroke-width="5" stroke-linecap="round"><path d="M32 5v6M32 53v6M5 32h6M53 32h6M13 13l4 4M47 47l4 4M51 13l-4 4M17 47l-4 4"/></g>
         <circle cx="32" cy="32" r="17" fill="#ffc93c"/><path d="M20 27a13 13 0 0 1 9-8" fill="none" stroke="#ffe9a3" stroke-width="3" stroke-linecap="round"/>${face(32, 31, 1.1)}`,
        // 촛불
        `<path d="M32 3c8 9 9 13 9 17a9 9 0 0 1-18 0c0-4 1-8 9-17z" fill="#ff8a3c"/><path d="M32 12c4 5 5 7 5 9.500a5 5 0 0 1-10 0c0-2.500 1-4.500 5-9.500z" fill="#ffe27a"/>
         <path d="M32 26v6" stroke="#5b4636" stroke-width="2.400" stroke-linecap="round"/><path d="M21 34q0-4 4-4h14q4 0 4 4v22H21z" fill="#fff1d6"/>
         <path d="M21 34q0-4 4-4h14q4 0 4 4v3c-2 0-2 3-4 3s-2-3-4-3-2 2-4 2-2-2-4-2-2 4-4 4-1-4-2-4z" fill="#f3d3a0"/><path d="M14 56h36q0 5-6 5H20q-6 0-6-5z" fill="#d79a4a"/>${face(32, 46, 0.85)}`,
        // 큰 산
        `<path d="M62 56H30L45 24z" fill="#8a9f6a"/><path d="M4 56L28 10l24 46z" fill="#b98a4e"/><path d="M28 10l8 15.500-4 3-4-4-4 4-4-3z" fill="#fffaf0"/>
         <path d="M2 56h60v3H2z" fill="#6f8a4f"/>${face(28, 39, 1.05)}`,
        // 논밭
        `<path d="M4 58c0-16 12-24 28-24s28 8 28 24z" fill="#d6a556"/><path d="M11 58c2-7 6-12 11-15M53 58c-2-7-6-12-11-15" fill="none" stroke="#a8763a" stroke-width="2.400" stroke-linecap="round"/>
         <g stroke="#4fae5f" stroke-width="3" stroke-linecap="round" fill="none"><path d="M17 37V24M32 33V17M47 37V24"/></g>
         <g fill="#7bd086"><path d="M17 29c-6 0-8-4-8-8 6 0 8 3 8 8zM17 27c6 0 8-4 8-8-6 0-8 3-8 8zM32 23c-6 0-8-4-8-8 6 0 8 3 8 8zM32 21c6 0 8-4 8-8-6 0-8 3-8 8zM47 29c-6 0-8-4-8-8 6 0 8 3 8 8zM47 27c6 0 8-4 8-8-6 0-8 3-8 8z"/></g>${face(32, 47)}`,
        // 바위와 무쇠
        `<path d="M8 56L5 38l11-17 17-9 17 7 10 19-3 18z" fill="#9aa6b6"/><path d="M16 21l17-9 17 7-13 9z" fill="#c3ccd8"/><path d="M50 19l10 19-3 18-9-16-11-12z" fill="#7f8b9c"/>
         <path d="M13 50l5-4M50 50l3 3" stroke="#6b7686" stroke-width="2.200" stroke-linecap="round"/>${face(28, 39, 1.1)}`,
        // 보석
        `<path d="M17 14h30l12 14-27 31L5 28z" fill="#7fd6ee"/><path d="M17 14l-12 14h15zM47 14l12 14H44z" fill="#aeeafa"/><path d="M17 14h30l-3 14H20z" fill="#d6f6ff"/><path d="M20 28h24L32 59z" fill="#5fc0e0"/>
         <path d="M54 6v8M50 10h8M9 44v6M6 47h6" stroke="#ffe27a" stroke-width="2.400" stroke-linecap="round"/>${face(32, 35, 0.95)}`,
        // 큰 강과 바다
        `<path d="M4 58V36C4 19 17 8 32 8c12 0 21 7 22 16-5-5-12-5-15 0-3 6 2 12 9 12 5 0 9-2 12-5v27z" fill="#3d93e6"/><path d="M4 47q7-6 14 0t14 0 14 0 14 0v11H4z" fill="#6bb6f5"/>
         <path d="M54 24c-5-5-12-5-15 0M14 21c3-4 7-6 11-7" fill="none" stroke="#e5f5ff" stroke-width="3" stroke-linecap="round"/>${face(23, 34)}`,
        // 비와 이슬
        `<path d="M32 4c13 16 18 24 18 33a18 18 0 0 1-36 0C14 28 19 20 32 4z" fill="#7cc8f2"/><path d="M21 36c0-6 3-11 6-15" fill="none" stroke="#e6f7ff" stroke-width="3.400" stroke-linecap="round"/>
         <path d="M12 60c6-8 30-9 44-4-8 7-34 9-44 4z" fill="#62c584"/><path d="M57 14c3 4 4 5.500 4 7.500a4 4 0 0 1-8 0c0-2 1-3.500 4-7.500zM8 22c2 3 3 4.500 3 6a3 3 0 0 1-6 0c0-1.500 1-3 3-6z" fill="#a9defa"/>${face(33, 38, 1.05)}`
    ];
    const svg = i => `<svg class="char-art" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${ART[i] || ''}</svg>`;
    return { svg, count: ART.length };
})();
