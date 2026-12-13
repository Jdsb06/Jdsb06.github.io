import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { marked } from 'marked';
import site from '../content/site.json' with { type: 'json' };
import projectData from '../content/projects.json' with { type: 'json' };
import topics from '../content/topics.json' with { type: 'json' };
import noteData from '../content/notes.json' with { type: 'json' };
import education from '../content/education.json' with { type: 'json' };
import { caseArtwork, heroTraces, monogram, symbol, symbols } from './illustrations.ts';
import { demo, demoCopy } from './demos.ts';

type Link = { label: string; url: string };
type Project = {
  slug: string; title: string; year: number; month?: number; topics: string[]; summary: string; stack: string[];
  kind: string; details: [string, string][]; links?: Link[]; aliases?: string[]; feature?: number;
  symbol?: string; question?: string; demo?: keyof typeof demoCopy; result?: string;
  evidence?: string[][]; diagram?: string[]; diagramCaption?: string; related?: string[];
};
type Note = { slug: string; title: string; date: string; category: string; summary: string; project: string; explainer?: boolean };
type Nav = 'atlas' | 'writing' | 'about' | 'contact';
type View = 'index' | 'map' | 'timeline';
type Page = { title?: string; description: string; path: string; html: string; active?: Nav; noindex?: boolean; type?: 'article' };

const projects = projectData as Project[];
const dateSort = (project: Project) => project.year * 100 + (project.month ?? 0);
const newest = (a: Project, b: Project) => dateSort(b) - dateSort(a) || a.title.localeCompare(b.title, 'en');
const monthName = new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' });
const projectDate = (project: Project) => project.month ? `${monthName.format(new Date(Date.UTC(project.year, project.month - 1)))} ${project.year}` : String(project.year);
const featured = projects.filter(p => p.feature).toSorted((a, b) => a.feature! - b.feature!);
const notes = (noteData as Note[]).toSorted((a, b) => b.date.localeCompare(a.date));
const years = [...new Set(projects.map(project => project.year))].sort((a, b) => b - a);
const bySlug = new Map(projects.map(project => [project.slug, project]));
const byTopic = new Map(topics.map(topic => [topic.id, topic]));
const projectPath = (project: Project) => `/projects/${project.slug}/`;
const notePath = (note: Note) => `/blog/${note.slug}/`;
const e = (value: string | number) => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]!));
const noteDate = (note: Note) => new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(note.date));
const email = `mailto:${site.email}`;
const counts = new Map(topics.map(topic => [topic.id, projects.filter(p => p.topics[0] === topic.id).length]));

const views: { id: View; title: string; path: string; description: string }[] = [
  { id: 'index', title: 'Index', path: '/projects/', description: 'Browse by topic, year, or the tools and ideas that connect the work.' },
  { id: 'map', title: 'Map', path: '/projects/map/', description: 'Follow shared projects across fields. Each line connects two topics.' },
  { id: 'timeline', title: 'Timeline', path: '/projects/timeline/', description: 'Follow the work in reverse chronological order, from recent experiments back to my school projects.' },
];
const navigation: [Nav, string, string][] = [
  ['atlas', 'Project atlas', '/projects/'], ['writing', 'Writing', '/blog/'],
  ['about', 'About', '/about/'], ['contact', 'Contact', '/contact/'],
];
const glyphs = {
  arrow: '<path d="M3 8h10m-4-4 4 4-4 4"/>',
  external: '<path d="M4 12 12 4M5 4h7v7"/>',
  search: '<circle cx="7" cy="7" r="3.8"/><path d="m10 10 3 3"/>',
  sun: '<circle cx="8" cy="8" r="2.65"/><path d="M8 1v2m0 10v2m7-7h-2M3 8H1m12-5-1.5 1.5m-7 7L3 13m10 0-1.5-1.5m-7-7L3 3"/>',
  menu: '<path d="M2 5h12M2 8h12M2 11h12"/>',
  up: '<path d="M8 13V3m-4 4 4-4 4 4"/>',
  x: '<path d="m4 4 8 8m0-8-8 8"/>',
};
function icon(name: keyof typeof glyphs) {
  return `<svg class="icon" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[name]}</svg>`;
}
const link = (label: string, href: string, cls = 'text-link') =>
  `<a class="${cls}" href="${e(href)}">${e(label)}${icon(href.startsWith('https:') || href.endsWith('.pdf') ? 'external' : 'arrow')}</a>`;

