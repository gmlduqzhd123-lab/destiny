// UI·UX 다듬기: 학생 화면의 선생님 버튼, MBTI 모름, 일기 순서와 저장 안내, 선생님 첫 화면, 그림, 메뉴 위치
const { test, expect } = require('@playwright/test');
const { open, fillUser, submitUser, toTeacher, menu } = require('./helpers.cjs');

const WIDE = { width: 1366, height: 768 };
const top = (page, sel) => page.locator(sel).evaluate(el => el.getBoundingClientRect().top + scrollY);

for (const size of [null, WIDE]) {
    test(`학생용 결과에는 선생님 전용 버튼이 하나도 보이지 않는다 (${size ? '넓은 화면' : '휴대폰'})`, async ({ page }) => {
        if (size) await page.setViewportSize(size);
        await open(page);
        await submitUser(page);
        for (const tab of ['today', 'saju', 'compat', 'tarot', 'journal']) {
            await page.click(`[data-tab=${tab}]`);
            expect(await page.evaluate(() => [...document.querySelectorAll('.teacher-only')].filter(e => e.getClientRects().length).map(e => e.textContent.trim().slice(0, 30)))).toEqual([]);
        }
        await toTeacher(page);
        await expect(page.locator('#resultView > [data-open-class]')).toBeVisible();
    });
}

test('MBTI를 몰라도 시작하고, MBTI 풀이만 빠진다', async ({ page }) => {
    const errors = await open(page);
    await fillUser(page, { mbti: '' });
    await page.click('#btnSubmit');
    await expect(page.locator('#formError')).toContainText('잘 모르겠어요');
    await page.click('#btnMbtiSkip');
    await expect(page.locator('#btnMbtiSkip')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#formSteps li.done')).toHaveCount(4);
    // 글자를 고르면 '모름'이 풀린다
    await page.click('#mbtiPick [data-v=E]');
    await expect(page.locator('#btnMbtiSkip')).toHaveAttribute('aria-pressed', 'false');
    await page.click('#btnMbtiSkip');
    await expect(page.locator('#mbtiPick .on')).toHaveCount(0);
    await page.check('#rememberMe');
    await page.click('#btnSubmit');
    await expect(page.locator('#whoMeta')).toHaveText(/여자$/);
    await expect(page.locator('#adviceCard')).toBeHidden();
    await page.click('[data-tab=saju]');
    await expect(page.locator('#ilganCard')).toBeVisible();
    await expect(page.locator('#crossCard')).toBeHidden();
    await page.click('[data-tab=compat]');
    await page.fill('#pName', '친구');
    await page.fill('#pBirth', '2015.07.07');
    await page.selectOption('#pGender', 'M');
    await page.click('#btnCompatSubmit');
    await expect(page.locator('#compatResult')).toBeVisible();
    await toTeacher(page);
    await expect(page.locator('#whoMeta')).toHaveText(/여성$/);
    expect(await page.evaluate(() => document.body.innerText)).not.toMatch(/undefined|null|NaN/);
    // 다시 열어도 바로 볼 수 있다
    await page.reload();
    await expect(page.locator('#welcomeCard')).toBeVisible();
    await expect(page.locator('#btnPerson')).toBeHidden();
    await page.click('#btnQuick');
    await expect(page.locator('#resultView')).toBeVisible();
    expect(errors).toEqual([]);
});

test('MBTI 없이 쓴 일기는 나중에 MBTI를 넣어도 이어진다', async ({ page }) => {
    await open(page);
    await fillUser(page, { mbti: '' });
    await page.click('#btnMbtiSkip');
    await page.check('#rememberMe');
    await page.click('#btnSubmit');
    await page.click('[data-tab=journal]');
    await page.fill('#memoText', '첫 일기');
    await page.click('#btnMemoSave');
    await page.click('#btnReset');
    for (const L of 'ENFP') await page.click(`#mbtiPick [data-v=${L}]`);
    await page.click('#btnSubmit');
    await page.click('[data-tab=journal]');
    await expect(page.locator('#memoText')).toHaveValue('첫 일기');
    expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('myeongun_journal_v1'))))).toEqual(['김별빛-20150505--F-ENFP']);
});

test('마음일기: 쓰는 칸이 먼저 나오고, 저장 전과 뒤의 안내가 사실과 같다', async ({ page }) => {
    await open(page);
    await submitUser(page);
    await page.click('[data-tab=journal]');
    expect(await top(page, '#ratingBtns')).toBeLessThan(await top(page, '#calGrid'));
    expect(await page.locator('#ratingBtns').evaluate(el => (el.getBoundingClientRect().bottom + scrollY) / innerHeight)).toBeLessThan(0.7);
    await expect(page.locator('#journalNote')).toContainText('아직 저장되지 않았어요');
    expect(await page.evaluate(() => localStorage.getItem('myeongun_journal_v1'))).toBeNull();
    await page.click('#ratingBtns [data-rating=good]');
    await page.click('#btnMemoSave');
    await expect(page.locator('#journalNote')).toContainText('이 기기에만 저장돼요');
    expect(await page.evaluate(() => localStorage.getItem('myeongun_journal_v1'))).toContain('김별빛');
});

