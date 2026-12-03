(() => {
  const root = document.documentElement,
    theme = document.querySelector('#theme'),
    menu = document.querySelector('#menu'),
    nav = document.querySelector('#site-nav');
  const navContainer = nav.closest('.nav');
  const dropdown = nav.querySelector('.dropdown');

  root.classList.add('js');

  function syncTheme() {
    const dark = root.dataset.theme === 'dark';
    theme.textContent = dark ? '☀' : '☾';
    theme.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    theme.setAttribute('aria-pressed', String(dark));
    document.querySelector('meta[name=theme-color]').content = dark ? '#1B1E4A' : '#F4F1EA';
  }

  syncTheme();

  theme.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem('speakup-theme', root.dataset.theme);
    } catch (e) {}
    syncTheme();
  });

  function setMenuOpen(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    if (!open) dropdown.open = false;
  }

  menu.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    setMenuOpen(open);
    const focusTarget = open ? nav.querySelector('a[href]') : menu;
    focusTarget.focus({ preventScroll: true });
  });

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.defaultPrevented || !navContainer.contains(e.target)) return;

    if (dropdown.open && dropdown.contains(e.target)) {
      dropdown.open = false;
      dropdown.querySelector('summary').focus();
    } else if (nav.classList.contains('open') && menu.getClientRects().length) {
      setMenuOpen(false);
      menu.focus();
    } else if (dropdown.open) {
      dropdown.open = false;
    } else {
      return;
    }

    e.preventDefault();
  });

  document.addEventListener('click', e => {
    // The icon renderer can replace the clicked SVG before the event bubbles here.
    const path = e.composedPath();
    if (dropdown.open && !path.includes(dropdown)) dropdown.open = false;
    if (nav.classList.contains('open') && !path.includes(navContainer)) setMenuOpen(false);
  });

  navContainer.closest('.header').classList.add('nav-ready');
  theme.hidden = false;
  menu.hidden = false;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!reduced && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(x => {
      if (x.isIntersecting) {
        x.target.classList.remove('wait');
        observer.unobserve(x.target);
      }
    }), { threshold: .08 });

    document.querySelectorAll('.reveal').forEach(x => {
      if (x.getBoundingClientRect().top > innerHeight) {
        x.classList.add('wait');
        observer.observe(x);
      }
    });
  }

  const progress = document.querySelector('.progress-line');

  function updateProgress() {
    let max = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = (max > 0 ? Math.min(100, scrollY / max * 100) : 0) + '%';
  }

  addEventListener('scroll', updateProgress, { passive: true });
  addEventListener('resize', updateProgress);
  updateProgress();

  const veil = document.querySelector('.transition-veil');

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || reduced || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download')) return;

    let url = new URL(a.href, location.href);

    if (url.origin !== location.origin || url.protocol !== location.protocol || !url.pathname.endsWith('.html') || url.pathname === location.pathname) return;

    e.preventDefault();
    veil.classList.add('active');
    setTimeout(() => location.href = url.href, 210);
  });

  addEventListener('pageshow', () => veil.classList.remove('active'));

  document.querySelectorAll('[data-tabs]').forEach(group => {
    const tablist = group.querySelector('[role=tablist]');
    const buttons = [...tablist.querySelectorAll('[role=tab]')];
    const panels = buttons.map(button =>
      document.getElementById(button.getAttribute('aria-controls'))
    );

    function pick(b, focus = false) {
      buttons.forEach((x, i) => {
        const selected = x === b;
        x.setAttribute('aria-selected', String(selected));
        x.tabIndex = selected ? 0 : -1;
        panels[i].hidden = !selected;
      });
      if (focus) b.focus();
    }

    buttons.forEach((b, i) => {
      panels[i].setAttribute('role', 'tabpanel');
      panels[i].setAttribute('aria-labelledby', b.id);
      b.addEventListener('click', () => pick(b));

      b.addEventListener('keydown', e => {
        let k = {
          ArrowRight: (i + 1) % buttons.length,
          ArrowLeft: (i + buttons.length - 1) % buttons.length,
          Home: 0,
          End: buttons.length - 1
        }[e.key];

        if (k !== undefined) {
          e.preventDefault();
          pick(buttons[k], true);
        }
      });
    });

    pick(buttons.find(b => b.getAttribute('aria-selected') === 'true') || buttons[0]);
    tablist.hidden = false;
  });

  document.querySelectorAll('[data-filter]').forEach(g => {
    g.addEventListener('click', e => {
      const b = e.target.closest('button[data-value]');
      if (!b) return;

      g.querySelectorAll('button').forEach(x =>
        x.setAttribute('aria-pressed', String(x === b))
      );

      document.querySelectorAll('[data-status]').forEach(x =>
        x.hidden = b.dataset.value !== 'all' && x.dataset.status !== b.dataset.value
      );
    });
  });

  document.querySelectorAll('[data-session]').forEach(b =>
    b.addEventListener('click', () => {
      document.querySelectorAll('[data-session]').forEach(x =>
        x.setAttribute('aria-pressed', String(x === b))
      );

      document.querySelector('#session-detail').textContent = b.dataset.session;
    })
  );

  document.querySelectorAll('[data-mailform]').forEach(form => {
    // Keep these controls out of native form submissions.
    const fields = [...form.querySelectorAll('[data-mail-field]')];
    const status = form.querySelector('[data-form-status]');

    form.addEventListener('submit', e => {
      e.preventDefault();

      const lines = fields.map(field => field.dataset.mailField + ': ' + field.value);

      location.href = 'mailto:theprojectspeakup@gmail.com?subject=' +
        encodeURIComponent(form.dataset.mailform) +
        '&body=' + encodeURIComponent(lines.join('\n\n'));

      status.textContent =
        'Your email app should open with a draft. Review and send it there. If it does not open, email us directly.';
    });
    form.hidden = false;
  });
})();
/* V3 - Replace text arrows with SVG icons */
(() => {
  const paths = {
    '\u2197': 'M7 17 17 7 M7 7h10v10',
    '\u2192': 'M5 12h14 M12 5l7 7-7 7',
    '\u2193': 'M12 5v14 M5 12l7 7 7-7'
  };

  document.querySelectorAll(
    'a, button, .arrow, .connector'
  ).forEach(element => {
    [...element.childNodes].forEach(node => {
      if (node.nodeType !== Node.TEXT_NODE) return;

      const parts = node.textContent.split(
        /([\u2197\u2192\u2193])/g
      );

      if (parts.length === 1) return;

      const fragment = document.createDocumentFragment();

      parts.forEach(part => {
        if (!paths[part]) {
          fragment.append(document.createTextNode(part));
          return;
        }

        const ns = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(ns, 'svg');

        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('width', '1.1em');
        svg.setAttribute('height', '1.1em');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '1.8');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.setAttribute('aria-hidden', 'true');
        svg.style.verticalAlign = '-0.15em';
        svg.style.flexShrink = '0';

        const path = document.createElementNS(ns, 'path');
        path.setAttribute('d', paths[part]);

        svg.append(path);
        fragment.append(svg);
      });

      node.replaceWith(fragment);
    });
  });
})();
/* V3 - Scroll-driven logo assembly */
(() => {
  const main = document.querySelector('#main');
  const hero = main?.querySelector('.hero');
  const oldArt = hero?.querySelector('.hero-art');

  // Run on the homepage only.
  if (!main || !hero || !oldArt) return;
  if (main.querySelector('.logo-story')) return;

  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const style = document.createElement('style');

  style.textContent = `
    .logo-story {
      width: min(1360px, calc(100% - 88px));
      margin: auto;
      display: grid;
      grid-template-columns: 1.15fr 1fr;
      gap: 48px;
      align-items: start;
    }

    .logo-story-stage {
      grid-column: 2;
      grid-row: 1;
      position: sticky;
      top: calc(var(--story-header, 90px) + 18px);
      height: min(65vh, 520px);
      align-self: start;
      overflow: hidden;
      isolation: isolate;
    }

    .logo-story-copy {
      grid-column: 1;
      grid-row: 1;
      min-width: 0;
    }

    .logo-story-copy .wrap {
      width: 100%;
      margin-inline: 0;
    }

    .logo-story-copy .hero {
      display: block;
      padding-top: 85px;
      padding-bottom: 65px;
    }

    .logo-story-copy .hero h1 {
      font-size: clamp(43px, 4.7vw, 76px);
    }

    .logo-story-copy .section-head {
      grid-template-columns: 1fr;
      gap: 15px;
    }

    .logo-story-copy .stat strong {
      font-size: clamp(28px, 3vw, 44px);
    }

    .logo-story-copy .cta {
      grid-template-columns: 1fr;
    }

    .logo-story-copy .cta img {
      display: none;
    }

    .logo-assembly {
      position: absolute;
      top: 50%;
      left: 0;
      width: 100%;
      aspect-ratio: 2000 / 756;
      transform-origin: center;
      will-change: transform;
    }

    .logo-piece {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: contain;
      pointer-events: none;
      user-select: none;
      will-change: transform, opacity, clip-path;
    }

    .logo-piece.bubble {
      clip-path: inset(0 0 0 66%);
    }

    .logo-piece.speak {
      clip-path: inset(12% 34% 0 0);
    }

    .logo-piece.project {
      clip-path: inset(0 34% 88% 0);
    }

    @media (max-width: 960px) {
      .logo-story {
        display: block;
        width: calc(100% - 36px);
      }

      .logo-story-stage {
        top: var(--story-header, 78px);
        height: clamp(155px, 28vh, 230px);
        background: var(--bg);
        z-index: 8;
        border-bottom: 1px solid var(--rule);
      }

      .logo-story-copy .hero {
        padding-top: 35px;
        padding-bottom: 40px;
      }

      .logo-story-copy .hero h1 {
        font-size: clamp(40px, 9vw, 68px);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .logo-story-stage {
        position: relative;
        top: auto;
      }
    }
  `;

  document.head.append(style);

  const story = document.createElement('div');
  story.className = 'logo-story';

  const copy = document.createElement('div');
  copy.className = 'logo-story-copy';

  const stage = document.createElement('div');
  stage.className = 'logo-story-stage';
  stage.setAttribute('role', 'img');
  stage.setAttribute('aria-label', 'Project SpeakUp logo');

  stage.innerHTML = `
    <div class="logo-assembly" aria-hidden="true">
      <img class="logo-piece bubble" alt="">
      <img class="logo-piece speak" alt="">
      <img class="logo-piece project" alt="">
      <img class="logo-piece complete" alt="">
    </div>
  `;

  const assembly = stage.querySelector('.logo-assembly');
  const bubble = stage.querySelector('.bubble');
  const speak = stage.querySelector('.speak');
  const project = stage.querySelector('.project');
  const complete = stage.querySelector('.complete');

  function updateLogoTheme() {
    const file = root.dataset.theme === 'dark'
      ? 'SpeakUp_Logo_Reversed.png'
      : 'SpeakUp_Logo_Primary.png';

    stage.querySelectorAll('img').forEach(img => {
      img.src = 'assets/brand/' + file;
    });
  }

  updateLogoTheme();

  // Rearrange the homepage without removing its content.
  [...main.children].forEach(section => {
    copy.append(section);
  });

  story.append(stage, copy);
  main.append(story);
  oldArt.remove();

  const themeObserver = new MutationObserver(updateLogoTheme);

  themeObserver.observe(root, {
    attributes: true,
    attributeFilter: ['data-theme']
  });

  const clamp = n => Math.max(0, Math.min(1, n));

  function ease(n) {
    n = clamp(n);
    return n * n * (3 - 2 * n);
  }

  let pending = false;

  function render() {
    pending = false;

    const header = document.querySelector('.header');
    const headerHeight = header?.offsetHeight || 78;

    story.style.setProperty(
      '--story-header',
      headerHeight + 'px'
    );

    const bounds = main.getBoundingClientRect();

    const start = scrollY + bounds.top - headerHeight;
    const end = scrollY + bounds.bottom - innerHeight;

    const progress = reduced.matches
      ? 1
      : clamp((scrollY - start) / Math.max(1, end - start));

    const movement = ease((progress - 0.15) / 0.55);
    const wordReveal = ease((progress - 0.25) / 0.45);
    const projectReveal = ease((progress - 0.70) / 0.30);

    const initialScale = Math.max(
      1,
      Math.min(
        2.1,
        stage.clientHeight /
        (stage.clientWidth * 0.378) * 0.95
      )
    );

    const scale = 1 + (initialScale - 1) * (1 - movement);

    const shift = -33 * scale * (1 - movement);

    assembly.style.transform =
      `translateY(-50%) translateX(${shift}%) scale(${scale})`;

    speak.style.opacity = wordReveal;

    speak.style.clipPath =
      `inset(12% ${100 - 66 * wordReveal}% 0 0)`;

    speak.style.transform =
      `translateX(${-12 * (1 - wordReveal)}px)`;

    project.style.opacity = projectReveal;

    project.style.transform =
      `translateY(${-18 * (1 - projectReveal)}px)`;

    const finished = progress >= 0.999;

    complete.style.opacity = finished ? 1 : 0;
    bubble.style.opacity = finished ? 0 : 1;

    if (finished) {
      speak.style.opacity = 0;
      project.style.opacity = 0;
      assembly.style.transform =
        'translateY(-50%) scale(1)';
    }
  }

  function scheduleRender() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(render);
    }
  }

  addEventListener('scroll', scheduleRender, {
    passive: true
  });

  addEventListener('resize', scheduleRender);
  addEventListener('load', scheduleRender);

  reduced.addEventListener?.('change', scheduleRender);

  scheduleRender();
})();
/* V3 - Interactive core team spotlight */
(() => {
  const profiles = [...document.querySelectorAll('main .profile')];

  if (!profiles.length || !window.HTMLDialogElement) return;

  const grid = profiles[0].parentElement;
  grid.classList.add('speakup-team-grid');

  const style = document.createElement('style');

  style.textContent = `
    main .speakup-team-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 30px;
    }

    main .speakup-team-grid .profile {
      padding: 0;
      border: 0;
      min-height: 0;
      background: transparent;
      grid-column: auto;
    }

    .team-member-button {
      display: flex;
      flex-direction: column;
      width: 100%;
      padding: 0;
      border: 0;
      background: transparent;
      color: var(--ink);
      text-align: left;
      font: inherit;
      cursor: pointer;
    }

    .team-portrait {
      position: relative;
      display: grid;
      place-items: center;
      width: 100%;
      aspect-ratio: 4 / 5;
      overflow: hidden;
      background: var(--panel);
      margin-bottom: 20px;
    }

    .team-portrait .portrait-initials {
      font: 800 clamp(45px, 7vw, 85px) var(--head);
      color: var(--ink);
      transition: transform .5s ease;
    }

    .team-portrait img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      filter: grayscale(100%);
      transition:
        transform .65s cubic-bezier(.22, 1, .36, 1),
        filter .5s ease;
    }

    .team-portrait::after {
      content: "";
      position: absolute;
      inset: 0 0 auto;
      height: 5px;
      background: var(--red);
      transform: scaleX(0);
      transform-origin: left;
      transition: transform .45s ease;
    }

    .team-member-name {
      font: 700 clamp(21px, 2.4vw, 30px)/1.15 var(--head);
      letter-spacing: -.025em;
      transition: color .25s ease;
    }

    .team-member-role {
      color: var(--link);
      font-size: 15px;
      font-weight: 700;
      margin-top: 9px;
    }

    .team-member-action {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 18px;
      font-size: 14px;
      color: var(--muted);
    }

    .team-member-action svg {
      transition: transform .3s ease;
    }

    .team-member-button:focus-visible
    .team-portrait::after {
      transform: scaleX(1);
    }

    .team-member-button:focus-visible
    .team-portrait img {
      filter: grayscale(0);
    }

    .team-spotlight {
      width: min(850px, calc(100vw - 32px));
      max-width: none;
      max-height: 90dvh;
      padding: 0;
      border: 1px solid var(--rule);
      background: var(--bg);
      color: var(--ink);
      overflow: auto;
    }

    .team-spotlight::backdrop {
      background: rgba(18, 20, 47, .78);
      backdrop-filter: blur(7px);
    }

    .team-spotlight[open] {
      animation: spotlightIn .4s
        cubic-bezier(.22, 1, .36, 1) both;
    }

    .team-spotlight-inner {
      display: grid;
      grid-template-columns: 1fr 1.2fr;
      position: relative;
      border-top: 5px solid var(--red);
    }

    .team-spotlight-portrait {
      position: relative;
      display: grid;
      place-items: center;
      min-height: 400px;
      background: var(--panel);
      overflow: hidden;
    }

    .team-spotlight-portrait span {
      font: 800 80px var(--head);
    }

    .team-spotlight-portrait img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .team-spotlight-content {
      padding: 65px 35px 40px;
    }

    .team-spotlight-role {
      font-weight: 700;
      color: var(--link);
      margin-bottom: 15px;
    }

    .team-spotlight-content h2 {
      font-size: clamp(32px, 4vw, 48px);
      margin-bottom: 25px;
    }

    .team-spotlight-close {
      position: absolute;
      top: 14px;
      right: 14px;
      z-index: 3;
      background: var(--bg);
    }

    @keyframes spotlightIn {
      from {
        opacity: 0;
        transform: translateY(18px) scale(.98);
      }
      to {
        opacity: 1;
        transform: none;
      }
    }

    @media (hover: hover) and (pointer: fine) {
      .team-member-button:hover .team-portrait img {
        transform: scale(1.05);
        filter: grayscale(0);
      }

      .team-member-button:hover .portrait-initials {
        transform: scale(1.06);
      }

      .team-member-button:hover .team-portrait::after {
        transform: scaleX(1);
      }

      .team-member-button:hover .team-member-name {
        color: var(--link);
      }

      .team-member-button:hover .team-member-action svg {
        transform: translate(4px, -4px);
      }
    }

    @media (max-width: 700px) {
      main .speakup-team-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 24px 16px;
      }

      .team-spotlight-inner {
        grid-template-columns: 1fr;
      }

      .team-spotlight-portrait {
        min-height: 0;
        aspect-ratio: 4 / 3;
      }

      .team-spotlight-content {
        padding: 30px 24px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .team-member-button *,
      .team-portrait::after,
      .team-spotlight {
        animation: none !important;
        transition: none !important;
      }
    }
  `;

  document.head.append(style);

  const dialog = document.createElement('dialog');
  dialog.className = 'team-spotlight';
  dialog.setAttribute('aria-labelledby', 'spotlight-name');

  dialog.innerHTML = `
    <div class="team-spotlight-inner">
      <button class="icon-btn team-spotlight-close"
        type="button" aria-label="Close profile" autofocus>
        <svg width="22" height="22" viewBox="0 0 24 24"
          fill="none" stroke="currentColor"
          stroke-width="1.8" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18"/>
        </svg>
      </button>

      <div class="team-spotlight-portrait"
        aria-hidden="true"></div>

      <div class="team-spotlight-content">
        <p class="team-spotlight-role"></p>
        <h2 id="spotlight-name"></h2>
        <div class="dash"></div>
        <p class="team-spotlight-bio"></p>
      </div>
    </div>
  `;

  document.body.append(dialog);

  dialog.querySelector('.team-spotlight-close')
    .addEventListener('click', () => dialog.close());

  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });

  let previousOverflow = '';
  let lastButton = null;

  dialog.addEventListener('close', () => {
    document.body.style.overflow = previousOverflow;
    lastButton?.focus();
  });

  const portraitFiles = {
    'Karanjot Singh Bagga': 'karanjot.webp',
    'Anwita Sreepuvada': 'anwita.webp',
    'Pritika Ajwani': 'pritika.webp'
  };

  function createPortrait(container, initials, file) {
    container.replaceChildren();

    const placeholder = document.createElement('span');
    placeholder.className = 'portrait-initials';
    placeholder.textContent = initials;
    container.append(placeholder);

    if (!file) return;

    const image = new Image();
    image.alt = '';

    image.onload = () => container.append(image);
    image.src = 'assets/team/' + file;
  }

  profiles.forEach(profile => {
    const name = profile.querySelector('h3').textContent;
    const role = profile.querySelector('.role').textContent;
    const initials = profile.querySelector('.initials').textContent;
    const bio = profile.querySelector('p:last-child').textContent;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'team-member-button';
    button.setAttribute('aria-haspopup', 'dialog');

    button.innerHTML = `
      <span class="team-portrait" aria-hidden="true"></span>
      <span class="team-member-name"></span>
      <span class="team-member-role"></span>
      <span class="team-member-action">
        View profile
        <svg width="17" height="17" viewBox="0 0 24 24"
          fill="none" stroke="currentColor"
          stroke-width="1.8" aria-hidden="true">
          <path d="M7 17L17 7M7 7h10v10"/>
        </svg>
      </span>
    `;

    button.querySelector('.team-member-name').textContent = name;
    button.querySelector('.team-member-role').textContent = role;

    createPortrait(
      button.querySelector('.team-portrait'),
      initials,
      portraitFiles[name]
    );

    profile.replaceChildren(button);

    button.addEventListener('click', () => {
      lastButton = button;

      createPortrait(
        dialog.querySelector('.team-spotlight-portrait'),
        initials,
        portraitFiles[name]
      );

      dialog.querySelector('#spotlight-name').textContent = name;
      dialog.querySelector('.team-spotlight-role').textContent = role;
      dialog.querySelector('.team-spotlight-bio').textContent = bio;

      previousOverflow = document.body.style.overflow;
      dialog.showModal();
      document.body.style.overflow = 'hidden';
    });
  });
})();
/* V3 - Remove organisational chart */
(() => {
  const org = document.querySelector('main .org');

  if (org) {
    org.closest('section')?.remove();
  }
})();
/* V3 - Cinematic page transitions */
(() => {
  const style = document.createElement('style');

  style.textContent = `
    .transition-veil {
      opacity: 1;
      background: #1B1E4A;
      transform: translateY(101%);
      transition: transform .2s cubic-bezier(.76, 0, .24, 1);
    }

    .transition-veil::before {
      content: "";
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 6px;
      background: #D21319;
    }

    .transition-veil.active {
      transform: translateY(0);
    }

    .transition-veil img {
      width: 120px;
    }

    .page-in {
      animation: speakupPageEntrance .65s
        cubic-bezier(.22, 1, .36, 1) both;
    }

    @keyframes speakupPageEntrance {
      from {
        opacity: 0;
        translate: 0 12px;
      }

      to {
        opacity: 1;
        translate: 0 0;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .transition-veil {
        display: none;
      }

      .page-in {
        animation: none;
      }
    }
  `;

  document.head.append(style);
})();
/* V4.6 - Official interactive component library */
(() => {
  const root = document.documentElement;
  const theme = document.querySelector('#theme');
  const menu = document.querySelector('#menu');

  const icons = {
    moon: '<path d="M20.9 13.3A9 9 0 0 1 10.7 3.1 9 9 0 1 0 20.9 13.3Z"/>',

    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"/>',

    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',

    close: '<path d="M6 6l12 12M18 6 6 18"/>'
  };

  function setIcon(element, name) {
    if (!element) return;

    element.innerHTML = `
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true">
        ${icons[name]}
      </svg>
    `;
  }

  function updateThemeIcon() {
    setIcon(
      theme,
      root.dataset.theme === 'dark'
        ? 'sun'
        : 'moon'
    );
  }

  function updateMenuIcon() {
    setIcon(
      menu,
      menu?.getAttribute('aria-expanded') === 'true'
        ? 'close'
        : 'menu'
    );
  }

  updateThemeIcon();
  updateMenuIcon();

  new MutationObserver(updateThemeIcon).observe(root, {
    attributes: true,
    attributeFilter: ['data-theme']
  });

  if (menu) {
    new MutationObserver(updateMenuIcon).observe(menu, {
      attributes: true,
      attributeFilter: ['aria-expanded']
    });
  }

  /* Standardise existing SVG icons */

  document.querySelectorAll(
    '.btn svg, .arrow svg, .icon-btn svg, ' +
    '.team-member-action svg, .connector svg'
  ).forEach(svg => {
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '24');
    svg.setAttribute('height', '24');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
  });

  /* One Crimson accent button per page */

  const accents = [
    ...document.querySelectorAll('.btn.accent')
  ];

  const primary =
    document.querySelector('main .btn.accent') ||
    accents[0];

  accents.forEach(button => {
    if (button === primary) return;

    button.classList.remove('accent');
    button.classList.add('outline');
  });

  /* Component styling */

  const style = document.createElement('style');

  style.textContent = `
    .btn {
      min-height: 52px;
      padding: 12px 24px;
      border-radius: 999px;
      font: 700 16px/24px var(--head);
      gap: 8px;
      text-decoration: none;
    }

    .icon-btn {
      width: 44px;
      height: 44px;
      flex-shrink: 0;
      border-radius: 50%;
      transition:
        background .25s ease,
        color .25s ease,
        border-color .25s ease,
        transform .25s ease;
    }

    .icon-btn svg {
      width: 24px;
      height: 24px;
      stroke-width: 2;
      transition: transform .3s ease;
    }

    .icon-btn:active {
      transform: scale(.94);
    }

    .btn svg,
    .arrow svg,
    .team-member-action svg {
      width: 24px;
      height: 24px;
      stroke-width: 2;
      flex-shrink: 0;
    }

    /* Accessible editorial hyperlinks */

    main a:not(.btn):not(.card-link):not(.brand) {
      color: var(--link);
      text-decoration: underline;
      text-decoration-thickness: 1.5px;
      text-underline-offset: 4px;
      overflow-wrap: anywhere;
      transition:
        text-underline-offset .25s ease,
        text-decoration-thickness .25s ease;
    }

    .footer a:not(.brand) {
      color: var(--link);
      text-decoration: underline;
      text-underline-offset: 4px;
    }

    [data-theme="dark"] .footer a:not(.brand) {
      color: #FF4A4F;
    }

    main .cta a:not(.btn) {
      color: #FF4A4F;
    }

    main .cta .btn.outline {
      color: #F4F1EA;
      border-color: #F4F1EA;
      --hover-fill: #12142F;
    }

    /* Preserve official Crimson accent */

    main .cta .btn.accent {
      background: #D21319;
      color: #FFFFFF;
      border-color: transparent;
      --hover-fill: #B5101A;
    }

    /* Consistent form controls */

    .contact-form {
      gap: 24px;
    }

    .contact-form label {
      gap: 8px;
    }

    .contact-form input,
    .contact-form textarea,
    .contact-form select {
      border-radius: 14px 14px 14px 6px;
      padding: 12px 16px;
      min-height: 52px;
      font: 400 16px/26px var(--body);
    }

    @media (hover: hover) and (pointer: fine) {

      .icon-btn:hover {
        color: var(--link);
        border-color: var(--link);
      }

      .icon-btn:hover svg {
        transform: scale(1.08);
      }

      main a:not(.btn):not(.card-link):not(.brand):hover,
      .footer a:not(.brand):hover {
        text-underline-offset: 8px;
        text-decoration-thickness: 2px;
      }

      .btn:hover svg {
        transform: translate(3px, -2px);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .icon-btn,
      .icon-btn svg,
      .btn,
      .btn svg {
        transition: none;
        transform: none !important;
      }
    }
  `;

  document.head.append(style);
})();
/* V4.9 - Page-specific brand components */

