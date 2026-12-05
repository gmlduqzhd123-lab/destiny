// 🔐 명렬표 보관함: 보관 기간이 지나면 지우고, 잠금 비밀번호로 암호화해 저장한다
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./helpers/load.cjs');

const c = load(['js/roster-vault.js'], { crypto: globalThis.crypto, TextEncoder, TextDecoder, btoa, atob });
const V = c.get('RosterVault');
const NOW = new Date('2026-12-05T09:00:00+09:00');
const TEXT = '1\t김하늘\t2015.03.04\t여\tENFP\n2\t이바다\t2015.07.21\t남\tISTJ';

test('잠금 없이 저장하면 글자와 보관 기한만 담긴다', async () => {
    const rec = await V.seal(TEXT, { days: 7, now: NOW });
    assert.equal(rec.text, TEXT);
    assert.equal(rec.until, new Date(NOW.getTime() + 7 * 864e5).toISOString());
    assert.equal(V.inspect(JSON.stringify(rec), NOW).state, 'open');
});

test('보관 기한이 지나면 expired', async () => {
    const rec = await V.seal(TEXT, { days: 7, now: NOW });
    assert.equal(V.inspect(rec, new Date(NOW.getTime() + 8 * 864e5)).state, 'expired');
    assert.equal(V.inspect(rec, new Date(NOW.getTime() + 6 * 864e5)).state, 'open');
});

test('잠금 저장: 명단 글자(이름)가 저장값에 보이지 않고, 맞는 비밀번호로만 열린다', async () => {
    const rec = await V.seal(TEXT, { days: 30, pass: '우리반2026', now: NOW });
    const raw = JSON.stringify(rec);
    assert.ok(!raw.includes('김하늘') && !raw.includes('2015'), '암호화되지 않은 글자가 남음');
    assert.equal(rec.text, undefined);
    assert.equal(V.inspect(raw, NOW).state, 'locked');
    assert.equal(await V.unseal(JSON.parse(raw), '우리반2026'), TEXT);
    await assert.rejects(() => V.unseal(JSON.parse(raw), '틀린비번'), /비밀번호가 맞지 않아요/);
});

test('같은 명단·비밀번호라도 저장할 때마다 다른 값 (솔트·IV)', async () => {
    const a = await V.seal(TEXT, { pass: 'abcd1234', now: NOW });
    const b = await V.seal(TEXT, { pass: 'abcd1234', now: NOW });
    assert.notEqual(a.lock.data, b.lock.data);
    assert.notEqual(a.lock.salt, b.lock.salt);
});

test('예전 형식 { text }는 30일 보관으로 읽고, 깨진 값은 없는 것으로', () => {
    const r = V.inspect(JSON.stringify({ text: TEXT }), NOW);
    assert.equal(r.state, 'open');
    assert.equal(Math.round((r.until - NOW) / 864e5), 30);
    assert.equal(V.inspect('{broken', NOW).state, 'none');
    assert.equal(V.inspect(JSON.stringify({ v: 2, until: 'x', text: TEXT }), NOW).state, 'none');
});
