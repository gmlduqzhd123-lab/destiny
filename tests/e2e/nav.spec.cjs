// ◀ 뒤로 가기: 휴대폰·브라우저 뒤로 가기를 눌러도 앱 안에서 한 단계씩 돌아간다
const { test, expect } = require('@playwright/test');
const { open, submitUser } = require('./helpers.cjs');

const back = page => page.evaluate(() => history.back());
const inResult = page => expect(page.locator('#resultView')).toBeVisible();
const inInput = page => expect(page.locator('#inputView')).toBeVisible();

test('창 닫기 → 오늘 탭 → 입력 화면 순서로 돌아간다', async ({ page }) => {
    const errors = await open(page);
    await submitUser(page);
    await page.click('[data-tab=saju]');
    await page.click('#btnDexQr');
    await expect(page.locator('#dexQrModal')).toBeVisible();

    await back(page); // 창 닫기
    await expect(page.locator('#dexQrModal')).toBeHidden();
    await expect(page.locator('.tab-panel[data-panel=saju]')).toHaveClass(/on/);

    await back(page); // 오늘 탭으로
    await expect(page.locator('.tab-panel[data-panel=today]')).toHaveClass(/on/);
    await inResult(page);

    await back(page); // 입력 화면으로
    await inInput(page);
    await expect(page.locator('#resultView')).toBeHidden();
    expect(errors).toEqual([]);
});

test('닫기 버튼으로 창을 닫으면 쌓인 칸이 남지 않는다', async ({ page }) => {
    await open(page);
    await submitUser(page);
    await page.locator('.qm').first().click();
    await expect(page.locator('#sheet')).toHaveClass(/show/);
    await page.click('#sheetClose');
    await expect(page.locator('#sheet')).not.toHaveClass(/show/);
    await page.waitForTimeout(400);
    await back(page); // 바로 입력 화면으로 (창 칸이 남아 있지 않음)
    await inInput(page);
});

test('다른 탭끼리 옮겨 다녀도 뒤로 가면 오늘 탭', async ({ page }) => {
    await open(page);
    await submitUser(page);
    for (const t of ['saju', 'compat', 'tarot', 'journal']) await page.click(`[data-tab=${t}]`);
    await back(page);
    await expect(page.locator('.tab-panel[data-panel=today]')).toHaveClass(/on/);
    await back(page);
    await inInput(page);
});

test('더보기 메뉴와 우리 반 도구도 뒤로 가기로 닫힌다', async ({ page }) => {
    await open(page);
    await page.click('#btnMore');
    await expect(page.locator('#moreMenu')).toBeVisible();
    await back(page);
    await expect(page.locator('#moreMenu')).toBeHidden();

    await page.click('#modeSwitch [data-mode=teacher]');
    await page.click('#classEntry [data-open-class]');
    await expect(page.locator('#classView')).toBeVisible();
    await back(page);
    await expect(page.locator('#classView')).toBeHidden();
    await inInput(page);
});

test('다른 사람 나침반 보기를 누르면 쌓인 칸을 모두 되돌려 첫 화면 기록으로 돌아간다', async ({ page }) => {
    await open(page);
    await submitUser(page);
    await page.click('[data-tab=saju]');
    await page.click('#btnReset');
    await inInput(page);
    // 결과·탭 칸이 남아 있지 않다 (다음 뒤로 가기는 첫 화면처럼 앱 밖으로)
    await expect.poll(() => page.evaluate(() => history.state && history.state.sc + ':' + history.state.depth)).toBe('input:0');
});
