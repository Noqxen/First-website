/* Patro — Nepali (Bikram Sambat) Calendar App */
(function () {
  'use strict';

  const E = window.CalendarEngine;
  const H = window.Holidays;
  const $ = function (id) { return document.getElementById(id); };

  const STORAGE_SCRIPT = 'bikramsambat.script';
  const STORAGE_THEME = 'bikramsambat.theme';

  function loadPref(key, fallback) {
    try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; }
  }
  function savePref(key, val) {
    try { localStorage.setItem(key, val); } catch (e) { /* private mode */ }
  }

  const today = E.todayBs();
  const state = {
    year: today.year,
    month: today.month,
    selectedDay: today.day,
    isNepali: loadPref(STORAGE_SCRIPT, 'ne') !== 'en',
    theme: loadPref(STORAGE_THEME, 'light')
  };

  // Support deep links like #2083-09-11
  const hashMatch = /^#(\d{4})-(\d{2})-(\d{2})$/.exec(window.location.hash || '');
  if (hashMatch) {
    const hy = Number(hashMatch[1]), hm = Number(hashMatch[2]) - 1, hd = Number(hashMatch[3]);
    if (E.bsToDayNumber(hy, hm, hd) !== null) {
      state.year = hy; state.month = hm; state.selectedDay = hd;
    }
  }

  function num(n) { return state.isNepali ? E.toNepaliNum(n) : String(n); }
  function t(ne, en) { return state.isNepali ? ne : en; }
  function monthName(m) { return state.isNepali ? E.BS_MONTHS[m].ne : E.BS_MONTHS[m].en; }
  function weekdayName(w, full) { return state.isNepali ? (full ? w.neFull : w.ne) : (full ? w.enFull : w.en); }
  function shortOccasion(ev) {
    const text = state.isNepali ? ev.ne : ev.en;
    return text.split('·')[0].split(',')[0].trim();
  }
  function isMajorEvent(ev) {
    return ev.type === 'public' || !/(एकादशी|Ekadashi|औंसी|Aunsi)/i.test(ev.en);
  }
  function nepaliSambat(bsYear) { return bsYear - 936; }

  function populateMonthPicker() {
    const select = $('month-select');
    select.innerHTML = '';
    for (let y = E.LAST_YEAR; y >= E.FIRST_YEAR; y--) {
      const group = document.createElement('optgroup');
      group.label = num(y) + (y >= E.PROJECTED_FROM ? ' *' : '');
      for (let m = 0; m < 12; m++) {
        const opt = document.createElement('option');
        opt.value = y + '-' + m;
        opt.textContent = E.BS_MONTHS[m].ne + ' ' + num(y);
        group.appendChild(opt);
      }
      select.appendChild(group);
    }
  }

  function populateConverterMonths() {
    const select = $('conv-bs-month');
    select.innerHTML = '';
    E.BS_MONTHS.forEach(function (m, i) {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = m.ne + ' (' + m.en + ')';
      select.appendChild(opt);
    });
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    $('icon-moon').hidden = state.theme === 'dark';
    $('icon-sun').hidden = state.theme !== 'dark';
    $('theme-toggle').setAttribute('aria-label', state.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }

  function renderHeader(info) {
    $('brand-name').textContent = t('बिक्रम सम्वत', 'Bikram Sambat');
    const title = $('header-month-title');
    title.textContent = monthName(info.month) + ' ' + num(info.year);
    let tag = title.querySelector('.projected-tag');
    if (info.projected) {
      if (!tag) {
        tag = document.createElement('span');
        tag.className = 'projected-tag';
        title.appendChild(tag);
      }
      tag.textContent = t('प्रक्षेपित', 'Projected');
    } else if (tag) {
      tag.remove();
    }
    $('header-ad-range').textContent = info.rangeEn;
    $('btn-today').textContent = t('आज', 'Today');
    $('btn-prev-month').disabled = state.year === E.FIRST_YEAR && state.month === 0;
    $('btn-next-month').disabled = state.year === E.LAST_YEAR && state.month === 11;
    $('month-select').value = state.year + '-' + state.month;

    $('label-en').classList.toggle('active', !state.isNepali);
    $('label-ne').classList.toggle('active', state.isNepali);
    $('script-toggle').setAttribute('aria-checked', String(state.isNepali));

    $('legend-holiday').textContent = t('आइतबार, शनिबार र सार्वजनिक बिदा', 'Sunday, Saturday & public holidays');
    $('legend-today').textContent = t('आजको मिति', 'Today');
    $('legend-ad-note').textContent = t('माथि दायाँ: अंग्रेजी मिति (AD)', 'Top-right: English date (AD)');
    document.body.setAttribute('data-script', state.isNepali ? 'ne' : 'en');
    document.documentElement.setAttribute('lang', state.isNepali ? 'ne' : 'en');
  }

  function renderWeekdays() {
    const container = $('weekday-headers');
    container.innerHTML = '';
    E.WEEKDAYS.forEach(function (w) {
      const cell = document.createElement('div');
      cell.className = 'weekday-cell' + (w.weekend ? ' weekend' : '');
      cell.textContent = weekdayName(w, false);
      container.appendChild(cell);
    });
  }

  function buildCellData(info, bsDay) {
    const dayNum = info.firstDayNum + bsDay - 1;
    const ad = E.dayNumberToAd(dayNum);
    const weekday = E.weekdayOfDayNumber(dayNum);
    const tithi = E.getTithi(dayNum);
    const events = H.getEvents(state.year, state.month, bsDay, ad, tithi);
    const isWeekend = E.WEEKDAYS[weekday].weekend;
    const isPublic = events.some(function (ev) { return ev.type === 'public'; });
    const hasFestival = events.some(function (ev) { return ev.type === 'festival'; });
    const isHoliday = isWeekend || isPublic;
    const isToday = state.year === today.year && state.month === today.month && bsDay === today.day;
    return {
      bsDay: bsDay, dayNum: dayNum, ad: ad, weekday: weekday, tithi: tithi,
      events: events, isHoliday: isHoliday, hasFestival: hasFestival,
      isToday: isToday, isSelected: bsDay === state.selectedDay
    };
  }

  function renderGrid(info) {
    const grid = $('calendar-grid');
    grid.innerHTML = '';
    for (let i = 0; i < info.totalCells; i++) {
      const bsDay = i - info.startWeekday + 1;
      if (bsDay < 1 || bsDay > info.daysInMonth) {
        const empty = document.createElement('div');
        empty.className = 'day-cell empty';
        empty.setAttribute('aria-hidden', 'true');
        grid.appendChild(empty);
        continue;
      }
      const data = buildCellData(info, bsDay);
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'day-cell';
      if (data.isHoliday) cell.classList.add('is-holiday');
      if (data.isToday) cell.classList.add('is-today');
      if (data.isSelected) cell.classList.add('is-selected');
      cell.setAttribute('aria-pressed', String(data.isSelected));
      const holidayText = data.isHoliday ? (state.isNepali ? 'बिदा' : 'Holiday') : '';
      cell.setAttribute('aria-label',
        monthName(state.month) + ' ' + num(bsDay) + ' ' + num(state.year) + ', ' +
        E.formatAdFull(data.ad) + (holidayText ? ', ' + holidayText : '') +
        (data.events.length ? ', ' + data.events.map(shortOccasion).join(', ') : '')
      );

      if (data.isToday) {
        const dot = document.createElement('span');
        dot.className = 'today-dot';
        dot.title = t('आज', 'Today');
        cell.appendChild(dot);
      }

      // Top-right small English day number (month omitted)
      const adLine = document.createElement('span');
      adLine.className = 'day-ad';
      adLine.textContent = String(data.ad.day);
      cell.appendChild(adLine);

      // Big Nepali date
      const numeral = document.createElement('span');
      numeral.className = 'day-numeral';
      numeral.textContent = num(bsDay);
      cell.appendChild(numeral);

      // Bottom occasion / tithi label
      const label = document.createElement('span');
      label.className = 'day-label';
      if (data.events.length) {
        const ev = data.events[0];
        label.textContent = shortOccasion(ev);
        if (ev.type === 'public') label.classList.add('is-holiday-label');
        label.title = state.isNepali ? ev.ne : ev.en;
      } else {
        label.textContent = state.isNepali
          ? data.tithi.pakshaNe + ' ' + data.tithi.ne
          : data.tithi.pakshaEn + ' ' + data.tithi.en;
      }
      cell.appendChild(label);

      cell.addEventListener('click', function () { selectDay(bsDay); });
      grid.appendChild(cell);
    }
  }

  function renderDetails(info) {
    const data = buildCellData(info, state.selectedDay);
    const weekday = E.WEEKDAYS[data.weekday];
    const badge = $('detail-status-badge');

    $('detail-weekday').textContent = weekdayName(weekday, true);
    $('detail-weekday').classList.toggle('is-holiday', data.isHoliday);
    $('detail-bs-date').textContent = num(state.selectedDay) + ' ' + monthName(state.month) + ' ' + num(state.year);
    $('detail-ad-date').textContent = E.formatAdFull(data.ad);

    if (data.isHoliday) {
      badge.textContent = t('बिदा', 'Holiday');
      badge.className = 'status-badge holiday';
    } else if (data.hasFestival) {
      badge.textContent = t('पर्व', 'Observance');
      badge.className = 'status-badge festival';
    } else {
      badge.textContent = t('सामान्य दिन', 'Regular day');
      badge.className = 'status-badge regular';
    }

    $('detail-tithi-label').textContent = t('तिथि', 'Tithi');
    $('detail-tithi-value').textContent = state.isNepali
      ? data.tithi.pakshaNe + ' पक्ष ' + data.tithi.ne
      : data.tithi.pakshaEn + ' Paksha ' + data.tithi.en;
    $('tithi-note').textContent = t('(अनुमानित)', '(approx.)');

    $('detail-nepali-era-label').textContent = t('नेपाल संवत्', 'Nepal Sambat');
    $('detail-nepali-era-value').textContent = num(nepaliSambat(state.year));

    $('detail-ad-weekday-label').textContent = t('अंग्रेजी मिति', 'Gregorian date');
    $('detail-ad-weekday-value').textContent = E.AD_WEEKDAYS_FULL[data.weekday] + ', ' + E.formatAdFull(data.ad);

    $('detail-occasions-heading').textContent = t('पर्व तथा अवसरहरू', 'Occasions & festivals');
    const list = $('detail-occasions-list');
    list.innerHTML = '';
    if (data.events.length) {
      data.events.forEach(function (ev) {
        const item = document.createElement('div');
        item.className = 'occasion-item ' + ev.type;
        const dot = document.createElement('span');
        dot.className = 'occasion-dot';
        const text = document.createElement('span');
        text.textContent = state.isNepali ? ev.ne : ev.en;
        item.appendChild(dot);
        item.appendChild(text);
        list.appendChild(item);
      });
    }
    if (weekday.weekend && !data.events.some(function (e) { return e.type === 'public'; })) {
      const item = document.createElement('div');
      item.className = 'occasion-item public';
      const dot = document.createElement('span');
      dot.className = 'occasion-dot';
      const text = document.createElement('span');
      text.textContent = t('साप्ताहिक बिदा', 'Weekly holiday');
      item.appendChild(dot);
      item.appendChild(text);
      list.appendChild(item);
    }
    if (!list.children.length) {
      const p = document.createElement('p');
      p.className = 'empty-note';
      p.textContent = t('यस दिन कुनै विशेष पर्व छैन।', 'No major festival listed for this day.');
      list.appendChild(p);
    }
  }

  function renderMonthEvents(info) {
    const all = H.getMonthEvents(state.year, state.month, info.daysInMonth);
    const major = all.filter(function (row) {
      return row.events.some(isMajorEvent);
    });
    $('month-events-heading').textContent = t('महिनाका प्रमुख पर्वहरू', 'Month highlights');
    $('month-events-count').textContent = num(major.length);

    const list = $('month-events-list');
    list.innerHTML = '';
    major.forEach(function (row) {
      const evs = row.events.filter(isMajorEvent);
      evs.forEach(function (ev) {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'event-row ' + ev.type + (row.day === state.selectedDay ? ' active' : '');
        const left = document.createElement('span');
        left.className = 'event-main';
        const day = document.createElement('span');
        day.className = 'event-day';
        day.textContent = num(row.day);
        const name = document.createElement('span');
        name.className = 'event-name';
        name.textContent = state.isNepali ? ev.ne : ev.en;
        name.title = name.textContent;
        left.appendChild(day);
        left.appendChild(name);
        btn.appendChild(left);
        const tag = document.createElement('span');
        tag.className = 'event-tag' + (ev.type === 'festival' ? ' festival' : '');
        tag.textContent = ev.type === 'public' ? t('बिदा', 'Holiday') : t('पर्व', 'Festival');
        btn.appendChild(tag);
        btn.addEventListener('click', function () { selectDay(row.day); });
        li.appendChild(btn);
        list.appendChild(li);
      });
    });
    if (!major.length) {
      const li = document.createElement('li');
      li.className = 'empty-note';
      li.textContent = t('यस महिनामा कुनै प्रमुख पर्व छैन।', 'No major holidays this month.');
      list.appendChild(li);
    }
  }

  let converterSyncing = false;
  function syncConverterFromSelection() {
    if (converterSyncing) return;
    converterSyncing = true;
    const ad = E.bsToAd(state.year, state.month, state.selectedDay);
    $('conv-bs-year').value = String(state.year);
    $('conv-bs-month').value = String(state.month);
    $('conv-bs-day').value = String(state.selectedDay);
    $('conv-ad-date').value = ad.year + '-' + E.pad2(ad.month + 1) + '-' + E.pad2(ad.day);
    converterSyncing = false;
    renderConverterResult();
  }

  function renderConverterResult() {
    const result = $('converter-result');
    const by = Number($('conv-bs-year').value);
    const bm = Number($('conv-bs-month').value);
    const bd = Number($('conv-bs-day').value);
    const dayNum = E.bsToDayNumber(by, bm, bd);
    if (dayNum === null) {
      result.innerHTML = '<span class="converter-error">' + t('मान्य मिति प्रविष्ट गर्नुहोस् (वि.सं. १९७०–२१००)।', 'Enter a valid BS date (1970–2100).') + '</span>';
      return;
    }
    const ad = E.dayNumberToAd(dayNum);
    const wd = E.AD_WEEKDAYS_FULL[E.weekdayOfDayNumber(dayNum)];
    result.innerHTML =
      '<strong>' + num(bd) + ' ' + monthName(bm) + ' ' + num(by) + '</strong> = ' +
      wd + ', ' + E.formatAdFull(ad);
  }

  function render() {
    const info = E.getMonthInfo(state.year, state.month);
    state.selectedDay = E.clamp(state.selectedDay, 1, info.daysInMonth);
    renderHeader(info);
    renderWeekdays();
    renderGrid(info);
    renderDetails(info);
    renderMonthEvents(info);
    syncConverterFromSelection();
  }

  function selectDay(day) {
    state.selectedDay = day;
    window.history.replaceState(null, '', '#' + E.bsKey(state.year, state.month, day));
    render();
  }

  function changeMonth(delta) {
    let y = state.year, m = state.month + delta;
    while (m < 0) { m += 12; y--; }
    while (m > 11) { m -= 12; y++; }
    if (y < E.FIRST_YEAR || y > E.LAST_YEAR) return;
    state.year = y;
    state.month = m;
    state.selectedDay = 1;
    window.history.replaceState(null, '', '#' + E.bsKey(y, m, 1));
    render();
  }

  function goToDayNumber(dayNum) {
    const bs = E.dayNumberToBs(dayNum);
    if (!bs) return;
    state.year = bs.year;
    state.month = bs.month;
    state.selectedDay = bs.day;
    window.history.replaceState(null, '', '#' + E.bsKey(bs.year, bs.month, bs.day));
    render();
  }

  // Events
  $('btn-prev-month').addEventListener('click', function () { changeMonth(-1); });
  $('btn-next-month').addEventListener('click', function () { changeMonth(1); });
  $('btn-today').addEventListener('click', function () {
    state.year = today.year;
    state.month = today.month;
    state.selectedDay = today.day;
    window.history.replaceState(null, '', '#' + E.bsKey(today.year, today.month, today.day));
    render();
  });
  $('month-select').addEventListener('change', function (e) {
    const parts = e.target.value.split('-').map(Number);
    state.year = parts[0];
    state.month = parts[1];
    state.selectedDay = 1;
    window.history.replaceState(null, '', '#' + E.bsKey(state.year, state.month, 1));
    render();
  });
  $('script-toggle').addEventListener('click', function () {
    state.isNepali = !state.isNepali;
    savePref(STORAGE_SCRIPT, state.isNepali ? 'ne' : 'en');
    populateMonthPicker();
    render();
  });
  $('theme-toggle').addEventListener('click', function () {
    var next = state.theme === 'dark' ? 'light' : 'dark';
    function commit() {
      state.theme = next;
      savePref(STORAGE_THEME, state.theme);
      applyTheme();
    }
    if (!document.startViewTransition) {
      commit();
      return;
    }
    var quick = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var x = innerWidth / 2, y = innerHeight / 2;
    var radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    var transition = document.startViewTransition(commit);
    transition.ready.then(function () {
      document.documentElement.animate({
        clipPath: [
          'circle(0px at ' + x + 'px ' + y + 'px)',
          'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'
        ],
        opacity: [0.92, 1]
      }, {
        duration: quick ? 420 : 1100,
        easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
        pseudoElement: '::view-transition-new(root)'
      });
    }).catch(function () {});
  });

  // Converter inputs
  ['conv-bs-year', 'conv-bs-month', 'conv-bs-day'].forEach(function (id) {
    $(id).addEventListener('input', function () {
      if (converterSyncing) return;
      const by = Number($('conv-bs-year').value);
      const bm = Number($('conv-bs-month').value);
      const bd = Number($('conv-bs-day').value);
      const dayNum = E.bsToDayNumber(by, bm, bd);
      if (dayNum !== null) {
        const ad = E.dayNumberToAd(dayNum);
        converterSyncing = true;
        $('conv-ad-date').value = ad.year + '-' + E.pad2(ad.month + 1) + '-' + E.pad2(ad.day);
        converterSyncing = false;
      }
      renderConverterResult();
    });
  });
  $('conv-ad-date').addEventListener('change', function (e) {
    const val = e.target.value;
    if (!val) return;
    const parts = val.split('-').map(Number);
    const bs = E.adToBs(parts[0], parts[1] - 1, parts[2]);
    if (!bs) {
      $('converter-result').innerHTML = '<span class="converter-error">' + t('यस अंग्रेजी मितिको बिक्रम सम्वत उपलब्ध छैन।', 'No BS date available for this Gregorian date.') + '</span>';
      return;
    }
    converterSyncing = true;
    $('conv-bs-year').value = String(bs.year);
    $('conv-bs-month').value = String(bs.month);
    $('conv-bs-day').value = String(bs.day);
    converterSyncing = false;
    renderConverterResult();
  });

  // Keyboard navigation
  document.addEventListener('keydown', function (e) {
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'textarea' || e.metaKey || e.ctrlKey || e.altKey) return;
    const current = E.bsToDayNumber(state.year, state.month, state.selectedDay);
    if (e.key === 'ArrowLeft') { e.preventDefault(); goToDayNumber(current - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); goToDayNumber(current + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); goToDayNumber(current - 7); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); goToDayNumber(current + 7); }
    else if (e.key === 'PageUp') { e.preventDefault(); changeMonth(-1); }
    else if (e.key === 'PageDown') { e.preventDefault(); changeMonth(1); }
    else if (e.key === 'Home') { e.preventDefault(); state.selectedDay = 1; render(); }
    else if (e.key === 'End') { e.preventDefault(); state.selectedDay = E.daysInMonth(state.year, state.month); render(); }
    else if (e.key === 't' || e.key === 'T') { e.preventDefault(); $('btn-today').click(); }
  });

  if (window.location.protocol === 'file:') $('btn-back').hidden = true;

  applyTheme();
  populateMonthPicker();
  populateConverterMonths();
  render();
})();
