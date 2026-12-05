#!/usr/bin/env node
// Mark rewritten news as noindex, follow. Evergreen guides stay indexed.
// Google must be allowed to crawl these URLs so it can see the tag and drop them.

import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const ARTICLES = path.join(ROOT, 'articles');
const ROBOTS = '<meta name="robots" content="noindex, follow">';
const NOTE = '<aside class="archive-note">This page is an archived summary kept for reference. For what matters today, read <a href="/">the briefing</a>.</aside>';

const published = JSON.parse(await fs.readFile(path.join(ROOT, 'data', 'published.json'), 'utf8'));
const evergreen = new Set((published.articles || []).filter(a => a.evergreen).map(a => a.slug));

const files = (await fs.readdir(ARTICLES)).filter(f => f.endsWith('.html'));
let tagged = 0;
let skipped = 0;
for (const file of files) {
  const slug = file.replace(/\.html$/, '');
  if (evergreen.has(slug)) {
    skipped++;
    continue;
  }
  let html = await fs.readFile(path.join(ARTICLES, file), 'utf8');
  let changed = false;
  if (!/name="robots"/i.test(html)) {
    html = html.replace('<meta charset="UTF-8">', `<meta charset="UTF-8">\n  ${ROBOTS}`);
    if (!html.includes(ROBOTS)) {
      html = html.replace('<head>', `<head>\n  ${ROBOTS}`);
    }
    changed = true;
  }
  if (!html.includes('archive-note')) {
    if (html.includes('<main>')) {
      html = html.replace('<main>', `<main>\n    ${NOTE}`);
      changed = true;
    }
  }
  if (changed) {
    await fs.writeFile(path.join(ARTICLES, file), html);
    tagged++;
  }
}
console.log(`noindex: updated ${tagged}, left ${skipped} guides indexed, scanned ${files.length}`);
