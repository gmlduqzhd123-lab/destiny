// 👋 처음 온 친구 안내: 학생용 결과를 처음 볼 때 한 번만, 건너뛰거나 끝까지 보면 다시 안 나옴
const { test, expect } = require('@playwright/test');
const { open, submitUser, setLang } = require('./helpers.cjs');

test('처음 한 번 3장 안내, 끝까지 보면 다시 나오지 않는다', async ({ page }) => {
    const errors = await open(page, '/', { onboard: true });
    await submitUser(page);
    await expect(page.locator('#onboard')).toBeVisible();
    await expect(page.locator('#onboardTitle')).toContainText('별빛 통');
    await page.click('#onboardNext');
    await expect(page.locator('#onboardTitle')).toContainText('기질');
    await page.click('#onboardNext');
    await expect(page.locator('#onboardNext')).toHaveText('시작하기');
    await expect(page.locator('#onboardSkip')).toBeHidden();
    await page.click('#onboardNext');
    await expect(page.locator('#onboard')).toBeHidden();
    await page.click('#btnReset');
    await submitUser(page, { name: '두번째' });
    await expect(page.locator('#resultView')).toBeVisible();
    await expect(page.locator('#onboard')).toBeHidden();
    expect(errors).toEqual([]);
});

test('건너뛰기·뒤로 가기로 닫아도 다시 나오지 않고, 선생님용에서는 보이지 않는다', async ({ page }) => {
    await open(page, '/', { onboard: true });
    await page.click('#modeSwitch [data-mode=teacher]');
    await submitUser(page, { name: '김선생', birth: '1988.07.01' });
    await expect(page.locator('#onboard')).toBeHidden();
    await page.click('#modeSwitch [data-mode=student]');
    await page.click('#btnReset');
    await submitUser(page);
    await expect(page.locator('#onboard')).toBeVisible();
    await page.evaluate(() => history.back());
    await expect(page.locator('#onboard')).toBeHidden();
    await expect(page.locator('#resultView')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('starcompass_onboard_v1'))).toBe('1');
});

test('다른 언어 화면에서는 그 언어로 안내한다', async ({ page }) => {
    await open(page, '/', { onboard: true });
    await setLang(page, 'vi');
    await submitUser(page);
    await expect(page.locator('#onboardTitle')).toContainText('hộp sao');
    await page.click('#onboardSkip');
    await expect(page.locator('#onboard')).toBeHidden();
});
