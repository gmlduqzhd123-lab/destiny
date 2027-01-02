// '기억하기' — 처음에는 꺼져 있고, 꺼져 있으면 이름·생일이 기기에 남지 않는다
const { test, expect } = require('@playwright/test');
const { open, submitUser } = require('./helpers.cjs');

const dump = page => page.evaluate(() => JSON.stringify({ ...localStorage }));

test('처음에는 꺼져 있고, 결과를 봐도 이름·생일이 기기에 남지 않는다', async ({ page }) => {
    const errors = await open(page);
    await expect(page.locator('#rememberMe')).not.toBeChecked();
    await submitUser(page, { name: '꺼진친구', birth: '2015.06.07' });
    await page.click('#omiCup');
    await expect(page.locator('#omiResult')).toBeVisible();
    await page.click('[data-tab=journal]');
    await expect(page.locator('#jTotal')).toContainText('1'); // 화면에는 오늘 방문이 보인다
    for (const word of ['꺼진친구', '20150607', '2015.06.07']) expect(await dump(page)).not.toContain(word);

    await page.reload();
    await expect(page.locator('#welcomeCard')).toBeHidden();
    await expect(page.locator('#userName')).toHaveValue('');
    await expect(page.locator('#rememberMe')).not.toBeChecked();
    expect(errors).toEqual([]);
});

test('꺼져 있어도 일기 저장하기를 누르면 그 일기는 저장된다', async ({ page }) => {
    const errors = await open(page);
    await submitUser(page, { name: '일기친구' });
    await page.click('[data-tab=journal]');
    await page.fill('#memoText', '오늘도 고마웠어');
    await page.click('#btnMemoSave');
    await expect(page.locator('#logDetail')).toContainText('오늘도 고마웠어');
    await page.reload();
    await expect(page.locator('#welcomeCard')).toBeHidden();
    await submitUser(page, { name: '일기친구' });
    await page.click('[data-tab=journal]');
    await expect(page.locator('#logDetail')).toContainText('오늘도 고마웠어');
    expect(errors).toEqual([]);
});

test('직접 켜면 예전처럼 기억하고, 다시 열면 바로 볼 수 있다', async ({ page }) => {
    const errors = await open(page);
    await page.check('#rememberMe');
    await submitUser(page, { name: '켠친구' });
    await page.click('#omiCup');
    await expect(page.locator('#omiResult')).toBeVisible();
    await page.reload();
    await expect(page.locator('#welcomeName')).toHaveText('켠친구');
    await expect(page.locator('#rememberMe')).toBeChecked();
    await page.click('#btnQuick');
    await expect(page.locator('#omiResult')).toBeVisible();
    expect(errors).toEqual([]);
});

test('예전에 기억해 둔 사람의 정보와 일기는 그대로 이어진다', async ({ page }) => {
    await open(page);
    await page.evaluate(() => {
        const user = { name: '예전친구', birth: '20150505', time: '', gender: 'F', mbti: 'ENFP' };
        localStorage.setItem('myeongun_user_v3', JSON.stringify(user));
        localStorage.setItem('myeongun_journal_v1', JSON.stringify({ '예전친구-20150505--F-ENFP': { 20261201: { god: '비견', hanja: '比肩', avg: 70, memo: '지난 일기' } } }));
    });
    await page.reload();
    await expect(page.locator('#welcomeName')).toHaveText('예전친구');
    await expect(page.locator('#rememberMe')).toBeChecked();
    await page.click('#btnQuick');
    await page.click('[data-tab=journal]');
    await expect(page.locator('#jTotal')).toContainText('2');
    expect(await dump(page)).toContain('지난 일기');
});
