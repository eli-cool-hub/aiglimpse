// Daily briefing: the product. Five items, why they matter, a link to the
// original reporting. Older rewritten news stays on disk and out of Google.

import fs from 'node:fs/promises';
import path from 'node:path';
import { headerHtml, footerHtml, FONT_LINKS, CSS_HREF } from './chrome.mjs';

const ROOT = process.cwd();
export const BRIEFINGS_PATH = path.join(ROOT, 'data', 'briefings.json');
export const MAX_ITEMS = 5;

// Guides that already carry a labeled partner card, plus the security guide
// the briefing sends policy stories toward.
export const STORY_GUIDES = {
  'nvidia-gpu-ai-infrastructure-guide': {
    title: 'NVIDIA GPU infrastructure: training vs inference',
    blurb: 'How to cost a cluster before you assume you will own the hardware.'
  },
  'llm-api-pricing-comparison-2026': {
    title: 'LLM API pricing compared',
    blurb: 'Per-token prices across OpenAI, Anthropic, Google, and the rest.'
  },
  'enterprise-ai-security-best-practices': {
    title: 'Enterprise AI security',
    blurb: 'Prompt injection, data leaks, and what to lock down before an agent ships.'
  },
  'gpt-5-vs-claude-4-5-vs-gemini-ultra-2026': {
    title: 'GPT-5 vs Claude vs Gemini',
    blurb: 'Which frontier model fits a production workload.'
  },
  'ai-coding-agents-developer-guide-2026': {
    title: 'AI coding agents',
    blurb: 'What actually works in a real codebase.'
  },
  'ai-transcription-pricing-comparison-2026': {
    title: 'AI transcription pricing',
    blurb: 'Whisper, Deepgram, and AssemblyAI, priced per minute.'
  },
  'ai-image-generators-compared-2026': {
    title: 'AI image generators',
    blurb: 'Midjourney, DALL-E, Stable Diffusion, and Flux.'
  },
  'vector-databases-rag-guide-2026': {
    title: 'Vector databases for RAG',
    blurb: 'Pinecone, pgvector, Chroma, and how to choose.'
  },
  'building-production-rag-pipeline': {
    title: 'A production RAG pipeline',
    blurb: 'Chunking, retrieval, and what breaks after the demo.'
  },
  'local-llms-vs-cloud-api': {
    title: 'Local models vs a cloud API',
    blurb: 'When owning the weights is cheaper than renting them.'
  },
  'open-source-llms-comparison-2026': {
    title: 'Open source LLMs',
    blurb: 'Llama, Mistral, Qwen, and what it costs to run them.'
  }
};

export function itemTease(item) {
  if (item.tease) return item.tease;
  const why = String(item.why || '').trim();
  const sentence = why.split(/(?<=\.)\s/)[0];
  return sentence || why;
}

const PUBLISHERS = {
  'cnbc.com': 'CNBC',
  'techpolicy.press': 'Tech Policy Press',
  'theregister.com': 'The Register',
  'axios.com': 'Axios',
  'tomshardware.com': "Tom's Hardware",
  'nytimes.com': 'The New York Times',
  'nbcnews.com': 'NBC News',
  'the-decoder.com': 'The Decoder',
  'bloomberg.com': 'Bloomberg',
  'arxiv.org': 'arXiv',
  'semafor.com': 'Semafor',
  'dwarkesh.com': 'Dwarkesh Podcast',
  'washingtonpost.com': 'The Washington Post',
  'theverge.com': 'The Verge',
  'technologyreview.com': 'MIT Technology Review',
  'openai.com': 'OpenAI',
  'anthropic.com': 'Anthropic',
  'blog.google': 'Google',
  'deepmind.google': 'Google DeepMind',
  'reuters.com': 'Reuters',
  'wsj.com': 'The Wall Street Journal',
  'ft.com': 'Financial Times',
  'wired.com': 'WIRED',
  'arstechnica.com': 'Ars Technica',
  'techcrunch.com': 'TechCrunch',
  'theinformation.com': 'The Information',
  'normaltech.ai': 'AI Snake Oil'
};

export function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function scrubDash(s) {
  return String(s || '').replace(/[—–]/g, ',').replace(/\s+/g, ' ').trim();
}

