const matches = (text, query) => {
  const normalized = value => value.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const contents = normalized(text);
  return normalized(query).split(' ').every(word => contents.includes(word));
};

const themeButton = document.querySelector('[data-theme-button]');
const themeMedia = window.matchMedia('(prefers-color-scheme: dark)');
function isDark() {
  return (document.documentElement.dataset.theme || (themeMedia.matches ? 'dark' : 'light')) === 'dark';
}
function updateThemeButton() {
  themeButton.setAttribute('aria-label', isDark() ? 'Switch to light theme' : 'Switch to dark theme');
  themeButton.title = themeButton.getAttribute('aria-label');
  document.querySelector('meta[name="theme-color"]').content = isDark() ? '#191b19' : '#f8f5ed';
}
themeButton.hidden = false;
updateThemeButton();
themeMedia.addEventListener('change', updateThemeButton);
themeButton.addEventListener('click', () => {
  const theme = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('jashan-theme', theme); } catch {}
  updateThemeButton();
});

const mobileMenu = document.querySelector('.mobile-menu');
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mobileMenu.open) {
    mobileMenu.open = false;
    mobileMenu.querySelector('summary').focus();
  }
});
document.addEventListener('click', event => {
  if (mobileMenu.open && !mobileMenu.contains(event.target)) mobileMenu.open = false;
});

const figure = document.querySelector('.hero-map');
if (figure) {
  const caption = figure.querySelector('[data-connection-label]');
  const defaultText = caption.textContent;
  for (const node of figure.querySelectorAll('[data-connection]')) {
    const show = () => { caption.textContent = node.dataset.connection; };
    node.addEventListener('pointerenter', show);
    node.addEventListener('focus', show);
    node.addEventListener('pointerleave', () => {
      if (document.activeElement !== node) caption.textContent = defaultText;
    });
    node.addEventListener('blur', () => { caption.textContent = defaultText; });
  }
}

