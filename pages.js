(() => {
  'use strict';
  if (!window.PAGE_DATA || !window.EPISTLES) return;
  const { chapters, pdf, scan } = window.PAGE_DATA;
  const entries = window.EPISTLES;
  const form = document.getElementById('lookup');
  const kind = document.getElementById('kind');
  const query = document.getElementById('query');
  const found = document.getElementById('found');
  const labels = {pdf:'Page 1–366', print:'Printed page', scan:'Page 1–805',
    epistle:'Number 1–111', title:'Title or part of a title'};
  const limits = {pdf:366, scan:805, epistle:111};

  function node(tag, text, style) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (style) element.className = style;
    return element;
  }
  function link(href, text) {
    const a = node('a', text);
    a.href = href;
    return a;
  }
  const digits = s => s.replace(/[٠-٩۰-۹]/g, c => String(c.charCodeAt(0) & 15));
  const fold = s => s.normalize('NFKD').toLowerCase()
    .replace(/[\p{M}ـ'ʿʾʻʼ‘’]/gu, '').replace(/[ىی]/g, 'ي').replace(/ک/g, 'ك')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const path = n => 'epistles/' + String(n).padStart(3, '0') + '.html';
  const last = c => c.pdf + c.cuts.length - 1;
  const description = s => found.append(node('p', s, 'small'));

  function opening(i, prefix = '') {
    const c = chapters[i], entry = entries[i];
    const item = node('article', '', 'opening');
    item.append(node('p', prefix + 'Book ' + c.book + ' · Epistle ' + (i+1), 'topline'));
    const heading = node('h3');
    heading.append(link(path(i+1), entry.title));
    const ar = node('p', c.ar, 'arabic');
    ar.dir = 'rtl';
    ar.lang = 'ar';
    const choices = node('div', '', 'links');
    choices.append(
      link(scan + '#page=' + c.scan, 'Arabic p. ' + c.print + ' · Scan ' + c.scan + ' ↗'),
      link('#pdf=' + c.pdf, 'English ' + (c.pdf === last(c) ? 'p. ' + c.pdf :
        'pp. ' + c.pdf + '–' + last(c))),
      link('concordance.html#q=&read=' + (i+1) + '.1', 'Read in concordance')
    );
    item.append(heading, ar, choices);
    found.append(item);
  }

  function pager(n) {
    const bar = node('nav', '', 'pager');
    bar.setAttribute('aria-label', 'English PDF pages');
    if (n > 1) bar.append(link('#pdf=' + (n-1), '← Page ' + (n-1)));
    bar.append(link(pdf + '#page=' + n, 'Open PDF at page ' + n + ' ↗'));
    if (n < 366) bar.append(link('#pdf=' + (n+1), 'Page ' + (n+1) + ' →'));
    return bar;
  }

  function english(n) {
    found.append(pager(n), node('h2', 'English PDF · Page ' + n));
    if (n < 6) {
      description(['', 'Title and edition information.', 'Contents · Epistles 1–35.',
        'Contents · Epistles 36–70.', 'Contents · Epistles 71–107.',
        'Contents · Epistles 108–111.'][n]);
      found.append(link('#pdf=6', 'Begin with Epistle 1 on page 6'));
      return;
    }
    const i = chapters.findIndex(c => c.pdf <= n && n <= last(c));
    const c = chapters[i], entry = entries[i];
    opening(i);
    const first = c.cuts[n - c.pdf];
    const after = c.cuts[n - c.pdf + 1] ?? entry.text.length;
    const starts = entry.paragraphStarts;
    starts.forEach((a, j) => {
      const b = j + 1 < starts.length ? starts[j+1] - 1 : entry.text.length;
      if (a >= after || b <= first) return;
      const note = entry.text[a] === '†';
      const part = node('div', '', note ? 'passage note' : 'passage');
      const line = node('small');
      line.append(link(path(i+1) + '#p-' + (j+1), 'Epistle ' + (i+1) + ' · ¶ ' + (j+1)));
      if (note) line.append(' · Endnote');
      if (a < first) line.append(' · Continued from p. ' + (n-1));
      if (b > after) line.append(' · Continues on p. ' + (n+1));
      const text = entry.text.slice(Math.max(a,first), Math.min(b,after)).trim();
      part.append(line, node('p', text));
      found.append(part);
    });
    found.append(pager(n));
  }

  function arabic(type, n) {
    found.append(node('h2', (type === 'scan' ? 'Arabic scan · Page ' : 'Arabic print · Page ') + n));
    if (type === 'scan' && !chapters.some(c => c.scan === n)) {
      found.append(link(scan + '#page=' + n, 'Open scan at page ' + n + ' ↗'));
    }
    const i = chapters.findIndex(c => c[type] >= n);
    if (i !== -1 && chapters[i][type] === n) {
      opening(i, 'Opens here · ');
      return;
    }
    description('The table lists no opening on this page. Nearby entries mark beginnings only.');
    if (i !== 0) opening((i === -1 ? chapters.length : i)-1, 'Previous opening · ');
    if (i !== -1) opening(i, 'Next opening · ');
  }

  function display(type, value) {
    found.replaceChildren();
    if (!value) return;
    if (type === 'title') {
      const key = fold(value.slice(0,240));
      if (!key) return description('Enter a few letters of an Arabic or English title.');
      const hits = [];
      chapters.forEach((c, i) => {
        if (fold(c.ar).includes(key) || fold(entries[i].title).includes(key)) hits.push(i);
      });
      found.append(node('h2', hits.length + (hits.length === 1 ? ' title' : ' titles')));
      if (!hits.length) description('Try a shorter phrase, or search the full English text in the concordance.');
      hits.forEach(i => opening(i));
      return;
    }
    const n = Number(digits(value));
    if (!/^\d{1,4}$/.test(digits(value)) || n < 1 || n > (limits[type] ?? 9999)) {
      return description(limits[type] ? 'Enter a number from 1 to ' + limits[type] + '.' :
        'Enter the number printed on the Arabic page.');
    }
    if (type === 'pdf') english(n);
    else if (type === 'epistle') opening(n-1);
    else arabic(type, n);
  }

  function setLabel() {
    document.getElementById('label').textContent = labels[kind.value];
    query.inputMode = kind.value === 'title' ? 'text' : 'numeric';
  }
  function restore() {
    const params = new URLSearchParams(location.hash.slice(1));
    const type = Object.keys(labels).find(k => params.has(k)) || 'pdf';
    kind.value = type;
    query.value = (params.get(type) || '').trim();
    setLabel();
    display(type, query.value);
  }
  kind.addEventListener('change', () => {
    setLabel();
    query.focus();
    query.select();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const hash = '#' + new URLSearchParams([[kind.value, query.value.trim()]]);
    if (hash !== location.hash) history.pushState(null, '', hash);
    restore();
  });
  window.addEventListener('hashchange', () => {
    restore();
    // Bottom page links should bring the new page into view.
    if (found.getBoundingClientRect().top < 0) found.scrollIntoView();
  });
  document.getElementById('loading').hidden = true;
  document.querySelector('.examples').hidden = form.hidden = false;
  restore();
})();