export function editionDate(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

export function formatLongDate(isoDay) {
  const [y, m, day] = String(isoDay).split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, day));
  return dt.toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  });
}

export function publisherName(url, fallback = '') {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    if (PUBLISHERS[host]) return PUBLISHERS[host];
    const hit = Object.keys(PUBLISHERS).find(d => host === d || host.endsWith('.' + d));
    if (hit) return PUBLISHERS[hit];
    if (fallback && fallback !== 'AI Weekly' && fallback !== 'Unknown') return fallback;
    return host;
  } catch {
    return fallback && fallback !== 'AI Weekly' ? fallback : 'Source';
  }
}

export async function loadBriefings() {
  try {
    const data = JSON.parse(await fs.readFile(BRIEFINGS_PATH, 'utf8'));
    if (!Array.isArray(data.editions)) data.editions = [];
    return data;
  } catch {
    return { editions: [] };
  }
}

export async function saveBriefings(data) {
  data.editions.sort((a, b) => b.date.localeCompare(a.date));
  await fs.mkdir(path.dirname(BRIEFINGS_PATH), { recursive: true });
  await fs.writeFile(BRIEFINGS_PATH, JSON.stringify(data, null, 2) + '\n');
}

// Show a finished edition over a one-item draft from this morning.
export function featuredEdition(data) {
  const editions = [...(data?.editions || [])].sort((a, b) => b.date.localeCompare(a.date));
  if (!editions.length) return null;
  const latest = editions[0];
  if ((latest.items || []).length >= 3) return latest;
  return editions.find(e => (e.items || []).length >= 3) || latest;
}

export function developingEdition(data, featured) {
  const editions = [...(data?.editions || [])].sort((a, b) => b.date.localeCompare(a.date));
  const latest = editions[0];
  if (!latest || !featured || latest.date === featured.date) return null;
  if (!(latest.items || []).length) return null;
  return latest;
}

export async function addBriefingItem(item) {
  const data = await loadBriefings();
  const date = editionDate();
  let edition = data.editions.find(e => e.date === date);
  if (!edition) {
    edition = {
      date,
      title: `The briefing for ${formatLongDate(date)}`,
      dek: 'What changed, who it affects, and the original reporting.',
      items: []
    };
    data.editions.unshift(edition);
  }
  if ((edition.items || []).length >= MAX_ITEMS) {
    return { added: false, reason: 'edition-full', edition };
  }
  if (edition.items.some(i => i.sourceUrl && i.sourceUrl === item.sourceUrl)) {
    return { added: false, reason: 'duplicate', edition };
  }
  const tease = scrubDash(item.tease || item.why).slice(0, 220);
  const body = scrubDash(item.body || '').slice(0, 1200);
  const action = scrubDash(item.action || '').slice(0, 400);
  const guide = STORY_GUIDES[item.guide] ? item.guide : '';
  edition.items.push({
    title: scrubDash(item.title).slice(0, 140),
    tease,
    why: tease,
    body,
    action,
    guide,
    sourceUrl: item.sourceUrl,
    sourceName: publisherName(item.sourceUrl, item.sourceName),
    category: item.category || 'industry'
  });
  edition.updatedAt = new Date().toISOString();
  await saveBriefings(data);
  return { added: true, edition, data };
}

function headHtml({ title, description, canonical }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${canonical}">
  <meta name="robots" content="index, follow">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="AI Glimpse">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="https://aiglimpse.ai/images/og-default.png">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <link rel="icon" type="image/svg+xml" href="/images/favicon.svg">
  <link rel="alternate" type="application/rss+xml" title="AI Glimpse RSS" href="/rss.xml">
  ${FONT_LINKS}
  <link rel="stylesheet" href="${CSS_HREF}">
  <meta name="google-site-verification" content="B132aMlqf1nssWYhjOSKUgSjmfwNWgPgtozZsHDxWlU" />
  <meta name="msvalidate.01" content="F3762E555B3E685836AE39C90B79ECBF" />
  <script>(function(){window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',functionality_storage:'granted',security_storage:'granted',wait_for_update:500});try{var s=JSON.parse(localStorage.getItem('aiglimpse-consent')||'null');if(s&&s.choice==='granted'){gtag('consent','update',{ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted',analytics_storage:'granted'});}}catch(e){}})();</script>
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-EVZ52DNQ8S"></script>
  <script>gtag('js', new Date()); gtag('config', 'G-EVZ52DNQ8S', { anonymize_ip: true });</script>