function layout({ title, description, path, html, active, noindex, type = 'website' }: Page) {
  const pageTitle = title ? `${title} · ${site.name}` : `Jashan, indexed. · ${site.name}`;
  const absolute = site.url + path;
  const nav = navigation.map(([id, label, href]) => `<a href="${href}"${active === id ? ' aria-current="true"' : ''}>${label}</a>`).join('');
  const person = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Person', name: site.name, alternateName: site.shortName,
    url: site.url, image: site.url + site.portrait, sameAs: [site.github, site.linkedin],
    affiliation: { '@type': 'CollegeOrUniversity', name: 'International Institute of Information Technology Bangalore' },
  }).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#f8f5ed">
  <meta name="color-scheme" content="light dark">
  <title>${e(pageTitle)}</title>
  <meta name="description" content="${e(description)}">
  ${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${e(absolute)}">
  <meta property="og:type" content="${type}">
  <meta property="og:site_name" content="Jashan, indexed.">
  <meta property="og:title" content="${e(pageTitle)}">
  <meta property="og:description" content="${e(description)}">
  <meta property="og:url" content="${e(absolute)}">
  <meta property="og:image" content="${e(site.url)}/assets/social.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Jashan, indexed. A personal index by Jashandeep Singh Bedi.">
  <meta name="twitter:card" content="summary_large_image">`}
  ${path === '/' ? `<script type="application/ld+json">${person}</script>` : ''}
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="/assets/fonts/eb-garamond.woff" as="font" type="font/woff" crossorigin>
  <link rel="stylesheet" href="/assets/site.css">
  <script>try{var t=localStorage.getItem('jashan-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch{}</script>
  <script type="module" src="/assets/site.js"></script>
</head>
<body>
  <a href="#main" class="skip-link">Skip to content</a>
  <div class="masthead" id="top">
    <header class="wrap header">
      <a class="wordmark" href="/" aria-label="Jashan, indexed. Home">${monogram}<span>Jashan, <em>indexed.</em></span></a>
      <nav class="desktop-nav" aria-label="Main navigation">${nav}</nav>
      <div class="header-actions">
        <a class="nav-resume" href="/resume.pdf">Résumé ${icon('external')}</a>
        <button type="button" class="icon-button" data-open-palette aria-label="Search the site" title="Search the site (Ctrl or ⌘ K)" hidden>${icon('search')}</button>
        <button type="button" class="icon-button" data-theme-button aria-label="Change color theme" hidden>${icon('sun')}</button>
        <details class="mobile-menu">
          <summary aria-label="Navigation menu">${icon('menu')}</summary>
          <nav aria-label="Mobile navigation">${nav}<a href="/resume.pdf">Résumé ${icon('external')}</a></nav>
        </details>
      </div>
    </header>
  </div>
  <main id="main" tabindex="-1">${html}</main>
  <footer class="site-footer">
    <div class="wrap footer-grid">
      <a class="wordmark" href="/" aria-label="Jashan, indexed. Home">${monogram}<span>Jashan, <em>indexed.</em></span></a>
      <p>Jashandeep Singh Bedi <span>·</span> ${e(site.location)}</p>
      <div class="footer-links"><a href="${e(site.github)}">GitHub ${icon('external')}</a><a href="/contact/">Contact ${icon('arrow')}</a><a href="#top">Top ${icon('up')}</a></div>
    </div>
  </footer>
  <dialog class="palette" aria-labelledby="palette-title" data-palette>
    <div class="palette-head"><h2 id="palette-title">Search the index</h2><button type="button" class="icon-button" data-close-palette aria-label="Close search">${icon('x')}</button></div>
    <label for="site-search" class="sr-only">Search pages, projects, and notes</label>
    <input id="site-search" type="search" placeholder="Try “InfiniBand” or “SQLite”" autocomplete="off" autofocus>
    <p class="eyebrow" data-palette-status role="status"></p>
    <ul data-palette-results></ul>
    <p class="palette-help"><kbd>↑</kbd> <kbd>↓</kbd> Navigate <kbd>↵</kbd> Open <kbd>Esc</kbd> Close</p>
  </dialog>
</body>
</html>
`;
}

function pageHead(kicker: string, title: string, summary?: string) {
  return `<header class="page-head"><p class="eyebrow">${e(kicker)}</p><h1>${title}</h1>${summary ? `<p class="lede">${e(summary)}</p>` : ''}</header>`;
}
function sectionHead(title: string, href?: string, label?: string) {
  return `<div class="section-heading"><h2>${title}</h2>${href && label ? link(label, href) : ''}</div>`;
}

