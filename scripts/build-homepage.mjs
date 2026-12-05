#!/usr/bin/env node
/**
 * Builds index.html from data/published.json.
 *
 * - Reads the published article index (newest first)
 * - Slots articles into the homepage layout (hero, latest, deep dives, more)
 * - Gracefully hides sections that don't yet have enough articles
 * - Preserves all SEO / schema / OG / Twitter metadata exactly
 *
 * Run directly:        npm run build-homepage
 * Called from pipeline: imported by scripts/fetch-and-publish.mjs
 */

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { headerHtml, footerHtml, FONT_LINKS, CSS_HREF } from './lib/chrome.mjs';
import { pictureHtml } from './lib/media.mjs';
import {
  loadBriefings, featuredEdition, developingEdition, briefingBlockHtml, writeBriefingPages, formatLongDate, escapeHtml as esc
} from './lib/briefing.mjs';

const ROOT = path.resolve(process.cwd());
const PUBLISHED_PATH = path.join(ROOT, 'data', 'published.json');
const OUTPUT_PATH = path.join(ROOT, 'index.html');

const TAGS = {
  llms:     { tag: 'llm',      short: 'LLMs',     full: 'LLMs & Chatbots' },
  research: { tag: 'research', short: 'Research', full: 'AI Research' },
  tools:    { tag: 'tools',    short: 'Tools',    full: 'AI Tools' },
  business: { tag: 'business', short: 'Business', full: 'AI Business' },
  ethics:   { tag: 'ethics',   short: 'Ethics',   full: 'Ethics & Policy' },
  industry: { tag: 'industry', short: 'Industry', full: 'Industry' },
  robotics: { tag: 'robotics', short: 'Robotics', full: 'Robotics' }
};

function cat(c) { return TAGS[c] || TAGS.tools; }

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function articleUrl(a) {
  return a.href || `/articles/${a.slug}`;
}

function articleImage(a) {
  return a.image || '/images/placeholder.svg';
}

