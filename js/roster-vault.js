/**
 * [RosterVault] 🔐 우리 반 명렬표 보관함 — 선생님이 고를 때만 이 기기에 명단을 저장합니다.
 * - 보관 기간(7일·30일·6개월)이 지나면 다음에 열 때 저절로 지웁니다.
 * - 잠금 비밀번호를 정하면 명단을 암호화(PBKDF2-SHA256 + AES-GCM)해 저장합니다.
 *   비밀번호는 저장하지 않으므로, 잊으면 명단을 다시 붙여 넣어야 합니다.
 *   (학생이 같은 기기에서 명단을 쉽게 보지 못하게 하는 잠금입니다. 짧은 비밀번호는 오래 시도하면 풀릴 수 있어요.)
 * - 저장 형식: { v: 2, until: ISO, text } 또는 { v: 2, until: ISO, lock: { salt, iv, data, iter } }
 *   예전 형식 { text }는 읽을 때 30일 보관으로 바꿉니다.
 */
const RosterVault = (() => {
    const KEY = 'starcompass_roster_v1';
    const ITER = 210000;
    const DAY = 86400000;
    const DEFAULT_DAYS = 30;

    const subtle = () => (typeof crypto !== 'undefined' && crypto.subtle) || null;
    const enc = new TextEncoder();
    const dec = new TextDecoder();
    const b64 = buf => { let s = ''; new Uint8Array(buf).forEach(b => { s += String.fromCharCode(b); }); return btoa(s); };
    const unb64 = str => Uint8Array.from(atob(str), c => c.charCodeAt(0));

    function canLock() { return !!subtle(); }

    async function keyFrom(pass, salt, iter) {
        const base = await subtle().importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
        return subtle().deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    }

    /** 명단 글자를 저장할 모양으로 만듭니다 (비밀번호가 있으면 암호화). */
    async function seal(text, { days = DEFAULT_DAYS, pass = '', now = new Date() } = {}) {
        const until = new Date(now.getTime() + days * DAY).toISOString();
        if (!pass) return { v: 2, until, text };
        if (!canLock()) throw new Error('이 브라우저에서는 잠금 저장을 쓸 수 없어요.');
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await keyFrom(pass, salt, ITER);
        const data = await subtle().encrypt({ name: 'AES-GCM', iv }, key, enc.encode(text));
        return { v: 2, until, lock: { salt: b64(salt), iv: b64(iv), data: b64(data), iter: ITER } };
    }

    /** 잠긴 명단을 엽니다. 비밀번호가 틀리면 오류를 던집니다. */
    async function unseal(rec, pass) {
        if (!rec || !rec.lock) return rec ? rec.text : '';
        if (!canLock()) throw new Error('이 브라우저에서는 잠긴 명단을 열 수 없어요.');
        try {
            const key = await keyFrom(pass, unb64(rec.lock.salt), rec.lock.iter || ITER);
            const plain = await subtle().decrypt({ name: 'AES-GCM', iv: unb64(rec.lock.iv) }, key, unb64(rec.lock.data));
            return dec.decode(plain);
        } catch (e) {
            throw new Error('비밀번호가 맞지 않아요.');
        }
    }

    /**
     * 저장된 기록을 읽어 상태를 알려 줍니다.
     * @returns {{ state: 'none'|'open'|'locked'|'expired', rec?: object, until?: Date }}
     */
    function inspect(raw, now = new Date()) {
        let rec;
        try { rec = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { return { state: 'none' }; }
        if (!rec || typeof rec !== 'object') return { state: 'none' };
        if (!rec.v && typeof rec.text === 'string') rec = { v: 2, until: new Date(now.getTime() + DEFAULT_DAYS * DAY).toISOString(), text: rec.text, migrated: true };
        const until = new Date(rec.until);
        if (!rec.until || isNaN(until)) return { state: 'none' };
        if (until <= now) return { state: 'expired', until };
        if (rec.lock && rec.lock.data) return { state: 'locked', rec, until };
        if (typeof rec.text === 'string' && rec.text) return { state: 'open', rec, until };
        return { state: 'none' };
    }

    // ---------- 기기 저장소 ----------
    function read(now = new Date()) {
        let raw = null;
        try { raw = localStorage.getItem(KEY); } catch (e) { return { state: 'none' }; }
        if (raw === null) return { state: 'none' };
        const r = inspect(raw, now);
        if (r.state === 'expired' || r.state === 'none') remove();
        else if (r.rec && r.rec.migrated) { delete r.rec.migrated; write(r.rec); }
        return r;
    }

    function write(rec) {
        try { localStorage.setItem(KEY, JSON.stringify(rec)); return true; } catch (e) { return false; }
    }

    function remove() {
        try { localStorage.removeItem(KEY); } catch (e) { /* 무시 */ }
    }

    async function save(text, opts) {
        const rec = await seal(text, opts);
        return write(rec) ? rec : null;
    }

    function untilLabel(d) {
        return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    }

    return { KEY, DEFAULT_DAYS, canLock, seal, unseal, inspect, read, save, remove, untilLabel };
})();