function heroMap() {
  const nodes = [
    ['databases', 'sqlite-query-optimization', 'SQLite’s join planner', 'Databases'],
    ['hpc', 'infiniband-isolation', 'InfiniBand tail latency', 'HPC & networking'],
    ['architecture', 'viper64', 'Viper64 processor', 'Architecture'],
    ['ml', 'lendingclub-default', 'LendingClub models', 'Machine learning'],
    ['tools', 'exam-ct-downloader', 'Exam CT downloader', 'Everyday tools'],
  ];
  return `<figure class="hero-map">
    <div class="figure-head"><span>FIG. 01 <span class="figure-dot">/</span> FIELD MAP</span><a href="/projects/map/">Full map ${icon('arrow')}</a></div>
    <div class="board">
      ${heroTraces}
      <div class="board-core">${monogram}<span>JDSB</span></div>
      ${nodes.map(([topic, slug, title, label], index) => `<a class="board-node node-${index}" href="/projects/${slug}/" data-connection="${e(title)}" aria-label="${e(label + ': ' + title)}">${symbol(byTopic.get(topic)!.symbol)}<span>${e(label)}</span></a>`).join('')}
    </div>
    <figcaption><span class="figure-point"></span><span data-connection-label>What are you curious about?</span></figcaption>
  </figure>`;
}
function pick(project: Project, illustrated: boolean) {
  const topic = byTopic.get(project.topics[0])!;
  return `<article class="pick${illustrated ? ' pick-illustrated' : ''}">
    ${illustrated ? `<a class="pick-art art-${project.symbol}" href="${projectPath(project)}" tabindex="-1" aria-hidden="true">${caseArtwork(project.symbol!)}</a>` : `<span class="pick-icon">${symbol(project.symbol!)}</span>`}
    <div class="pick-body"><p class="eyebrow">${e(topic.title)} <span>·</span> ${project.year}</p>
    <h3><a href="${projectPath(project)}">${e(project.title)} ${icon('arrow')}</a></h3><p>${e(project.summary)}</p></div>
  </article>`;
}
function noteList(entries: Note[]) {
  return `<ul class="notes">${entries.map(note => `<li><a href="${notePath(note)}">
    <span class="eyebrow note-meta">${e(note.category)}<time datetime="${note.date}">${e(noteDate(note))}</time></span>
    <span class="note-title"><strong>${e(note.title)}</strong><span>${e(note.summary)}</span></span>
    ${icon('arrow')}
  </a></li>`).join('')}</ul>`;
}
function homepage() {
  return `<div class="wrap">
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-copy">
        <p class="eyebrow hero-kicker"><span class="figure-point"></span> PERSONAL INDEX <span class="kicker-divider">/</span> BENGALURU, IN</p>
        <h1 id="hero-title">Hey, I’m<br> <em>Jashan.</em></h1>
        <p class="hero-affiliation"><strong>${e(site.name)}</strong><br>Integrated M.Tech CSE, IIIT Bangalore</p>
        <p class="hero-intro">${e(site.intro)}</p>
        <div class="hero-actions">${link('Explore the atlas', '/projects/', 'button primary')}${link('Résumé', '/resume.pdf')}${link('GitHub', site.github)}</div>
      </div>
      ${heroMap()}
    </section>
    <section class="atlas-strip" aria-labelledby="atlas-strip-title">
      <div><h2 id="atlas-strip-title">The project atlas</h2><p>${projects.length} projects across ${topics.length} topics</p></div>
      <div class="atlas-entry-links">${views.map(view => link(view.title, view.path)).join('')}</div>
    </section>
    <section class="section" id="work">${sectionHead('Selected <em>work.</em>', '/projects/', 'All projects')}
      <div class="lead-picks">${featured.slice(0, 2).map(p => pick(p, true)).join('')}</div>
      <div class="small-picks">${featured.slice(2).map(p => pick(p, false)).join('')}</div>
    </section>
    <section class="section" id="writing">${sectionHead('Writing <em>& notes.</em>', '/blog/', 'All writing')}${noteList(notes.slice(0, 3))}</section>
    <section class="section home-personal" id="about">
      <div><p class="eyebrow">Recent threads</p><h2>What I’m <em>exploring.</em></h2><ul class="exploring">${site.exploring.map(item => `<li>${link(item.title, `/projects/${item.project}/`)}<p>${e(item.text)}</p></li>`).join('')}</ul></div>
      <div class="personal-card"><img src="${e(site.portrait)}" width="96" height="96" loading="lazy" alt="Illustrated portrait of Jashan wearing a navy turban and sunglasses"><div><h2>Behind the <em>work.</em></h2><p>I study at IIIT Bangalore, where I’ve been an Operating Systems TA. I’ve also designed a logo, filmed, and edited for a student news production.</p>${link('More about me', '/about/')}</div></div>
    </section>
    <section class="contact-strip" id="contact"><h2>Have something to <em>share?</em></h2>${link('Get in touch', '/contact/', 'button primary')}</section>
  </div>`;
}

