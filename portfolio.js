/* The home page and individual case studies share the same reader controls. */
(() => {
  const english = document.documentElement.lang === 'en';
  const canonical = document.querySelector('link[rel=canonical]').href;
  const standalone = document.querySelector('main.case');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // A large screenshot can be read using touch, arrows, a mouse drag or the scrollbar.
  function setupZoom(article) {
    const zoom = article.querySelector('.zoom');
    const image = article.querySelector('.capture');
    const isOpen = () => image.classList.contains('expanded');
    let drag = null;
    let moved = false;
    function expand(open) {
      zoom.setAttribute('aria-expanded', String(open));
      image.classList.toggle('expanded', open);
      if (open) {
        image.setAttribute('tabindex', '0');
        // The AimCodes screenshot shows the key controls on the right.
        image.scrollLeft = image.scrollWidth;
      } else {
        image.removeAttribute('tabindex');
        image.scrollLeft = 0;
      }
    }
    function toggle(event) {
      const opening = !isOpen();
      expand(opening);
      if (opening && event.detail === 0) image.focus({preventScroll:true});
      if (opening && image.getBoundingClientRect().bottom > innerHeight - 50) {
        image.scrollIntoView({block:'center', behavior:'instant'});
      }
    }
    zoom.hidden = false;
    image.classList.add('ready');
    zoom.addEventListener('click', toggle);
    image.addEventListener('click', event => {
      if (!moved) toggle(event);
      moved = false;
    });
    image.addEventListener('pointerdown', event => {
      moved = false;
      if (!isOpen() || event.pointerType !== 'mouse' || event.button !== 0) return;
      if (event.clientY - image.getBoundingClientRect().top >= image.clientHeight) return;
      event.preventDefault();
      drag = {id:event.pointerId, left:image.scrollLeft, x:event.clientX};
      image.setPointerCapture(event.pointerId);
    });
    image.addEventListener('pointermove', event => {
      if (!drag || drag.id !== event.pointerId) return;
      const distance = event.clientX - drag.x;
      if (Math.abs(distance) < 4 && !moved) return;
      moved = true;
      image.scrollLeft = drag.left - distance;
    });
    image.addEventListener('lostpointercapture', () => { drag = null; });
    article.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !isOpen() || event.defaultPrevented) return;
      event.preventDefault();
      expand(false);
      zoom.focus({preventScroll:true});
    });
  }

  // On short screens keep the selected option and as much of the answer as possible together.
  function showExample(article, fromLink) {
    const box = article.querySelector('.example');
    const bar = article.querySelector('.case-bar').getBoundingClientRect();
    const bottom = standalone ? innerHeight : article.getBoundingClientRect().bottom;
    const rect = box.getBoundingClientRect();
    const top = rect.top - bar.bottom - 16;
    const reveal = rect.bottom - bottom + 16;
    // A shared example needs the question above it. An on-page choice only
    // needs the minimum movement that makes its answer visible.
    let distance = Math.min(top, reveal);
    if (fromLink) {
      const figure = article.querySelector('figure').getBoundingClientRect().top - bar.bottom - 16;
      const question = box.closest('.story').getBoundingClientRect().top - bar.bottom - 16;
      distance = figure >= reveal ? figure : Math.min(top, Math.max(question, reveal));
    }
    if (fromLink || distance > 1) {
      (standalone ? window : article).scrollBy({
        top: distance, behavior: fromLink || reduced.matches ? 'instant' : 'smooth'
      });
    }
  }

  function setupExample(article) {
    const box = article.querySelector('.example');
    const language = article.querySelector('.case-language');
    const translation = new URL(language.href);
    const options = [...box.querySelectorAll('input[data-choice]')];
    let frame;
    function use(option, fromLink) {
      const key = option.dataset.choice;
      article.dataset.example = key;
      const next = new URL(translation);
      if (standalone) {
        next.hash = key;
        if (!fromLink) history.replaceState(history.state, '', '#' + key);
      } else {
        next.searchParams.set('example', key);
      }
      language.href = next.href;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (box.getClientRects().length) showExample(article, fromLink);
      });
    }
    // Click also covers tapping an option that was already checked.
    for (const type of ['click', 'change']) {
      box.addEventListener(type, event => {
        if (options.includes(event.target) && event.target.checked) use(event.target, false);
      });
    }
    return key => {
      const option = options.find(input => input.dataset.choice === key);
      if (!option) return false;
      option.checked = true;
      use(option, true);
      return true;
    };
  }

  function setupShare(article) {
    const share = article.querySelector('.share');
    const caption = share.querySelector('span');
    const label = caption.textContent;
    const url = standalone ? canonical : new URL(article.id + '/', canonical).href;
    let reset;
    share.hidden = false;
    share.setAttribute('aria-live','polite');
    share.addEventListener('click', async () => {
      // Never forward query parameters, tracking codes or unrelated fragments.
      const link = url + (article.dataset.example ? '#' + article.dataset.example : '');
      try {
        await navigator.clipboard.writeText(link);
        clearTimeout(reset);
        article.querySelector('.copy-fallback')?.remove();
        caption.textContent = english ? 'Copied' : '已复制';
        share.classList.add('copied');
        reset = setTimeout(() => {
          caption.textContent = label;
          share.classList.remove('copied');
        }, 1800);
      } catch {
        // A selectable fallback stays at the toolbar without resetting reading position.
        let field = article.querySelector('.copy-fallback');
        if (!field) {
          field = document.createElement('input');
          field.className = 'copy-fallback';
          field.readOnly = true;
          field.setAttribute('aria-label', english ? 'Case study link' : '案例链接');
          field.addEventListener('blur', () => field.remove());
          field.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
              event.preventDefault();
              share.focus({preventScroll:true});
            }
          });
          article.querySelector('.case-bar').append(field);
        }
        field.value = link;
        field.focus({preventScroll:true});
        field.select();
      }
    });
  }

  // Print media fits figures to the paper and can reset both scroll axes.
  // Keep the reader's position for the return from the native print preview.
  let printPosition;
  window.addEventListener('beforeprint', () => {
    const page = standalone || document.querySelector('dialog[open] .case:not([hidden])');
    const image = page?.querySelector('.capture.expanded');
    printPosition = { y: scrollY, page, top: page?.scrollTop, image, left: image?.scrollLeft };
  });
  window.addEventListener('afterprint', () => {
    if (!printPosition) return;
    const { y, page, top, image, left } = printPosition;
    printPosition = null;
    requestAnimationFrame(() => {
      if (image) image.scrollLeft = left;
      if (page) page.scrollTop = top;
      if (scrollY !== y) window.scrollTo({ top: y, behavior: 'instant' });
    });
  });

  const examples = new Map();
  const cases = [...document.querySelectorAll('.case')];
  for (const article of cases) {
    const progress = document.createElement('span');
    progress.className = 'reading-progress';
    progress.setAttribute('aria-hidden','true');
    article.querySelector('.case-bar').append(progress);
    setupZoom(article);
    setupShare(article);
    examples.set(article, setupExample(article));
  }
  if (standalone) {
    const follow = () => examples.get(standalone)(location.hash.slice(1));
    window.addEventListener('hashchange', follow);
    if (location.hash) follow();
    return;
  }

  // Older bookmarks should land on the relevant section in either language.
  if (location.hash === '#analysis') {
    history.replaceState(null, '', '#experience');
    document.getElementById('experience').scrollIntoView({behavior:'instant'});
  }
  const nav = document.getElementById('nav');
  const menu = document.querySelector('.menu');
  const language = document.querySelector('header .language');
  const other = language.getAttribute('href');
  const sections = [...nav.querySelectorAll('a[href^="#"]')].map(link => [link, document.querySelector(link.hash)]);
  const homeTitle = document.title;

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
    const visible = current?.[0].hash || '';
    const result = document.getElementById('picknewai');
    const rect = location.hash === '#picknewai' ? result?.getBoundingClientRect() : null;
    const next = other + (rect && rect.top < innerHeight && rect.bottom > 0 ? '#picknewai' : visible);
    if (language.getAttribute('href') !== next) language.setAttribute('href', next);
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
  // Only the screenshot is enlarged. Keep the project result and URL unchanged.
  const preview = document.getElementById('product-image');
  const opener = document.querySelector('.preview-trigger');
  if (preview && opener) {
    const scale = preview.querySelector('.image-scale');
    const panel = preview.querySelector('.image-scroll');
    opener.setAttribute('aria-haspopup', 'dialog');
    opener.setAttribute('aria-controls', preview.id);
    opener.addEventListener('click', event => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      preview.showModal();
      panel.scrollTo(0, 0);
    });
    scale.addEventListener('click', event => {
      const box = scale.getBoundingClientRect();
      const x = event.detail ? (event.clientX - box.left) / box.width : .5;
      const y = event.detail ? (event.clientY - box.top) / box.height : .5;
      const enlarge = scale.getAttribute('aria-pressed') !== 'true';
      scale.setAttribute('aria-pressed', String(enlarge));
      panel.scrollLeft = enlarge ? panel.scrollWidth * x - panel.clientWidth / 2 : 0;
      panel.scrollTop = enlarge ? panel.scrollHeight * y - panel.clientHeight / 2 : 0;
    });
    preview.addEventListener('click', event => {
      if (event.target === preview || event.target.tagName === 'FORM') preview.close();
    });
    preview.addEventListener('close', () => {
      scale.setAttribute('aria-pressed', 'false');
      opener.focus({preventScroll: true});
    });
  }

  const focusLink = slug => document.querySelector('.case-link[href="#' + slug + '"]');
  const toCase = hash => cases.find(item => '#' + item.id === hash);
  let initialLink;
  let lastCase;
  document.body.append(dialog);
  for (const article of cases) {
    dialog.append(article);
    focusLink(article.id).setAttribute('aria-haspopup','dialog');
    article.querySelector('form').hidden = false;
  }

  function sync() {
    const article = toCase(location.hash);
    track();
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
    // The hidden print QR should be ready for Cmd/Ctrl+P only once a case is opened.
    article.querySelector('.paper-address img')?.setAttribute('loading', 'eager');
    article.scrollTop = 0;
    title.focus({preventScroll:true});
    const url = new URL(location.href);
    const example = url.searchParams.get('example');
    if (example && examples.get(article)(example)) {
      url.searchParams.delete('example');
      history.replaceState({...history.state, example, caseId:article.id}, '', url);
    } else if (history.state?.caseId === article.id) {
      examples.get(article)(history.state.example);
    }
  }

  function exitCase(showList = false) {
    if (!lastCase) return;
    const link = initialLink || focusLink(lastCase.id);
    if (history.state?.fromProjects && (!showList || history.state.returnHash === '#projects')) {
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
    const link = e.target.closest('.case-link, .back');
    if (!link) return;
    if (link.classList.contains('back')) {
      e.preventDefault();
      exitCase(true);
    } else if (toCase(link.hash)) {
      e.preventDefault();
      initialLink = link;
      history.pushState({fromProjects:true, returnHash:location.hash}, '', link.hash);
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