function displayDate(iso) {
  try {
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch { return ''; }
}

function timeTag(iso) {
  return `<time datetime="${iso}">${displayDate(iso)}</time>`;
}

function cardFeatured(a) {
  const t = cat(a.category);
  const u = articleUrl(a);
  return `<article class="card card--featured">
            <a href="${u}">
              <div class="card-image">${pictureHtml(articleImage(a), a.title, { loading: 'eager', fetchpriority: 'high' })}</div>
            </a>
            <div class="card-meta">
              <span class="tag tag--${t.tag}">${escapeHtml(t.full)}</span>
              <span class="card-byline">${timeTag(a.publishedAt)}</span>
            </div>
            <a href="${u}"><h1 class="card-title">${escapeHtml(a.title)}</h1></a>
            ${a.subtitle ? `<p class="card-excerpt">${escapeHtml(a.subtitle)}</p>` : ''}
          </article>`;
}

function cardSecondary(a) {
  const t = cat(a.category);
  const u = articleUrl(a);
  return `<article class="card card--medium">
              <div class="card-meta">
                <span class="tag tag--${t.tag}">${escapeHtml(t.short)}</span>
                <span class="card-byline">${timeTag(a.publishedAt)}</span>
              </div>
              <a href="${u}"><h2 class="card-title">${escapeHtml(a.title)}</h2></a>
              ${a.subtitle ? `<p class="card-excerpt">${escapeHtml(a.subtitle)}</p>` : ''}
            </article>`;
}

function cardLarge(a) {
  const t = cat(a.category);
  const u = articleUrl(a);
  return `<article class="card card--large">
            <a href="${u}"><div class="card-image">${pictureHtml(articleImage(a), a.title, { loading: 'lazy' })}</div></a>
            <div class="card-meta">
              <span class="tag tag--${t.tag}">${escapeHtml(t.short)}</span>
              <span class="card-byline">${timeTag(a.publishedAt)}</span>
            </div>
            <a href="${u}"><h3 class="card-title">${escapeHtml(a.title)}</h3></a>
            ${a.subtitle ? `<p class="card-excerpt">${escapeHtml(a.subtitle)}</p>` : ''}
          </article>`;
}

function cardCompact(a) {
  const t = cat(a.category);
  const u = articleUrl(a);
  return `<article class="card card--medium">
            <a href="${u}"><div class="card-image">${pictureHtml(articleImage(a), a.title, { loading: 'lazy' })}</div></a>
            <div class="card-meta">
              <span class="tag tag--${t.tag}">${escapeHtml(t.short)}</span>
              <span class="card-byline">${timeTag(a.publishedAt)}</span>
            </div>
            <a href="${u}"><h3 class="card-title">${escapeHtml(a.title)}</h3></a>
          </article>`;
}

function emptyHero() {
  return `<div class="container">
        <div style="padding:var(--space-9) var(--space-5);text-align:center;border:1px dashed var(--color-rule);border-radius:12px;background:var(--color-paper-elevated);">
          <p class="eyebrow eyebrow--accent" style="margin-bottom:var(--space-3);">Coming soon</p>
          <h1 style="font-family:var(--font-display);font-size:var(--text-3xl);font-weight:600;margin-bottom:var(--space-3);">Your daily glimpse into AI is loading.</h1>
          <p style="color:var(--color-ink-muted);max-width:520px;margin:0 auto;">We're publishing our first stories now. Check back in a few minutes, or subscribe below for the morning brief.</p>
        </div>
      </div>`;
}

const GUIDE_ORDER = [
  'llm-api-pricing-comparison-2026',
  'gpt-5-vs-claude-4-5-vs-gemini-ultra-2026',
  'ai-coding-agents-developer-guide-2026',
  'ai-transcription-pricing-comparison-2026',
  'embedding-models-compared-2026',
  'ai-image-generators-compared-2026',
  'vector-databases-rag-guide-2026',
  'open-source-llms-comparison-2026',
  'building-production-rag-pipeline',
  'local-llms-vs-cloud-api'
];

function pickGuides(articles) {
  const guides = articles.filter(a => a.evergreen);
  const rank = (a) => {
    const i = GUIDE_ORDER.indexOf(a.slug);
    return i === -1 ? 100 : i;
  };
  return [...guides].sort((a, b) => rank(a) - rank(b)).slice(0, 6);
}

function renderGuides(articles) {
  const items = pickGuides(articles);
  if (!items.length) return '';
  return `

    <section class="section" style="background:var(--color-paper-soft);">
      <div class="container">
        <div class="section-header">
          <h2 class="section-title">Guides worth keeping</h2>
          <a href="/guides" class="section-link">All guides</a>
        </div>
        <p class="section-dek">Prices, comparisons, and production setups, kept up to date for people who build with these tools.</p>
        <div class="grid grid-3">
          ${items.map(cardLarge).join('\n          ')}
        </div>
      </div>
    </section>`;
}

function renderArchive(editions, featured) {
  const rest = (editions || []).filter(e => e.date !== featured?.date).slice(0, 6);
  if (!rest.length) return '';
  return `

    <section class="section">
      <div class="container container--narrow">
        <div class="section-header">
          <h2 class="section-title">Earlier briefings</h2>
          <a href="/briefings" class="section-link">Archive</a>
        </div>
        <ul class="briefing-archive">
          ${rest.map(e => `<li><a href="/briefings/${e.date}"><time datetime="${e.date}">${esc(formatLongDate(e.date))}</time><span>${(e.items || []).length} items</span></a></li>`).join('\n          ')}
        </ul>
      </div>
    </section>`;
}

function renderPage(articles, briefings) {
  const featured = featuredEdition(briefings);
  const developing = developingEdition(briefings, featured);
  const description = featured?.dek || 'A five-minute AI briefing: what changed, why it matters, and a link to the original reporting.';
  const title = 'AI Glimpse: the five-minute AI briefing';
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">

  <!-- Primary SEO -->
  <title>${title}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="keywords" content="AI news, artificial intelligence, ChatGPT, Claude, OpenAI, Anthropic, machine learning, AI research, AI tools, AI business">
  <link rel="canonical" href="https://aiglimpse.ai/">
  <link rel="alternate" type="text/plain" href="https://aiglimpse.ai/llms.txt" title="LLM site summary">
  <link rel="alternate" type="text/plain" href="https://aiglimpse.ai/llms-full.txt" title="LLM full content index">
  <link rel="alternate" type="application/rss+xml" href="https://aiglimpse.ai/rss.xml" title="AI Glimpse RSS">

  <!-- Open Graph -->
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="AI Glimpse">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="https://aiglimpse.ai/">
  <meta property="og:image" content="https://aiglimpse.ai/images/og-default.png">
  <meta property="og:locale" content="en_US">

  <!-- Twitter -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:site" content="@aiglimpse">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="https://aiglimpse.ai/images/og-default.png">

  <!-- Favicons -->
  <link rel="icon" type="image/svg+xml" href="/images/favicon.svg">
  <link rel="apple-touch-icon" href="/images/favicon.svg">

  <!-- RSS -->
  <link rel="alternate" type="application/rss+xml" title="AI Glimpse RSS" href="/rss.xml">

  <!-- Fonts -->
  ${FONT_LINKS}

  <!-- Styles -->
  <link rel="stylesheet" href="${CSS_HREF}">

  <!-- Structured Data: Organization + WebSite -->
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://aiglimpse.ai/#organization",
        "name": "AI Glimpse",
        "url": "https://aiglimpse.ai/",
        "logo": {
          "@type": "ImageObject",
          "url": "https://aiglimpse.ai/images/logo.svg",
          "width": 512,
          "height": 512
        },
        "sameAs": []
      },
      {
        "@type": "WebSite",
        "@id": "https://aiglimpse.ai/#website",
        "url": "https://aiglimpse.ai/",
        "name": "AI Glimpse",
        "description": "A five-minute AI briefing and practical guides",
        "publisher": { "@id": "https://aiglimpse.ai/#organization" }
      }
    ]
  }
  </script>

  <!-- Search engine site ownership verification -->
  <meta name="google-site-verification" content="B132aMlqf1nssWYhjOSKUgSjmfwNWgPgtozZsHDxWlU" />
  <meta name="msvalidate.01" content="F3762E555B3E685836AE39C90B79ECBF" />

  <!-- aiglimpse-consent-default v1: defaults analytics storage to denied until consent -->
  <script>(function(){window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',functionality_storage:'granted',security_storage:'granted',wait_for_update:500});try{var s=JSON.parse(localStorage.getItem('aiglimpse-consent')||'null');if(s&&s.choice==='granted'){gtag('consent','update',{ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted',analytics_storage:'granted'});}}catch(e){}})();</script>
  <!-- aiglimpse-ga4 v1: gtag.js loaded after consent default, so it buffers events until consent is granted -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-EVZ52DNQ8S"></script>
  <script>gtag('js', new Date()); gtag('config', 'G-EVZ52DNQ8S', { anonymize_ip: true });</script>
