/* ============================================================================
   OPEN-VERSE v2.0.0 — site behaviour
   Mobile nav, scroll reveals, and the release-status line that reads the
   same latest.json the in-app auto-updater uses, so the site and the desktop
   app always agree on what is published.
   ========================================================================== */

// --------------------------------------------------------------- mobile nav
const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const navLinks = document.getElementById('navLinks');

mobileMenuBtn?.addEventListener('click', () => {
  const open = navLinks.classList.toggle('open');
  mobileMenuBtn.setAttribute('aria-expanded', String(open));
});

navLinks?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('open');
    mobileMenuBtn?.setAttribute('aria-expanded', 'false');
  });
});

// Close the mobile menu when the viewport grows past the breakpoint.
window.addEventListener('resize', () => {
  if (window.innerWidth > 860 && navLinks?.classList.contains('open')) {
    navLinks.classList.remove('open');
    mobileMenuBtn?.setAttribute('aria-expanded', 'false');
  }
});

// ---------------------------------------------------------- scroll reveals
const revealItems = document.querySelectorAll('.reveal');

function revealAll() {
  revealItems.forEach((el) => el.classList.add('is-visible'));
}

if (revealItems.length) {
  if (!('IntersectionObserver' in window)) {
    revealAll();
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry, i) => {
          if (!entry.isIntersecting) return;
          // Stagger the reveal so cards cascade instead of popping together.
          const delay = Number(entry.target.dataset.revealDelay || i * 70);
          setTimeout(() => entry.target.classList.add('is-visible'), delay);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -60px 0px' }
    );

    revealItems.forEach((el) => observer.observe(el));

    // Safety net: never leave content hidden. A scroll-driven fallback
    // reveals anything that entered the viewport but the observer missed
    // (rapid scrolling, restored scroll position, layout shift).
    let ticking = false;
    const fallback = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        revealItems.forEach((el) => {
          if (el.classList.contains('is-visible')) return;
          const rect = el.getBoundingClientRect();
          if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
            el.classList.add('is-visible');
          }
        });
        ticking = false;
      });
    };

    window.addEventListener('scroll', fallback, { passive: true });
    window.addEventListener('resize', fallback, { passive: true });
    window.addEventListener('load', () => setTimeout(fallback, 250));
    fallback();
  }
}

// -------------------------------------------------------- release status
(async function loadReleaseStatus() {
  const dot = document.getElementById('release-status-dot');
  const text = document.getElementById('release-status-text');
  if (!dot || !text) return;

  try {
    const res = await fetch('/latest.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const manifest = await res.json();
    const version = (manifest.version || '').replace(/^v/, '');
    const platforms = manifest.platforms || {};
    const ready = ['windows', 'macos', 'linux'].filter((k) => platforms[k]?.url);

    // Surface per-platform checksums when the manifest carries them.
    ready.forEach((key) => {
      const sha = platforms[key]?.sha256;
      const slot = document.querySelector(`[data-checksum="${key}"]`);
      if (slot && sha) slot.textContent = `SHA-256 ${sha}`;
    });

    if (!version) {
      text.textContent = 'Release information unavailable.';
      return;
    }

    if (ready.length === 3) {
      dot.classList.add('is-live');
      text.textContent = `v${version} is live — Windows, macOS and Linux installers are published.`;
    } else {
      dot.classList.add('is-building');
      text.textContent = `v${version} is building — ${ready.length} of 3 desktop installers published so far.`;
      // A platform with no published asset must not look clickable.
      ['windows', 'macos', 'linux'].forEach((key) => {
        if (!platforms[key]?.url) {
          const btn = document.querySelector(`[data-download="${key}"]`);
          btn?.classList.add('is-pending');
          btn?.setAttribute('aria-disabled', 'true');
        }
      });
    }
  } catch {
    text.textContent = 'Release information unavailable — check back shortly.';
  }
})();
