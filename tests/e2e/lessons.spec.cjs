// 📚 수업 자료실: 열기 → 자료 → 전자칠판 활동 → 활동지 인쇄, 뒤로 가기
const { test, expect } = require('@playwright/test');
const path = require('node:path');
const { open } = require('./helpers.cjs');

const IDS = ['barnum', 'daylight', 'friends', 'gapja', 'graph', 'quote', 'sundial'];
const act = (page, a, v) => page.click(`#lessonStage [data-act="${a}"]${v === undefined ? '' : `[data-v="${v}"]`}`);

async function library(page) {
    const errors = await open(page);
    await page.click('#modeSwitch [data-mode=teacher]');
    await page.evaluate(() => { window.__printed = []; window.print = () => window.__printed.push(document.getElementById('printArea').innerHTML); });
    await page.click('#dashLessons');
    await expect(page.locator('#lessonView')).toBeVisible();
    return errors;
}
async function lesson(page, id) {
    await page.click(`[data-lesson=${id}]`);
    await expect(page.locator('#lessonDetail')).toBeVisible();
}

test('일곱 자료가 모두 열리고, 활동지와 수업안이 인쇄된다', async ({ page }) => {
    const errors = await library(page);
    await expect(page.locator('.ls-item')).toHaveCount(7);
    let printed = 0;
    for (const id of IDS) {
        await lesson(page, id);
        for (const b of await page.locator('#lessonBody [data-act=print], #lessonBody [data-act=plan]').all()) {
            await b.click();
            await expect.poll(() => page.evaluate(() => window.__printed.length)).toBe(++printed);
        }
        await page.click('#lessonBack');
        await expect(page.locator('#lessonHome')).toBeVisible();
    }
    const bad = await page.evaluate(() => window.__printed.filter(h => /undefined|NaN|\[object/.test(h)).length);
    expect(bad).toBe(0);
    expect(errors).toEqual([]);
});

test('점괘 수업: 점수를 모으고 공개하고 문장을 나눈다', async ({ page }) => {
    await library(page);
    await lesson(page, 'barnum');
    for (const v of [4, 4, 5, 3]) await act(page, 'plus', v);
    await expect(page.locator('.ls-big')).toContainText('4명의 평균 4.0점');
    await act(page, 'minus', 3);
    await act(page, 'step', 1);
    await expect(page.locator('#lessonStage')).toContainText('똑같았어요');
    await act(page, 'step', 2);
    await act(page, 'sort', 1);
    await expect(page.locator('#lessonStage')).toContainText('확인할 수 있는 말');
});

test('60갑자 톱니: 60칸에서 다시 갑자, 연도 이름', async ({ page }) => {
    await library(page);
    await lesson(page, 'gapja');
    await act(page, 'next');
    await expect(page.locator('.ls-big')).toContainText('을축');
    await act(page, 'reset');
    await act(page, 'play');
    await expect(page.locator('.ls-big')).toContainText('60칸 만에', { timeout: 20000 });
    await page.fill('#lsYear', '1592');
    await expect(page.locator('#lsYearOut')).toContainText('임진년');
});

test('우리 반 그래프: 넣은 수로 백분율, 명렬표는 이름 없이', async ({ page }) => {
    await library(page);
    await lesson(page, 'graph');
    await page.fill('[data-num="0"]', '10');
    await page.fill('[data-num="1"]', '10');
    await page.fill('[data-num="2"]', '0');
    await page.fill('[data-num="3"]', '0');
    await act(page, 'show');
    await expect(page.locator('#lsChart')).toContainText('50%');
    await page.click('#lessonClose');
    await page.click('#dashClass');
    await page.click('#btnRosterSample');
    await page.click('#btnCloseClass');
    await page.click('#dashLessons');
    await lesson(page, 'graph');
    await act(page, 'src', 'season');
    await expect(page.locator('#lsChart')).toContainText('명');
    await expect(page.locator('#lessonStage')).not.toContainText('김하늘');
    expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('좋아하는 계절');
});

test('낮의 길이·해시계·명언·질문 뽑기', async ({ page }) => {
    await library(page);
    await lesson(page, 'daylight');
    await act(page, 'line');
    await expect(page.locator('.ls-terms [aria-expanded=true]')).toHaveCount(8);
    await page.click('#lessonBack');
    await lesson(page, 'sundial');
    await page.selectOption('#lsPlace', 'busan');
    await page.fill('#lsDate', '2027-02-11');
    await page.locator('#lsDate').blur();
    await act(page, 'show');
    await expect(page.locator('.ls-big')).toContainText('12시 38분');
    await page.click('#lessonBack');
    await lesson(page, 'quote');
    await page.selectOption('#lsQuote', '15');
    await act(page, 'show');
    await expect(page.locator('.ls-question')).toContainText('천 리 길도');
    await page.click('#lessonBack');
    await lesson(page, 'friends');
    await act(page, 'pick');
    await expect(page.locator('.ls-question')).toContainText('?');
});

test('뒤로 가기: 시뮬레이터 → 자료 → 목록 → 첫 화면 순서', async ({ page }) => {
    await library(page);
    await lesson(page, 'daylight');
    await page.click('#lessonStage [data-open-sim]');
    await expect(page.locator('#simView')).toBeVisible();
    const back = () => page.evaluate(() => history.back());
    await back();
    await expect(page.locator('#simView')).toBeHidden();
    await expect(page.locator('#lessonDetail')).toBeVisible();
    await back();
    await expect(page.locator('#lessonHome')).toBeVisible();
    await back();
    await expect(page.locator('#lessonView')).toBeHidden();
    await expect(page.locator('#inputView')).toBeVisible();
    // 닫기 버튼으로 한꺼번에 닫아도 기록이 남지 않는다
    await page.click('#dashLessons');
    await lesson(page, 'quote');
    await page.click('#lessonClose');
    await expect.poll(() => page.evaluate(() => `${history.state.sc}:${history.state.depth}:${(history.state.layers || []).length}`)).toBe('input:0:0');
});

for (const light of [false, true]) {
    test(`접근성·누르는 크기·글자 크기 (${light ? '밝은' : '어두운'} 화면)`, async ({ page }) => {
        test.setTimeout(60000);
        await page.addInitScript(l => localStorage.setItem('starcompass_view_v1', JSON.stringify({ light: l, big: false })), light);
        await library(page);
        await page.addScriptTag({ path: path.join(path.dirname(require.resolve('axe-core')), 'axe.min.js') });
        const check = async label => {
            await page.evaluate(() => Promise.all(document.getAnimations().filter(a => a.effect && Number.isFinite(a.effect.getComputedTiming().endTime)).map(a => a.finished.catch(() => {}))));
            const r = await page.evaluate(async () => {
                const v = (await window.axe.run('#lessonView')).violations.filter(x => ['serious', 'critical'].includes(x.impact)).map(x => `${x.id}: ${x.nodes.slice(0, 4).map(n => n.target.join(' ')).join(', ')}`);
                const vis = el => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
                document.querySelectorAll('#lessonView button, #lessonView select, #lessonView summary, #lessonView input:not([type=checkbox])').forEach(el => { const b = el.getBoundingClientRect(); if (vis(el) && (b.width < 43.5 || b.height < 43.5)) v.push(`작은 버튼 ${el.id || el.className} ${Math.round(b.width)}x${Math.round(b.height)}`); });
                document.querySelectorAll('#lessonView *:not(svg *)').forEach(el => { if (vis(el) && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 11.95) v.push(`작은 글자 ${el.tagName} ${el.className}`); });
                ['.lesson-card', '#lessonStage'].forEach(s => { const b = document.querySelector(s); if (b && b.scrollWidth > b.clientWidth + 1) v.push(`가로 넘침 ${s} ${b.scrollWidth} > ${b.clientWidth}`); });
                return v;
            });
            expect(r, label).toEqual([]);
        };
        await check('목록');
        for (const id of IDS) {
            await lesson(page, id);
            await check(id);
            if (id === 'barnum') { await act(page, 'step', 1); await check('barnum 공개'); await act(page, 'step', 2); await act(page, 'sort', 0); await check('barnum 나누기'); }
            if (id === 'daylight') { await act(page, 'all'); await check('daylight 열기'); }
            if (['graph', 'quote', 'sundial'].includes(id)) { await act(page, 'show'); await check(`${id} 열기`); }
            await page.click('#lessonBack');
        }
    });
}
