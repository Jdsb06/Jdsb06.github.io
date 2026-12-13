import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { marked } from 'marked';
import site from '../content/site.json' with { type: 'json' };
import projectData from '../content/projects.json' with { type: 'json' };
import noteData from '../content/notes.json' with { type: 'json' };

type Link = { label: string; url: string };
type Project = {
  slug: string;
  title: string;
  category: string;
  date: string;
  summary: string;
  stack: string[];
  details: string[];
  featured?: boolean;
  visual?: 'query' | 'ledger' | 'network';
  links?: Link[];
  aliases?: string[];
};
type Note = (typeof noteData)[number];

const projects = projectData as Project[];
const notes = noteData.toSorted((a, b) => b.date.localeCompare(a.date));
const featured = projects.filter((project) => project.featured);
const email = `mailto:${site.email}`;
const escape = (value: string) => value.replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]!));
const projectPath = (project: Project) => `/projects/${project.slug}/`;
const notePath = (note: Note) => `/blog/${note.slug}/`;
const noteDate = (note: Note) => new Intl.DateTimeFormat('en', {
  dateStyle: 'medium', timeZone: 'UTC',
}).format(new Date(note.date));

const icons = {
  outward: '<path d="M5 11 11 5M5 5h6v6"/>',
  right: '<path d="M3 8h10m-4-4 4 4-4 4"/>',
  down: '<path d="M8 3v10m-4-4 4 4 4-4"/>',
  mail: '<rect x="2.25" y="3.5" width="11.5" height="9" rx="1.4"/><path d="m2.5 4.5 5.5 4 5.5-4"/>',
  copy: '<rect x="5.5" y="5.5" width="7.5" height="7.5" rx="1"/><path d="M10.5 5.5v-1.5a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v5.5a1 1 0 0 0 1 1h1.5"/>',
  pin: '<path d="M12.25 6.25c0 3-4.25 6.8-4.25 6.8s-4.25-3.8-4.25-6.8a4.25 4.25 0 0 1 8.5 0Z"/><circle cx="8" cy="6.25" r="1.35"/>',
};
function icon(name: keyof typeof icons) {
  return `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}

function layout({
  title, description, path, html, active, noindex = false,
}: {
  title?: string; description: string; path: string; html: string;
  active?: 'work' | 'writing' | 'about'; noindex?: boolean;
}) {
  const pageTitle = title ? `${title} | ${site.name}` : site.name;
  const home = path === '/' ? '' : '/';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#f7f3ed">
  <title>${escape(pageTitle)}</title>
  <meta name="description" content="${escape(description)}">
  ${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${escape(site.url + path)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escape(pageTitle)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${escape(site.url + path)}">
  <meta property="og:image" content="${escape(site.url + site.portrait)}">`}
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="/assets/fonts/eb-garamond.woff" as="font" type="font/woff" crossorigin>
  <link rel="stylesheet" href="/assets/site.css">
  <script type="module" src="/assets/site.js"></script>
</head>
<body>
  <a href="#main" class="skip-link">Skip to content</a>
  <header class="header wrap" id="top">
    <a class="wordmark" href="/" aria-label="${escape(site.name)} home">${escape(site.monogram)}<span aria-hidden="true">.</span></a>
    <nav aria-label="Main navigation">
      <a href="${home}#work"${active === 'work' ? ' aria-current="true"' : ''}>Work</a>
      <a href="${home}#about"${active === 'about' ? ' aria-current="true"' : ''}>About</a>
      <a href="${home}#writing"${active === 'writing' ? ' aria-current="true"' : ''}>Writing</a>
    </nav>
    <a class="resume-link" href="/resume.pdf">Résumé ${icon('outward')}</a>
  </header>
  <main id="main" tabindex="-1">${html}</main>
  <footer class="footer">
    <div class="wrap footer-inner">
      <span>© ${escape(site.name)}</span>
      <a href="#top">Back to top <span aria-hidden="true">↑</span></a>
    </div>
  </footer>
