// Page ranges are specific to the PDF linked in the chapter heading.
(() => {
  const source = document.querySelector('.fineprint a[href*=".pdf#page="]');
  const article = document.querySelector('article.article');
  if (!source || !article) return;
  const pdf = source.getAttribute('href').split('#')[0];
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'toggle-refs';
  button.textContent = 'Show paragraph links';
  button.setAttribute('aria-pressed', 'false');
  const tools = source.closest('.fineprint');
  tools.append(' · ', button);
  button.addEventListener('click', () => {
    const show = article.classList.toggle('show-refs');
    button.setAttribute('aria-pressed', String(show));
    button.textContent = show ? 'Hide paragraph links' : 'Show paragraph links';
  });
  const chapter = /\/epistles\/(\d{3})\.html$/.exec(location.pathname);
  if (chapter) {
    const finder = document.createElement('a');
    finder.href = '../pages.html#epistle=' + Number(chapter[1]);
    finder.textContent = 'Arabic and English pages';
    tools.append(' · ', finder);
  }
  for (const p of article.querySelectorAll('p[data-pages]')) {
    const bar = document.createElement('span');
    bar.className = 'ref-line';
    const permalink = document.createElement('a');
    permalink.href = '#' + p.id;
    permalink.textContent = '¶ ' + p.id.slice(2);
    permalink.setAttribute('aria-label', 'Link to paragraph ' + p.id.slice(2));
    const page = document.createElement('a');
    const range = p.dataset.pages;
    page.href = pdf + '#page=' + range.split('–')[0];
    page.textContent = (range.includes('–') ? 'PDF pp. ' : 'PDF p. ') + range;
    bar.append(permalink, ' · ', page);
    if (chapter) {
      const link = document.createElement('a');
      link.href = '../concordance.html#q=&read=' + Number(chapter[1]) + '.' + p.id.slice(2);
      link.textContent = 'Read in concordance';
      const arabic = document.createElement('a');
      arabic.href = '../arabic.html#e=' + Number(chapter[1]) + '&p=' + p.id.slice(2);
      arabic.textContent = 'Arabic pages';
      bar.append(' · ', arabic, ' · ', link);
    }
    p.prepend(bar);
  }
})();