test('선생님 첫 화면: 도구가 먼저, 한 사람 입력은 눌러서 펼친다', async ({ page }) => {
    await open(page);
    await page.click('#modeSwitch [data-mode=teacher]');
    await expect(page.locator('#fortuneForm')).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollHeight / innerHeight)).toBeLessThan(1.5);
    await page.click('#btnPerson');
    await expect(page.locator('#btnPerson')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#fortuneForm')).toBeVisible();
    await page.click('#btnPerson');
    await expect(page.locator('#fortuneForm')).toBeHidden();
    await page.click('#modeSwitch [data-mode=student]');
    await expect(page.locator('#fortuneForm')).toBeVisible();
    await expect(page.locator('#btnPerson')).toBeHidden();
    // 넓은 화면에서는 도구 다섯 개가 한 줄
    await page.setViewportSize(WIDE);
    await page.click('#modeSwitch [data-mode=teacher]');
    expect(await page.locator('.dash-tile').evaluateAll(t => new Set(t.map(x => Math.round(x.getBoundingClientRect().top))).size)).toBe(1);
});

test('결과를 보는 중에 선생님용으로 바꿀 때는 확인한다', async ({ page }) => {
    await open(page);
    await submitUser(page);
    page.once('dialog', d => d.dismiss());
    await page.click('#modeSwitch [data-mode=teacher]');
    await expect(page.locator('body')).toHaveAttribute('data-mode', 'student');
    await toTeacher(page);
    await expect(page.locator('body')).toHaveAttribute('data-mode', 'teacher');
    // 학생용으로 돌아갈 때는 묻지 않는다
    await page.click('#modeSwitch [data-mode=student]');
    await expect(page.locator('body')).toHaveAttribute('data-mode', 'student');
});

test('학생용은 그림, 선생님용은 한자로 보인다', async ({ page }) => {
    await open(page);
    await submitUser(page);
    await expect(page.locator('.tabbar .ic-pic')).toHaveCount(5);
    await expect(page.locator('.tabbar .ic-pic').first()).toBeVisible();
    await expect(page.locator('.tabbar .ic-han').first()).toBeHidden();
    await page.click('[data-tab=saju]');
    await expect(page.locator('#ilganHanja .char-art')).toBeVisible();
    await expect(page.locator('#ilganSub')).toContainText('辛金');
    await expect(page.locator('.dex-slot.mine .char-art')).toBeVisible();
    await toTeacher(page);
    await expect(page.locator('.tabbar .ic-han').first()).toBeVisible();
    await expect(page.locator('.tabbar .ic-pic').first()).toBeHidden();
    await expect(page.locator('#ilganHanja')).toHaveText('辛');
});

test('앱 설치·QR은 메뉴 안에 있고 그대로 쓸 수 있다', async ({ page }) => {
    await open(page);
    await expect(page.locator('.ys-tools > [data-qr], .ys-tools > [data-ys-install]')).toHaveCount(0);
    await menu(page, 'moreQr');
    await expect(page.locator('.yq-back')).toBeVisible();
});

test('넓은 화면: 메뉴가 결과 위쪽에 붙고, 오른쪽 첫 카드는 펼쳐져 있다', async ({ page }) => {
    await page.setViewportSize(WIDE);
    await open(page);
    await submitUser(page);
    const nav = () => page.evaluate(() => {
        const b = document.querySelector('#tabbar').getBoundingClientRect(), w = document.querySelector('#resultView').getBoundingClientRect();
        return { top: b.top, above: b.bottom <= w.top + 1 };
    });
    // 결과를 열면 화면이 부드럽게 위로 올라가므로, 다 올라온 뒤의 위치를 봅니다
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await expect.poll(async () => (await nav()).above).toBe(true);
    await expect(page.locator('[data-fold=themes] .fold-btn')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#textLove')).toBeVisible();
    await page.evaluate(() => window.scrollTo({ top: 300, behavior: 'instant' }));
    await expect.poll(async () => Math.round((await nav()).top)).toBe(0);
    // 휴대폰 크기로 줄이면 아래로 내려가고 카드는 다시 접힌다
    await page.setViewportSize({ width: 412, height: 839 });
    await expect.poll(() => page.evaluate(() => Math.round(innerHeight - document.querySelector('#tabbar').getBoundingClientRect().bottom))).toBe(0);
    await expect(page.locator('[data-fold=themes] .fold-btn')).toHaveAttribute('aria-expanded', 'false');
});

test('밝은 화면으로 바꾸면 오행 그래프 색도 밝은 화면에 맞게 바뀐다', async ({ page }) => {
    await page.setViewportSize(WIDE);
    await open(page);
    await submitUser(page);
    await page.click('[data-tab=saju]');
    const color = () => page.locator('#ohaengSvg text').nth(3).evaluate(el => getComputedStyle(el).fill);
    const dark = await color();
    await menu(page, 'moreLight');
    await expect.poll(color).toBe('rgb(79, 91, 112)');
    expect(dark).not.toBe('rgb(79, 91, 112)');
});
