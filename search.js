(function () {
  'use strict';

  const q = document.getElementById('q');
  const results = document.getElementById('results');
  const catalog = document.getElementById('catalog');
  const heading = document.getElementById('catalogHeading');

  function fold(text) {
    return text.normalize('NFD').replace(/\p{M}/gu, '')
      .replace(/['\u02bb\u02bc\u02be\u02bf\u2018\u2019]/g, '')
      .replace(/[-\u2010-\u2015\u2212]/g, ' ').toLowerCase();
  }

  const entries = window.EPISTLES.map(epistle => {
    const starts = epistle.paragraphStarts;
    const paragraphs = starts.map((start, i) =>
      epistle.text.slice(start, i + 1 < starts.length ? starts[i + 1] - 1 : undefined));
    const folded = paragraphs.map(fold);
    let length = 0;
    const offsets = folded.map(part => {
      const offset = length;
      length += part.length + 1;
      return offset;
    });
    return { epistle, title: fold(epistle.title), text: folded.join(' '), offsets };
  });

  function escapeHtml(text) {
    return text.replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  // Map a folded match back to the original text for the excerpt.
  function originalOffset(text, target) {
    let offset = 0;
    let foldedOffset = 0;
    for (const char of text) {
      if (foldedOffset >= target) return offset;
      foldedOffset += fold(char).length;
      offset += char.length;
    }
    return text.length;
  }

  // Keep one excerpt per matching paragraph, including phrases spanning a break.
  function passages(entry, term) {
    const matches = [];
    let i = 0;
    let pos = entry.text.indexOf(term);
    while (pos >= 0) {
      while (entry.offsets[i + 1] <= pos) i++;
      matches.push({ i, pos });
      if (i + 1 === entry.offsets.length) break;
      pos = entry.text.indexOf(term, entry.offsets[i + 1]);
    }
    return matches;
  }

  function excerpt(entry, match, term) {
    const { text, paragraphStarts } = entry.epistle;
    if (!match) return escapeHtml(text.slice(0, 180)) + (text.length > 180 ? '…' : '');
    const { i, pos } = match;
    const base = paragraphStarts[i];
    const relative = pos - entry.offsets[i];
    const part = text.slice(base, paragraphStarts[i + 1]);
    let begin = base + originalOffset(part, relative);
    while (begin < text.length && !fold(text[begin])) begin++;
    const end = begin + originalOffset(text.slice(begin), term.length);
    const left = Math.max(base, begin - 85);
    const limit = paragraphStarts[i + 1] === undefined ? text.length : paragraphStarts[i + 1] - 1;
    const right = Math.max(end, Math.min(limit, end + 115));
    return (left > base ? '…' : '') + escapeHtml(text.slice(left, begin)) +
      '<mark>' + escapeHtml(text.slice(begin, end)) + '</mark>' +
      escapeHtml(text.slice(end, right)) + (right < limit ? '…' : '');
  }

  function search() {
    const term = fold(q.value).trim().replace(/\s+/g, ' ');
    const numberMatch = /^(?:epistle\s+)?([0-9]{1,3})$/.exec(term);
    const epistleNumber = numberMatch ? Number(numberMatch[1]) : 0;
    const byNumber = epistleNumber >= 1 && epistleNumber <= entries.length;
    if (term.length < 2 && !byNumber) {
      catalog.hidden = false;
      heading.hidden = false;
      results.innerHTML = '';
      return;
    }

    catalog.hidden = true;
    heading.hidden = true;
    const hits = byNumber
      ? entries.filter(entry => entry.epistle.n === epistleNumber)
      : entries.filter(entry => entry.title.includes(term) || entry.text.includes(term));
    const expansions = [];
    results.innerHTML = '<h2>' + hits.length + (hits.length === 1 ? ' epistle' : ' epistles') +
      '</h2>' + hits.map(entry => {
      const epistle = entry.epistle;
      const matches = byNumber ? [] : passages(entry, term);
      const path = 'epistles/' + String(epistle.n).padStart(3, '0') + '.html';
      const target = matches.length ? '#p-' + (matches[0].i + 1) : '';
      const more = matches.length - 1;
      const extra = more > 0 ? '<details><summary>' + more +
        (more === 1 ? ' more passage' : ' more passages') + '</summary>' +
        '</details>' : '';
      if (more > 0) expansions.push(() => matches.slice(1).map(match => {
          const number = match.i + 1;
          return '<p><a href="' + path + '#p-' + number + '">¶ ' + number +
            '</a> ' + excerpt(entry, match, term) + '</p>';
        }).join(''));
      return '<div class="result"><a href="' + path + target + '">Epistle ' +
        epistle.n + ': ' + escapeHtml(epistle.title) + '</a><p>' +
        excerpt(entry, matches[0], term) + '</p>' + extra + '</div>';
    }).join('');
    results.querySelectorAll('details').forEach((group, index) => {
      group.addEventListener('toggle', () => {
        if (group.open && group.children.length === 1) {
          group.insertAdjacentHTML('beforeend', expansions[index]());
        }
      });
    });
  }

  function readQuery() {
    q.value = new URL(location.href).searchParams.get('q') || '';
    search();
  }

  function updateSearch() {
    search();
    const url = new URL(location.href);
    if (q.value.trim()) url.searchParams.set('q', q.value.trim());
    else url.searchParams.delete('q');
    history.replaceState(null, '', url);
  }

  q.addEventListener('input', updateSearch);
  document.getElementById('searchForm').addEventListener('submit', event => {
    event.preventDefault();
    updateSearch();
  });
  window.addEventListener('popstate', readQuery);
  readQuery();
})();