</head>`;
}

export function itemPath(edition, index) {
  return `/briefings/${edition.date}-${index + 1}`;
}

function guideCardHtml(slug) {
  const guide = STORY_GUIDES[slug];
  if (!guide) return '';
  return `<aside class="briefing-guide">
        <p class="briefing-kicker">If you are choosing a tool</p>
        <h2><a href="/articles/${escapeHtml(slug)}">${escapeHtml(guide.title)}</a></h2>
        <p>${escapeHtml(guide.blurb)}</p>
      </aside>`;
}

export function briefingItemsHtml(edition) {
  return (edition.items || []).map((item, i) => {
    const href = itemPath(edition, i);
    const hasStory = Boolean(item.body && item.action);
    const title = hasStory
      ? `<a href="${href}">${escapeHtml(item.title)}</a>`
      : escapeHtml(item.title);
    return `<li class="briefing-item${i === 0 ? ' briefing-item--lead' : ''}" id="item-${i + 1}">
        <span class="briefing-num">${String(i + 1).padStart(2, '0')}</span>
        <div>
          <h2>${title}</h2>
          <p>${escapeHtml(itemTease(item))}</p>
          <p class="briefing-source"><span>Source: ${escapeHtml(item.sourceName)}</span></p>
        </div>
      </li>`;
  }).join('\n      ');
}

export function briefingBlockHtml(edition, { developing = null } = {}) {
  if (!edition) {
    return `<section class="briefing">
      <div class="container container--narrow">
        <p class="briefing-kicker">AI Glimpse</p>
        <h1>The five-minute briefing</h1>
        <p class="briefing-dek">The first edition is being assembled. Subscribe and it will be in your inbox.</p>
      </div>
    </section>`;
  }
  const developingHtml = developing ? `
      <div class="briefing-developing">
        <p class="briefing-kicker">Since this edition</p>
        <ul>
          ${developing.items.map((item, i) => `<li><a href="${itemPath(developing, i)}">${escapeHtml(item.title)}</a> <span>${escapeHtml(item.sourceName)}</span></li>`).join('')}
        </ul>
      </div>` : '';
  return `<section class="briefing">
      <div class="container container--narrow">
        <p class="briefing-kicker">${escapeHtml(formatLongDate(edition.date))}</p>
        <h1>The five-minute briefing</h1>
        <p class="briefing-dek">${escapeHtml(edition.dek || 'What changed, who it affects, and the original reporting.')}</p>
        <ol class="briefing-list">
      ${briefingItemsHtml(edition)}
        </ol>
        <p class="briefing-note">Open a headline for what to do about it. The outlet that reported it is credited under each item.</p>
        ${developingHtml}
      </div>
    </section>`;
}

function pageShell({ title, description, canonical, active, body, jsonLd }) {
  const ld = jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : '';
  return `${headHtml({ title, description, canonical }).replace('</head>', `${ld}\n</head>`)}
<body>
  ${headerHtml(active)}
  <main>
    ${body}
  </main>
  ${footerHtml()}
  <script src="/js/chrome.js"></script>
  <script src="/js/main.js"></script>
