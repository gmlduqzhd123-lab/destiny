// 👆 누르기 쉬운 크기와 읽기 쉬운 글자: 저학년 손가락·교실 태블릿·전자칠판 기준
// - 누르는 것(버튼·링크·입력 칸)은 가로·세로 44px 이상
// - 보이는 글자는 12px 이상
const { test, expect } = require('@playwright/test');
const { open, submitUser, unfold, unfoldAll } = require('./helpers.cjs');

const MIN_TAP = 44;
const MIN_FONT = 12;

async function check(page, label) {
    await page.evaluate(() => Promise.all(document.getAnimations()
        .filter(a => a.effect && Number.isFinite(a.effect.getComputedTiming().endTime)).map(a => a.finished.catch(() => {}))));
    const r = await page.evaluate(([minTap, minFont]) => {
        const shown = el => {
            if (el.closest('[hidden], .sr-only')) return false;
            const s = getComputedStyle(el);
            const b = el.getBoundingClientRect();
            return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && parseFloat(s.opacity) > 0.05;
        };
        const name = el => (el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : '')) +
            ` "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 12)}"`;
        const taps = [...document.querySelectorAll('button, a[href], input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea, [role=button], summary')]
            .filter(shown)
            .map(el => ({ el, b: el.getBoundingClientRect() }))
            .filter(({ b }) => b.width < minTap - 0.5 || b.height < minTap - 0.5)
            .map(({ el, b }) => `${name(el)} ${Math.round(b.width)}×${Math.round(b.height)}`);
        const fonts = new Set();
        document.querySelectorAll('body *').forEach(el => {
            if (!['SCRIPT', 'STYLE', 'svg'].includes(el.tagName) && !el.closest('svg') && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && shown(el)) {
                const fs = parseFloat(getComputedStyle(el).fontSize);
                if (fs < minFont - 0.05) fonts.add(`${name(el)} ${fs.toFixed(1)}px`);
            }
        });
        return { taps: [...new Set(taps)], fonts: [...fonts] };
    }, [MIN_TAP, MIN_FONT]);
    expect(r.taps, `${label}: ${MIN_TAP}px보다 작은 누르는 곳\n${r.taps.join('\n')}`).toEqual([]);
    expect(r.fonts, `${label}: ${MIN_FONT}px보다 작은 글자\n${r.fonts.join('\n')}`).toEqual([]);
}

test('학생용 첫 화면·더보기 메뉴·결과 다섯 탭', async ({ page }) => {
    await open(page);
    await check(page, '첫 화면');
    await page.click('#btnMore');
    await check(page, '더보기 메뉴');
    await page.click('#btnMore');
    await submitUser(page);
    await page.click('#omiCup');
    await expect(page.locator('#omiResult')).toBeVisible();
    await check(page, '오늘 탭');
    await unfoldAll(page);
    await check(page, '오늘 탭 (모두 펼침)');
    for (const tab of ['saju', 'compat', 'tarot', 'journal']) {
        await page.click(`[data-tab=${tab}]`);
        if (tab === 'compat') {
            await page.fill('#pName', '이친구');
            await page.fill('#pBirth', '2015.09.01');
            await page.selectOption('#pGender', 'M');
            await page.click('#btnCompatSubmit');
        }
        if (tab === 'tarot') {
            for (const i of [2, 9, 16]) await page.locator(`.deck-card[data-i="${i}"]`).dispatchEvent('click');
            await page.locator('.card-wrapper').first().waitFor();
            for (const w of await page.locator('.card-wrapper').all()) await w.click();
        }
        await check(page, `${tab} 탭`);
        await unfoldAll(page);
        await check(page, `${tab} 탭 (모두 펼침)`);
    }
});

test('선생님용 결과 화면과 우리 반 도구', async ({ page }) => {
    await open(page);
    await page.click('#modeSwitch [data-mode=teacher]');
    await check(page, '선생님 첫 화면');
    await submitUser(page, { name: '김선생', birth: '1988.07.01' });
    for (const tab of ['today', 'saju', 'compat', 'journal']) {
        await page.click(`[data-tab=${tab}]`);
        await unfoldAll(page);
        await check(page, `선생님 ${tab} 탭`);
    }
    await page.click('#btnReset');
    await page.click('#classEntry [data-open-class]');
    await page.click('#btnRosterSample');
    for (const tab of ['roster', 'groups', 'board', 'birthday', 'report']) {
        await page.click(`#classTabs [data-ctab=${tab}]`);
        await check(page, `우리 반 도구 ${tab}`);
    }
});

test('창(도감 QR·기록 옮기기·용어 풀이·24절기)과 공용 기기 막대', async ({ page }) => {
    await open(page);
    await submitUser(page);
    await page.locator('.qm').first().click();
    await expect(page.locator('#sheet')).toHaveClass(/show/);
    await check(page, '용어 풀이');
    await page.click('#sheetClose');
    await page.click('[data-tab=saju]');
    await page.click('#btnDexCode');
    await check(page, '친구 코드 입력');
    await page.click('#btnDexQr');
    await check(page, '도감 QR 창');
    await page.click('#dexQrClose');
    await page.click('#btnMore');
    await page.click('#moreBackup');
    await check(page, '기록 옮기기 창');
    await page.click('#backupClose');
    await page.click('[data-tab=saju]');
    await unfold(page, 'flow');
    await page.locator('[data-open-sim]:visible').first().click();
    await expect(page.locator('#simView')).toBeVisible();
    await check(page, '24절기 태양 여행');
    await page.click('#simClose');
    page.on('dialog', d => d.accept());
    await page.click('#btnMore');
    await page.click('#moreKiosk');
    await expect(page.locator('body')).toHaveClass(/kiosk/);
    await check(page, '공용 기기 모드');
});
