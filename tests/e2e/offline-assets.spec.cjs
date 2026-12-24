// 🌐 학교망에서 외부 사이트가 막혀도 그대로 보이도록: 첫 화면·결과 화면이 다른 주소로 요청하지 않아야 합니다.
const { test, expect } = require('@playwright/test');
const { submitUser } = require('./helpers.cjs');

test('외부 요청 없이 열리고 제목 글꼴(고운바탕)·본문 글꼴(Pretendard)이 적용된다', async ({ page, baseURL }) => {
    const outside = [];
    const origin = new URL(baseURL).origin;
    page.on('request', r => { const u = r.url(); if (!u.startsWith(origin) && !u.startsWith('data:') && !u.startsWith('blob:')) outside.push(u); });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('starcompass_onboard_v1', '1'));
    await page.goto('/');
    await submitUser(page);
    await page.click('[data-tab=saju]');
    await page.evaluate(() => document.fonts.ready);
    const fonts = await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/"/g, '')));
    expect(fonts).toContain('Gowun Batang');
    expect(fonts).toContain('Pretendard Variable');
    expect(outside).toEqual([]);
    expect(errors).toEqual([]);
});

test('QR 읽기·QR 만들기·24절기 시뮬레이터는 처음 쓸 때 불러온다', async ({ page }) => {
    const scripts = [];
    page.on('request', r => { if (r.resourceType() === 'script') scripts.push(new URL(r.url()).pathname); });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    for (const lazy of ['/jsQR.js', '/qrcode-generator.js', '/solarsim.js']) expect(scripts.some(s => s.endsWith(lazy)), lazy).toBe(false);
    // 24절기: 처음 누르면 불러와서 바로 열린다
    await page.click('#teaser [data-open-sim]');
    await page.waitForSelector('#simView', { state: 'visible' });
    expect(scripts.some(s => s.endsWith('/solarsim.js'))).toBe(true);
    await page.click('#simClose');
    await page.click('#teaser [data-open-sim]'); // 두 번째부터는 시뮬레이터가 직접 연다
    await page.waitForSelector('#simView', { state: 'visible' });
});
