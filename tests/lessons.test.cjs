// 📚 수업 자료실: 간지·백분율·남중 시각 계산과 수업안 데이터 점검
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load, CORE } = require('./helpers/load.cjs');

const c = load([...CORE, 'js/solarsim.js', 'js/data/lesson-data.js', 'js/lesson-logic.js', 'js/lesson-sheets.js']);
const L = c.get('LessonLogic'), D = c.get('LessonData'), S = c.get('LessonSheets'), Saju = c.get('Saju');
const arr = x => JSON.parse(JSON.stringify(x));

test('역사 사건 이름과 그해의 간지가 맞는다', () => {
    const want = { 1592: '임진', 1636: '병자', 1894: '갑오', 1905: '을사', 1919: '기미' };
    D.events.forEach(([y, name]) => { assert.equal(L.yearGanji(y).kor, want[y]); assert.ok(name.startsWith(want[y])); });
    assert.equal(L.yearGanji(1984).kor, '갑자');
    assert.equal(L.yearGanji(1984 + 60).kor, '갑자');
    assert.equal(L.yearGanji(4).kor, '갑자');
});

test('두 톱니는 60칸 전에는 함께 처음 자리로 오지 않는다', () => {
    for (let n = 1; n < 60; n++) assert.ok(n % Saju.STEMS.length || n % Saju.BRANCHES.length, String(n));
    assert.equal(60 % Saju.STEMS.length + 60 % Saju.BRANCHES.length, 0);
});

test('백분율의 합은 언제나 100, 평균 계산', () => {
    assert.deepEqual(arr(L.percents([1, 1, 1])), [34, 33, 33]);
    for (const v of [[7, 6, 8, 3], [1, 2, 3, 5, 12], [9], [5, 0, 5]]) assert.equal(arr(L.percents(v)).reduce((a, b) => a + b, 0), 100);
    assert.deepEqual(arr(L.percents([0, 0])), [0, 0]);
    assert.equal(L.tallyMean([0, 0, 0, 0, 1, 3]).mean, 4.75);
    assert.equal(L.tallyMean([0, 0, 0, 0, 0, 0]).mean, 0);
});

test('적은 수의 항목은 기타로 묶고 전체 수는 그대로', () => {
    const g = arr(L.groupSmall([{ label: 'a', n: 10 }, { label: 'b', n: 2 }, { label: 'c', n: 1 }, { label: 'd', n: 0 }]));
    assert.deepEqual(g, [{ label: 'a', n: 10 }, { label: '기타', n: 3 }]);
});

test('남중 시각: 2월은 늦고 11월은 이르며, 동쪽일수록 빠르다', () => {
    const feb = L.solarNoon('seoul', 2027, 2, 11), nov = L.solarNoon('seoul', 2027, 11, 3);
    assert.ok(Math.abs(feb.minutes - (12 * 60 + 46)) < 1.5, String(feb.minutes)); // 경도 32분 + 균시차 14분
    assert.ok(Math.abs(nov.minutes - (12 * 60 + 15.6)) < 1.5, String(nov.minutes));
    assert.ok(L.solarNoon('busan', 2027, 3, 2).minutes < L.solarNoon('seoul', 2027, 3, 2).minutes);
    const jun = L.solarNoon('seoul', 2027, 6, 21), dec = L.solarNoon('seoul', 2027, 12, 22);
    assert.ok(Math.abs(jun.alt - 75.87) < 0.1 && Math.abs(dec.alt - 28.99) < 0.1, `${jun.alt} ${dec.alt}`);
    // 남중이 하루 중 가장 높다
    for (const d of [-30, 30]) assert.ok(L.sunAt('seoul', 2027, 6, 21, jun.minutes + d) < jun.alt);
});

test('모든 남한 지역에 위도가 있다', () => {
    Saju.PLACES.filter(g => g.group !== '북한').forEach(g => g.list.forEach(([id]) => assert.ok(L.LAT[id] > 33 && L.LAT[id] < 39, id)));
    assert.equal(L.shadow(50, 45).toFixed(1), '50.0');
    assert.equal(L.shadow(50, 1), null);
});

test('수업안: 시간 합계 40분, 빠진 칸 없음, 빙고 24칸 이상', () => {
    assert.equal(D.list.length, 7);
    D.list.forEach(l => {
        assert.equal(l.flow.reduce((a, f) => a + f[1], 0), 40, l.id);
        for (const k of ['title', 'subject', 'grade', 'time', 'goal', 'prep']) assert.ok(l[k], `${l.id}.${k}`);
        assert.ok(l.ask.length >= 2 && l.care.length >= 2, l.id);
        assert.ok(S.plan(l).includes(l.goal));
    });
    assert.equal(new Set(D.bingo).size, 24);
});

test('풀이 카드 10장은 번호만 다르고 글이 같다 · 빙고는 판마다 다르다', () => {
    const cards = S.barnumCards().split('<div class="ls-slip">').slice(1).map(x => x.match(/<ul>.*<\/ul>/)[0]);
    assert.equal(cards.length, 10);
    assert.equal(new Set(cards).size, 1);
    assert.notEqual(S.bingo('1'), S.bingo('2'));
    assert.equal((S.bingo('1').match(/<i><\/i>/g) || []).length, 16);
});

test('활동지는 선생님이 넣은 글자를 그대로 실행하지 않는다', () => {
    const html = S.graph('<img src=x>', [{ label: '<b>봄</b>', n: 3 }]);
    assert.ok(!html.includes('<img') && !html.includes('<b>봄'));
});
