import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked, Renderer } from 'marked';
import { sections, groups, labels, versions, legacy } from './site-data.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFile(resolve(root, file), 'utf8').then(s => s.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'));
const esc = (x) => String(x).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const base = 'https://docs.agentvera.ru/';
const repo = 'https://github.com/tripleguard/Vera';
const check = process.argv.includes('--check');
const [template, css, js] = await Promise.all(['templates/docs.html', 'styles.css', 'script.js'].map(read));
const assetVersion = createHash('sha256').update(css).update('\0').update(js).digest('hex').slice(0, 10);
const images = new Map();

// Read actual image dimensions at build time so lazy-loading never shifts a deep link.
function webpSize(bytes, name) {
  if (bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP') throw Error('Not a WebP: ' + name);
  for (let i = 12; i + 8 <= bytes.length;) {
    const kind = bytes.toString('ascii', i, i + 4), size = bytes.readUInt32LE(i + 4), data = i + 8;
    if (data + size > bytes.length) break;
    if (kind === 'VP8X' && size >= 10) return [1 + bytes.readUIntLE(data + 4, 3), 1 + bytes.readUIntLE(data + 7, 3)];
    if (kind === 'VP8 ' && size >= 10) return [bytes.readUInt16LE(data + 6) & 16383, bytes.readUInt16LE(data + 8) & 16383];
    if (kind === 'VP8L' && size >= 5 && bytes[data] === 47) {
      const flags = bytes.readUInt32LE(data + 1);
      return [(flags & 16383) + 1, ((flags >>> 14) & 16383) + 1];
    }
    i = data + size + size % 2;
  }
  throw Error('Unreadable WebP: ' + name);
}
const guides = {};
for (const lang of ['ru', 'en']) {
  const md = new Marked({ gfm: true });
  const doc = md.lexer(await read('content/guide.' + lang + '.md'));
  const all = new Set(), blocks = [], files = new Set(), internalLinks = [];
  let current;
  for (const token of doc) {
    if (token.type === 'heading') {
      if (![2, 3].includes(token.depth)) throw Error(lang + ': use H2 or H3 (not H' + token.depth + ')');
      const match = /^(.*?)\s+\{#([a-z][a-z0-9-]*)\}$/.exec(token.text);
      if (!match || all.has(match[2]) || ['versions', 'guide'].includes(match[2])) throw Error(lang + ': missing, invalid, reserved or duplicate heading ID: ' + token.text);
      const [, title, id] = match;
      Object.assign(token, { id, text: title, tokens: md.Lexer.lexInline(title) });
      all.add(id);
      if (token.depth === 2) { current = { id, title, tokens: [] }; blocks.push(current); }
    }
    if (!current && token.type !== 'space') throw Error(lang + ': begin with ## … {#overview}');
    current?.tokens.push(token);
  }
  if (blocks.map(b => b.id).join() !== sections.join()) throw Error(lang + ': top-level sections must be: ' + sections.join(', '));
  md.walkTokens(doc, token => {
    if (token.type === 'html') throw Error(lang + ': use portable Markdown rather than raw HTML: ' + token.raw.slice(0, 60));
    if (token.type === 'image') {
      if (!new RegExp('^\\./assets/guide/' + lang + '/[a-z0-9-]+\\.webp$').test(token.href) || !token.text.trim()) throw Error(lang + ': screenshot needs a local, language-specific .webp and nonempty alt: ' + token.raw);
      files.add(token.href);
    }
    if (token.type === 'link') {
      if (token.href.startsWith('#')) internalLinks.push(token.href.substring(1));
      else if (!/^https?:\/\//i.test(token.href)) throw Error(lang + ': expected a heading link or full HTTP(S) URL: ' + token.href);
    }
  });
  for (const fragment of internalLinks) if (!all.has(fragment) && !['guide','versions'].includes(fragment)) throw Error(lang + ': broken link to #' + fragment);
  for (const file of files) images.set(file, webpSize(await readFile(resolve(root, file)), file));
  guides[lang] = { md, blocks, all, files };
}

function searchBox(lang, mobile) {
  const l = labels[lang], id = mobile ? 'm' : 'd';
  return `<div class="docs-search-wrap" data-search><label class="docs-search">
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg>
    <span class="sr-only">${l.search}</span><input type="search" role="combobox" aria-autocomplete="list" aria-haspopup="listbox" aria-controls="options-${id}" placeholder="${l.search}" autocomplete="off" spellcheck="false" aria-expanded="false"><kbd aria-hidden="true">/</kbd>
  </label><div class="docs-search-results" hidden><div class="search-results-header"><span class="search-results-heading"></span><button type="button" class="search-close" aria-label="${lang === 'ru' ? 'Закрыть поиск' : 'Close search'}">×</button></div><div class="search-results-list" id="options-${id}" role="listbox" aria-label="${l.results}"></div></div><span class="sr-only search-live" role="status" aria-live="polite"></span></div>`;
}

function render(lang) {
  const { md, all, blocks } = guides[lang], l = labels[lang], other = lang === 'ru' ? 'en' : 'ru', counterpart = guides[other].all;
  const home = lang === 'ru' ? './' : './en.html', guideSource = 'https://github.com/tripleguard/vera-docs/blob/main/content/guide.' + lang + '.md';
  let section = '';
  md.use({ renderer: {
    heading(token) {
      return `<h${token.depth} id="${token.id}" tabindex="-1" data-other-anchor="${counterpart.has(token.id) ? token.id : section}">${this.parser.parseInline(token.tokens)}</h${token.depth}>\n`;
    },
    paragraph(token) {
      const [img] = token.tokens;
      if (token.tokens.length !== 1 || img.type !== 'image') return false;
      const [w, h] = images.get(img.href), caption = esc(img.title || img.text);
      return `<figure class="guide-figure"><a class="screenshot" href="${esc(img.href)}" target="_blank" rel="noopener" aria-label="${l.open_image}: ${caption}"><img src="${esc(img.href)}" width="${w}" height="${h}" loading="lazy" decoding="async" alt="${esc(img.text)}"></a><figcaption>${caption}<span aria-hidden="true">↗</span></figcaption></figure>\n`;
    },
    table(token) { return '<div class="docs-table-wrap">' + Renderer.prototype.table.call(this, token) + '</div>\n'; },
    code(token) { return '<div class="code-wrap">' + Renderer.prototype.code.call(this, token) + '</div>\n'; },
  } });
  const aliases = new Set();
  const content = blocks.map(block => {
    section = block.id;
    const anchors = lang === 'en' ? '' : (legacy[section] || []).filter(id => !all.has(id) && !aliases.has(id)).map(id => {
      aliases.add(id); return `<span id="${esc(id)}" class="legacy-anchor" data-other-anchor="${section}" aria-hidden="true"></span>`;
    }).join('');
    const kw = [l.short[sections.indexOf(section)], l.keywords[section]].filter(Boolean).join(' ');
    return `<section class="doc-section" aria-labelledby="${section}" data-keywords="${esc(kw)}">${anchors}${md.parser(block.tokens)}</section>`;
  }).join('\n');
  const nav = groups.map(([a,b], g) => `<div class="toc-group"><span class="toc-label">${l.group[g]}</span>${sections.slice(a,b).map((id,i) => `<a href="#${id}" title="${esc(blocks[a+i].title)}">${esc(l.short[a+i])}</a>`).join('')}</div>`).join('\n');
  const landingUrl = lang === 'ru' ? 'https://agentvera.ru/' : 'https://agentvera.ru/en/';
  const mainLinks = `<a href="${landingUrl}#features">${l.features}</a><a href="#privacy">${l.privacy}</a><a href="${repo}">GitHub <span aria-hidden="true">↗</span></a><a class="header-install" href="#install">${lang === "ru" ? "Установка" : "Install"}</a>`;
  const langLinks = ['ru', 'en'].map(code => `<a lang="${code}" hreflang="${code}" href="${code === 'ru' ? './' : './en.html'}" ${lang === code ? 'aria-current="page"' : 'data-language-switch'} aria-label="${code === 'ru' ? 'Русский' : 'English'}">${code.toUpperCase()}</a>`).join('');
  const quickLinks = ['install', 'model', 'voice'].map((id, i) => `<a href="#${id}"><span class="step-index" aria-hidden="true">0${i+1}</span> ${l.quick[i]}</a>`).join('');
  const versionLinks = `<a href="${repo}/tree/main">${l.source_version} <b>${versions.source}</b> ↗</a><a href="${repo}/releases/tag/v${versions.release}">${l.release_version} <b>v${versions.release}</b> ↗</a>`;
  const look = Object.fromEntries(Object.entries(l).filter(([,v])=>typeof v === 'string').map(([k,v])=>[k.toUpperCase(),esc(v)]));
  Object.assign(look, { LANG:lang, LANDING_URL:landingUrl, CANONICAL:base+(lang === 'ru' ? '' : 'en.html'), HOME:home, ASSET_VERSION:assetVersion, MAIN_LINKS:mainLinks, LANG_LINKS:langLinks, GUIDE_SOURCE:guideSource, EDIT_SOURCE:guideSource.replace("/blob/", "/edit/"), EDIT_GUIDE:lang === "ru" ? "Предложить правку" : "Edit this guide", RELEASES:lang === "ru" ? "Релизы" : "Releases", EDITION_NOTE:lang === "ru" ? `Исходники ${versions.source} · Выпущенный установщик ${versions.release}` : `Source ${versions.source} · Published installer ${versions.release}`, DESKTOP_SEARCH:searchBox(lang,false), MOBILE_SEARCH:searchBox(lang,true), NAVIGATION:nav, QUICK_LINKS:quickLinks, CONTENT:content, VERSION_LINKS:versionLinks });
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
    if (!(key in look)) throw Error('Missing template variable: ' + key);
    return look[key];
  });
}
const ru = render('ru'), en = render('en');
// Keep the full Russian document at the old entry point (including direct hash links and no-JS readers).
for (const [file, html] of Object.entries({ 'index.html': ru, 'en.html': en, 'readme.html': ru })) {
  if (check) {
    if (await read(file) !== html) throw Error(file + ' is stale; run npm run build and commit its output');
  } else await writeFile(resolve(root, file), html);
}
console.log(`${check ? 'Verified' : 'Built'} RU + EN + compatibility page · ${sections.length} chapters each · ${images.size} screenshot files checked.`);