</head>
<body>

  ${headerHtml('/')}

  <main>

    ${briefingBlockHtml(featured, { developing })}

${renderGuides(articles)}

    <!-- NEWSLETTER -->
    <section class="newsletter" id="newsletter">
      <div class="container">
        <div class="newsletter-inner">
          <div>
            <span class="newsletter-eyebrow">AI Glimpse Daily</span>
            <h2 class="newsletter-title">The same briefing, in your inbox.</h2>
            <p class="newsletter-subtitle">One email each morning. Five items, why they matter, and a link to the original. No rewritten articles.</p>
          </div>
          <form class="newsletter-form" novalidate>
            <label class="sr-only" for="newsletter-email">Email address</label>
            <div class="newsletter-input-group">
              <input type="email" id="newsletter-email" class="newsletter-input" placeholder="your@email.com" required>
              <button type="submit" class="newsletter-submit">Subscribe</button>
            </div>
            <p class="newsletter-note">Free forever. Unsubscribe in one click. We never sell your data.</p>
          </form>
        </div>
      </div>
    </section>
${renderArchive(briefings.editions, featured)}

  </main>

  ${footerHtml()}

  <script src="/js/chrome.js"></script>
  <script src="/js/main.js"></script>
</body>
</html>
`;
}

export async function buildHomepage() {
  let idx = { articles: [] };
  try { idx = JSON.parse(await fs.readFile(PUBLISHED_PATH, 'utf8')); }
  catch { /* no published.json yet, render empty state */ }
  const articles = idx.articles || [];
  const briefings = await loadBriefings();
  const html = renderPage(articles, briefings);
  await fs.writeFile(OUTPUT_PATH, html);
  const pages = await writeBriefingPages(briefings);
  const edition = featuredEdition(briefings);
  console.log(`  ✓ index.html rebuilt (briefing ${edition?.date || 'none'}, ${edition?.items?.length || 0} items, ${pages} archive pages)`);
  return { total: articles.length, placed: edition?.items?.length || 0 };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  buildHomepage().catch(e => { console.error(e); process.exit(1); });
}
