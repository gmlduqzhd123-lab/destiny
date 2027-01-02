// E2E 공통 도우미
async function open(page, path = '/', opts = {}) {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    // 처음 온 친구 안내는 tests/e2e/onboard.spec.cjs에서만 확인합니다
    if (!opts.onboard) await page.addInitScript(() => { try { localStorage.setItem('starcompass_onboard_v1', '1'); } catch (e) { /* 무시 */ } });
    await page.goto(path);
    return errors;
}

async function fillUser(page, { name = '김별빛', birth = '2015.05.05', gender = 'F', mbti = 'ENFP', cal = 'solar' } = {}) {
    // 선생님용은 '한 사람 살펴보기'를 눌러야 입력 칸이 펼쳐집니다
    if (await page.locator('#fortuneForm').isHidden() && await page.locator('#btnPerson').isVisible()) await page.click('#btnPerson');
    await page.fill('#userName', name);
    if (cal === 'lunar') await page.click('.seg[data-for=calType] [data-v=lunar]');
    await page.fill('#birthDate', birth);
    await page.click(`.seg[data-for=gender] [data-v=${gender}]`);
    for (const L of mbti) await page.click(`#mbtiPick [data-v=${L}]`);
}

async function submitUser(page, user) {
    await fillUser(page, user);
    await page.click('#btnSubmit');
    await page.waitForSelector('#resultView', { state: 'visible' });
}

/** 결과를 보는 중에 선생님용으로 바꿉니다 (확인 창에서 '확인'). */
async function toTeacher(page) {
    page.once('dialog', d => d.accept());
    await page.click('#modeSwitch [data-mode=teacher]');
}

/** 🌐 메뉴를 열고 항목을 누릅니다 (moreBackup · moreKiosk · moreQr · moreInstall). */
async function menu(page, itemId) {
    if (await page.locator('#moreMenu').isHidden()) await page.click('#btnMore');
    await page.click('#' + itemId);
}

/** 더보기 메뉴에서 화면 언어를 바꿉니다. */
async function setLang(page, lang) {
    if (await page.locator('#moreMenu').isHidden()) await page.click('#btnMore');
    await page.selectOption('#langSelect', lang);
}

/** 접힌 결과 카드를 사람이 하듯 제목의 '펼치기'를 눌러 펼칩니다. */
async function unfold(page, key) {
    const card = page.locator(`[data-fold="${key}"]`);
    if (await card.evaluate(c => c.classList.contains('folded'))) await card.locator('.fold-btn').click();
}

/** 지금 보이는 탭의 접힌 카드를 모두 펼칩니다. */
async function unfoldAll(page) {
    const folded = page.locator('.tab-panel.on .card.folded > .card-title .fold-btn:visible');
    for (let n = await folded.count(); n > 0; n = await folded.count()) await folded.first().click();
}

module.exports = { open, toTeacher, fillUser, submitUser, menu, setLang, unfold, unfoldAll };
