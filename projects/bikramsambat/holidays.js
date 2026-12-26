/* Nepal public holidays and observances.
 * BS 2083 dates follow the Government of Nepal, Ministry of Home Affairs yearly
 * public holiday list (verified against the published BS 2083 calendar).
 * Recurring fixed-date national days and monthly/tithi observances cover the
 * full 1970–2100 range; moving festivals outside 2083 are indicative.
 */
(function (global) {
  'use strict';

  const E = global.CalendarEngine;

  // Official nationwide public holidays for BS 2083 (YYYY-MM-DD, BS).
  // `type`: 'public' = nationwide holiday (crimson), 'festival' = observance (teal).
  const OFFICIAL_2083 = [
    { start: '2083-01-01', end: '2083-01-01', type: 'public', ne: 'नयाँ वर्ष', en: 'Nepali New Year' },
    { start: '2083-01-18', end: '2083-01-18', type: 'public', ne: 'बुद्ध जयन्ती, अन्तर्राष्ट्रिय श्रमिक दिवस, उभौली पर्व', en: 'Buddha Jayanti, International Labour Day, Ubhauli Parwa' },
    { start: '2083-02-15', end: '2083-02-15', type: 'public', ne: 'गणतन्त्र दिवस', en: 'Republic Day' },
    { start: '2083-05-12', end: '2083-05-12', type: 'public', ne: 'जनै पूर्णिमा, रक्षाबन्धन', en: 'Janai Purnima, Raksha Bandhan' },
    { start: '2083-05-19', end: '2083-05-19', type: 'public', ne: 'श्रीकृष्ण जन्माष्टमी', en: 'Krishna Janmashtami' },
    { start: '2083-06-03', end: '2083-06-03', type: 'public', ne: 'संविधान दिवस', en: 'Constitution Day' },
    { start: '2083-06-25', end: '2083-06-25', type: 'public', ne: 'घटस्थापना', en: 'Ghatasthapana' },
    { start: '2083-06-31', end: '2083-07-06', type: 'public', ne: 'दशैं बिदा', en: 'Dashain holidays' },
    { start: '2083-07-22', end: '2083-07-26', type: 'public', ne: 'तिहार बिदा', en: 'Tihar holidays' },
    { start: '2083-07-29', end: '2083-07-29', type: 'public', ne: 'छठ पर्व', en: 'Chhath Parwa' },
    { start: '2083-09-09', end: '2083-09-09', type: 'public', ne: 'धान्य पूर्णिमा, उधौली पर्व, योमरी पुन्ही', en: 'Dhanya Purnima, Udhauli Parwa, Yomari Punhi' },
    { start: '2083-09-10', end: '2083-09-10', type: 'public', ne: 'क्रिसमस डे', en: 'Christmas Day' },
    { start: '2083-09-15', end: '2083-09-15', type: 'public', ne: 'तमु ल्होसार', en: 'Tamu Lhosar' },
    { start: '2083-09-27', end: '2083-09-27', type: 'public', ne: 'पृथ्वी जयन्ती, राष्ट्रिय एकता दिवस', en: 'Prithvi Jayanti, National Unity Day' },
    { start: '2083-10-01', end: '2083-10-01', type: 'public', ne: 'माघे संक्रान्ति, माघी पर्व', en: 'Maghe Sankranti, Maghi Parwa' },
    { start: '2083-10-16', end: '2083-10-16', type: 'public', ne: 'शहीद दिवस', en: "Martyrs' Day" },
    { start: '2083-10-24', end: '2083-10-24', type: 'public', ne: 'सोनाम ल्होसार', en: 'Sonam Lhosar' },
    { start: '2083-11-07', end: '2083-11-07', type: 'public', ne: 'प्रजातन्त्र दिवस', en: 'Democracy Day' },
    { start: '2083-11-22', end: '2083-11-22', type: 'public', ne: 'महाशिवरात्रि', en: 'Maha Shivaratri' },
    { start: '2083-11-25', end: '2083-11-25', type: 'public', ne: 'ग्याल्पो ल्होसार', en: 'Gyalpo Lhosar' }
  ];

  // Fixed BS-date public holidays that recur every year.
  const RECURRING_BS_PUBLIC = [
    { month: 0, day: 1, ne: 'नयाँ वर्ष', en: 'Nepali New Year' },
    { month: 1, day: 15, ne: 'गणतन्त्र दिवस', en: 'Republic Day' },
    { month: 5, day: 3, ne: 'संविधान दिवस', en: 'Constitution Day' },
    { month: 8, day: 15, ne: 'तमु ल्होसार', en: 'Tamu Lhosar' },
    { month: 8, day: 27, ne: 'पृथ्वी जयन्ती, राष्ट्रिय एकता दिवस', en: 'Prithvi Jayanti, National Unity Day' },
    { month: 9, day: 1, ne: 'माघे संक्रान्ति, माघी पर्व', en: 'Maghe Sankranti, Maghi Parwa' },
    { month: 9, day: 16, ne: 'शहीद दिवस', en: "Martyrs' Day" },
    { month: 9, day: 24, ne: 'सोनाम ल्होसार', en: 'Sonam Lhosar' },
    { month: 10, day: 7, ne: 'प्रजातन्त्र दिवस', en: 'Democracy Day' },
    { month: 10, day: 25, ne: 'ग्याल्पो ल्होसार', en: 'Gyalpo Lhosar' }
  ];

  // Fixed Gregorian-date public holidays that recur every year.
  const RECURRING_AD_PUBLIC = [
    { month: 0, day: 1, ne: 'अंग्रेजी नयाँ वर्ष', en: 'English New Year' },
    { month: 4, day: 1, ne: 'अन्तर्राष्ट्रिय श्रमिक दिवस', en: 'International Labour Day' },
    { month: 11, day: 25, ne: 'क्रिसमस डे', en: 'Christmas Day' }
  ];

  const SANKRANTI_NE = [
    'वैशाख संक्रान्ति', 'जेठ संक्रान्ति', 'असार संक्रान्ति', 'श्रावण संक्रान्ति',
    'भाद्र संक्रान्ति', 'आश्विन संक्रान्ति', 'कार्तिक संक्रान्ति', 'मंसिर संक्रान्ति',
    'पौष संक्रान्ति', 'माघे संक्रान्ति', 'फाल्गुन संक्रान्ति', 'चैत्र संक्रान्ति'
  ];
  const SANKRANTI_EN = [
    'Baisakh Sankranti', 'Jestha Sankranti', 'Asar Sankranti', 'Shrawan Sankranti',
    'Bhadra Sankranti', 'Aswin Sankranti', 'Kartik Sankranti', 'Mangsir Sankranti',
    'Poush Sankranti', 'Maghe Sankranti', 'Falgun Sankranti', 'Chaitra Sankranti'
  ];

  // Index OFFICIAL_2083 ranges once by BS date key.
  const OFFICIAL_MAP = Object.create(null);
  function parseBsKey(key) {
    const parts = key.split('-').map(Number);
    return { year: parts[0], month: parts[1] - 1, day: parts[2] };
  }
  function keyOf(y, m, d) { return y + '-' + E.pad2(m + 1) + '-' + E.pad2(d); }

  OFFICIAL_2083.forEach(function (ev) {
    const a = parseBsKey(ev.start);
    const b = parseBsKey(ev.end);
    for (let y = a.year; y <= b.year; y++) {
      const firstMonth = y === a.year ? a.month : 0;
      const lastMonth = y === b.year ? b.month : 11;
      for (let m = firstMonth; m <= lastMonth; m++) {
        const firstDay = (y === a.year && m === a.month) ? a.day : 1;
        const lastDay = (y === b.year && m === b.month) ? b.day : E.daysInMonth(y, m);
        for (let d = firstDay; d <= lastDay; d++) {
          OFFICIAL_MAP[keyOf(y, m, d)] = ev;
        }
      }
    }
  });

  function tithiIndex(tithi) {
    for (let i = 0; i < E.TITHI_SEQ.length; i++) {
      if (E.TITHI_SEQ[i].ne === tithi.ne && E.TITHI_SEQ[i].pakshaNe === tithi.pakshaNe) return i;
    }
    return -1;
  }

  /** Returns event objects for a given BS date: { ne, en, type: 'public'|'festival' } */
  function getEvents(bsYear, bsMonth, bsDay, ad, tithi) {
    const key = keyOf(bsYear, bsMonth, bsDay);
    const events = [];
    const seen = Object.create(null);
    function push(ne, en, type) {
      const k = en.toLowerCase();
      if (seen[k]) return;
      seen[k] = true;
      events.push({ ne: ne, en: en, type: type || 'festival' });
    }

    // Official published list takes precedence for BS 2083.
    if (bsYear === 2083 && OFFICIAL_MAP[key]) {
      const ev = OFFICIAL_MAP[key];
      push(ev.ne, ev.en, ev.type);
      return events;
    }

    // Recurring fixed-date public holidays.
    RECURRING_BS_PUBLIC.forEach(function (h) {
      if (h.month === bsMonth && h.day === bsDay) push(h.ne, h.en, 'public');
    });
    RECURRING_AD_PUBLIC.forEach(function (h) {
      if (h.month === ad.month && h.day === ad.day) push(h.ne, h.en, 'public');
    });

    // Monthly Sankranti (non-holiday observance unless already listed as public).
    if (bsDay === 1 && bsMonth !== 9) {
      push(SANKRANTI_NE[bsMonth], SANKRANTI_EN[bsMonth], 'festival');
    }

    // Approximate lunar observances (indicative).
    const ti = tithiIndex(tithi);
    if (ti === 10 || ti === 25) {
      const paksha = ti === 10 ? { ne: 'शुक्ल', en: 'Shukla' } : { ne: 'कृष्ण', en: 'Krishna' };
      push(paksha.ne + ' एकादशी', paksha.en + ' Ekadashi', 'festival');
    } else if (ti === 14) {
      let nameNe = 'पूर्णिमा', nameEn = 'Purnima';
      if (bsMonth === 0) { nameNe = 'बुद्ध जयन्ती (पूर्णिमा)'; nameEn = 'Buddha Jayanti (Purnima)'; }
      else if (bsMonth === 3 || bsMonth === 4) { nameNe = 'जनै पूर्णिमा'; nameEn = 'Janai Purnima'; }
      else if (bsMonth === 7) { nameNe = 'धान्य पूर्णिमा'; nameEn = 'Dhanya Purnima'; }
      push(nameNe, nameEn, 'festival');
    } else if (ti === 29) {
      push('औंसी', 'Aunsi (Amavasya)', 'festival');
    }

    return events;
  }

  function getMonthEvents(bsYear, bsMonth, daysInMonth) {
    const out = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const dayNum = E.bsToDayNumber(bsYear, bsMonth, day);
      const ad = E.dayNumberToAd(dayNum);
      const tithi = E.getTithi(dayNum);
      const evs = getEvents(bsYear, bsMonth, day, ad, tithi);
      if (evs.length) {
        out.push({ day: day, events: evs });
      }
    }
    return out;
  }

  global.Holidays = {
    getEvents: getEvents,
    getMonthEvents: getMonthEvents
  };
})(window);
