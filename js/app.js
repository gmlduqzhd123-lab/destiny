/**
 * [App] 별빛 나침반 — 학생용 / 선생님용 테마 전환, 입력 → 결과 화면 전환, 오늘 탭, 우정 케미, 탭, 공유
 * 나머지 화면은 따로 나뉘어 있습니다:
 *   js/ui.js 공용 도우미 · js/form.js 입력 화면 · js/saju-view.js 기질 탭 · js/kiosk.js 저장소·공용 기기 모드
 */
const App = (() => {
    const $ = id => document.getElementById(id);
    const { toast, copyText, appUrl, escapeHtml, shareOrCopy, dateLabel } = UI;
    const store = Store;
    const STORE_USER = Store.KEYS.user;
    const STORE_TONE = Store.KEYS.tone;
    const STORE_MODE = Store.KEYS.mode;
    const STORE_OMIKUJI = Store.KEYS.omikuji;
    const MBTI_TYPES = ['INTJ', 'INTP', 'ENTJ', 'ENTP', 'INFJ', 'INFP', 'ENFJ', 'ENFP', 'ISTJ', 'ISFJ', 'ESTJ', 'ESFJ', 'ISTP', 'ISFP', 'ESTP', 'ESFP'];


    const TEACHER_ASK = {
        ko: "선생님용 화면으로 바꿀까요?\n(학생은 '취소'를 눌러 주세요)",
        en: 'Switch to the teacher screen?\n(Students, please press Cancel)',
        zh: '要切换到教师画面吗？\n（同学请按“取消”）',
        vi: 'Chuyển sang màn hình giáo viên?\n(Học sinh hãy bấm Hủy)'
    };

    const SEALS = {
        student: [
            { ch: '夢', label: '꿈' },
            { ch: '友', label: '우정' },
            { ch: '智', label: '지혜' },
            { ch: '勇', label: '용기' },
            { ch: '誠', label: '성실' },
            { ch: '愛', label: '사랑' }
        ],
        teacher: [
            { ch: '福', label: '복' },
            { ch: '吉', label: '길' },
            { ch: '合', label: '화합' },
            { ch: '壽', label: '건강' },
            { ch: '慧', label: '지혜' },
            { ch: '愛', label: '사랑' }
        ]
    };

    const state = {
        mode: 'student',
        eduTab: 'lunar',
        user: null,
        remember: false,
        tone: 'gentle',
        profile: null,
        today: null,
        tab: 'today',
        compat: null
    };

    function isTeacher() {
        return state.mode === 'teacher';
    }

    function mbtiNick(mbti) {
        if (!mbti) return '';
        return (isTeacher() && FortuneData.mbti.teacherNick ? FortuneData.mbti.teacherNick[mbti] : FortuneData.mbti.nick[mbti]) || '';
    }

    // ---------- 테마 모드 전환 (🌱 학생용 / 🏫 선생님용) ----------
    function renderSealPalette() {
        const list = SEALS[state.mode] || SEALS.student;
        Keepsake.setSeal(null);
        $('sealPalette').innerHTML = list.map(s =>
            `<button type="button" class="seal-btn" data-seal="${s.ch}">${s.ch}<small>${s.label}</small></button>`
        ).join('');
        $('sealPalette').querySelectorAll('.seal-btn').forEach(b => b.addEventListener('click', () => {
            const on = !b.classList.contains('on');
            $('sealPalette').querySelectorAll('.seal-btn').forEach(x => x.classList.remove('on'));
            b.classList.toggle('on', on);
            Keepsake.setSeal(on ? b.dataset.seal : null);
            if (on) toast('카드 위를 눌러 도장을 찍어 보세요.');
        }));
    }

    function setMode(mode) {
        state.mode = mode === 'teacher' ? 'teacher' : 'student';
        const teacher = isTeacher();
        document.body.dataset.mode = state.mode;
        ViewPrefs.themeColor();

        document.querySelectorAll('#modeSwitch button').forEach(b => {
            const on = b.dataset.mode === state.mode;
            b.classList.toggle('on', on);
            b.setAttribute('aria-selected', on ? 'true' : 'false');
        });

        $('brandSeal').textContent = teacher ? '師' : '星';
        $('brandDesc').textContent = teacher
            ? '오늘의 교실 기운 · 학생 기질 상담 코칭 · 선생님을 위한 교단 힐링'
            : '이름, 생년월일, 성별, MBTI로 찾는 나의 별빛 기질과 우정 나침반';

        $('labelUserName').textContent = teacher ? '이름 (선생님 또는 분석할 학생)' : '이름 (또는 별명)';
        const fig = Form.figureOfDay();
        $('userName').placeholder = teacher ? '예: 김선생, 학생 이름 또는 역사 인물' : `예: 김별빛 또는 ${fig.name}`;
        $('birthDate').placeholder = teacher ? '예: 1990.05.15 또는 2015.05.05' : `예: 2015.05.05 또는 ${fig.birth}(${fig.name})`;
        Form.refreshBirthPreview();
        $('btnGenderF').textContent = teacher ? '여성' : '여자';
        $('btnGenderM').textContent = teacher ? '남성' : '남자';
        $('optPGenderM').textContent = teacher ? '남성(남학생)' : '남자';
        $('optPGenderF').textContent = teacher ? '여성(여학생)' : '여자';

        $('btnQuick').textContent = teacher ? '오늘의 교단 나침반 바로 보기' : '오늘의 별빛 나침반 바로 보기';
        $('btnSubmit').textContent = teacher ? '나침반 열기 (교단 운세 · 학생 코칭)' : '나의 별빛 나침반 열기';
        $('btnStickyStart').textContent = '✨ ' + $('btnSubmit').textContent;

        $('btnToneGentle').textContent = teacher ? '다정한 풀이' : '다정한 말투';
        $('btnToneDirect').textContent = teacher ? '직설 풀이' : '솔직한 말투';

        $('omiTitleText').textContent = teacher ? '오늘의 교단 점괘' : '오늘의 별빛 뽑기';
        $('omiBodyChar').textContent = teacher ? '運' : '星';
        $('omiGuideText').textContent = teacher ? '점통을 눌러 오늘의 교실·교단 기운을 뽑아 보세요' : '별빛 통을 눌러 오늘의 기운을 뽑아 보세요';

        $('todaySummaryTitle').textContent = teacher ? '오늘의 교단 총평' : '오늘의 별빛 나침반';
        $('themeCardTitle').textContent = teacher ? '오늘의 교단·일상 3대 지수' : '오늘의 세 가지 별빛 지수';
        $('labelLove').textContent = teacher ? '소통 · 동료·학부모운' : '교우 · 우정운';
        $('labelMoney').textContent = teacher ? '활력 · 재충전운' : '탐구 · 창의운';
        $('labelWork').textContent = teacher ? '수업 · 학급경영운' : '배움 · 집중운';
        $('miniLabelLove').textContent = teacher ? '소통' : '우정';
        $('miniLabelMoney').textContent = teacher ? '활력' : '탐구';
        $('miniLabelWork').textContent = teacher ? '수업' : '배움';

        $('adviceCardTitle').textContent = teacher ? '선생님 성향 맞춤 조언' : 'MBTI 맞춤 조언과 오늘의 다짐';
        $('missionLabel').textContent = teacher ? '오늘의 교단 힐링 미션' : '오늘의 작은 실천';
        $('gaewunTitleText').textContent = teacher ? '오늘의 활력 충전소 (개운 요소)' : '행운을 부르는 별빛 아이템';
        $('keepsakeTitleText').textContent = teacher ? '별빛 나침반 카드 만들기' : '별빛 도감 카드 만들기';

        $('sajuTitleText').textContent = teacher ? '사주 원국(原局) · 기질 구조' : '나의 시간 암호 (네 기둥)';
        $('ilganCardTitle').textContent = teacher ? '타고난 일간(日干) 기질 캐릭터' : '나를 상징하는 자연물 캐릭터';
        $('ilganCautionLabel').textContent = teacher ? '코칭·보완 포인트' : '더 자라날 점';
        $('amuletTitleText').textContent = teacher ? '선생님을 위한 교단 응원 부적' : '나를 응원하는 별빛 부적';

        $('compatFormTitle').textContent = teacher ? '학생 모둠 · 관계 케미 분석' : '짝꿍 · 모둠 우정 케미 보기';
        $('compatFormSub').textContent = teacher ? '비교할 학생이나 상대 정보를 입력해 주세요' : '친구의 정보를 입력해 주세요';
        $('pName').placeholder = teacher ? '상대(또는 짝꿍 학생) 이름' : '친구(짝꿍) 이름';
        $('btnCompatSubmit').textContent = teacher ? '관계 · 모둠 케미 분석하기' : '우정 케미 확인하기';
        $('compatResultTitle').textContent = teacher ? '두 사람의 관계 · 협동 시너지' : '두 사람의 우정 케미';
        $('compatInviteTitle').textContent = '별빛 나침반 앱 초대';
        $('compatInviteDesc').textContent = '개인정보 없이 앱 주소만 보냅니다. 두 사람의 케미는 서로 동의한 정보를 이 기기에서 직접 입력해 확인해 주세요.';

        $('tarotTitleText').textContent = teacher ? '교단 힐링 타로' : '상징 이야기 · 마음 카드';
        $('tarotSubText').textContent = teacher ? '오늘의 영감과 마인드셋' : '이야기 짓기 · 고민 나누기';
        $('tarotQuestion').placeholder = teacher
            ? '마음속 질문이나 학급·일상의 고민을 적어 보세요 (선택)'
            : '고민이나 지어 보고 싶은 이야기 주제를 적어 보세요 (선택)';

        $('journalTitleText').textContent = teacher ? '교단 · 마음 일지' : '별빛 마음 달력';
        $('memoTitleText').textContent = teacher ? '오늘 교실에서의 하루는 어땠나요?' : '오늘 하루 나의 마음 날씨는?';
        $('memoText').placeholder = teacher
            ? '오늘 수업이나 학급에서 기억에 남는 순간을 한 줄로 남겨 보세요.'
            : '오늘 고마웠던 일이나 내일의 다짐을 한 줄로 남겨 보세요.';

        $('tabLabelToday').textContent = '오늘';
        $('tabLabelSaju').textContent = teacher ? '기질·코칭' : '기질';
        $('tabLabelCompat').textContent = teacher ? '관계·모둠' : '우정케미';
        $('tabLabelTarot').textContent = teacher ? '힐링타로' : '상징카드';
        $('tabLabelJournal').textContent = teacher ? '교단일지' : '마음일기';

        $('footerNoteText').textContent = teacher
            ? '별빛 나침반은 학생 기질 이해와 선생님의 교단 힐링을 돕는 교육 도구입니다.'
            : '별빛 나침반은 나와 친구의 강점을 찾는 자기이해 도구입니다. 가장 중요한 나침반은 나의 선택과 마음가짐이에요!';

        renderSealPalette();
        renderTeaser();
        Fold.setMode(state.mode);
        if (teacher && ($('userName').value || $('birthDate').value)) document.body.classList.add('person-open');
        $('btnPerson').setAttribute('aria-expanded', String(document.body.classList.contains('person-open')));
        Form.syncMbti();
        Tarot.setMode(state.mode);
        Journal.setMode(state.mode);
        if (state.user && state.today) {
            renderAll();
        }
        i18nRefresh();
    }

    // 다른 언어 화면일 때 앱이 다시 채운 한국어 글자를 번역으로 바꿉니다.
    function i18nRefresh() {
        if (typeof I18n !== 'undefined') I18n.refresh();
    }

    // ---------- 입력 전 첫 화면 ----------
    function renderTeaser() {
        const now = new Date();
        const d = Saju.todayPillars(now).day;
        $('teaserGz').innerHTML = `${d.stem.hanja}<br>${d.branch.hanja}`;
        const lon = Saju.sunLongitude(Saju.julianDay(now.getFullYear(), now.getMonth() + 1, now.getDate()));
        const term = ExtraData.solarTerms ? ExtraData.solarTerms[Math.floor(lon / 15) % 24] : '';
        const season = ExtraData.schoolSeason && ExtraData.schoolSeason[now.getMonth() + 1];
        const seasonLine = season ? ' ' + (isTeacher() ? season.teacher : season.student) : '';
        $('teaserDate').textContent = `${now.getMonth() + 1}월 ${now.getDate()}일 ${isTeacher() ? '오늘의 교실 책력' : '오늘의 별빛 책력'} · ${d.stem.kor}${d.branch.kor}일(${d.stem.hanja}${d.branch.hanja})${term ? ' · ' + term : ''}`;
        $('teaserText').textContent = ExtraData.dayEl[d.stem.el] + '.' + seasonLine;



    }

    // ---------- 선생님용: 한 사람 입력 접기·펼치기 ----------
    function setPersonOpen(open) {
        document.body.classList.toggle('person-open', open);
        $('btnPerson').setAttribute('aria-expanded', String(open));
        Form.updateSteps();
    }

    function showWelcome(u) {
        $('welcomeName').textContent = u.name;
        $('welcomeMeta').textContent = [Form.birthLabel(u), u.mbti].filter(Boolean).join(' · ');
        $('btnPerson').hidden = true;
        $('welcomeCard').style.display = 'block';
        $('fortuneForm').style.display = 'none';
        Form.updateSteps();
    }

    function showForm() {
        $('welcomeCard').style.display = 'none';
        $('fortuneForm').style.display = 'block';
        $('btnPerson').hidden = false;
        Form.updateSteps();
    }

    // ---------- 오늘의 운세 산출 ----------
    function computeToday(user, date) {
        state.profile = Fortune.profile(user);
        return Fortune.today(user, state.profile, date);
    }

    // ---------- 렌더링 ----------
    function genderLabel(g) {
        if (isTeacher()) return g === 'M' ? '남성' : '여성';
        return g === 'M' ? '남자' : '여자';
    }

    function renderHeader() {
        const u = state.user;
        $('whoName').textContent = `${u.name} ${isTeacher() ? '님' : '학생'}`;
        const y = state.profile.saju.year;
        const bl = u.cal === 'lunar' ? `${Form.birthLabel(u)} (양력 ${Birth.format(u.birth)})` : Birth.format(u.birth);
        const placeInfo = u.time && Saju.PLACE_MAP[u.place];
        const pl = placeInfo ? ' ' + placeInfo.name.split('·')[0] : '';
        $('whoMeta').textContent = `${bl}${u.time ? ' ' + u.time + pl : ''} · ${y.stem.kor}${y.branch.kor}년 ${y.branch.animal}띠 · ${genderLabel(u.gender)}${u.mbti ? ' · ' + u.mbti : ''}`;
        document.querySelectorAll('#toneToggle button').forEach(b => b.classList.toggle('on', b.dataset.tone === state.tone));
    }

    function setScore(key, v) {
        const cap = key[0].toUpperCase() + key.slice(1);
        $('score' + cap).textContent = v + '점';
        $('bar' + cap).style.width = v + '%';
        $('miniScore' + cap).textContent = v;
        $('miniBar' + cap).style.width = v + '%';
    }

    const EL_CLASS = el => 'el-' + el;

    function activeGodText(god) {
        return isTeacher() && god.teacher ? god.teacher : god;
    }

    function renderToday() {
        const t = state.today, tone = state.tone, u = state.user, g = t.god;
        const gt = activeGodText(g);
        const tp = t.tp.day;
        const plainMap = isTeacher() && ExtraData.teacherPlain ? ExtraData.teacherPlain : ExtraData.plain;

        $('todayDate').textContent = `${dateLabel(new Date())} · ${tp.stem.hanja}${tp.branch.hanja}일`;
        $('dayHanja').textContent = g.hanja;
        $('dayKw').textContent = g.kw;
        if (isTeacher()) {
            // 선생님: 전통 용어(십신)를 제목으로, 쉬운 말은 한 줄 요약으로
            $('dayName').textContent = `오늘은 ${g.name}(${g.hanja})의 날`;
            $('dayPlain').textContent = `한 줄 요약 · ${plainMap[t.godKey]}`;
        } else {
            // 학생: 쉬운 말을 큰 제목으로, 어려운 한자어는 작은 이름표로
            $('dayName').textContent = `오늘은 ${plainMap[t.godKey]}!`;
            $('dayPlain').textContent = `오늘의 기운 이름 · ${g.name}(${g.hanja})`;
        }
        $('todayText').textContent = gt.day[tone];

        const notes = [];
        if (t.rel) notes.push(`${t.rel.label} · ${t.rel[tone]}`);
        if (t.balance === 'boost') notes.push(`오늘의 ${Saju.EL_HANJA[t.todayEl]} 기운이 나에게 부족한 자연 기운을 든든히 채워 줍니다.`);
        if (t.balance === 'excess') notes.push(`이미 풍부한 ${Saju.EL_HANJA[t.todayEl]} 기운이 더해지니, 욕심을 조금만 덜어내면 균형이 잘 맞습니다.`);
        $('todayRelation').textContent = notes.join(' ');
        $('todayRelation').style.display = notes.length ? 'block' : 'none';

        setScore('love', t.scores.love);
        setScore('money', t.scores.money);
        setScore('work', t.scores.work);
        $('textLove').textContent = gt.love[tone];
        $('textMoney').textContent = gt.money[tone];
        $('textWork').textContent = gt.work[tone];
        $('mbtiBadge').textContent = u.mbti;

        const advMap = isTeacher() && FortuneData.mbti.teacherAdvice ? FortuneData.mbti.teacherAdvice : FortuneData.mbti.advice;
        $('mbtiAdvice').textContent = u.mbti ? advMap[u.mbti][tone] : '';
        document.body.classList.toggle('no-mbti', !u.mbti);
        $('missionText').textContent = gt.mission;

        // 언제든 긍정 리프레이밍(전화위복)을 볼 수 있도록 하되, 점수가 낮은 날에는 특히 강조합니다.
        $('reframeWrap').style.display = 'block';
        $('reframeText').textContent = gt.reframe;

        const q = todayQuote();
        $('quoteHanmun').textContent = q.hanmun;
        $('quoteSrc').textContent = q.src;
        $('quoteKor').textContent = q.kor;
        if (q.tip) {
            $('quoteTip').innerHTML = isTeacher()
                ? `<b>🏫 아침 조회 한마디 활용</b> · ${q.tip}`
                : `<b>🌱 생각 씨앗</b> · ${q.tip}`;
            $('quoteTip').style.display = 'block';
        } else {
            $('quoteTip').style.display = 'none';
        }

        const e = SajuData.elements[state.profile.weak];
        $('gaewunSub').textContent = `부족한 ${e.hanja}(${e.nature}) 기운 채우기`;
        const itemLabel = isTeacher() ? '행운의 소품' : '행운의 학용품·소품';
        const itemVal = isTeacher() ? e.item : (e.studentItem || e.item);
        $('gaewunGrid').innerHTML = `
            <div><b>행운의 색깔</b><span><i class="color-dot" style="background:${e.hex}"></i>${e.color}</span></div>
            <div><b>행운의 방향</b><span>${e.direction}</span></div>
            <div><b>행운의 숫자</b><span>${e.numbers}</span></div>
            <div><b>${itemLabel}</b><span>${itemVal}</span></div>
            <div style="grid-column: span 2;"><b>추천 간식·음식</b><span>${e.food}</span></div>`;
    }

    // 오늘이 생일이면(음력 생일은 올해 양력 날짜로 바꿔서) 축하 배너를 보여 줍니다.
    function renderSelfBirthday() {
        const u = state.user, now = new Date();
        let isToday = false;
        try {
            const d = ClassroomLogic.birthdayIn(now.getFullYear(), u);
            isToday = d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
        } catch (e) { /* 계산할 수 없으면 배너 없음 */ }
        $('selfBday').hidden = !isToday;
        if (isToday) $('selfBdayText').textContent = `🎉 오늘은 ${u.name}${isTeacher() ? ' 님' : ''}의 생일이에요! 축하해요!`;
    }

    async function openSelfBirthday() {
        const u = state.user, p = state.profile, s = p.saju.day.stem;
        $('bdayModal').hidden = false;
        await BirthdayCard.draw($('selfBdayCanvas'), {
            name: u.name, hanja: s.hanja, el: s.el, title: p.ilgan.title, strength: p.ilgan.strength,
            term: ClassroomLogic.birthTermName(u.birth),
            dateLabel: u.cal === 'lunar' ? `음력 ${+u.lunar.slice(4, 6)}월 ${+u.lunar.slice(6, 8)}일` : `${+u.birth.slice(4, 6)}월 ${+u.birth.slice(6, 8)}일`,
            message: `${u.name}의 ${p.ilgan.strength.split(' · ')[0]}이 세상을 더 반짝이게 해요. 새로운 한 해도 나답게 빛나길!`
        });
    }

    function todayGrade() {
        const avg = Fortune.average(state.today.scores);
        return ExtraData.grades.find(gr => avg >= gr.min);
    }

    function omikujiKey() {
        return `${Fortune.userKey(state.user)}-${Engine.ymd(new Date())}`;
    }

    function renderOmikuji() {
        const drawn = (store.get(STORE_OMIKUJI) || {})[omikujiKey()];
        $('omiStage').style.display = drawn ? 'none' : 'block';
        $('omiResult').style.display = drawn ? '' : 'none';
        $('omikuji').classList.toggle('drawn', !!drawn);
        if (!drawn) return;
        const gr = todayGrade(), t = state.today, e = SajuData.elements[state.profile.weak];
        const plainMap = isTeacher() && ExtraData.teacherPlain ? ExtraData.teacherPlain : ExtraData.plain;
        $('omiHanja').innerHTML = gr.hanja.split('').join('<br>');
        $('omiGrade').innerHTML = `${gr.name}(${gr.hanja})<small>${gr.desc}</small>`;
        // 오늘의 한 줄은 바로 아래 요약 카드 제목에 있으므로 여기서는 되풀이하지 않습니다.
        $('omiPlain').textContent = gr.name === '신중' ? '아래 요약 카드의 전화위복 풀이도 꼭 읽어 보세요!' : '';
        $('omiPlain').hidden = gr.name !== '신중';
        $('omiChips').innerHTML = [
            `<i class="color-dot" style="background:${e.hex}"></i>행운의 색 ${e.color.split(' · ')[0]}`,
            `행운의 숫자 ${e.numbers.split(', ')[0]}`,
            `행운의 방향 ${e.direction}`
        ].map(x => `<span>${x}</span>`).join('');
    }

    function drawOmikuji() {
        const cup = $('omiCup');
        if (cup.classList.contains('shake')) return;
        cup.classList.add('shake');
        if (navigator.vibrate) navigator.vibrate([30, 60, 30]);
        setTimeout(() => {
            cup.classList.remove('shake');
            const all = store.get(STORE_OMIKUJI) || {};
            const today = Engine.ymd(new Date());
            Object.keys(all).forEach(k => { if (!k.endsWith(today)) delete all[k]; });
            all[omikujiKey()] = true;
            store.set(STORE_OMIKUJI, all);
            renderOmikuji();
            renderKeepsake();
            i18nRefresh();
        }, 900);
    }

    function openSheet(term) {
        const g = ExtraData.glossary[term];
        if (!g) return;
        $('sheetTitle').textContent = g.title;
        $('sheetText').textContent = g.text;
        $('sheet').classList.add('show');
        $('sheetDim').classList.add('show');
    }

    function closeSheet() {
        $('sheet').classList.remove('show');
        $('sheetDim').classList.remove('show');
    }

    function todayQuote() {
        return Engine.pick(ExtraData.quotes, Engine.prng('quote-' + Engine.ymd(new Date())));
    }

    // ---------- 우정 케미 / 궁합 ----------
    function runCompat(partner) {
        state.compat = Compat.compute(state.user, partner);
        renderCompat();
        $('compatResult').style.display = 'block';
    }

    function renderCompat() {
        const c = state.compat;
        if (!c) return;
        const person = x => {
            const st = x.profile.saju.day.stem;
            return `<div class="p"><div class="ilgan-hanja ${EL_CLASS(st.el)}">${isTeacher() ? st.hanja : CharArt.svg(st.i)}</div><div class="nm">${escapeHtml(x.name)} · ${x.mbti || 'MBTI ?'}</div></div>`;
        };
        $('ghPair').innerHTML = person(c.a) + `<div class="amp">${isTeacher() ? '緣' : '友'}</div>` + person(c.b);
        $('ghTotal').textContent = c.total + '점';
        $('ghGrade').textContent = isTeacher() && c.grade.teacherName ? c.grade.teacherName : c.grade.name;
        $('ghSummary').textContent = c.grade[state.tone];
        if (c.teamTip) {
            $('compatTeamTip').innerHTML = isTeacher()
                ? `<b>🏫 모둠 편성 · 역할 코칭 팁</b>${escapeHtml(c.teamTip.teacherGuide)}`
                : `<b>🤝 우리 둘의 모둠 협동 약속</b>${escapeHtml(c.teamTip.studentPromise)}`;
            $('compatTeamTip').style.display = 'block';
        }
        $('ghParts').innerHTML = c.parts.map(p => `
            <div class="gh-item">
                <div class="hd"><span>${p.title}</span><span style="color:var(--gold)">${p.score} / ${p.max}</span></div>
                <div class="tx">${escapeHtml(p.text)}</div>
            </div>`).join('');
    }

    function keepsakeData() {
        const u = state.user, t = state.today, sj = state.profile.saju;
        const gt = activeGodText(t.god);
        return {
            mode: state.mode,
            stemIdx: sj.day.stem.i,
            pillars: [['時', sj.hour], ['日', sj.day], ['月', sj.month], ['年', sj.year]].map(([label, p], i) => ({
                label, stem: p && p.stem, branch: p && p.branch, me: i === 1
            })),
            ilganLine: `${sj.day.stem.hanja}${Saju.EL_HANJA[sj.day.stem.el]} · ${state.profile.ilgan.title}`,
            dayTitle: `${isOmikujiDrawn() ? `${todayGrade().hanja} · ` : ''}오늘은 ${t.god.name}(${t.god.hanja})의 날`,
            name: u.name,
            mbti: u.mbti,
            dateLabel: dateLabel(new Date()),
            subtitle: u.mbti ? `${u.mbti} · ${mbtiNick(u.mbti)}` : state.profile.ilgan.strength,
            text: gt.day[state.tone],
            scores: t.scores,
            quote: todayQuote()
        };
    }

    function isOmikujiDrawn() {
        return !!(store.get(STORE_OMIKUJI) || {})[omikujiKey()];
    }

    function renderKeepsake() {
        Keepsake.render(keepsakeData());
    }

    function renderAll() {
        renderHeader();
        renderToday();
        renderSelfBirthday();
        renderOmikuji();
        SajuView.render();
        renderCompat();
        renderKeepsake();
        i18nRefresh();
    }

    // ---------- 탭 ----------
    function switchTab(tab) {
        state.tab = tab;
        Nav.tab(tab);
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('on', p.dataset.panel === tab));
        document.querySelectorAll('#tabbar button').forEach(b => {
            b.classList.toggle('on', b.dataset.tab === tab);
            if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (tab === 'saju') SajuView.centerFlow();
    }

    // ---------- 화면 전환 ----------
    function showResult() {
        state.today = computeToday(state.user, new Date());
        $('inputView').style.display = 'none';
        $('resultView').style.display = 'block';
        $('stickyStart').hidden = true;
        document.body.classList.add('result-mode');
        $('tabbar').style.display = 'flex';
        Tarot.setUser(Fortune.userKey(state.user), Engine.ymd(new Date()));
        if (typeof Dex !== 'undefined') Dex.setMine(state.profile.saju.day.stem.i);
        if (!Kiosk.isOn() && state.user.mbti) Journal.adopt(Fortune.userKey({ ...state.user, mbti: '' }), Fortune.userKey(state.user));
        if (!Kiosk.isOn()) Journal.recordVisit(Fortune.userKey(state.user), state.today.god.name, state.today.god.hanja, Fortune.average(state.today.scores), state.remember);
        state.compat = null;
        $('compatResult').style.display = 'none';
        $('reframeText').style.display = 'none';
        $('btnReframe').style.display = '';
        Fold.reset();
        renderAll();
        Nav.showResult();
        switchTab('today');
        Onboard.maybeShow();
    }

    function showInput() {
        Nav.toInput();
        $('resultView').style.display = 'none';
        $('tabbar').style.display = 'none';
        $('inputView').style.display = 'block';
        document.body.classList.remove('result-mode');
        setPersonOpen(true);
        showForm();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function clearPerson() {
        state.user = null;
        state.profile = null;
        state.today = null;
        state.compat = null;
        $('compatResult').style.display = 'none';
        closeSheet();
    }

    // ---------- 공유 ----------
    function shareSummary() {
        const u = state.user, s = state.today.scores;
        const g = state.today.god, me = state.profile.saju.day.stem, gr = todayGrade();
        if (isTeacher()) {
            return `🧭 ${u.name}${u.mbti ? `(${u.mbti})` : ''} 님의 별빛 나침반 · 점괘 ${gr.hanja}(${gr.name})\n${me.hanja}${Saju.EL_HANJA[me.el]} · ${state.profile.ilgan.title}\n오늘은 ${g.name}(${g.hanja})의 날\n\n소통운 ${s.love}점 · 활력운 ${s.money}점 · 수업운 ${s.work}점\n\n별빛 나침반에서 나의 기질과 오늘의 방향을 확인해 보세요.`;
        }
        return `🌟 ${u.name}${u.mbti ? `(${u.mbti})` : ''}의 별빛 나침반 · ${gr.hanja}(${gr.name})\n${me.hanja}${Saju.EL_HANJA[me.el]} · ${state.profile.ilgan.title}\n오늘은 ${g.name}(${g.hanja})의 날\n\n우정운 ${s.love}점 · 탐구운 ${s.money}점 · 배움운 ${s.work}점\n\n나의 자연물 캐릭터와 우정 케미도 확인해 보세요!`;
    }

    async function onShare() {
        const text = shareSummary();
        try {
            if (await Keepsake.share('별빛도감.png', text + '\n' + appUrl())) return;
            if (navigator.share) {
                await navigator.share({ title: '별빛 나침반', text, url: appUrl() });
                return;
            }
        } catch (e) {
            if (e.name === 'AbortError') return;
        }
        copyText(text + '\n' + appUrl(), '결과가 복사되었습니다. 원하는 곳에 붙여 넣어 주세요.');
    }

    // ---------- 초기화 ----------
    function bind() {
        document.querySelectorAll('#modeSwitch button').forEach(b => b.addEventListener('click', () => {
            const m = b.dataset.mode;
            if (m === state.mode) return;
            // 학생이 결과를 보다가 실수로 눌러 선생님용으로 바뀌지 않도록 한 번 확인합니다
            if (m === 'teacher' && state.user && $('resultView').style.display === 'block'
                && !window.confirm(TEACHER_ASK[I18n.lang()] || TEACHER_ASK.ko)) return;
            store.set(STORE_MODE, m);
            setMode(m);
            toast(m === 'teacher' ? '🏫 선생님용 테마로 전환했습니다.' : '🌱 학생용 테마로 전환했습니다.');
        }));

        $('btnReportCurrent').addEventListener('click', () => Classroom.printCurrent(state.user));
        $('btnSelfBday').addEventListener('click', openSelfBirthday);
        $('btnSelfBdaySave').addEventListener('click', () => BirthdayCard.download($('selfBdayCanvas'), `생일카드_${state.user.name}.png`));
        $('btnSelfBdayClose').addEventListener('click', () => { $('bdayModal').hidden = true; });
        $('bdayModal').addEventListener('click', e => { if (e.target === $('bdayModal')) $('bdayModal').hidden = true; });
        const copyQuote = () => {
            const q = todayQuote();
            const head = isTeacher() ? '[🏫 오늘의 학급·조회 명언]' : '[🌟 오늘의 별빛 명언]';
            const tipLabel = isTeacher() ? '💡 아침 조회·알림장 한마디' : '🌱 생각 씨앗';
            const msg = `${head}\n${q.hanmun} (${q.src})\n"${q.kor}"${q.tip ? `\n${tipLabel}: ${q.tip}` : ''}`;
            copyText(msg, '📋 오늘의 명언과 생각 씨앗이 복사되었습니다. 알림장·배움공책에 붙여 넣어 보세요.');
        };
        $('quoteBody').addEventListener('click', copyQuote);
        document.addEventListener('click', e => { if (e.target.closest('[data-copy-quote]')) copyQuote(); });
        $('missionBox').addEventListener('click', () => {
            const mission = $('missionText').textContent.trim();
            if (!mission) return;
            const memoEl = $('memoText');
            const prefix = `[오늘의 다짐] ${mission}`;
            if (!memoEl.value.includes(mission)) {
                memoEl.value = memoEl.value.trim() ? `${prefix}\n${memoEl.value.trim()}` : `${prefix} — `;
            }
            switchTab('journal');
            setTimeout(() => { memoEl.focus(); memoEl.setSelectionRange(memoEl.value.length, memoEl.value.length); }, 250);
            toast('📝 오늘의 실천 다짐을 일기장에 담았어요! 내 생각을 덧붙여 저장해 보세요.');
        });
        $('fortuneForm').addEventListener('submit', e => {
            e.preventDefault();
            const r = Form.read();
            $('formError').textContent = r.error || '';
            if (r.error) return;
            state.user = r.user;
            state.remember = $('rememberMe').checked && !Kiosk.isOn();
            store.setKeepPerson(state.remember);
            if (state.remember) store.set(STORE_USER, r.user);
            else if (!Kiosk.isOn()) store.remove(STORE_USER);
            showResult();
        });

        $('btnQuick').addEventListener('click', () => {
            state.user = store.get(STORE_USER);
            state.remember = true;
            store.setKeepPerson(true);
            if (state.user) showResult(); else showForm();
        });
        $('btnEditInfo').addEventListener('click', () => { setPersonOpen(true); showForm(); });
        $('btnPerson').addEventListener('click', () => setPersonOpen(!document.body.classList.contains('person-open')));

        $('omiCup').addEventListener('click', drawOmikuji);
        document.addEventListener('click', e => {
            const q = e.target.closest('.qm');
            if (q) openSheet(q.dataset.term);
        });
        $('sheetDim').addEventListener('click', closeSheet);
        $('sheetClose').addEventListener('click', closeSheet);
        document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

        document.querySelectorAll('#tabbar button').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));

        document.querySelectorAll('#toneToggle button').forEach(b => b.addEventListener('click', () => {
            state.tone = b.dataset.tone;
            store.set(STORE_TONE, state.tone);
            renderAll();
        }));

        $('btnClearSeals').addEventListener('click', () => Keepsake.clearStamps());
        $('btnSaveCard').addEventListener('click', () => Keepsake.download(`별빛도감_${Engine.ymd(new Date())}.png`));
        $('btnShare').addEventListener('click', onShare);
        $('btnReset').addEventListener('click', showInput);
        $('btnReframe').addEventListener('click', () => {
            $('reframeText').style.display = 'block';
            $('btnReframe').style.display = 'none';
        });

        $('compatForm').addEventListener('submit', e => {
            e.preventDefault();
            const r = Form.readPartner();
            $('compatError').textContent = r.error || '';
            if (r.error) return;
            runCompat(r.partner);
            $('compatResult').scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        $('btnInvite').addEventListener('click', () => {
            shareOrCopy(
                '별빛 나침반 앱 초대',
                '별빛 나침반에서 기질 도감과 마음 카드를 만나 보세요. 이 초대에는 개인정보가 포함되지 않습니다.',
                Compat.inviteUrl(appUrl())
            );
        });
        $('btnShareCompat').addEventListener('click', () => {
            const c = state.compat;
            const gName = isTeacher() && c.grade.teacherName ? c.grade.teacherName : c.grade.name;
            const aSt = c.a.profile.saju.day.stem, bSt = c.b.profile.saju.day.stem;
            const aChar = `${aSt.hanja}${Saju.EL_HANJA[aSt.el]}(${c.a.profile.ilgan.title})`;
            const bChar = `${bSt.hanja}${Saju.EL_HANJA[bSt.el]}(${c.b.profile.ilgan.title})`;
            const roleTip = c.teamTip
                ? (isTeacher() ? `🏫 모둠 코칭 팁: ${c.teamTip.teacherGuide}` : `🤝 모둠 협동 약속: ${c.teamTip.studentPromise}`)
                : '';
            const header = isTeacher() ? '[🧭 별빛 나침반 · 관계·모둠 시너지 리포트]' : '[🌟 별빛 나침반 · 짝꿍·모둠 우정 인증서]';
            const msg = [
                header,
                `• ${c.a.name}: ${aChar}${c.a.mbti ? ' · ' + c.a.mbti : ''}`,
                `• ${c.b.name}: ${bChar}${c.b.mbti ? ' · ' + c.b.mbti : ''}`,
                `• 시너지 지수: ${c.total}점 (${gName})`,
                roleTip,
                '',
                '우리 반 기질 도감과 모둠 케미도 별빛 나침반에서 확인해 보세요!'
            ].filter(Boolean).join('\n');
            shareOrCopy(
                '별빛 나침반 우정 케미',
                msg,
                appUrl()
            );
        });
    }

    function init() {
        Keepsake.init($('keepsakeCanvas'));
        Tarot.init();
        Journal.init(ok => toast(ok ? '오늘의 일기를 저장했습니다.' : '이 환경에서는 기록을 저장할 수 없습니다.'));
        $('pMbti').innerHTML = '<option value="">MBTI 모름</option>' + MBTI_TYPES.map(t => `<option>${t}</option>`).join('');
        Form.fillPlaces();

        const savedMode = store.get(STORE_MODE);
        setMode(savedMode === 'teacher' ? 'teacher' : 'student');

        if (window.destinyLegacyInvite) {
            $('inviteBanner').textContent = '개인정보 보호를 위해 이전 초대 링크의 정보는 불러오지 않습니다. 두 사람의 케미는 서로 동의한 정보를 직접 입력해 확인해 주세요.';
            $('inviteBanner').style.display = 'block';
        }
        Kiosk.init();
        const saved = Kiosk.isOn() ? null : store.get(STORE_USER);
        if (saved && saved.name && saved.birth && saved.gender) {
            Form.fill(saved);
            $('rememberMe').checked = true; // 이미 기억하기로 쓰던 사람은 그대로 이어집니다
            showWelcome(saved);
        }
        state.tone = store.get(STORE_TONE) === 'direct' ? 'direct' : 'gentle';
        bind();
        Form.bind();
        SajuView.bind();
    }

    document.addEventListener('DOMContentLoaded', init);

    return {
        state, store, toast, copyText, appUrl, switchTab, setMode, isOmikujiDrawn, showForm, showInput, clearPerson,
        isKiosk: Kiosk.isOn, enableKiosk: Kiosk.enable, nextPerson: Kiosk.nextPerson,
        normalizeBirth: Birth.normalize, parseBirth: Birth.parse, resolveBirth: Birth.resolve, formatBirth: Birth.format,
        escapeHtml, isTeacher, mbtiNick
    };
})();
