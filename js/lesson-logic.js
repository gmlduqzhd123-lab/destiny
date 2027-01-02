/**
 * [LessonLogic] 🧮 수업 자료 계산 — 60갑자, 비율, 평균, 해시계(남중 시각·그림자). 화면과 분리한 순수 함수(단위 테스트 대상)
 */
const LessonLogic = (() => {
    const RAD = Math.PI / 180;

    /** 서기 연도의 간지 (설날·입춘 전의 1~2월은 앞 해로 세기도 하므로 연도 이름으로만 씁니다) */
    function yearGanji(year) {
        const n = (((year - 4) % 60) + 60) % 60;
        const s = Saju.STEMS[n % 10], b = Saju.BRANCHES[n % 12];
        return { n, kor: s.kor + b.kor, hanja: s.hanja + b.hanja, animal: b.animal, stem: s, branch: b };
    }

    /** 평균 (점수별 사람 수 → 평균, 소수 첫째 자리까지는 화면에서) */
    function tallyMean(counts) {
        const total = counts.reduce((a, b) => a + b, 0);
        return { total, mean: total ? counts.reduce((a, n, i) => a + n * i, 0) / total : 0 };
    }

    /** 백분율: 반올림해도 합이 꼭 100이 되도록 나머지가 큰 항목부터 1씩 더합니다. */
    function percents(values) {
        const total = values.reduce((a, b) => a + b, 0);
        if (!total) return values.map(() => 0);
        const raw = values.map(v => v / total * 100);
        const out = raw.map(Math.floor);
        let left = 100 - out.reduce((a, b) => a + b, 0);
        raw.map((r, i) => [r - out[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([, i]) => { if (left > 0) { out[i]++; left--; } });
        return out;
    }

    /** 적은 수의 항목은 누구인지 드러날 수 있어 '기타'로 묶습니다. */
    function groupSmall(items, limit = 2) {
        const big = items.filter(x => x.n > limit);
        const small = items.filter(x => x.n > 0 && x.n <= limit);
        if (small.length < 2) return items.filter(x => x.n > 0);
        return [...big, { label: '기타', n: small.reduce((a, x) => a + x.n, 0) }];
    }

    // ---------- 해시계 ----------
    // 시·도 대표 지점의 위도(도). 경도는 Saju.PLACES를 씁니다.
    const LAT = {
        seoul: 37.57, incheon: 37.46, suwon: 37.26, uijeongbu: 37.74, chuncheon: 37.88, wonju: 37.34, gangneung: 37.75,
        daejeon: 36.35, sejong: 36.48, cheongju: 36.64, chungju: 36.99, cheonan: 36.82, hongseong: 36.60,
        jeonju: 35.82, gunsan: 35.97, gwangju: 35.16, mokpo: 34.81, suncheon: 34.95,
        daegu: 35.87, andong: 36.57, pohang: 36.02, busan: 35.18, ulsan: 35.54, changwon: 35.23, jinju: 35.18, ulleung: 37.48, jeju: 33.50
    };

    /** 그날 그 지역의 해 위치. minutes = 한국 표준시 0시부터의 분 */
    function sunAt(placeId, y, m, d, minutes) {
        const lon = Saju.PLACE_MAP[placeId].lon, lat = LAT[placeId];
        const jd = Date.UTC(y, m - 1, d, -9, minutes) / 86400000 + 2440587.5;
        const decl = Math.asin(Math.sin(23.4393 * RAD) * Math.sin(Saju.sunLongitude(jd) * RAD));
        const solar = minutes - 540 + lon * 4 + Saju.equationOfTime(jd); // 진태양시(분)
        const H = (solar / 4 - 180) * RAD;
        const phi = lat * RAD;
        return Math.asin(Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(H)) / RAD;
    }

    /** 남중 시각(한국 표준시, 분)과 남중 고도 */
    function solarNoon(placeId, y, m, d) {
        const lon = Saju.PLACE_MAP[placeId].lon;
        const jd = Date.UTC(y, m - 1, d, 3) / 86400000 + 2440587.5;
        const minutes = 720 + 540 - lon * 4 - Saju.equationOfTime(jd);
        return { minutes, alt: sunAt(placeId, y, m, d, minutes) };
    }

    /** 막대 그림자 길이. 해가 낮아 그림자가 너무 길면 null */
    function shadow(stick, alt) {
        return alt > 3 ? stick / Math.tan(alt * RAD) : null;
    }

    const clock = min => { const t = Math.round(min); return `${Math.floor(t / 60)}시 ${String(t % 60).padStart(2, '0')}분`; };

    return { yearGanji, tallyMean, percents, groupSmall, LAT, sunAt, solarNoon, shadow, clock };
})();
