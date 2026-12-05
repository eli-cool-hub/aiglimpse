// Static site chrome (header + footer + font links), shared by every
// page template. Baked into the HTML at build time so crawlers see the
// full nav/footer link graph and the browser renders the header without
// a JS-injection layout shift (the old js/chrome.js approach).

export const SITE_NAME = 'AI Glimpse';
export const DOMAIN = 'aiglimpse.ai';

// W1 wordmark: "A" + dotless i + " Glimpse", with an orange iris dot above the dotless i.
const WORDMARK = `<span class="logo-wordmark" aria-label="AI Glimpse">A<span class="iris-i" aria-hidden="true">\u0131</span><span aria-hidden="true"> Glimpse</span></span>`;

export const NAV_LINKS = [
  { href: '/', label: 'Briefing' },
  { href: '/guides', label: 'Guides' },
  { href: '/briefings', label: 'Archive' },
  { href: '/pages/about', label: 'About' }
];

export const CATEGORY_LINKS = [
  { href: '/categories/llms', label: 'LLMs' },
  { href: '/categories/research', label: 'Research' },
  { href: '/categories/tools', label: 'Tools' },
  { href: '/categories/business', label: 'Business' },
  { href: '/categories/ethics', label: 'Ethics' },
  { href: '/categories/industry', label: 'Industry' },
  { href: '/categories/robotics', label: 'Robotics' }
];

// Fonts are loaded with a direct <link> (not a CSS @import) so the browser
// discovers them in parallel with main.css instead of after it.
// Weights trimmed to what main.css actually uses.
// Bump this when main.css changes. Cloudflare caches /css/main.css for hours,
// so a new filename query is the only way a design fix shows up the same day.
export const CSS_HREF = '/css/main.css?v=20261205b';

export const FONT_LINKS = `<link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700;9..144,900&family=Inter+Tight:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap">`;

function navHtml(activePath = '') {
  return NAV_LINKS.map(l => {
    const active = l.href === '/'
      ? activePath === '/'
      : activePath === l.href || activePath.startsWith(l.href + '/');
    return `<a href="${l.href}"${active ? ' class="active"' : ''}>${l.label}</a>`;
  }).join('\n            ');
}

export function headerHtml(activePath = '') {
  return `<header class="site-header" role="banner">
    <div class="container">
      <div class="header-bar">
        <a href="/" class="logo" aria-label="${SITE_NAME} home">
          ${WORDMARK}
        </a>
        <nav class="nav-primary" aria-label="Primary">
          ${navHtml(activePath)}
        </nav>
        <div class="header-actions">
          <a class="search-btn" href="/search" aria-label="Search">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/>
            </svg>
          </a>
          <a href="/#newsletter" class="btn btn--primary btn--sm">Subscribe</a>
          <button class="menu-btn" aria-label="Open menu">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  </header>
  <aside class="mobile-menu" aria-label="Mobile menu">
    <div class="mobile-menu-header">
      <a href="/" class="logo">
        ${WORDMARK}
      </a>
      <button class="mobile-menu-close" aria-label="Close menu" style="font-size:24px;">×</button>
    </div>
    ${NAV_LINKS.map(l => `<a href="${l.href}">${l.label}</a>`).join('\n    ')}
    <a href="/search">Search</a>
    <a href="/#newsletter">Subscribe</a>
  </aside>`;
}

export function footerHtml() {
  const year = new Date().getFullYear();
  return `<footer class="site-footer" role="contentinfo">
    <div class="container">
      <div class="footer-top">
        <div class="footer-brand">
          <a href="/" class="logo">
            ${WORDMARK}
          </a>
          <p>A five-minute AI briefing. What changed, why it matters, and a link to the original reporting.</p>
        </div>
        <div class="footer-col">
          <h5>Categories</h5>
          <ul>
            ${CATEGORY_LINKS.map(l => `<li><a href="${l.href}">${l.label}</a></li>`).join('\n            ')}
          </ul>
        </div>
        <div class="footer-col">
          <h5>About</h5>
          <ul>
            <li><a href="/pages/about">About AI Glimpse</a></li>
            <li><a href="/pages/contact">Contact</a></li>
            <li><a href="/pages/editorial">Editorial Standards</a></li>
            <li><a href="/pages/advertise">Advertise</a></li>
            <li><a href="/guides">Guides &amp; Explainers</a></li>
            <li><a href="/search">Search</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h5>Legal</h5>
          <ul>
            <li><a href="/pages/privacy">Privacy Policy</a></li>
            <li><a href="/pages/terms">Terms of Service</a></li>
            <li><a href="#" data-consent-open>Cookie preferences</a></li>
            <li><a href="/rss.xml">RSS Feed</a></li>
            <li><a href="/sitemap.xml">Sitemap</a></li>
            <li><a href="/llms.txt">LLMs.txt</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <div>© <span id="year">${year}</span> AI Glimpse · ${DOMAIN}</div>
        <div class="footer-social">
          <a href="/rss.xml" aria-label="RSS"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.503 20.752c0 1.794-1.456 3.248-3.251 3.248-1.796 0-3.252-1.454-3.252-3.248 0-1.794 1.456-3.248 3.252-3.248 1.795 0 3.251 1.454 3.251 3.248zm-6.503-12.572v4.811c6.05.062 10.96 4.966 11.022 11.009h4.817c-.062-8.71-7.118-15.758-15.839-15.82zm0-3.368c10.58.046 19.152 8.594 19.183 19.188h4.817c-.03-13.231-10.755-23.954-24-24v4.812z"/></svg></a>
        </div>
      </div>
    </div>
  </footer>`;
}
