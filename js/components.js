/**
 * IFIP ICEC 2027 — Native Web Components (<site-header> and <site-footer>)
 * Pure ES6, zero build dependencies.
 */

let siteConfigPromise = null;

export function escapeHTML(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function loadSiteConfig() {
  if (!siteConfigPromise) {
    siteConfigPromise = fetch('data/site-config.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .catch((err) => {
        console.error('Failed to load data/site-config.json:', err);
        return {
          conference: {
            shortTitle: 'IFIP ICEC 2027',
            fullTitle: '26th IFIP International Conference on Entertainment Computing',
            datesSummary: '26–29 October 2027',
            venueShort: 'Trinity College Dublin, Ireland',
            venueDepartment: 'School of Computer Science and Statistics (SCSS)',
            contactEmail: 'icec2027-info@scss.tcd.ie'
          },
          features: { showNewsSection: false },
          navigation: [
            { id: 'home', label: 'Home', href: 'index.html', status: 'active' },
            { id: 'cfp', label: 'Call for Papers', href: 'cfp.html', status: 'active' },
            { id: 'submission', label: 'Submission', href: 'submission.html', status: 'active' },
            { id: 'committees', label: 'Organisation', href: 'committees.html', status: 'active' },
            { id: 'venue', label: 'Venue', href: 'venue.html', status: 'active' },
            { id: 'keynotes', label: 'Keynotes', href: 'keynotes.html', status: 'coming-soon' },
            { id: 'program', label: 'Programme', href: 'program.html', status: 'coming-soon' },
            { id: 'registration', label: 'Registration', href: 'registration.html', status: 'coming-soon' }
          ],
          footer: {
            aboutText: '26th IFIP International Conference on Entertainment Computing · Trinity College Dublin.',
            copyright: '© 2027 IFIP ICEC 2027 · Trinity College Dublin.'
          }
        };
      });
  }
  return siteConfigPromise;
}

function getCurrentPageFile() {
  const path = window.location.pathname;
  const filename = path.substring(path.lastIndexOf('/') + 1);
  return filename === '' ? 'index.html' : filename;
}

class SiteHeader extends HTMLElement {
  async connectedCallback() {
    const config = await loadSiteConfig();
    const currentFile = getCurrentPageFile();
    const navItems = (config.navigation || []).filter((item) => item.status !== 'hidden');

    const navListHTML = navItems
      .map((item) => {
        const isCurrent = item.href === currentFile;
        const isComingSoon = item.status === 'coming-soon';
        const classes = ['site-nav__link', isComingSoon ? 'site-nav__link--muted' : '']
          .filter(Boolean)
          .join(' ');

        return `
          <li class="site-nav__item">
            <a
              href="${escapeHTML(item.href)}"
              class="${classes}"
              ${isCurrent ? 'aria-current="page"' : ''}
              ${isComingSoon ? 'title="Coming Soon"' : ''}
            >${escapeHTML(item.label)}</a>
          </li>
        `;
      })
      .join('');

    this.innerHTML = `
      <a class="skip-link" href="#main-content">Skip to main content</a>
      <header class="site-header" role="banner">
        <div class="container site-header__inner">
          <a href="index.html" class="site-brand site-brand--tcd" aria-label="IFIP ICEC 2027 — Trinity College Dublin">
            <img src="assets/logos/tcd_logo_color.jpg" alt="Trinity College Dublin — The University of Dublin" height="82" />
          </a>

          <button
            type="button"
            class="nav-toggle"
            aria-expanded="false"
            aria-controls="main-navigation"
            aria-label="Toggle navigation menu"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
            <span>Menu</span>
          </button>

          <nav id="main-navigation" class="site-nav" aria-label="Primary navigation">
            <ul class="site-nav__list">
              ${navListHTML}
            </ul>
          </nav>
        </div>
      </header>
    `;

    const toggleBtn = this.querySelector('.nav-toggle');
    const navEl = this.querySelector('#main-navigation');

    if (toggleBtn && navEl) {
      toggleBtn.addEventListener('click', () => {
        const expanded = toggleBtn.getAttribute('aria-expanded') === 'true';
        toggleBtn.setAttribute('aria-expanded', String(!expanded));
        navEl.classList.toggle('is-open', !expanded);
      });

      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && navEl.classList.contains('is-open')) {
          toggleBtn.setAttribute('aria-expanded', 'false');
          navEl.classList.remove('is-open');
          toggleBtn.focus();
        }
      });
    }
  }
}

class SiteFooter extends HTMLElement {
  async connectedCallback() {
    const config = await loadSiteConfig();
    const conf = config.conference || {};
    const footer = config.footer || {};
    const navItems = (config.navigation || []).filter((item) => item.status !== 'hidden');

    const footerLinksHTML = navItems
      .map((item) => `<li><a href="${escapeHTML(item.href)}">${escapeHTML(item.label)}</a></li>`)
      .join('');

    this.innerHTML = `
      <footer class="site-footer" role="contentinfo">
        <div class="container">
          <div class="site-footer__top">
            <div class="site-footer__info">
              <div class="site-footer__title">${escapeHTML(conf.shortTitle)}</div>
              <p>${escapeHTML(footer.aboutText)}</p>
              <p class="mb-0">
                Contact: <a href="mailto:${escapeHTML(conf.contactEmail)}">${escapeHTML(conf.contactEmail)}</a> [PROVISIONAL]
              </p>
            </div>

            <div class="site-footer__logos" aria-label="Organising partners">
              <a href="venue.html" class="footer-logo-raw" title="Trinity College Dublin">
                <img src="assets/logos/tcd_logo_white.png" alt="Trinity College Dublin — The University of Dublin" height="76" />
              </a>
              <div class="footer-logo-raw footer-logo-raw--ifip" title="IFIP — International Federation for Information Processing">
                <img src="assets/logos/ifip_logo_dark.webp" alt="IFIP" height="52" />
              </div>
              <a href="index.html" class="footer-logo-raw footer-logo-raw--icec" title="IFIP ICEC">
                <img src="assets/logos/ifip_icec_logo_dark.svg" alt="IFIP ICEC — International Conference on Entertainment Computing" height="56" />
              </a>
              <div class="footer-logo-raw footer-logo-raw--lncs" title="Springer Lecture Notes in Computer Science (LNCS)">
                <img src="assets/logos/LNCS-Logo.png" alt="Lecture Notes in Computer Science (LNCS)" height="52" />
              </div>
            </div>
          </div>

          <div class="site-footer__bottom">
            <span>${escapeHTML(footer.copyright)}</span>
            <ul class="footer-nav">
              ${footerLinksHTML}
            </ul>
          </div>
        </div>
      </footer>
    `;
  }
}

if (!customElements.get('site-header')) {
  customElements.define('site-header', SiteHeader);
}

if (!customElements.get('site-footer')) {
  customElements.define('site-footer', SiteFooter);
}
