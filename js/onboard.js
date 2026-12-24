/**
 * [Onboard] 👋 처음 온 친구를 위한 안내 3장 — 학생용 결과 화면을 처음 볼 때 한 번만 보여 줍니다.
 *   ① 별빛 통 흔들기(오늘의 점괘) ② 기질 탭(나의 자연물 캐릭터·도감) ③ 마음 일기
 * - '건너뛰기'나 '시작하기'를 누르면 다시 보이지 않습니다(이 기기에 기억).
 * - 선생님용과 공용 기기 모드에서는 보이지 않습니다(선생님이 직접 안내).
 */
const Onboard = (() => {
    const $ = id => document.getElementById(id);
    const KEY = 'starcompass_onboard_v1';
    const SLIDES = {
        ko: [
            ['🎋', '별빛 통을 눌러 보세요', '맨 위 별빛 통을 톡 누르면 오늘의 점괘가 나와요. 행운의 색과 숫자도 알려 줘요.'],
            ['⭐', '星 기질 탭에서 나를 만나요', '나를 닮은 자연물 캐릭터와 나의 강점을 볼 수 있어요. 친구 QR을 찍어 캐릭터 도감도 모아 봐요!'],
            ['📝', '記 마음일기에 한 줄 남겨요', '오늘 기분을 고르고 한 줄을 쓰면 달력에 별빛 도장이 찍혀요. 기록은 이 기기에만 저장돼요.']
        ],
        en: [
            ['🎋', 'Tap the star box', 'Tap the star box at the top to draw today’s luck. It also shows your lucky color and number.'],
            ['⭐', 'Meet yourself in the 星 Nature tab', 'See the nature character that matches you and your strengths. Scan friends’ QR codes to collect characters!'],
            ['📝', 'Write one line in the 記 Diary', 'Pick today’s mood and write a line to get a starlight stamp. Records stay only on this device.']
        ],
        zh: [
            ['🎋', '点一下星光筒', '点一下最上面的星光筒，就能抽出今天的运气，还会告诉你幸运颜色和数字。'],
            ['⭐', '在「星」气质页认识自己', '看看和你相像的自然角色和你的优点。扫描朋友的二维码，收集角色图鉴吧！'],
            ['📝', '在「記」心情日记写一句', '选好今天的心情写一句话，日历上就会盖上星光印章。记录只保存在这台设备上。']
        ],
        vi: [
            ['🎋', 'Chạm vào hộp sao', 'Chạm vào hộp sao ở trên cùng để rút vận may hôm nay, kèm màu và số may mắn.'],
            ['⭐', 'Gặp chính mình ở tab 星 Tính cách', 'Xem nhân vật thiên nhiên giống em và điểm mạnh của em. Quét mã QR của bạn để sưu tầm nhân vật!'],
            ['📝', 'Viết một dòng ở 記 Nhật ký', 'Chọn tâm trạng hôm nay và viết một dòng để nhận dấu ánh sao. Dữ liệu chỉ lưu trên thiết bị này.']
        ]
    };
    const BTN = {
        ko: ['건너뛰기', '다음', '시작하기'], en: ['Skip', 'Next', 'Let’s go'], zh: ['跳过', '下一步', '开始'], vi: ['Bỏ qua', 'Tiếp', 'Bắt đầu']
    };
    let i = 0;
    let lastFocus = null;

    const lang = () => (typeof I18n !== 'undefined' && SLIDES[I18n.lang()]) ? I18n.lang() : 'ko';
    function seen() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return true; } }
    function remember() { try { localStorage.setItem(KEY, '1'); } catch (e) { /* 저장이 막힌 기기 */ } }

    function render() {
        const L = lang(), s = SLIDES[L][i], b = BTN[L];
        $('onboardArt').textContent = s[0];
        $('onboardTitle').textContent = s[1];
        $('onboardText').textContent = s[2];
        $('onboardSkip').textContent = b[0];
        $('onboardNext').textContent = i === 2 ? b[2] : b[1];
        $('onboardSkip').hidden = i === 2;
        document.querySelectorAll('#onboardDots i').forEach((d, k) => d.classList.toggle('on', k === i));
    }

    function close() {
        remember();
        $('onboard').hidden = true;
        if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    /** 학생용 결과 화면을 처음 볼 때 부릅니다. */
    function maybeShow() {
        if (seen() || App.isTeacher() || App.isKiosk()) return;
        i = 0;
        lastFocus = document.activeElement;
        render();
        $('onboard').hidden = false;
        $('onboardNext').focus();
    }

    function init() {
        if (!$('onboard')) return;
        $('onboardNext').addEventListener('click', () => { if (i < 2) { i++; render(); $('onboardNext').focus(); } else close(); });
        $('onboardSkip').addEventListener('click', close);
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('onboard').hidden) close(); });
        // 창이 뒤로 가기 등으로 닫혀도 다시 보이지 않게
        new MutationObserver(() => { if ($('onboard').hidden) remember(); }).observe($('onboard'), { attributes: true, attributeFilter: ['hidden'] });
    }

    if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', init);

    return { maybeShow, KEY };
})();
