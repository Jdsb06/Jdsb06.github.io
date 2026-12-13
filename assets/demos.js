export function firstFit(blocks, capacity, size) {
  let start = 0;
  for (const block of [...blocks].sort((a, b) => a.start - b.start)) {
    if (block.start - start >= size) return start;
    start = block.start + block.size;
  }
  return capacity - start >= size ? start : -1;
}

export function accessCache(state, page, k, capacity = 3) {
  const tick = state.tick + 1;
  const history = new Map(state.history);
  history.set(page, [...(history.get(page) || []), tick]);
  const residents = [...state.residents];
  const hit = residents.includes(page);
  let evicted;
  if (!hit) {
    if (residents.length === capacity) {
      const evictionRank = name => {
        const times = history.get(name);
        return times.length < k ? [0, times[0]] : [1, times.at(-k)];
      };
      evicted = residents.toSorted((a, b) => {
        const aRank = evictionRank(a);
        const bRank = evictionRank(b);
        return aRank[0] - bRank[0] || aRank[1] - bRank[1];
      })[0];
      residents.splice(residents.indexOf(evicted), 1);
    }
    residents.push(page);
  }
  return { tick, history, residents, hit, evicted };
}

function sqlite(lab, display, status) {
  const mode = lab.querySelector('[data-mode]');
  const prev = lab.querySelector('[data-prev]');
  const next = lab.querySelector('[data-next]');
  let step = 0;

  function render() {
    const pruning = mode.value === 'pruned';
    const copy = [
      'Start with three tables. Join predicates connect region to orders and orders to lineitem.',
      'Grow a connected prefix: region → orders has an equality predicate.',
      pruning
        ? 'Skip region → lineitem at this step. There is no predicate connecting those two tables directly.'
        : 'The original search can send a disconnected region → lineitem prefix to costing in this example.',
      'A connected path can still reach all three tables through orders. This toy graph illustrates the rule; the recorded Q8 result is below.',
    ];
    const routes = [
      ['Equality graph', 'region ↔ orders ↔ lineitem'],
      ['Connected candidate', 'region → orders'],
      ['Disconnected candidate', pruning ? 'region ⋯ lineitem · skipped' : 'region ⋯ lineitem · costed'],
      ['Complete candidate', 'region → orders → lineitem'],
    ];
    display.innerHTML = `<ol class="join-steps">${routes.map(([label, route], i) =>
      `<li class="${i === step ? 'current' : ''}" ${i === step ? 'aria-current="step"' : ''}><span>${label}</span><strong>${route}</strong></li>`).join('')}</ol>`;
    status.textContent = `Step ${step + 1} of ${routes.length}. ${copy[step]}`;
    prev.disabled = step === 0;
    next.disabled = step === routes.length - 1;
  }

  mode.addEventListener('change', render);
  prev.addEventListener('click', () => { step--; render(); if (prev.disabled) next.focus(); });
  next.addEventListener('click', () => { step++; render(); if (next.disabled) prev.focus(); });
  render();
}

