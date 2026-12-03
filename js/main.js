(() => {
  const root = document.documentElement,
    theme = document.querySelector('#theme'),
    menu = document.querySelector('#menu'),
    nav = document.querySelector('#site-nav');
  const navContainer = nav.closest('.nav');
  const dropdown = nav.querySelector('.dropdown');

  root.classList.add('js');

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

  function syncTheme() {
    const dark = root.dataset.theme === 'dark';
    setIcon(theme, dark ? 'sun' : 'moon');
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
    setIcon(menu, open ? 'close' : 'menu');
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

  setMenuOpen(false);
  navContainer.closest('.header').classList.add('nav-ready');
  theme.hidden = false;
  menu.hidden = false;

  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');

  if (!motionPreference.matches && 'IntersectionObserver' in window) {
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

  const veil = document.querySelector('.transition-veil');

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || motionPreference.matches || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download')) return;

    let url = new URL(a.href, location.href);

    const home = new URL('./', location.href).pathname;
    const isPage = url.pathname === home || url.pathname.endsWith('.html');
    if (url.origin !== location.origin || !isPage || url.pathname === location.pathname) return;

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


  const dialog = document.createElement('dialog');
  dialog.className = 'team-spotlight';
  dialog.setAttribute('aria-labelledby', 'spotlight-name');

  dialog.innerHTML = `
    <div class="team-spotlight-inner">
      <button class="icon-btn team-spotlight-close"
        type="button" aria-label="Close profile" autofocus>
        <svg width="24" height="24" viewBox="0 0 24 24"
          fill="none" stroke="currentColor"
          stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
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

  function createInitials(initials) {
    const placeholder = document.createElement('span');
    placeholder.className = 'portrait-initials';
    placeholder.textContent = initials;
    return placeholder;
  }

  profiles.forEach((profile, index) => {
    const heading = profile.querySelector('h2');
    const name = heading.textContent;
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
        <svg width="24" height="24" viewBox="0 0 24 24"
          fill="none" stroke="currentColor"
          stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M7 17L17 7M7 7h10v10"/>
        </svg>
      </span>
    `;

    const nameLabel = button.querySelector('.team-member-name');
    nameLabel.id = 'team-member-' + (index + 1);
    nameLabel.textContent = name;
    button.querySelector('.team-member-role').textContent = role;

    button.querySelector('.team-portrait').append(createInitials(initials));
    heading.className = 'profile-heading';
    heading.setAttribute('aria-labelledby', nameLabel.id);
    heading.replaceChildren(button);
    profile.replaceChildren(heading);

    button.addEventListener('click', () => {
      lastButton = button;

      dialog.querySelector('.team-spotlight-portrait').replaceChildren(createInitials(initials));

      dialog.querySelector('#spotlight-name').textContent = name;
      dialog.querySelector('.team-spotlight-role').textContent = role;
      dialog.querySelector('.team-spotlight-bio').textContent = bio;

      previousOverflow = document.body.style.overflow;
      dialog.showModal();
      document.body.style.overflow = 'hidden';
    });
  });
})();
