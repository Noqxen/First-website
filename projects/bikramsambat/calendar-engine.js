/* Bikram Sambat (BS) <-> Gregorian (AD) conversion engine.
 * Month-length table in bs-data.js is the consensus of five open-source BS tables
 * for 1970–2100 (epoch: 1970-01-01 BS = 1913-04-13 AD).
 * Years 2084–2100 are projected until ratified by Nepal's calendar committee.
 */
(function (global) {
  'use strict';

  const BS_MONTHS = [
    { ne: 'वैशाख', en: 'Baisakh', shortEn: 'Bai' },
    { ne: 'जेठ', en: 'Jestha', shortEn: 'Jes' },
    { ne: 'असार', en: 'Asar', shortEn: 'Asa' },
    { ne: 'श्रावण', en: 'Shrawan', shortEn: 'Shr' },
    { ne: 'भाद्र', en: 'Bhadra', shortEn: 'Bha' },
    { ne: 'आश्विन', en: 'Aswin', shortEn: 'Asw' },
    { ne: 'कार्तिक', en: 'Kartik', shortEn: 'Kar' },
    { ne: 'मंसिर', en: 'Mangsir', shortEn: 'Man' },
    { ne: 'पौष', en: 'Poush', shortEn: 'Pou' },
    { ne: 'माघ', en: 'Magh', shortEn: 'Mag' },
    { ne: 'फाल्गुन', en: 'Falgun', shortEn: 'Fal' },
    { ne: 'चैत्र', en: 'Chaitra', shortEn: 'Chai' }
  ];

  const AD_MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const AD_MONTHS_FULL = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const AD_WEEKDAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const WEEKDAYS = [
    { ne: 'आइत', neFull: 'आइतबार', en: 'SUN', enFull: 'Sunday', weekend: true },
    { ne: 'सोम', neFull: 'सोमबार', en: 'MON', enFull: 'Monday', weekend: false },
    { ne: 'मङ्गल', neFull: 'मङ्गलबार', en: 'TUE', enFull: 'Tuesday', weekend: false },
    { ne: 'बुध', neFull: 'बुधबार', en: 'WED', enFull: 'Wednesday', weekend: false },
    { ne: 'बिहि', neFull: 'बिहिबार', en: 'THU', enFull: 'Thursday', weekend: false },
    { ne: 'शुक्र', neFull: 'शुक्रबार', en: 'FRI', enFull: 'Friday', weekend: false },
    { ne: 'शनि', neFull: 'शनिबार', en: 'SAT', enFull: 'Saturday', weekend: true }
  ];

  const TITHI_SEQ = [
    { ne: 'प्रतिपदा', en: 'Pratipada', pakshaNe: 'शुक्ल', pakshaEn: 'Shukla' },
    { ne: 'द्वितीया', en: 'Dwitiya', pakshaNe: 'शुक्ल', pakshaEn: 'Shukla' },
    { ne: 'तृतीया', en: 'Tritiya', pakshaNe: 'शुक्ल', pakshaEn: 'Shukla' },
    { ne: 'चतुर्थी', en: 'Chaturthi', pakshaNe: 'शुक्ल', pakshaEn: 'Shukla' },
    { ne: 'पञ्चमी', en: 'Panchami', pakshaNe: 'शुक्ल', pakshaEn: 'Shukla' },
    { ne: 'षष्ठी', en: 'Shashthi', pakshaNe: 'शुक्ल', pakshaEn: 'Shukla' },
    { ne: 'सप्तमी', en: 'Saptami', pakshaNe: 'शुक्ल', pakshaEn: 'Shukla' },
    { ne: 'अष्टमी', en: 'Ashtami', pakshaNe: 'शुक्ल', pakshaEn: 'Shukla' },
    { ne: 'नवमी', en: 'Navami', pakshaNe: 'शुक्ल', pakshaEn: 'Shukla' },
    { ne: 'दशमी', en: 'Dashami', pakshaNe: 'शुक्ल', pakshaEn: 'Shukla' },
    { ne: 'एकादशी', en: 'Ekadashi', pakshaNe: 'शुक्ल', pakshaEn: 'Shukla' },
    { ne: 'द्वादशी', en: 'Dwadashi', pakshaNe: 'शुक्ल', pakshaEn: 'Shukla' },
    { ne: 'त्रयोदशी', en: 'Trayodashi', pakshaNe: 'शुक्ल', pakshaEn: 'Shukla' },
    { ne: 'चतुर्दशी', en: 'Chaturdashi', pakshaNe: 'शुक्ल', pakshaEn: 'Shukla' },
    { ne: 'पूर्णिमा', en: 'Purnima', pakshaNe: 'शुक्ल', pakshaEn: 'Shukla' },
    { ne: 'प्रतिपदा', en: 'Pratipada', pakshaNe: 'कृष्ण', pakshaEn: 'Krishna' },
    { ne: 'द्वितीया', en: 'Dwitiya', pakshaNe: 'कृष्ण', pakshaEn: 'Krishna' },
    { ne: 'तृतीया', en: 'Tritiya', pakshaNe: 'कृष्ण', pakshaEn: 'Krishna' },
    { ne: 'चतुर्थी', en: 'Chaturthi', pakshaNe: 'कृष्ण', pakshaEn: 'Krishna' },
    { ne: 'पञ्चमी', en: 'Panchami', pakshaNe: 'कृष्ण', pakshaEn: 'Krishna' },
    { ne: 'षष्ठी', en: 'Shashthi', pakshaNe: 'कृष्ण', pakshaEn: 'Krishna' },
    { ne: 'सप्तमी', en: 'Saptami', pakshaNe: 'कृष्ण', pakshaEn: 'Krishna' },
    { ne: 'अष्टमी', en: 'Ashtami', pakshaNe: 'कृष्ण', pakshaEn: 'Krishna' },
    { ne: 'नवमी', en: 'Navami', pakshaNe: 'कृष्ण', pakshaEn: 'Krishna' },
    { ne: 'दशमी', en: 'Dashami', pakshaNe: 'कृष्ण', pakshaEn: 'Krishna' },
    { ne: 'एकादशी', en: 'Ekadashi', pakshaNe: 'कृष्ण', pakshaEn: 'Krishna' },
    { ne: 'द्वादशी', en: 'Dwadashi', pakshaNe: 'कृष्ण', pakshaEn: 'Krishna' },
    { ne: 'त्रयोदशी', en: 'Trayodashi', pakshaNe: 'कृष्ण', pakshaEn: 'Krishna' },
    { ne: 'चतुर्दशी', en: 'Chaturdashi', pakshaNe: 'कृष्ण', pakshaEn: 'Krishna' },
    { ne: 'औंसी', en: 'Aunsi', pakshaNe: 'कृष्ण', pakshaEn: 'Krishna' }
  ];

  const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  const MS_PER_DAY = 86400000;
  // 1970-01-01 BS = 1913-04-13 AD (day number 0)
  const EPOCH_MS = Date.UTC(1913, 3, 13);
  const FIRST_YEAR = global.BS_MONTH_DAYS[0][0];
  const LAST_YEAR = global.BS_MONTH_DAYS[global.BS_MONTH_DAYS.length - 1][0];
  const PROJECTED_FROM = 2084;

  const YEAR_INDEX = Object.create(null);
  const YEAR_START_DAY = Object.create(null);
  let runningTotal = 0;
  global.BS_MONTH_DAYS.forEach(function (row, idx) {
    const year = row[0];
    YEAR_INDEX[year] = idx;
    YEAR_START_DAY[year] = runningTotal;
    for (let m = 0; m < 12; m++) runningTotal += row[1][m];
  });
  const TOTAL_DAYS = runningTotal;

  function toNepaliNum(value) {
    return String(value).split('').map(function (ch) {
      return ch >= '0' && ch <= '9' ? NEPALI_DIGITS[Number(ch)] : ch;
    }).join('');
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

  function daysInMonth(bsYear, bsMonth) {
    const row = global.BS_MONTH_DAYS[YEAR_INDEX[bsYear]];
    return row ? row[1][bsMonth] : null;
  }

  function bsToDayNumber(bsYear, bsMonth, bsDay) {
    if (YEAR_START_DAY[bsYear] === undefined) return null;
    if (bsMonth < 0 || bsMonth > 11) return null;
    const dim = daysInMonth(bsYear, bsMonth);
    if (bsDay < 1 || bsDay > dim) return null;
    let day = YEAR_START_DAY[bsYear];
    const months = global.BS_MONTH_DAYS[YEAR_INDEX[bsYear]][1];
    for (let m = 0; m < bsMonth; m++) day += months[m];
    return day + bsDay - 1;
  }

  function dayNumberToBs(dayNum) {
    if (dayNum < 0 || dayNum >= TOTAL_DAYS) return null;
    let lo = FIRST_YEAR, hi = LAST_YEAR;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (YEAR_START_DAY[mid] <= dayNum) lo = mid; else hi = mid - 1;
    }
    const year = lo;
    let rem = dayNum - YEAR_START_DAY[year];
    const months = global.BS_MONTH_DAYS[YEAR_INDEX[year]][1];
    for (let m = 0; m < 12; m++) {
      if (rem < months[m]) return { year: year, month: m, day: rem + 1 };
      rem -= months[m];
    }
    return null;
  }

  function dayNumberToAd(dayNum) {
    const d = new Date(EPOCH_MS + dayNum * MS_PER_DAY);
    return { year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate() };
  }

  function adToDayNumber(adYear, adMonth, adDay) {
    return Math.round((Date.UTC(adYear, adMonth, adDay) - EPOCH_MS) / MS_PER_DAY);
  }

  function weekdayOfDayNumber(dayNum) {
    return new Date(EPOCH_MS + dayNum * MS_PER_DAY).getUTCDay();
  }

  function bsToAd(bsYear, bsMonth, bsDay) {
    const n = bsToDayNumber(bsYear, bsMonth, bsDay);
    return n === null ? null : dayNumberToAd(n);
  }

  function adToBs(adYear, adMonth, adDay) {
    const n = adToDayNumber(adYear, adMonth, adDay);
    return n === null ? null : dayNumberToBs(n);
  }

  function todayBs() {
    const now = new Date();
    // Nepal local time (UTC+05:45)
    const nepalMs = now.getTime() + (5 * 60 + 45) * 60000;
    const d = new Date(nepalMs);
    return adToBs(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  }

  function bsKey(bsYear, bsMonth, bsDay) {
    return bsYear + '-' + pad2(bsMonth + 1) + '-' + pad2(bsDay);
  }

  function formatAdShort(ad) {
    return AD_MONTHS_SHORT[ad.month] + ' ' + ad.day;
  }

  function formatAdFull(ad) {
    return AD_MONTHS_FULL[ad.month] + ' ' + ad.day + ', ' + ad.year;
  }

  /* Approximate tithi using Meeus' lunar phase correction, evaluated at Nepal sunrise
   * (~00:15 UTC). Tithis are indicative; official panchanga may differ by one tithi. */
  function rad(deg) { return deg * Math.PI / 180; }
  const SYNODIC = 29.530588853;
  const TITHI_LEN = SYNODIC / 30;
  const AGE_CORRECTION = -0.22;

  function moonAgeAt(ms) {
    const jd = ms / MS_PER_DAY + 2440587.5;
    const k = (jd - 2451550.1) / SYNODIC;
    const kk = Math.floor(k);
    const T = kk / 1236.85;
    const E = 1 - 0.002516 * T - 0.0000074 * T * T;
    const M = rad(2.5534 + 29.10535670 * k - 0.0000014 * T * T - 0.00000011 * T * T * T);
    const Mp = rad(201.5643 + 385.81693528 * k + 0.0107582 * T * T + 0.00001238 * T * T * T - 0.000000058 * Math.pow(T, 4));
    const F = rad(160.7108 + 390.67050284 * k - 0.0016118 * T * T - 0.00000227 * T * T * T + 0.000000011 * Math.pow(T, 4));
    const Om = rad(124.7746 - 1.56375588 * k + 0.0020672 * T * T + 0.00000215 * T * T * T);
    const corr =
      -0.40720 * Math.sin(Mp) + 0.17241 * E * Math.sin(M) + 0.01608 * Math.sin(2 * Mp) +
      0.01039 * Math.sin(2 * F) + 0.00739 * E * Math.sin(Mp - M) - 0.00514 * E * Math.sin(Mp + M) +
      0.00208 * E * E * Math.sin(2 * M) - 0.00111 * Math.sin(Mp - 2 * F) - 0.00057 * Math.sin(Mp + 2 * F) +
      0.00056 * E * Math.sin(2 * Mp + M) - 0.00042 * Math.sin(3 * Mp) + 0.00042 * E * Math.sin(M + 2 * F) +
      0.00038 * E * Math.sin(M - 2 * F) - 0.00024 * E * Math.sin(2 * Mp - M) - 0.00017 * Math.sin(Om);
    return (jd - (2451550.1 + kk * SYNODIC + corr)) + AGE_CORRECTION;
  }

  function getTithi(dayNum) {
    const sunriseMs = EPOCH_MS + dayNum * MS_PER_DAY + 15 * 60000; // 00:15 UTC = 05:45 NPT
    const age = moonAgeAt(sunriseMs);
    const idx = ((Math.floor(age / TITHI_LEN) % 30) + 30) % 30;
    return TITHI_SEQ[idx];
  }

  function getMonthInfo(bsYear, bsMonth) {
    const firstDayNum = bsToDayNumber(bsYear, bsMonth, 1);
    const dim = daysInMonth(bsYear, bsMonth);
    const lastDayNum = firstDayNum + dim - 1;
    const firstAd = dayNumberToAd(firstDayNum);
    const lastAd = dayNumberToAd(lastDayNum);
    const startWeekday = weekdayOfDayNumber(firstDayNum);
    const totalCells = Math.ceil((startWeekday + dim) / 7) * 7;
    let rangeEn, rangeNe;
    if (firstAd.year === lastAd.year) {
      rangeEn = AD_MONTHS_SHORT[firstAd.month] + ' ' + firstAd.year;
      rangeNe = AD_MONTHS_SHORT[firstAd.month] + ' ' + toNepaliNum(firstAd.year);
    } else {
      rangeEn = AD_MONTHS_SHORT[firstAd.month] + ' ' + firstAd.year + ' – ' + AD_MONTHS_SHORT[lastAd.month] + ' ' + lastAd.year;
      rangeNe = AD_MONTHS_SHORT[firstAd.month] + ' ' + toNepaliNum(firstAd.year) + ' – ' + AD_MONTHS_SHORT[lastAd.month] + ' ' + toNepaliNum(lastAd.year);
    }
    return {
      year: bsYear, month: bsMonth, daysInMonth: dim,
      firstDayNum: firstDayNum, lastDayNum: lastDayNum,
      startWeekday: startWeekday, totalCells: totalCells,
      firstAd: firstAd, lastAd: lastAd,
      rangeEn: rangeEn, rangeNe: rangeNe,
      projected: bsYear >= PROJECTED_FROM
    };
  }

  global.CalendarEngine = {
    BS_MONTHS: BS_MONTHS,
    AD_MONTHS_SHORT: AD_MONTHS_SHORT,
    AD_MONTHS_FULL: AD_MONTHS_FULL,
    AD_WEEKDAYS_FULL: AD_WEEKDAYS_FULL,
    WEEKDAYS: WEEKDAYS,
    TITHI_SEQ: TITHI_SEQ,
    FIRST_YEAR: FIRST_YEAR,
    LAST_YEAR: LAST_YEAR,
    PROJECTED_FROM: PROJECTED_FROM,
    toNepaliNum: toNepaliNum,
    pad2: pad2,
    clamp: clamp,
    daysInMonth: daysInMonth,
    bsToDayNumber: bsToDayNumber,
    dayNumberToBs: dayNumberToBs,
    dayNumberToAd: dayNumberToAd,
    adToDayNumber: adToDayNumber,
    weekdayOfDayNumber: weekdayOfDayNumber,
    bsToAd: bsToAd,
    adToBs: adToBs,
    todayBs: todayBs,
    bsKey: bsKey,
    formatAdShort: formatAdShort,
    formatAdFull: formatAdFull,
    getTithi: getTithi,
    getMonthInfo: getMonthInfo
  };
})(window);
