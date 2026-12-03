(() => {
  const root = document.documentElement,
    theme = document.querySelector('#theme'),
    menu = document.querySelector('#menu'),
    nav = document.querySelector('#site-nav');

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

  function closeMenu() {
    nav.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
  }

  menu.addEventListener('click', () => {
    let open = nav.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeMenu();
      document.querySelectorAll('.dropdown[open]').forEach(x => x.removeAttribute('open'));
    }
  });

  document.addEventListener('click', e => {
    document.querySelectorAll('.dropdown[open]').forEach(x => {
      if (!x.contains(e.target)) x.removeAttribute('open');
    });
    if (!e.target.closest('.nav')) closeMenu();
  });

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
    const buttons = [...group.querySelectorAll('[role=tab]')];

    function pick(b, focus = false) {
      buttons.forEach(x => {
        const selected = x === b;
        x.setAttribute('aria-selected', String(selected));
        x.tabIndex = selected ? 0 : -1;
        const p = document.getElementById(x.getAttribute('aria-controls'));
        if (p) p.hidden = !selected;
      });
      if (focus) b.focus();
    }

    buttons.forEach((b, i) => {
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
    form.addEventListener('submit', e => {
      e.preventDefault();

      const f = new FormData(form),
        lines = [...f].map(([k, v]) => k + ': ' + v);

      location.href = 'mailto:theprojectspeakup@gmail.com?subject=' +
        encodeURIComponent(form.dataset.mailform) +
        '&body=' + encodeURIComponent(lines.join('\n\n'));

      form.querySelector('[data-form-status]').textContent =
        'Your email app should open with a draft. Review and send it there. If it does not open, email us directly.';
    });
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