(() => {

  const main = document.querySelector('#main');

  if (!main) return;

  const page = location.pathname.split('/').pop();

  const cards = [...main.querySelectorAll('.card')];

  function findCard(heading) {
    return cards.find(card =>
      card.querySelector('h3')?.textContent.trim()
      === heading
    );
  }

  /* About us */

  if (page === 'about.html') {

    findCard('Our mission')?.classList.add(
      'brand-panel',
      'mission-panel'
    );

    findCard('Our vision')?.classList.add(
      'brand-panel',
      'vision-panel'
    );

    findCard(
      'It began at Rainbow Vistas Rock Garden.'
    )?.classList.add('origin-panel');
  }

  /* Collaborations */

  if (page === 'collaborations.html') {

    const card = findCard('UNISON by SWIS Foundation');

    if (card) {

      card.classList.add('collaboration-panel');

      const credit = document.createElement('p');

      credit.className = 'collaboration-credit';

      credit.textContent =
        'Supported by UNISON by SWIS Foundation';

      if (!card.querySelector('.collaboration-credit')) {
        card.append(credit);
      }
    }
  }

  /* Gallery */

  if (page === 'gallery.html') {

    findCard(
      'Our gallery is being prepared.'
    )?.classList.add('gallery-panel');
  }

  /* Partnership prospectus */

  if (page === 'partner.html') {

    findCard(
      'Partnership prospectus'
    )?.classList.add('prospectus-panel');
  }

  /* Clarify homepage audience */

  const hero = main.querySelector('.hero');

  if (hero) {

    const intro = hero.querySelector('.intro');

    if (intro && !hero.querySelector('.audience-intro')) {

      const audience = document.createElement('p');

      audience.className = 'audience-intro muted';

      audience.textContent =
        'Practical English communication support for frontline workers.';

      audience.style.marginTop = '16px';
      audience.style.fontSize = '16px';
      audience.style.lineHeight = '26px';

      intro.after(audience);
    }
  }

})();