function projectRow(project: Project, showYear: boolean) {
  const search = [project.title, project.summary, project.kind, ...project.stack, ...project.topics.map(t => byTopic.get(t)!.title)].join(' ');
  return `<li class="project-row" data-project="${project.slug}" data-year="${project.year}" data-date="${dateSort(project)}" data-title="${e(project.title)}" data-topics="${project.topics.join(' ')}" data-search="${e(search)}">
    <div class="row-main"><a href="${projectPath(project)}">${e(project.title)}</a><p>${e(project.summary)}</p></div>
    <div class="row-end">${showYear || project.month ? `<span class="row-year">${showYear ? project.year : projectDate(project).split(' ')[0]}</span>` : ''}${icon('arrow')}</div>
  </li>`;
}
const timelineNotes: Record<number, string> = {
  2026: 'Course experiments in query planning and InfiniBand, teaching Operating Systems, and shipping a browser extension.',
  2025: 'Processor simulation, campus software, and early machine-learning projects.',
  2024: 'The first year at IIIT Bangalore, from desktop and database applications to a student media project.',
  2023: 'A school project with a terminal interface and a MySQL database.',
};

function filters() {
  return `<form id="atlas-filters" class="atlas-filters" data-filters role="search" aria-label="Filter projects" hidden>
    <div class="search-field"><label for="project-search">Search projects</label><input id="project-search" name="q" type="search" placeholder="Project, concept, or technology" autocomplete="off"></div>
    <div><label for="filter-topic">Topic</label><select id="filter-topic" name="topic"><option value="">All topics</option>${topics.map(topic => `<option value="${topic.id}">${e(topic.title)}</option>`).join('')}</select></div>
    <div><label for="filter-year">Year</label><select id="filter-year" name="year"><option value="">Any year</option>${years.map(year => `<option>${year}</option>`).join('')}</select></div>
    <div data-sort-control><label for="filter-sort">Order</label><select id="filter-sort" name="sort"><option value="">Recent first</option><option value="title">Title A–Z</option></select></div>
    <button type="button" class="clear-button" data-clear>Clear filters</button>
  </form>`;
}

function mapView() {
  const coords = [[18,17],[50,17],[82,17],[18,50],[50,50],[82,50],[18,83],[50,83],[82,83]];
  const edges = topics.flatMap((topic, i) => topics.slice(i + 1).flatMap((other, offset) => {
    if (!projects.some(project => project.topics.includes(topic.id) && project.topics.includes(other.id))) return [];
    const [x1, y1] = coords[i];
    const [x2, y2] = coords[i + offset + 1];
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const d = y1 === y2 ? `M${x1},${y1} Q${mx},${y1 - 11} ${x2},${y2}`
      : x1 === x2 ? `M${x1},${y1} Q${x1 + 13},${my} ${x2},${y2}`
      : `M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}`;
    return [`<path d="${d}" data-edge="${topic.id} ${other.id}"/>`];
  }));
  return `<div class="map-layout">
    <figure class="atlas-map">
      <div class="figure-head"><span>FIG. 02 <span class="figure-dot">/</span> SHARED TOPICS</span><span>${topics.length} TOPICS</span></div>
      <div class="atlas-board" data-map-board>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${edges.join('')}</svg>
        ${topics.map((topic, i) => `<a class="map-node" href="/projects/#topic-${topic.id}" data-map-topic="${topic.id}" style="--x:${coords[i][0]}%;--y:${coords[i][1]}%;">${symbol(topic.symbol)}<span>${e(['Databases','Systems','HPC','Architecture','ML & AI','Software','Web','Data','Tools'][i])}</span></a>`).join('')}
      </div>
      <figcaption><span class="figure-point"></span> Select a topic to trace its projects.</figcaption>
    </figure>
    <aside class="map-detail" aria-labelledby="map-selection-title" data-map-detail>
      <div class="map-sidebar-label"><p class="eyebrow">Field notes</p><button type="button" data-map-overview hidden>Show all topics</button></div>
      <h2 id="map-selection-title" tabindex="-1">Follow a <em>connection.</em></h2>
      <p data-map-description>Some projects show up in more than one field. Select a topic to see the work that connects it to its neighbors.</p>
      <div data-map-preview hidden></div>
      ${topics.map(topic => `<section class="map-group" data-map-group="${topic.id}"><h3>${e(topic.title)}</h3><p class="map-summary">${e(topic.summary)}</p>
        <ul>${projects.filter(p => p.topics.includes(topic.id)).sort(newest).map(p => `<li data-map-card data-slug="${p.slug}"><a href="${projectPath(p)}" data-map-project data-summary="${e(p.summary)}" data-topics="${p.topics.join(' ')}" data-year="${p.year}" data-search="${e([p.title, p.summary, p.kind, ...p.stack, ...p.topics.map(t => byTopic.get(t)!.title)].join(' '))}">${e(p.title)} ${icon('arrow')}</a></li>`).join('')}</ul></section>`).join('')}
    </aside>
  </div>`;
}