function initAtlas(atlas) {
  const form = atlas.querySelector('[data-filters]');
  const { q, topic, year, sort } = form.elements;
  const view = atlas.dataset.atlas;
  const rows = [...atlas.querySelectorAll('[data-project], [data-map-project]')];
  const groups = [...atlas.querySelectorAll('[data-group]')];
  const mapGroups = [...atlas.querySelectorAll('[data-map-group]')];
  const mapNodes = [...atlas.querySelectorAll('[data-map-topic]')];
  const overview = atlas.querySelector('[data-map-overview]');
  const mapTitle = atlas.querySelector('#map-selection-title');
  const mapDescription = atlas.querySelector('[data-map-description]');
  const preview = atlas.querySelector('[data-map-preview]');
  const atlasBody = atlas.querySelector('[data-atlas-body]');
  let liveQuery = false;

  function readURL() {
    const url = new URL(location.href);
    q.value = (url.searchParams.get('q') || '').slice(0, 160);
    topic.value = url.searchParams.get('topic') || '';
    year.value = url.searchParams.get('year') || '';
    sort.value = url.searchParams.get('sort') || '';
    liveQuery = false;
  }
  function params() {
    const p = new URLSearchParams();
    for (const field of [q, topic, year, sort]) {
      if (field.value.trim()) p.set(field.name, field.value.trim());
    }
    return p;
  }
  function writeURL(replace = false) {
    const query = params().toString();
    const href = location.pathname + (query ? '?' + query : '');
    if (href !== location.pathname + location.search || location.hash) {
      history[replace ? 'replaceState' : 'pushState'](null, '', href);
    }
  }
  function setTopic(value) {
    topic.value = value;
    liveQuery = false;
    writeURL();
    render();
  }
  function renderMap() {
    if (!mapTitle) return;
    preview.replaceChildren();
    preview.hidden = true;
    const hasQuery = q.value.trim() || year.value;
    mapTitle.textContent = topic.value ? topic.selectedOptions[0].textContent : hasQuery ? 'Matching projects' : 'Follow a connection.';
    const selectedGroup = mapGroups.find(group => group.dataset.mapGroup === topic.value);
    mapDescription.textContent = selectedGroup?.querySelector('.map-summary').textContent ??
      (hasQuery ? 'Pick a result to see how it connects its topics.' : 'Some projects show up in more than one field. Select a topic to see the work that connects it to its neighbors.');
    overview.hidden = !topic.value;
    for (const group of mapGroups) {
      const available = Boolean(group.querySelector('[data-map-card]:not([hidden])'));
      group.hidden = !available || (!hasQuery && !topic.value);
      group.classList.toggle('is-selected', group === selectedGroup);
    }
    for (const node of mapNodes) {
      const active = node.dataset.mapTopic === topic.value;
      node.classList.toggle('active', active);
      if (active) node.setAttribute('aria-current', 'true');
      else node.removeAttribute('aria-current');
    }
    atlas.querySelector('[data-map-board]').classList.toggle('has-selection', Boolean(topic.value));
    for (const edge of atlas.querySelectorAll('[data-edge]')) {
      edge.classList.toggle('active', Boolean(topic.value && edge.dataset.edge.split(' ').includes(topic.value)));
    }
  }
  function render() {
    const visible = new Set();
    for (const row of rows) {
      const match = matches(row.dataset.search, q.value)
        && (!topic.value || row.dataset.topics.split(' ').includes(topic.value))
        && (!year.value || row.dataset.year === year.value);
      const item = row.closest('li');
      item.hidden = !match || (view === 'map' && topic.value && item.closest('[data-map-group]').dataset.mapGroup !== topic.value);
      if (match) visible.add(row.dataset.project || item.dataset.slug);
    }
    for (const group of groups) {
      const list = group.querySelector('ul');
      const items = [...list.children];
      const alphabetical = (a, b) => a.dataset.title.localeCompare(b.dataset.title, 'en');
      items.sort(view === 'index' && sort.value === 'title' ? alphabetical :
        (a, b) => Number(b.dataset.date) - Number(a.dataset.date) || alphabetical(a, b));
      list.append(...items);
      const n = items.filter(item => !item.hidden).length;
      const count = group.querySelector('[data-group-count]');
      if (count) count.textContent = n;
      group.hidden = !n;
    }
    renderMap();
    atlas.querySelector('[data-count]').textContent = `${visible.size} ${visible.size === 1 ? 'project' : 'projects'}`;
    atlas.querySelector('[data-empty]').hidden = visible.size > 0;
    atlasBody.hidden = visible.size === 0;
    for (const link of atlas.querySelectorAll('[data-view-link]')) {
      const target = new URL(link.href);
      target.search = params().toString();
      if (!target.pathname.endsWith('/projects/')) target.searchParams.delete('sort');
      link.href = target.pathname + target.search;
    }
  }

  form.hidden = false;
  const filterToggle = atlas.querySelector('[data-filter-toggle]');
  if (filterToggle) {
    filterToggle.hidden = false;
    filterToggle.addEventListener('click', () => {
      const expanded = atlas.classList.toggle('filters-open');
      filterToggle.setAttribute('aria-expanded', String(expanded));
      filterToggle.textContent = expanded ? 'Hide filters' : 'Show filters';
      if (expanded) q.focus();
    });
  }
  if (view !== 'index') {
    atlas.querySelector('[data-sort-control]').hidden = true;
    sort.disabled = true;
  }
  q.maxLength = 160;
  form.addEventListener('submit', event => { event.preventDefault(); writeURL(); render(); });
  q.addEventListener('input', () => { writeURL(liveQuery); liveQuery = true; render(); });
  q.addEventListener('blur', () => { liveQuery = false; });
  for (const field of [topic, year, sort]) field.addEventListener('change', () => {
    liveQuery = false;
    writeURL();
    render();
  });
  for (const button of atlas.querySelectorAll('[data-clear]')) button.addEventListener('click', () => {
    form.reset();
    writeURL();
    render();
    q.focus();
  });
  window.addEventListener('popstate', () => { readURL(); render(); });
  for (const node of mapNodes) node.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setTopic(node.dataset.mapTopic);
    if (!atlasBody.hidden) mapTitle.focus();
    else q.focus();
  });
  overview?.addEventListener('click', () => { setTopic(''); mapTitle.focus(); });
  for (const row of atlas.querySelectorAll('[data-map-project]')) row.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const heading = document.createElement('h3');
    heading.textContent = row.textContent.trim();
    heading.tabIndex = -1;
    const desc = document.createElement('p');
    desc.textContent = row.dataset.summary;
    const destination = document.createElement('a');
    destination.href = row.href;
    destination.className = 'text-link';
    destination.textContent = 'Open project →';
    const topics = document.createElement('p');
    topics.className = 'map-project-topics';
    topics.textContent = row.dataset.topics.split(' ').map(id =>
      topic.querySelector(`option[value="${id}"]`).textContent).join(' · ');
    preview.replaceChildren(heading, desc, topics, destination);
    preview.hidden = false;
    heading.focus();
    for (const edge of atlas.querySelectorAll('[data-edge]')) {
      edge.classList.toggle('active', edge.dataset.edge.split(' ').every(id => row.dataset.topics.split(' ').includes(id)));
    }
  });
  const surprise = atlas.querySelector('[data-surprise]');
  surprise.hidden = false;
  surprise.addEventListener('click', () => {
    const visible = rows.filter(row => !row.closest('li').hidden).map(row => row.matches('a') ? row.href : row.querySelector('a').href);
    const pool = [...new Set(visible.length ? visible : rows.map(row => row.matches('a') ? row.href : row.querySelector('a').href))];
    if (pool.length) location.href = pool[Math.floor(Math.random() * pool.length)];
  });
  readURL();
  render();
}

