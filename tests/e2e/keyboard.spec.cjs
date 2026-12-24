// ⌨️ 키보드만으로도: 버튼 역할을 하는 칸(오늘의 실천·명언·코칭 문구·상징 카드)을 Enter·Space로 누를 수 있다
const { test, expect } = require('@playwright/test');
const { open, submitUser, unfold } = require('./helpers.cjs');

test('오늘의 실천·명언·상징 카드를 키보드로 누른다', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const errors = await open(page);
    await submitUser(page);
    await page.focus('#missionBox');
    await page.keyboard.press('Enter');
    await expect(page.locator('.tab-panel[data-panel=journal]')).toHaveClass(/on/);
    await expect(page.locator('#memoText')).toHaveValue(/오늘의 다짐/);

    await page.click('[data-tab=today]');
    await unfold(page, 'quote');
    await page.focus('#quoteBody');
    await page.keyboard.press(' ');
    await expect(page.locator('#toast')).toContainText('명언');

    await page.click('[data-tab=tarot]');
    const first = page.locator('.deck-card').first();
    await first.focus();
    await page.keyboard.press('Enter');
    await expect(first).toHaveClass(/picked/);
    for (const i of [9, 16]) { await page.locator(`.deck-card[data-i="${i}"]`).focus(); await page.keyboard.press('Enter'); }
    const card = page.locator('.card-wrapper').first();
    await card.waitFor();
    await card.focus();
    await page.keyboard.press('Enter');
    await expect(card).toHaveClass(/flipped/);
    expect(errors).toEqual([]);
});

test('선생님 코칭 문구를 키보드로 복사한다', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await open(page);
    await page.click('#modeSwitch [data-mode=teacher]');
    await submitUser(page, { name: '김선생', birth: '1988.07.01' });
    await page.click('[data-tab=saju]');
    await page.locator('#coachList .coach-item').first().focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#toast')).toContainText('코칭');
});