function atlas(view: typeof views[number]) {
  const body = view.id === 'map' ? mapView() : view.id === 'index'
    ? topics.map(topic => `<section class="atlas-group" id="topic-${topic.id}" data-group>
      <div class="group-title"><h2><a href="#topic-${topic.id}">${e(topic.title)}</a></h2><span class="group-count" data-group-count>${counts.get(topic.id)}</span></div>
      <ul class="project-list">${projects.filter(p => p.topics[0] === topic.id).sort(newest).map(p => projectRow(p, true)).join('')}</ul>
    </section>`).join('')
    : years.map(year => `<section class="atlas-group timeline-group" id="year-${year}" data-group>
      <div class="timeline-label"><h2><a href="#year-${year}">${year}</a></h2><p>${e(timelineNotes[year] ?? '')}</p></div>
      <ul class="project-list">${projects.filter(p => p.year === year).sort(newest).map(p => projectRow(p, false)).join('')}</ul>
    </section>`).join('');
  return `<div class="wrap atlas-page" data-atlas="${view.id}">
    ${pageHead('The work', 'Project <em>atlas.</em>', view.description)}
    <div class="atlas-nav"><nav aria-label="Atlas views">${views.map(item => `<a href="${item.path}" data-view-link ${item.id === view.id ? 'aria-current="page"' : ''}>${item.title}</a>`).join('')}</nav>
      <button type="button" class="surprise text-link" data-surprise hidden>Surprise me ${icon('arrow')}</button>
    </div>
    ${filters()}
    <div class="atlas-status"><p class="eyebrow" data-count role="status">${projects.length} projects</p>
      ${view.id === 'index' ? `<details class="topic-jump"><summary>Jump to topic</summary><ul>${topics.map(t => `<li><a href="#topic-${t.id}">${e(t.title)}</a></li>`).join('')}</ul></details>` : '<button type="button" class="filter-toggle text-link" data-filter-toggle aria-controls="atlas-filters" aria-expanded="false" hidden>Show filters</button>'}</div>
    <div data-atlas-body>${body}</div>
    <div class="empty-state" data-empty hidden><h2>No projects found.</h2><p>Try a different search term or broaden the filters.</p><button type="button" class="button" data-clear>Clear filters</button></div>
  </div>`;
}

