import { readFile, writeFile } from 'node:fs/promises';
import { marked } from 'marked';

const readmeUrl = 'https://raw.githubusercontent.com/tripleguard/Vera/main/README.md';
const localReadmePath = process.env.VERA_README_PATH;

const markdown = (
  localReadmePath
    ? await readFile(localReadmePath, 'utf8')
    : await fetchRemoteReadme()
).replace(/^\uFEFF/, '');

const title = requiredMatch(markdown, /^#\s+(.+)$/m, 'README title');
const lead = requiredMatch(
  markdown,
  /!\[Tests\][^\n]*\n\s*\n([^\n]+)\n/,
  'README lead paragraph',
);
const python = decodeURIComponent(
  requiredMatch(markdown, /Python-min%20([^-)\s]+)/i, 'Python version'),
);
const node = decodeURIComponent(
  requiredMatch(markdown, /Node\.js-min%20([^-)\s]+)/i, 'Node.js version'),
);
const tests = requiredMatch(markdown, /tests-(\d+)%20passing/i, 'tests count');
const notice = extractOpeningNotice(markdown);
const contentMarkdown = extractDocumentation(markdown);
const headings = extractSectionHeadings(contentMarkdown);
const navigation = headings
  .map(({ title: heading, id }) => `<a href="#${id}">${escapeHtml(stripMarkdown(heading))}</a>`)
  .join('\n          ');

marked.use({ gfm: true, breaks: false });

const renderedMarkdown = addHeadingIds(await marked.parse(contentMarkdown), headings)
  .replace(
    /<a href="(https?:\/\/[^"]+)">/g,
    '<a href="$1" target="_blank" rel="noreferrer">',
  );

const content = wrapSections(renderedMarkdown);
const template = await readFile('templates/docs.html', 'utf8');
const html = template
  .replaceAll('{{NAVIGATION}}', navigation)
  .replace('{{TITLE}}', formatHeroTitle(title))
  .replace('{{LEAD}}', escapeHtml(lead))
  .replace('{{PYTHON}}', escapeHtml(python))
  .replace('{{NODE}}', escapeHtml(node))
  .replace('{{TESTS}}', escapeHtml(tests))
  .replace('{{NOTICE}}', inlineMarkdown(notice))
  .replace('{{CONTENT}}', content);

await Promise.all([
  writeFile('index.html', html),
  writeFile('readme.html', html),
  writeFile('upstream-readme.md', `${markdown.trimEnd()}\n`),
]);

async function fetchRemoteReadme() {
  const response = await fetch(readmeUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch README: ${response.status} ${response.statusText}`);
  }
  return response.text();
}

function requiredMatch(value, pattern, label) {
  const match = value.match(pattern)?.[1];
  if (!match) {
    throw new Error(`Could not find ${label} in README`);
  }
  return match.trim();
}

function extractOpeningNotice(value) {
  const lines = value.split(/\r?\n/);
  const firstHeading = lines.findIndex((line) => line.startsWith('# '));
  const noticeLines = [];

  for (let index = firstHeading + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.startsWith('>')) {
      noticeLines.push(line.replace(/^>\s?/, ''));
    } else if (noticeLines.length && !line.trim()) {
      break;
    }
  }

  if (!noticeLines.length) {
    throw new Error('Could not find opening notice in README');
  }

  return noticeLines.join(' ');
}

function extractDocumentation(value) {
  const start = value.search(/^##\s+О проекте\s*$/m);
  if (start < 0) {
    throw new Error('Could not find documentation start in README');
  }
  return value.slice(start).trim();
}

function extractSectionHeadings(value) {
  return [...value.matchAll(/^##\s+(.+)$/gm)].map((match) => ({
    title: match[1].trim(),
    id: slugify(match[1]),
  }));
}

function addHeadingIds(html, headings) {
  let headingIndex = 0;
  return html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_, content) => {
    const heading = headings[headingIndex];
    headingIndex += 1;
    return `<h2 id="${heading.id}">${content}</h2>`;
  });
}

function wrapSections(html) {
  const parts = html.split(/(?=<h2 id=")/g);
  return parts
    .filter(Boolean)
    .map((part) => `<section class="doc-section">${part.trim()}</section>`)
    .join('\n\n      ');
}

function formatHeroTitle(value) {
  const [name, ...rest] = value.split('—');
  if (!rest.length) {
    return escapeHtml(value);
  }
  return `${escapeHtml(name.trim())}<span>— ${escapeHtml(rest.join('—').trim())}</span>`;
}

function inlineMarkdown(value) {
  return escapeHtml(value)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

function stripMarkdown(value) {
  return value.replace(/[`*_]/g, '');
}

function slugify(value) {
  return stripMarkdown(value)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-');
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
