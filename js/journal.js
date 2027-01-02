/**
 * [Journal] 마음 일기 / 교단 일지 — 방문한 날의 기운을 기기에 쌓아 달력·연속 방문 도장·한 줄 기록으로 보여 줍니다.
 * 저장 구조: { [사용자 키]: { YYYYMMDD: { god, hanja, avg, rating, memo } } }
 */
const Journal = (() => {
    const KEY = 'myeongun_journal_v1';
    const $ = id => document.getElementById(id);
    const RATINGS = {
        student: { good: '☀️ 신났어요', soso: '⛅ 평온했어요', bad: '🌧️ 토닥토닥' },
        teacher: { good: '좋았어요', soso: '무난했어요', bad: '고생했어요' }
    };
    const view = { userKey: '', mode: 'student', year: 0, month: 0, selected: null };

    function loadAll() {
        try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
    }

    function saveAll(all) {
        try { localStorage.setItem(KEY, JSON.stringify(all)); return true; } catch (e) { return false; }
    }

    // '기억하기'를 끈 사람의 오늘 방문 — 저장 칸 이름에 이름·생일이 들어가므로 기기에 쓰지 않고 화면에만 보여 줍니다.
    let unsaved = null;

    function entries(userKey) {
        const saved = loadAll()[userKey] || {};
        return unsaved && unsaved.userKey === userKey ? { ...saved, [unsaved.ymd]: unsaved.rec } : saved;
    }

    function update(userKey, ymd, patch) {
        const all = loadAll();
        all[userKey] = all[userKey] || {};
        all[userKey][ymd] = { ...(all[userKey][ymd] || {}), ...patch };
        return saveAll(all);
    }

    function toYmd(d) { return Engine.ymd(d); }

    function stats(userKey, today) {
        const e = entries(userKey);
        let streak = 0;
        const d = new Date(today);
        while (e[toYmd(d)]) {
            streak++;
            d.setDate(d.getDate() - 1);
        }
        const list = Object.values(e);
        return { streak, total: list.length, good: list.filter(x => x.rating === 'good').length };
    }

    function streakBadge(streak) {
        if (streak >= 30) return '👑 나침반 마스터';
        if (streak >= 14) return '🌕 은하수 항해사';
        if (streak >= 7) return '⭐ 별빛 관측자';
        if (streak >= 3) return '🌱 새싹 탐험가';
        return '✨ 첫 별빛';
    }

    function renderStats() {
        const s = stats(view.userKey, new Date());
        $('jStreak').textContent = s.streak + '일';
        const lbl = $('jStreakLabel');
        if (lbl) lbl.textContent = `연속 · ${streakBadge(s.streak)}`;
        $('jTotal').textContent = s.total + '일';
        $('jGood').textContent = s.good + '일';
    }

    function renderCalendar() {
        const e = entries(view.userKey);
        const first = new Date(view.year, view.month, 1);
        const days = new Date(view.year, view.month + 1, 0).getDate();
        const todayYmd = toYmd(new Date());
        $('calYm').textContent = `${view.year}년 ${view.month + 1}월`;
        let html = '일월화수목금토'.split('').map(d => `<div class="dow">${d}</div>`).join('');
        for (let i = 0; i < first.getDay(); i++) html += '<div class="d blank"></div>';
        for (let day = 1; day <= days; day++) {
            const ymd = toYmd(new Date(view.year, view.month, day));
            const rec = e[ymd];
            const cls = ['d', rec ? 'has' : '', ymd === todayYmd ? 'today' : '', ymd === view.selected ? 'sel' : ''].join(' ');
            html += `<div class="${cls}" data-ymd="${ymd}"><span class="dn">${day}</span>${rec ? `<span class="stamp">${rec.hanja[0]}</span>` : ''}</div>`;
        }
        $('calGrid').innerHTML = html;
        $('calGrid').querySelectorAll('.d.has').forEach(el => el.addEventListener('click', () => {
            view.selected = el.dataset.ymd;
            renderCalendar();
            renderDetail();
        }));
    }

    function renderDetail() {
        const rec = view.selected && entries(view.userKey)[view.selected];
        if (!rec) {
            $('logDetail').style.display = 'none';
            return;
        }
        const y = view.selected;
        const map = RATINGS[view.mode] || RATINGS.student;
        const memo = rec.memo ? rec.memo.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])) : '';
        $('logDetail').innerHTML = `<b>${y.slice(0, 4)}.${y.slice(4, 6)}.${y.slice(6)}</b> · ${rec.god}(${rec.hanja})의 날 · 평균 ${rec.avg}점`
            + (rec.rating ? `<br>마음 날씨 · <b style="color:var(--gold)">${map[rec.rating]}</b>` : '')
            + (memo ? `<br>“${memo}”` : '');
        $('logDetail').style.display = 'block';
    }

    function renderToday() {
        const rec = entries(view.userKey)[toYmd(new Date())] || {};
        $('memoText').value = rec.memo || '';
        const map = RATINGS[view.mode] || RATINGS.student;
        document.querySelectorAll('#ratingBtns button').forEach(b => {
            b.textContent = map[b.dataset.rating];
            b.classList.toggle('on', b.dataset.rating === rec.rating);
        });
    }

    /** '기억하기'를 끄고 들어온 사람의 기록은 아직 저장되지 않았다는 것을 사실대로 알려 줍니다. */
    function renderNote() {
        const waiting = unsaved && unsaved.userKey === view.userKey;
        $('journalNote').textContent = waiting
            ? '✏️ 오늘 기록은 아직 저장되지 않았어요. 일기를 저장하면 이름·생일과 함께 이 기기에만 남아요.'
            : '🔒 기록은 이 기기에만 저장돼요.';
    }

    /** MBTI 없이 쓰던 사람이 MBTI를 넣으면, 쌓아 둔 일기를 새 칸으로 이어 줍니다. */
    function adopt(fromKey, toKey) {
        const all = loadAll();
        if (fromKey === toKey || !all[fromKey]) return;
        all[toKey] = { ...all[fromKey], ...(all[toKey] || {}) };
        delete all[fromKey];
        saveAll(all);
    }

    function render() {
        renderNote();
        renderStats();
        renderCalendar();
        renderDetail();
        renderToday();
    }

    /** keep: '기억하기'를 켰는지. 꺼져 있어도 이미 일기를 쌓아 온 사람은 그대로 이어서 기록합니다. */
    function recordVisit(userKey, godName, godHanja, avg, keep = true) {
        view.userKey = userKey;
        const now = new Date();
        view.year = now.getFullYear();
        view.month = now.getMonth();
        view.selected = toYmd(now);
        const rec = { god: godName, hanja: godHanja, avg };
        if (keep || loadAll()[userKey]) {
            unsaved = null;
            update(userKey, toYmd(now), rec);
        } else {
            unsaved = { userKey, ymd: toYmd(now), rec };
        }
        render();
    }

    function setMode(mode) {
        view.mode = mode;
        renderToday();
        if (view.userKey) renderDetail();
    }

    function init(onSaved) {
        $('calPrev').addEventListener('click', () => {
            view.month--;
            if (view.month < 0) { view.month = 11; view.year--; }
            renderCalendar();
        });
        $('calNext').addEventListener('click', () => {
            view.month++;
            if (view.month > 11) { view.month = 0; view.year++; }
            renderCalendar();
        });
        document.querySelectorAll('#ratingBtns button').forEach(b => b.addEventListener('click', () => {
            document.querySelectorAll('#ratingBtns button').forEach(x => x.classList.toggle('on', x === b));
        }));
        $('btnMemoSave').addEventListener('click', () => {
            const on = document.querySelector('#ratingBtns button.on');
            const ok = update(view.userKey, toYmd(new Date()), { ...(unsaved && unsaved.userKey === view.userKey ? unsaved.rec : {}), memo: $('memoText').value.trim().slice(0, 200), rating: on ? on.dataset.rating : null });
            if (ok) unsaved = null;
            view.selected = toYmd(new Date());
            render();
            onSaved(ok);
        });
    }

    function peopleCount() {
        return Object.keys(loadAll()).length;
    }

    function clearAll() {
        try { localStorage.removeItem(KEY); } catch (e) { /* 무시 */ }
    }

    return { init, recordVisit, adopt, setMode, stats, peopleCount, clearAll };
})();