function evidenceTable(project: Project) {
  const [head, ...rows] = project.evidence!;
  return `<section class="evidence" aria-labelledby="evidence-title"><h2 id="evidence-title">Recorded measurements</h2>
    ${project.result ? `<p>${e(project.result)}</p>` : ''}
    <table data-evidence><caption class="sr-only">${e(project.title)} measurements</caption>
      <thead><tr>${head.map(cell => `<th scope="col">${e(cell)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(([label, ...values]) => `<tr><th scope="row">${e(label)}</th>${values.map(cell => `<td>${e(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></section>`;
}

function projectPage(project: Project) {
  const topic = byTopic.get(project.topics[0])!;
  const other = (project.related ?? projects.filter(p => p !== project && p.topics[0] === topic.id).map(p => p.slug)).slice(0, 3);
  const projectNotes = notes.filter(note => note.project === project.slug);
  return `<article class="wrap project-page">
    <a class="back-link" href="/projects/#topic-${topic.id}"><span aria-hidden="true">←</span> Project atlas</a>
    ${pageHead(`${topic.title} / ${projectDate(project)}`, e(project.title), project.summary)}
    <div class="case-grid">
      <aside class="case-meta" aria-label="Project information">
        <dl><dt>Context</dt><dd>${e(project.kind)}</dd><dt>Tools & concepts</dt><dd>${e(project.stack.join(' · '))}</dd>
          <dt>Find in the atlas</dt><dd class="case-topics">${project.topics.map(id => `<a href="/projects/?topic=${id}#topic-${id}">${e(byTopic.get(id)!.title)}</a>`).join('')}</dd></dl>
        ${project.links?.length ? `<div class="case-links">${project.links.map(item => link(item.label, item.url)).join('')}</div>` : ''}
      </aside>
      <div class="case-body">
        ${project.question ? `<h2 class="opening-question">${e(project.question)}</h2>` : ''}
        ${project.diagram ? `<figure class="case-diagram"><ol>${project.diagram.map(label => `<li>${e(label)}</li>`).join('')}</ol><figcaption>${e(project.diagramCaption!)}</figcaption></figure>` : ''}
        ${project.details.slice(0, 2).map(([title, text]) => `<section class="case-section"><h2>${e(title)}</h2><p>${e(text)}</p></section>`).join('')}
        ${project.demo ? demo(project.demo) : ''}
        ${project.evidence ? evidenceTable(project) : ''}
        ${project.details.slice(2).map(([title, text]) => `<section class="case-section"><h2>${e(title)}</h2><p>${e(text)}</p></section>`).join('')}
      </div>
    </div>
    ${projectNotes.length ? `<section class="section related">${sectionHead('From the <em>notebook.</em>')}${noteList(projectNotes)}</section>` : ''}
    ${other.length ? `<section class="section related">${sectionHead('Connected <em>work.</em>')}<ul class="related-grid">
      ${other.map(slug => {const p = bySlug.get(slug)!; return `<li>${link(p.title, projectPath(p))}<p>${e(p.summary)}</p></li>`;}).join('')}
    </ul></section>` : ''}
  </article>`;
}

function aboutPage() {
  return `<div class="wrap about-page">
    ${pageHead('About', 'I’m <em>Jashan.</em>', site.affiliation)}
    <div class="about-intro">
      <div class="prose">${site.about.map(paragraph => `<p>${e(paragraph)}</p>`).join('')}<div class="inline-links">${link('Read my résumé', '/resume.pdf')}${link('Get in touch', '/contact/')}</div></div>
      <figure class="portrait-frame"><img src="${e(site.portrait)}" width="720" height="720" alt="Illustrated portrait of Jashan wearing a navy turban and sunglasses"><figcaption><span class="figure-point"></span> Jashandeep Singh Bedi · ${e(site.location)}</figcaption></figure>
    </div>
    <section class="section">${sectionHead('At <em>IIIT Bangalore.</em>', '/learning/', 'Coursework')}
      <ul class="profile-list">${site.experience.map(item => `<li><span class="eyebrow">${e(item.date)}</span><div><h3>${item.url ? link(item.title, item.url) : e(item.title)}</h3><p>${e(item.text)}</p></div></li>`).join('')}</ul>
    </section>
    <section class="section">${sectionHead('Recognition.')}
      <ul class="profile-list">${site.recognition.map(item => `<li><span class="eyebrow">${e(item.date)}</span><div><h3>${item.url ? link(item.title, item.url) : e(item.title)}</h3><p>${e(item.organization)}</p></div></li>`).join('')}</ul>
    </section>
    ${site.personal.length ? `<section class="section">${sectionHead('Outside <em>the code.</em>')}
      <div class="prose">${site.personal.map(paragraph => `<p>${e(paragraph)}</p>`).join('')}${link('Peru 24/7 retrospective', '/blog/2025-10-28-peru-24-7/')}</div></section>` : ''}
  </div>`;
}
function learningPage() {
  const list = (courses: typeof education[number]['courses'], withTerm: boolean) => `<ul class="course-list">${courses.map(course => `<li>
    <div><strong>${e(course.title)}</strong>${withTerm ? `<span class="eyebrow">SEM ${course.semester}</span>` : ''}</div>
    ${course.projects.length ? `<div class="course-links">${course.projects.map(slug => link(bySlug.get(slug)!.title, `/projects/${slug}/`)).join('')}</div>` : ''}</li>`).join('')}</ul>`;
  return `<div class="wrap learning-page">
    <a class="back-link" href="/about/"><span aria-hidden="true">←</span> About</a>
    ${pageHead('Learning / IIIT Bangalore', 'What I’ve <em>studied.</em>', 'Integrated M.Tech in Computer Science and Engineering, 2024–2029 (expected). Semester 5 is complete and results are pending.')}
    <div class="course-grid">${education.map(group => `<section><h2>${e(group.title)}</h2>${list(group.courses, true)}</section>`).join('')}</div>
    <details class="semester-view"><summary>Browse by semester</summary>
      <div class="course-grid">${[1,2,3,4,5].map(n => `<section><h2>Semester ${n}</h2>${list(education.flatMap(group => group.courses).filter(c => c.semester === n), false)}</section>`).join('')}</div>
    </details>
  </div>`;
}
function contactPage() {
  return `<div class="wrap contact-page">
    ${pageHead('Contact', 'Let’s <em>talk.</em>', site.collaboration)}
    <div class="contact-card">
      <p class="eyebrow">Email</p><div class="contact-email"><a href="${e(email)}">${e(site.email)}</a><button type="button" class="button" data-copy-email="${e(site.email)}" hidden>Copy email</button></div>
      <p role="status" data-copy-status></p>
      <div class="inline-links">${link('GitHub', site.github)}${link('LinkedIn', site.linkedin)}${link('Résumé', '/resume.pdf')}</div>
    </div>
  </div>`;
}
async function notePage(note: Note) {
  const source = await readFile(new URL(`../content/notes/${note.slug}.md`, import.meta.url), 'utf8');
  let codeExample = 0;
  const rendered = (await marked.parse(source)).replaceAll('<pre>', () =>
    `<pre tabindex="0" role="region" aria-label="Code example ${++codeExample}">`);
  const minutes = Math.max(1, Math.ceil(source.trim().split(/\s+/).length / 220));
  const related = notes.filter(n => n !== note && (n.category === note.category || bySlug.get(note.project)?.related?.includes(n.project)));
  return `<article class="wrap note-page">
    <a class="back-link" href="/blog/"><span aria-hidden="true">←</span> All writing</a>
    ${pageHead(note.category + (note.explainer ? ' / Project explainer' : ''), e(note.title), note.summary)}
    <p class="note-date eyebrow">${note.explainer ? 'Project date · ' : ''}<time datetime="${note.date}">${e(noteDate(note))}</time> · ${minutes} min read</p>
    <div class="prose reading">${rendered}</div>
    <section class="section related">${sectionHead('On the <em>atlas.</em>')}${link(bySlug.get(note.project)!.title, `/projects/${note.project}/`)}</section>
    ${related.length ? `<section class="section related">${sectionHead('Related <em>reading.</em>')}${noteList(related.slice(0, 2))}</section>` : ''}
  </article>`;
}

const output = new Map<string, string>();
const canonicalPaths: string[] = [];
function register(file: string, html: string) {
  if (output.has(file)) throw new Error(`Multiple pages use ${file}`);
  output.set(file, html.replace(/^[ \t]+$/gm, ''));
}
function addPage(page: Page) {
  const file = page.path === '/404.html' ? '404.html' : `${page.path.slice(1)}index.html`;
  register(file, layout(page));
  if (!page.noindex) canonicalPaths.push(page.path);
}
function redirect(path: string, target: string, title: string) {
  register(`${path.slice(1)}index.html`, `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><link rel="canonical" href="${e(site.url + target)}">
<meta http-equiv="refresh" content="0; url=${e(target)}">
<title>${e(title)} · ${e(site.name)}</title></head>
<body><main><h1>${e(title)}</h1><p><a href="${e(target)}">Continue to the new address</a></p></main></body></html>
`);
}
function validateContent() {
  const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const allSlugs = [...projects.flatMap(p => [p.slug, ...(p.aliases ?? [])]), ...notes.map(n => n.slug)];
  if (new Set(allSlugs).size !== allSlugs.length) throw new Error('Duplicate project, alias, or note slug');
  for (const slug of allSlugs) if (!slugPattern.test(slug)) throw new Error(`Invalid slug: ${slug}`);
  for (const topic of topics) {
    if (!slugPattern.test(topic.id) || !symbols[topic.symbol] || !counts.get(topic.id)) throw new Error(`Invalid or empty topic: ${topic.id}`);
  }
  for (const p of projects) {
    if (!p.title || !p.summary || !p.details.length || !p.stack.length || !Number.isInteger(p.year) ||
        (p.month !== undefined && (!Number.isInteger(p.month) || p.month < 1 || p.month > 12)) ||
        !p.topics.length || new Set(p.topics).size !== p.topics.length || p.topics.some(t => !byTopic.has(t))) {
      throw new Error(`Invalid project record: ${p.slug}`);
    }
    if (p.symbol && !symbols[p.symbol]) throw new Error(`Unknown symbol on ${p.slug}`);
    if (p.demo && !demoCopy[p.demo]) throw new Error(`Unknown demo on ${p.slug}`);
    if (p.evidence && (p.evidence.length < 2 || p.evidence.some(row => row.length !== p.evidence![0].length))) {
      throw new Error(`Inconsistent evidence columns on ${p.slug}`);
    }
    for (const item of p.links ?? []) {
      if (!item.label || !/^(https:\/\/[^/]+|\/(?!\/))/.test(item.url)) throw new Error(`Invalid link on ${p.slug}`);
    }
    for (const slug of p.related ?? []) if (!bySlug.has(slug) || slug === p.slug) throw new Error(`Invalid related project on ${p.slug}: ${slug}`);
  }
  if (!featured.length || featured.some(p => !p.symbol) || new Set(featured.map(p => p.feature)).size !== featured.length) throw new Error('Invalid featured projects');
  for (const note of notes) if (!bySlug.has(note.project) || Number.isNaN(Date.parse(note.date))) throw new Error(`Invalid note metadata for ${note.slug}`);
  for (const course of education.flatMap(group => group.courses)) {
    if (course.projects.some(slug => !bySlug.has(slug)) || course.semester < 1 || course.semester > 5) throw new Error(`Invalid course: ${course.title}`);
  }
  for (const item of site.exploring) if (!bySlug.has(item.project)) throw new Error(`Unknown current project: ${item.project}`);
}
validateContent();

addPage({ path: '/', description: `${site.name} studies at IIIT Bangalore. Explore his projects, technical notes, and experiments across systems, databases, machine learning, and web development.`, html: homepage() });
for (const view of views) addPage({ path: view.path, title: view.id === 'index' ? 'Project atlas' : `Project atlas / ${view.title}`, description: view.description, active: 'atlas', html: atlas(view) });
for (const project of projects) {
  addPage({ path: projectPath(project), title: project.title, description: project.summary, active: 'atlas', type: 'article', html: projectPage(project) });
  for (const alias of project.aliases ?? []) redirect(`/projects/${alias}/`, projectPath(project), project.title);
}
for (const legacy of ['project-4', 'project-5']) redirect(`/projects/${legacy}/`, '/projects/', 'Project atlas');
addPage({ path: '/about/', title: 'About', description: site.affiliation, active: 'about', html: aboutPage() });
addPage({ path: '/learning/', title: 'Coursework', description: 'Coursework at IIIT Bangalore and the projects connected to each area of study.', active: 'about', html: learningPage() });
addPage({ path: '/contact/', title: 'Contact', description: site.collaboration, active: 'contact', html: contactPage() });
addPage({ path: '/blog/', title: 'Writing', description: 'Project explainers and notes on engineering, design, and student work.', active: 'writing',
  html: `<div class="wrap writing-page">${pageHead('Notebook', 'Writing <em>& notes.</em>', 'Project explainers, things I’ve picked up along the way, and a few earlier experiments.')}${noteList(notes)}</div>` });
for (const note of notes) addPage({ path: notePath(note), title: note.title, description: note.summary, active: 'writing', type: 'article', html: await notePage(note) });
addPage({ path: '/404.html', title: 'Page not found', description: 'This address is outside the index.', noindex: true,
  html: `<div class="wrap lost-page"><p class="eyebrow">404 / ADDRESS OUT OF RANGE</p><h1>Outside the <em>index.</em></h1>
  <p class="lede">There’s no page at this address. Follow a link back into the site.</p>
  <div class="inline-links">${link('Go home', '/', 'button primary')}${link('Open the project atlas', '/projects/')}${link('Browse writing', '/blog/')}</div></div>` });
redirect('/404/', '/404.html', 'Page not found');

const search = [
  ['Home', '/', 'Page', site.name],
  ...navigation.map(([, title, href]) => [title, href, 'Page', '']),
  ['Coursework', '/learning/', 'Page', 'IIIT Bangalore academic study education'],
  ['Résumé', '/resume.pdf', 'PDF', 'CV resume'],
  ...[...projects].sort(newest).map(p => [p.title, projectPath(p), 'Project', [p.summary, ...p.stack, ...p.topics.map(t => byTopic.get(t)!.title)].join(' ')]),
  ...notes.map(n => [n.title, notePath(n), 'Note', n.category + ' ' + n.summary]),
];
register('assets/search.json', JSON.stringify(search) + '\n');
register('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${canonicalPaths.map(path => `  <url><loc>${e(site.url + path)}</loc></url>`).join('\n')}
</urlset>
`);
register('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);

const check = process.argv.includes('--check');
const stale: string[] = [];
for (const [file, html] of output) {
  const target = new URL(`../${file}`, import.meta.url);
  if (check) {
    if (await readFile(target, 'utf8').catch(() => '') !== html) stale.push(file);
  } else {
    await mkdir(dirname(fileURLToPath(target)), { recursive: true });
    await writeFile(target, html);
  }
}
if (stale.length) throw new Error('Run npm run build. Stale files:\n' + stale.join('\n'));
console.log(`${check ? 'Verified' : 'Generated'} ${output.size} files (${projects.length} projects).`);