const atlas = document.querySelector('[data-atlas]');
if (atlas) initAtlas(atlas);

const copy = document.querySelector('[data-copy-email]');
if (copy && navigator.clipboard) {
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    const status = document.querySelector('[data-copy-status]');
    try {
      await navigator.clipboard.writeText(copy.dataset.copyEmail);
      status.textContent = 'Email copied.';
    } catch {
      status.textContent = 'Copy unavailable. You can select the address above.';
    }
  });
}

const palette = document.querySelector('[data-palette]');
const searchInput = palette.querySelector('input');
const searchResults = palette.querySelector('[data-palette-results]');
const searchStatus = palette.querySelector('[data-palette-status]');
const openPalette = document.querySelector('[data-open-palette]');
let searchEntries;
let pendingSearch;

function renderPalette() {
  searchResults.replaceChildren();
  const query = searchInput.value.trim();
  const titleMatches = [];
  const otherMatches = [];
  for (const entry of searchEntries ?? []) {
    const [title,,, terms] = entry;
    if (matches(title, query)) titleMatches.push(entry);
    else if (matches(terms, query)) otherMatches.push(entry);
  }
  const results = [...titleMatches, ...otherMatches].slice(0, 10);
  for (const [title, href, kind] of results) {
    const li = document.createElement('li');
    const link = document.createElement('a');
    const label = document.createElement('span');
    label.textContent = kind;
    link.href = href;
    link.append(title, label);
    li.append(link);
    searchResults.append(li);
  }
  searchStatus.textContent = results.length ? (query ? `${results.length} results shown` : 'Jump to a page') : 'No matches. Try a different term.';
}
async function showPalette() {
  if (palette.open) return;
  mobileMenu.open = false;
  palette.showModal();
  searchInput.focus();
  if (!searchEntries) {
    searchStatus.textContent = 'Loading the index…';
    try {
      pendingSearch ??= fetch('/assets/search.json').then(response => {
        if (!response.ok) throw new Error('Search data unavailable');
        return response.json();
      });
      searchEntries = await pendingSearch;
    } catch {
      pendingSearch = undefined;
      searchStatus.textContent = 'Search data unavailable. The project atlas is available from the main navigation.';
      return;
    }
  }
  renderPalette();
}
openPalette.hidden = false;
openPalette.addEventListener('click', showPalette);
palette.querySelector('[data-close-palette]').addEventListener('click', () => palette.close());
searchInput.addEventListener('input', () => { if (searchEntries) renderPalette(); });
palette.addEventListener('keydown', event => {
  const links = [...searchResults.querySelectorAll('a')];
  const position = links.indexOf(document.activeElement);
  if (links.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
    event.preventDefault();
    if (position === 0 && event.key === 'ArrowUp') searchInput.focus();
    else links[position < 0 ? (event.key === 'ArrowDown' ? 0 : links.length - 1) : (position + (event.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length].focus();
  }
  if (event.key === 'Enter' && event.target === searchInput && links.length) links[0].click();
});
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (palette.open) palette.close();
    else showPalette();
  }
  if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey &&
      !event.target.closest('input, textarea, select, [contenteditable]') && !palette.open) {
    event.preventDefault();
    if (atlas) {
      const toggle = atlas.querySelector('[data-filter-toggle]');
      if (toggle?.getClientRects().length && toggle.getAttribute('aria-expanded') === 'false') toggle.click();
      atlas.querySelector('#project-search').focus();
    } else showPalette();
  }
});

const lab = document.querySelector('[data-demo]');
if (lab) import('./demos.js').then(({ initializeDemo }) => initializeDemo(lab));
