// ③ 입력 흐름: 단계 점이 채워지고, 네 칸을 다 채우면 아래에 시작 버튼이 따라다닌다
const { test, expect } = require('@playwright/test');
const { open, submitUser } = require('./helpers.cjs');

test('입력 단계 점과 따라다니는 시작 버튼', async ({ page }) => {
    const errors = await open(page);
    const done = page.locator('#formSteps li.done');
    await expect(done).toHaveCount(0);
    await expect(page.locator('#formSteps li.now')).toHaveAttribute('data-step', 'name');
    await page.fill('#userName', '김별빛');
    await expect(done).toHaveCount(1);
    await page.fill('#birthDate', '2015.02.30'); // 없는 날짜는 완료가 아님
    await expect(done).toHaveCount(1);
    await page.fill('#birthDate', '2015.05.05');
    await expect(done).toHaveCount(2);
    await page.click('.seg[data-for=gender] [data-v=F]');
    await expect(done).toHaveCount(3);
    await expect(page.locator('#stickyStart')).toBeHidden(); // 아직 MBTI 전
    for (const L of 'ENFP') await page.click(`#mbtiPick [data-v=${L}]`);
    await expect(done).toHaveCount(4);
    await page.evaluate(() => scrollTo(0, 0));
    await expect(page.locator('#stickyStart')).toBeVisible(); // 시작 버튼이 화면 밖이면 아래에 나타남
    await page.click('#btnStickyStart');
    await expect(page.locator('#resultView')).toBeVisible();
    await expect(page.locator('#stickyStart')).toBeHidden();
    expect(errors).toEqual([]);
});

test('시작 버튼이 화면에 보이면 따라다니는 버튼은 숨는다', async ({ page }) => {
    await open(page);
    await page.fill('#userName', '김별빛');
    await page.fill('#birthDate', '2015.05.05');
    await page.click('.seg[data-for=gender] [data-v=M]');
    for (const L of 'ISTJ') await page.click(`#mbtiPick [data-v=${L}]`);
    await page.locator('#btnSubmit').scrollIntoViewIfNeeded();
    await expect(page.locator('#stickyStart')).toBeHidden();
});

test('선생님 첫 화면 바로 가기: 우리 반 도구·조회 한마디·24절기·공용 기기 모드', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const errors = await open(page);
    await expect(page.locator('#classEntry')).toBeHidden(); // 학생용에서는 없음
    await page.click('#modeSwitch [data-mode=teacher]');
    const tiles = page.locator('#classEntry .dash-tile');
    await expect(tiles).toHaveCount(4);
    // 첫 화면 맨 위(입력 칸보다 먼저)에 보인다
    const dashY = (await page.locator('#classEntry').boundingBox()).y;
    const formY = (await page.locator('#fortuneForm').boundingBox()).y;
    expect(dashY).toBeLessThan(formY);
    await page.click('#dashQuote');
    await expect(page.locator('#toast')).toContainText('명언');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('조회');
    await page.click('#dashSim');
    await expect(page.locator('#simView')).toBeVisible();
    await page.click('#simClose');
    await page.click('#dashClass');
    await expect(page.locator('#classView')).toBeVisible();
    expect(errors).toEqual([]);
});

test('더보기 메뉴의 밝은 화면·크게 보기: 켜고 끄며, 다시 열어도 유지된다', async ({ page }) => {
    await open(page);
    const fs0 = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
    await page.click('#btnMore');
    await page.click('#moreLight');
    await expect(page.locator('html')).toHaveClass(/theme-light/);
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bg).not.toBe('rgb(11, 17, 32)');
    await page.click('#btnMore');
    await expect(page.locator('#moreLight')).toHaveAttribute('aria-pressed', 'true');
    await page.click('#moreBig');
    const fs1 = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
    expect(fs1).toBeGreaterThan(fs0 * 1.2);
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/theme-light/);
    await expect(page.locator('html')).toHaveClass(/view-big/);
    await page.click('#btnMore');
    await page.click('#moreLight');
    await expect(page.locator('html')).not.toHaveClass(/theme-light/);
});

test('넓은 화면(노트북·전자칠판)에서는 오늘·기질 탭이 2단', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await open(page);
    await submitUser(page);
    const box = sel => page.locator(sel).boundingBox();
    const main = await box('.tab-panel[data-panel=today] .panel-main');
    const side = await box('.tab-panel[data-panel=today] .panel-side');
    expect(side.x).toBeGreaterThan(main.x + main.width - 1);
    expect(Math.abs(side.y - main.y)).toBeLessThan(5); // 나란히 위에서 시작
    await page.click('[data-tab=saju]');
    const m2 = await box('.tab-panel[data-panel=saju] .panel-main');
    const s2 = await box('.tab-panel[data-panel=saju] .panel-side');
    expect(s2.x).toBeGreaterThan(m2.x + m2.width - 1);
    // 입력 화면은 읽기 좋은 폭(560px)으로
    await page.click('#btnReset');
    expect((await box('#fortuneForm')).width).toBeLessThanOrEqual(560);
});