function network(lab, display, status) {
  const library = lab.querySelector('[data-library]');
  const mode = lab.querySelector('[data-mode]');
  const send = lab.querySelector('[data-send]');
  const readings = [...document.querySelectorAll('[data-evidence] tbody tr')].map(row =>
    [...row.cells].map(cell => cell.textContent));
  let animation;
  function render() {
    animation?.cancel();
    const shared = mode.value === 'shared';
    const row = readings.find(([key]) => key === `${library.value} ${mode.value}`);
    display.innerHTML = `<div class="network-path ${shared ? 'shared' : 'dedicated'}" aria-hidden="true">
      <div class="lane bulk"><span>Bulk workers</span><div class="queue"><i></i><i></i><i></i><b class="probe"></b></div></div>
      <div class="lane solo"><span>${shared ? 'Shared queue' : 'Probe queue'}</span><div class="queue"><b class="probe"></b></div></div>
    </div><div class="lab-metrics"><div><strong>${row[1]}</strong><span>p99 round trip</span></div><div><strong>${row[2]}</strong><span>bulk payload</span></div></div>`;
    status.textContent = shared ? 'The probe queues alongside the bulk traffic.' : 'The probe has its own communication resources on the same link.';
  }
  library.addEventListener('change', render);
  mode.addEventListener('change', render);
  send.addEventListener('click', () => {
    animation?.cancel();
    const shared = mode.value === 'shared';
    const probe = display.querySelector(shared ? '.bulk .probe' : '.solo .probe');
    const distance = probe.parentElement.clientWidth - probe.offsetLeft - probe.offsetWidth;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      animation = probe.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${distance}px)` }], {
        duration: shared ? 880 : 370, easing: 'ease-in-out', fill: 'forwards',
      });
    }
    status.textContent = shared ? 'Probe sent through the shared queue.' : 'Probe sent through its dedicated queue.';
  });
  render();
}

function allocator(lab, display, status) {
  const capacity = 12;
  const size = lab.querySelector('[data-size]');
  const allocate = lab.querySelector('[data-allocate]');
  const free = lab.querySelector('[data-free]');
  let blocks = [];
  let selected;
  let nextId = 1;
  function render(message, focusId) {
    const strip = document.createElement('div');
    strip.className = 'memory-strip';
    strip.style.setProperty('--units', capacity);
    let cursor = 0;
    for (const block of blocks.toSorted((a, b) => a.start - b.start)) {
      if (block.start > cursor) strip.append(blockSlot(block.start - cursor));
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = `B${block.id}`;
      button.setAttribute('aria-label', `Block ${block.id}, ${block.size} ${block.size === 1 ? 'unit' : 'units'} starting at slot ${block.start + 1}`);
      button.setAttribute('aria-pressed', String(selected === block.id));
      button.dataset.block = block.id;
      button.style.gridColumn = `span ${block.size}`;
      strip.append(button);
      cursor = block.start + block.size;
    }
    if (cursor < capacity) strip.append(blockSlot(capacity - cursor));
    display.replaceChildren(strip);
    const used = blocks.reduce((total, block) => total + block.size, 0);
    status.textContent = `${message} ${used} of ${capacity} units allocated.`;
    free.disabled = selected === undefined;
    const focused = strip.querySelector(`[data-block="${focusId}"]`);
    focused?.focus();
  }
  function blockSlot(count) {
    const slot = document.createElement('span');
    slot.style.gridColumn = `span ${count}`;
    slot.textContent = count > 1 ? `${count} free` : '·';
    slot.setAttribute('aria-label', `${count} free ${count > 1 ? 'units' : 'unit'}`);
    return slot;
  }
  display.addEventListener('click', event => {
    const button = event.target.closest('[data-block]');
    if (!button) return;
    selected = Number(button.dataset.block);
    render(`Selected block B${selected}.`, selected);
  });
  allocate.addEventListener('click', () => {
    const units = Number(size.value);
    const start = firstFit(blocks, capacity, units);
    if (start === -1) {
      status.textContent = `No contiguous run of ${units} free units. Free a block and try again.`;
      return;
    }
    selected = nextId++;
    blocks.push({ start, size: units, id: selected });
    render(`Allocated B${selected} at slot ${start + 1}.`);
  });
  free.addEventListener('click', () => {
    const id = selected;
    blocks = blocks.filter(block => block.id !== id);
    selected = undefined;
    render(`Freed B${id}.`);
    allocate.focus();
  });
  lab.querySelector('[data-reset]').addEventListener('click', () => {
    blocks = [];
    selected = undefined;
    nextId = 1;
    render('Memory reset.');
  });
  render('The memory strip is empty.');
}

function cache(lab, display, status) {
  const depth = lab.querySelector('[data-depth]');
  const initial = () => ({ tick: 0, history: new Map(), residents: [] });
  let state = initial();
  let recent = [];
  function render(message) {
    const k = Number(depth.value);
    const slots = Array.from({ length: 3 }, (_, i) => {
      const page = state.residents[i];
      const history = state.history.get(page) || [];
      return `<li><strong>${page || '—'}</strong><span>${page ? history.length < k ? 'Short history' : `Kth access: #${history.at(-k)}` : 'Empty slot'}</span></li>`;
    });
    display.innerHTML = `<ul class="cache-slots">${slots.join('')}</ul><p class="cache-trace">Recent references: ${recent.join(' → ') || '—'}</p>`;
    status.textContent = message;
  }
  function access(page) {
    state = accessCache(state, page, Number(depth.value));
    recent = [...recent, page].slice(-10);
    return `#${state.tick} accessed ${page}. ${state.hit ? 'Cache hit.' : state.evicted ? `Cache miss. Evicted ${state.evicted}.` : 'Cache miss. Filled an empty slot.'}`;
  }
  for (const button of lab.querySelectorAll('[data-page]')) button.addEventListener('click', () => render(access(button.dataset.page)));
  depth.addEventListener('change', () => render(`K = ${depth.value}. The next eviction will use this history depth.`));
  lab.querySelector('[data-sequence]').addEventListener('click', () => {
    state = initial();
    recent = [];
    const outcomes = ['A', 'A', 'B', 'C', 'D'].map(access);
    render(outcomes.at(-1));
  });
  lab.querySelector('[data-reset]').addEventListener('click', () => {
    state = initial();
    recent = [];
    render('Cache and reference history reset.');
  });
  render('Access a page to bring it into the cache.');
}

export function initializeDemo(lab) {
  const display = lab.querySelector('[data-display]');
  const status = lab.querySelector('[data-status]');
  ({ sqlite, network, allocator, cache })[lab.dataset.demo](lab, display, status);
  lab.hidden = false;
  lab.closest('.lab').hidden = false;
}
