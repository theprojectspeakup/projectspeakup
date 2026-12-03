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
