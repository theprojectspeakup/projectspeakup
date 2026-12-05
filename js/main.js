(() => {
  const root = document.documentElement,
    theme = document.querySelector('#theme'),
    menu = document.querySelector('#menu'),
    nav = document.querySelector('#site-nav');
  const navContainer = nav.closest('.nav');
  const dropdown = nav.querySelector('.dropdown');
  const compactNavigation = matchMedia('(max-width: 77.5rem)');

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
    nav.inert = compactNavigation.matches && !open;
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
  compactNavigation.addEventListener?.('change', () => setMenuOpen(false));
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
  veil.hidden = false;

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
/* Scroll-driven assembly of the original logo artwork. */
(() => {
  const stage = document.querySelector('.logo-story-stage');
  if (!stage) return;

  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const originals = {
    light: stage.querySelector('.logo-light'),
    dark: stage.querySelector('.logo-dark')
  };
  const assembly = document.createElement('div');
  assembly.className = 'logo-assembly';
  assembly.setAttribute('aria-hidden', 'true');
  const pieces = {};
  for (const name of ['bubble', 'speak', 'project', 'complete']) {
    const image = document.createElement('img');
    image.className = 'logo-piece ' + name;
    image.alt = '';
    image.width = 2000;
    image.height = 756;
    pieces[name] = image;
    assembly.append(image);
  }
  stage.append(assembly);

  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = value => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  };
  let scaleAtStart = 1;
  let distance = 1;
  let frame = 0;
  let lastProgress = -1;

  function paint() {
    frame = 0;
    const progress = reduced.matches ? 1 : clamp(scrollY / distance);
    if (progress === lastProgress) return;
    lastProgress = progress;
    const motion = ease(progress / .78);
    const word = ease((progress - .16) / .54);
    const project = ease((progress - .6) / .39);
    const scale = 1 + (scaleAtStart - 1) * (1 - motion);
    const shift = -34 * scale * (1 - motion);
    const finished = progress >= 1;

    stage.toggleAttribute('data-assembling', !finished);
    assembly.style.transform = 'translateY(-50%) translateX(' + shift + '%) scale(' + scale + ')';
    pieces.speak.style.clipPath = 'inset(12% ' + (100 - 66 * word) + '% 0 0)';
    pieces.speak.style.opacity = finished ? 0 : word;
    pieces.project.style.opacity = finished ? 0 : project;
    pieces.bubble.style.opacity = finished ? 0 : 1;
    pieces.complete.style.opacity = finished ? 1 : 0;
  }

  function measure() {
    scaleAtStart = Math.max(1, Math.min(2.05, stage.clientHeight / (assembly.clientWidth * .378) * .9));
    distance = Math.min(310, Math.max(145, stage.clientHeight * .7));
    lastProgress = -1;
    schedule();
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function selectArtwork() {
    const selected = originals[root.dataset.theme] || originals.light;
    for (const image of Object.values(pieces)) image.src = selected.src;
  }

  selectArtwork();
  measure();
  paint();
  stage.setAttribute('role', 'img');
  stage.setAttribute('aria-label', 'Project SpeakUp logo');
  stage.classList.add('is-animated');

  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', measure);
  reduced.addEventListener?.('change', schedule);
  new MutationObserver(selectArtwork).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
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