</body>
</html>
`;
}

function action(label: string, href: string, style: 'primary' | 'outline', glyph: keyof typeof icons) {
  return `<a class="button button--${style}" href="${escape(href)}">${escape(label)} ${icon(glyph)}</a>`;
}

function textLink(label: string, url: string, glyph: 'right' | 'outward' = 'right') {
  return `<a class="text-link" href="${escape(url)}">${escape(label)} ${icon(glyph)}</a>`;
}

function tags(project: Project) {
  return `<ul class="tags" aria-label="Technologies">${project.stack.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>`;
}

function artwork(visual: Project['visual']) {
  if (visual === 'query') {
    return `<div class="art art--query" aria-hidden="true">
      <div class="query-panel">
        <div class="query-header"><span>TPC-H / Q8</span><span>SQLITE N3</span></div>
        <div class="query-label">Planner cost evaluations</div>
        <div class="query-bar"><span>Baseline</span><i></i><b>823</b></div>
        <div class="query-bar query-bar--pruned"><span>Pruned</span><i></i><b>244</b></div>
        <div class="query-result"><span>−70.4%</span> evaluations</div>
      </div>
    </div>`;
  }
  if (visual === 'ledger') {
    return `<div class="art art--ledger" aria-hidden="true">
      <div class="ledger-panel">
        <div class="ledger-header">Journal entry <span>POSTED</span></div>
        <div class="ledger-row"><span>Debit</span><strong>−100.00</strong></div>
        <div class="ledger-row"><span>Credit</span><strong>+100.00</strong></div>
        <div class="ledger-total"><span>Net movement</span><strong>0.00</strong></div>
      </div>
    </div>`;
  }
  if (visual === 'network') {
    return `<div class="art art--network" aria-hidden="true">
      <div class="network-panel">
        <div class="network-header"><span>Protocol benchmark</span><span>MPI / RDMA</span></div>
        <div class="network-lane"><span>TX</span><i></i><span>RX</span></div>
        <div class="network-range"><span>1 byte</span><span>128 MB</span></div>
      </div>
    </div>`;
  }
  return '';
}

function projectCard(project: Project) {
  const art = artwork(project.visual);
  return `<article class="project-card${art ? ' project-card--illustrated' : ''}">
    ${art ? `${art}\n    ` : ''}<div class="project-content">
      <p class="label">${escape(project.category)}</p>
      <h3><a href="${projectPath(project)}">${escape(project.title)}</a></h3>
      <p>${escape(project.summary)}</p>
      ${tags(project)}
      <span class="card-arrow">${icon('outward')}</span>
    </div>
  </article>`;
}

function experience() {
  return `<div class="about-grid">
    <div class="about-copy">${site.about.map((paragraph) => `<p>${escape(paragraph)}</p>`).join('')}
      ${textLink('Read my résumé', '/resume.pdf', 'outward')}
    </div>
    <div>
      <ul class="experience">
        ${site.experience.map((entry) => `<li><div><strong>${escape(entry.title)}</strong><span>${escape(entry.organization)}</span></div><span>${escape(entry.date)}</span></li>`).join('')}
      </ul>
      <ul class="recognition">${site.recognition.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>
    </div>
  </div>`;
}

function noteList(entries: Note[]) {
  return `<ul class="notes">
    ${entries.map((note) => `<li><a href="${notePath(note)}">
      <span class="note-label label">${escape(note.category)}<time datetime="${escape(note.date)}">${escape(noteDate(note))}</time></span>
      <span class="note-text"><strong>${escape(note.title)}</strong><span>${escape(note.summary)}</span></span>
      <span class="note-arrow">${icon('outward')}</span>
    </a></li>`).join('')}
  </ul>`;
}

function contact() {
  return `<section class="contact" id="contact" aria-labelledby="contact-title">
    <div class="wrap contact-inner">
      <div>
        <p class="label">Contact</p>
        <h2 id="contact-title">Let’s <em>talk.</em></h2>
        <p>I’d love to hear about engineering work, research, or something you’re building.</p>
      </div>
      <div class="contact-links">
        <div class="email-row">
          <a href="${email}"><span class="label">Email</span><span>${escape(site.email)}</span></a>
          <button type="button" class="copy" data-copy-email="${escape(site.email)}" hidden aria-label="Copy email address" title="Copy email address">${icon('copy')}</button>
          <span class="copy-status" role="status"></span>
        </div>
        <div class="social-links">
          ${textLink('LinkedIn', site.linkedin, 'outward')}
          ${textLink('GitHub', site.github, 'outward')}
        </div>
      </div>
    </div>
  </section>`;
}

function homepage() {
  return `<div class="wrap">
    <section class="hero" aria-labelledby="name">
      <div class="hero-copy">
        <p class="label hero-role"><span></span>${escape(site.role)}</p>
        <h1 id="name">${escape(site.nameLines[0])}<br><em>${escape(site.nameLines[1])}</em></h1>
        <p class="hero-intro">${escape(site.intro)}</p>
        <div class="hero-actions">
          ${action('Explore my work', '#work', 'primary', 'down')}
          ${action('Email me', email, 'outline', 'mail')}
        </div>
      </div>
      <figure class="portrait">
        <div class="portrait-frame">
          <img src="${escape(site.portrait)}" width="720" height="720" alt="Illustrated portrait of ${escape(site.name)}" fetchpriority="high">
          <span class="portrait-corner" aria-hidden="true"></span>
          <span class="portrait-caption" aria-hidden="true">${escape(site.monogram)}.</span>
        </div>
        <figcaption>${icon('pin')}${escape(site.location)}</figcaption>
      </figure>
    </section>
    <section class="section work" id="work" aria-labelledby="work-title">
      <div class="section-heading">
        <h2 id="work-title">Selected <em>work.</em></h2>
        ${textLink('All projects', '/projects/')}
      </div>
      <div class="projects-grid projects-grid--featured">${featured.map(projectCard).join('')}</div>
    </section>
    <section class="section about" id="about" aria-labelledby="about-title">
      <div class="section-heading"><h2 id="about-title">A bit <em>about me.</em></h2></div>
      ${experience()}
    </section>
    <section class="section writing" id="writing" aria-labelledby="writing-title">
      <div class="section-heading">
        <h2 id="writing-title">Writing.</h2>
        ${textLink('All posts', '/blog/')}
      </div>
      ${noteList(notes.slice(0, 3))}
    </section>
  </div>
  ${contact()}`;
}

function pageHeading(title: string, description: string, back: Link) {
  return `<header class="page-heading">
    <a class="back" href="${escape(back.url)}"><span aria-hidden="true">←</span> ${escape(back.label)}</a>
    <h1>${escape(title)}</h1>
    <p>${escape(description)}</p>
  </header>`;
}

function filter(label: string, target: string) {
  return `<div class="filter" hidden>
    <label for="filter-input">${label}</label>
    <input id="filter-input" type="search" data-filter="${target}" autocomplete="off">
    <p class="filter-status" role="status"></p>
  </div>`;
}

function projectPage(project: Project) {
  const art = artwork(project.visual);
  const links = (project.links ?? []).map((link, index) =>
    action(link.label, link.url, index === 0 ? 'primary' : 'outline', link.url.startsWith('/') ? 'right' : 'outward'),
  );
  return `<article class="wrap detail">
    ${pageHeading(project.title, project.summary, { label: 'All projects', url: '/projects/' })}
    <div class="detail-meta"><p class="label">${escape(project.category)} · ${escape(project.date)}</p>${tags(project)}</div>
    ${art ? `${art}\n    ` : ''}<div class="prose">${project.details.map((paragraph) => `<p>${escape(paragraph)}</p>`).join('')}</div>${links.length ? `
    <div class="detail-actions">${links.join('')}</div>` : ''}
  </article>`;
}

async function notePage(note: Note) {
  const contents = await readFile(new URL(`../content/notes/${note.slug}.md`, import.meta.url), 'utf8');
  return `<article class="wrap detail">
    ${pageHeading(note.title, note.summary, { label: 'All posts', url: '/blog/' })}
    <p class="detail-meta label">${escape(note.category)} · <time datetime="${escape(note.date)}">${escape(noteDate(note))}</time></p>
    <div class="prose">${await marked.parse(contents)}</div>
  </article>`;
}

const pages = new Map<string, string>();
const canonicalPaths: string[] = [];

function register(file: string, html: string) {
  if (pages.has(file)) throw new Error(`Multiple pages use ${file}`);
  pages.set(file, html);
}
function addPage(options: Parameters<typeof layout>[0]) {
  const file = options.path === '/404.html' ? '404.html' : `${options.path.slice(1)}index.html`;
  register(file, layout(options));
  if (!options.noindex) canonicalPaths.push(options.path);
}
function redirect(path: string, target: string, title: string) {
  register(`${path.slice(1)}index.html`, `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <link rel="canonical" href="${escape(site.url + target)}">
  <meta http-equiv="refresh" content="0; url=${escape(target)}">
  <title>${escape(title)} | ${escape(site.name)}</title>
</head>
<body><main><h1>${escape(title)}</h1><p><a href="${escape(target)}">Continue to the new address</a></p></main></body>
</html>
`);
}

const homeLink = { label: 'Home', url: '/' };
if (featured.length === 0) throw new Error('Mark at least one project as featured.');
for (const slug of [...projects.flatMap((project) => [project.slug, ...(project.aliases ?? [])]), ...notes.map((note) => note.slug)]) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error(`Invalid slug: ${slug}`);
}

addPage({ path: '/', description: site.intro, html: homepage() });
addPage({
  title: 'Projects', description: 'Database, systems, and software engineering projects by Jashandeep Singh Bedi.',
  path: '/projects/', active: 'work',
  html: `<section class="wrap archive">
    ${pageHeading('Projects.', 'Database experiments, systems coursework, and applications I’ve built with teams.', homeLink)}
    ${filter('Search projects', '.projects-grid')}
    <div class="projects-grid projects-grid--archive">${projects.map(projectCard).join('')}</div>
  </section>`,
});
for (const project of projects) {
  addPage({ title: project.title, description: project.summary, path: projectPath(project), active: 'work', html: projectPage(project) });
  for (const alias of project.aliases ?? []) redirect(`/projects/${alias}/`, projectPath(project), project.title);
}
for (const placeholder of ['project-4', 'project-5']) redirect(`/projects/${placeholder}/`, '/projects/', 'Projects');

addPage({
  title: 'Writing', description: 'Notes on programming, design, and the projects I’ve worked on.',
  path: '/blog/', active: 'writing',
  html: `<section class="wrap archive">
    ${pageHeading('Writing.', 'Notes on programming, design, and the projects I’ve worked on.', homeLink)}
    ${filter('Search posts', '.notes')}
    ${noteList(notes)}
  </section>`,
});
for (const note of notes) {
  addPage({ title: note.title, description: note.summary, path: notePath(note), active: 'writing', html: await notePage(note) });
}

redirect('/about/', '/#about', 'About');
redirect('/contact/', '/#contact', 'Contact');
addPage({
  title: 'Page not found', description: 'This page couldn’t be found.', path: '/404.html', noindex: true,
  html: `<section class="wrap archive">${pageHeading('Page not found.', 'This page may have moved. You can find my latest work and writing on the homepage.', homeLink)}</section>`,
});
redirect('/404/', '/404.html', 'Page not found');

register('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${canonicalPaths.map((path) => `  <url><loc>${escape(site.url + path)}</loc></url>`).join('\n')}
</urlset>
`);
register('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);

const check = process.argv.includes('--check');
const stale: string[] = [];
for (const [file, html] of pages) {
  const output = new URL(`../${file}`, import.meta.url);
  if (check) {
    if (await readFile(output, 'utf8').catch(() => '') !== html) stale.push(file);
  } else {
    await mkdir(dirname(fileURLToPath(output)), { recursive: true });
    await writeFile(output, html);
  }
}
if (stale.length) {
  throw new Error(`Run npm run build. Missing or stale files:\n${stale.join('\n')}`);
}
console.log(`${check ? 'Verified' : 'Generated'} ${pages.size} files.`);