</body>
</html>
`;
}

export async function writeBriefingPages(data) {
  const editions = [...(data?.editions || [])].sort((a, b) => b.date.localeCompare(a.date));
  const dir = path.join(ROOT, 'briefings');
  await fs.mkdir(dir, { recursive: true });

  for (const edition of editions) {
    const canonical = `https://aiglimpse.ai/briefings/${edition.date}`;
    const description = edition.dek || 'The AI Glimpse daily briefing.';
    const html = pageShell({
      title: `${edition.title || 'The briefing'} | AI Glimpse`,
      description,
      canonical,
      active: '/briefings',
      body: `<section class="briefing">
      <div class="container container--narrow">
        <p class="briefing-kicker"><a href="/briefings">All briefings</a></p>
        <h1>${escapeHtml(formatLongDate(edition.date))}</h1>
        <p class="briefing-dek">${escapeHtml(description)}</p>
        <ol class="briefing-list">
      ${briefingItemsHtml(edition)}
        </ol>
        <p class="briefing-note">Open a headline for what to do about it. <a href="/">Today's briefing</a></p>
      </div>
    </section>`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'NewsArticle',
        headline: edition.title || `AI Glimpse briefing ${edition.date}`,
        datePublished: edition.date,
        dateModified: edition.updatedAt || edition.date,
        description,
        author: { '@type': 'Organization', name: 'AI Glimpse' },
        publisher: {
          '@type': 'Organization',
          name: 'AI Glimpse',
          url: 'https://aiglimpse.ai/',
          logo: { '@type': 'ImageObject', url: 'https://aiglimpse.ai/images/logo.svg' }
        },
        mainEntityOfPage: canonical
      }
    });
    await fs.writeFile(path.join(dir, `${edition.date}.html`), html);

    for (let i = 0; i < (edition.items || []).length; i++) {
      const item = edition.items[i];
      if (!item.body || !item.action) continue;
      const pathName = itemPath(edition, i);
      const storyCanonical = `https://aiglimpse.ai${pathName}`;
      const storyHtml = pageShell({
        title: `${item.title} | AI Glimpse`,
        description: item.action || item.tease || item.why,
        canonical: storyCanonical,
        active: '/briefings',
        body: `<section class="briefing">
      <div class="container container--narrow">
        <p class="briefing-kicker"><a href="/briefings/${edition.date}">${escapeHtml(formatLongDate(edition.date))}</a></p>
        <h1>${escapeHtml(item.title)}</h1>
        ${String(item.body || '').split(/\n\n+/).filter(Boolean).map(p => `<p class="briefing-dek">${escapeHtml(p)}</p>`).join('\n        ')}
        ${item.action ? `<h2 class="briefing-action-title">What to do</h2><p class="briefing-dek">${escapeHtml(item.action)}</p>` : ''}
        ${guideCardHtml(item.guide)}
        <p class="briefing-note">Source: <a href="${escapeHtml(item.sourceUrl)}" rel="noopener noreferrer">${escapeHtml(item.sourceName)}</a></p>
        <p class="briefing-note"><a href="/">Back to today's briefing</a></p>
      </div>
    </section>`,
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'NewsArticle',
          headline: item.title,
          datePublished: edition.date,
          dateModified: edition.updatedAt || edition.date,
          description: item.action || item.tease || item.why,
          author: { '@type': 'Organization', name: 'AI Glimpse' },
          publisher: {
            '@type': 'Organization',
            name: 'AI Glimpse',
            url: 'https://aiglimpse.ai/',
            logo: { '@type': 'ImageObject', url: 'https://aiglimpse.ai/images/logo.svg' }
          },
          mainEntityOfPage: storyCanonical,
          isBasedOn: item.sourceUrl
        }
      });
      await fs.writeFile(path.join(dir, `${edition.date}-${i + 1}.html`), storyHtml);
    }
  }

  const list = editions.map(e => `<li>
        <a href="/briefings/${e.date}">
          <time datetime="${e.date}">${escapeHtml(formatLongDate(e.date))}</time>
          <span>${(e.items || []).length} items</span>
        </a>
        <p>${escapeHtml((e.items || [])[0]?.title || e.dek || '')}</p>
      </li>`).join('\n      ');

  const indexHtml = pageShell({
    title: 'Briefing archive | AI Glimpse',
    description: 'Past editions of the AI Glimpse five-minute briefing.',
    canonical: 'https://aiglimpse.ai/briefings',
    active: '/briefings',
    body: `<section class="briefing">
      <div class="container container--narrow">
        <p class="briefing-kicker">Archive</p>
        <h1>Every briefing</h1>
        <p class="briefing-dek">One edition a day. What changed, why it matters, and the original source.</p>
        <ul class="briefing-archive">
      ${list || '<li><p>The first edition is on the homepage.</p></li>'}
        </ul>
      </div>
    </section>`
  });
  await fs.writeFile(path.join(dir, 'index.html'), indexHtml);
  return editions.length;
}
