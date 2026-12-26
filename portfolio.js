/* Progressive enhancement for navigation, case reading and screenshot details. */
(() => {
  const nav = document.getElementById('nav');
  const menu = document.querySelector('.menu');
  const language = document.querySelector('header .language');
  const other = language.getAttribute('href');
  const english = document.documentElement.lang === 'en';
  const cases = [...document.querySelectorAll('.case')];
  const sections = [...nav.querySelectorAll('a')].map(link => [link, document.querySelector(link.hash)]);
  const homeTitle = document.title;
  const pageURL = document.querySelector('link[rel=canonical]').href;

  function collapse() {
    menu.setAttribute('aria-expanded', 'false');
  }
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') === 'true';
    if (!open) {
      menu.setAttribute('aria-expanded', 'true');
      nav.querySelector('a').focus({preventScroll: true});
    } else {
      collapse();
    }
  });
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) collapse();
  });
  document.addEventListener('focusin', e => {
    if (!nav.contains(e.target) && !menu.contains(e.target)) collapse();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      collapse();
      menu.focus();
    }
  });
  if (CSS.supports('selector(:has(*))')) menu.hidden = false;

  function activeSection() {
    const top = Math.min(205, window.innerHeight * .32);
    const end = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3;
    const current = end ? sections.at(-1) : sections.filter(([, el]) => el.getBoundingClientRect().top <= top).pop();
    for (const [link] of sections) {
      if (link === current?.[0]) {
        if (!link.hasAttribute('aria-current')) link.setAttribute('aria-current', 'location');
      } else if (link.hasAttribute('aria-current')) {
        link.removeAttribute('aria-current');
      }
    }
  }
  let frame = 0;
  function track() {
    if (!frame) frame = requestAnimationFrame(() => {
      activeSection();
      frame = 0;
    });
  }
  window.addEventListener('scroll', track, {passive: true});
  window.addEventListener('resize', track);
  window.addEventListener('pageshow', track);
  track();

  const dialog = document.createElement('dialog');
  if (!dialog.showModal) return;
  const focusLink = slug => document.querySelector('.case-link[href="#' + slug + '"]');
  const toCase = hash => cases.find(item => '#' + item.id === hash);
  let initialLink;
  let lastCase;
  document.body.append(dialog);
  for (const article of cases) {
    dialog.append(article);
    focusLink(article.id).setAttribute('aria-haspopup','dialog');
    article.querySelector('form').hidden = false;
    // Keep the source interface readable on a phone. Its controls are on the right.
    const zoom = article.querySelector('.zoom');
    const capture = article.querySelector('.capture');
    function expand(expanded) {
      zoom.setAttribute('aria-expanded', String(expanded));
      capture.classList.toggle('expanded', expanded);
      if (expanded) {
        capture.setAttribute('tabindex','0');
        capture.scrollLeft = capture.scrollWidth;
      } else {
        capture.removeAttribute('tabindex');
        capture.scrollLeft = 0;
      }
    }
    zoom.hidden = false;
    capture.classList.add('ready');
    function toggleZoom(e) {
      const opening = !capture.classList.contains('expanded');
      expand(opening);
      if (opening && e.detail === 0) capture.focus({preventScroll:true});
      if (opening && capture.getBoundingClientRect().bottom > innerHeight - 50) {
        capture.scrollIntoView({block:'center',behavior:'instant'});
      }
    }
    zoom.addEventListener('click', toggleZoom);
    capture.addEventListener('click', toggleZoom);
    capture.addEventListener('keydown', e => {
      if (e.key === 'Escape' && capture.classList.contains('expanded')) {
        e.preventDefault();
        expand(false);
        zoom.focus({preventScroll: true});
      }
    });

    const share = article.querySelector('.share');
    share.hidden = false;
    share.setAttribute('aria-live','polite');
    const caption = share.querySelector('span');
    const label = caption.textContent;
    let reset;
    share.addEventListener('click', async () => {
      const url = pageURL + '#' + article.id;
      try {
        await navigator.clipboard.writeText(url);
        clearTimeout(reset);
        article.querySelector('.copy-fallback')?.remove();
        caption.textContent = english ? 'Copied' : '已复制';
        share.classList.add('copied');
        reset = setTimeout(() => {
          caption.textContent = label;
          share.classList.remove('copied');
        }, 1800);
      } catch {
        // If clipboard access is unavailable, keep a selectable address.
        let field = article.querySelector('.copy-fallback');
        if (!field) {
          field = document.createElement('input');
          field.className = 'copy-fallback';
          field.readOnly = true;
          field.setAttribute('aria-label', english ? 'Case study link' : '案例链接');
          article.querySelector('.reader').prepend(field);
        }
        field.value = url;
        article.scrollTop = 0;
        field.focus({preventScroll:true});
        field.select();
      }
    });
  }

  function sync() {
    const article = toCase(location.hash);
    const known = article || location.hash === '#brands' || sections.some(([a]) => a.hash === location.hash);
    language.setAttribute('href', other + (known ? location.hash : ''));
    if (!article) {
      document.documentElement.classList.remove('reading');
      if (dialog.open) dialog.close();
      if (lastCase) {
        document.title = homeTitle;
        const origin = initialLink;
        initialLink = lastCase = null;
        if (origin) {
          origin.focus({preventScroll:true});
          requestAnimationFrame(() => {
            const el = document.activeElement;
            if (!dialog.open && (el === document.body || el.matches('section:target'))) {
              origin.focus({preventScroll:true});
            }
          });
        }
      }
      return;
    }
    if (article === lastCase && dialog.open) return;
    lastCase = article;
    for (const item of cases) {
      item.hidden = item !== article;
      const zoom = item.querySelector('.zoom[aria-expanded="true"]');
      if (zoom) zoom.click();
    }
    const title = article.querySelector('h2');
    document.title = article.querySelector('.label').textContent + ' · ' + homeTitle;
    dialog.setAttribute('aria-labelledby', title.id);
    document.documentElement.classList.add('reading');
    if (!dialog.open) dialog.showModal();
    article.scrollTop = 0;
    title.focus({preventScroll:true});
  }

  function exitCase(showList = false) {
    if (!lastCase) return;
    const link = initialLink || focusLink(lastCase.id);
    if (!showList && history.state?.fromProjects) {
      history.back();
      return;
    }
    history.replaceState(null, '', '#projects');
    sync();
    document.getElementById('projects').scrollIntoView({behavior:'instant'});
    link.focus({preventScroll:true});
  }
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('.case-link, .next, .back');
    if (!link) return;
    if (link.classList.contains('back')) {
      e.preventDefault();
      exitCase(true);
    } else if (toCase(link.hash)) {
      e.preventDefault();
      if (dialog.open) {
        history.replaceState(history.state, '', link.hash);
      } else {
        initialLink = link;
        history.pushState({fromProjects:true}, '', link.hash);
      }
      sync();
    }
  });
  dialog.addEventListener('cancel', e => {
    e.preventDefault();
    exitCase();
  });
  dialog.addEventListener('submit', e => {
    e.preventDefault();
    exitCase();
  });
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const b = dialog.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) exitCase();
  });
  function onNavigation() {
    sync();
    // Native fragment navigation can reset focus after the first showModal().
    requestAnimationFrame(() => {
      if (dialog.open && (document.activeElement === lastCase || !dialog.contains(document.activeElement))) {
        lastCase.querySelector('h2').focus({preventScroll:true});
      }
    });
  }
  window.addEventListener('hashchange', onNavigation);
  window.addEventListener('popstate', onNavigation);
  window.addEventListener('pageshow', onNavigation);
  sync();
})();
