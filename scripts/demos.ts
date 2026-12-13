const controls = {
  sqlite: `<div class="lab-toolbar">
    <label>Search behavior <select data-mode><option value="base">Original N3</option><option value="pruned">Connected-prefix pruning</option></select></label>
    <button type="button" data-prev>Previous</button><button type="button" data-next>Next step →</button>
  </div><div class="lab-display" data-display></div>`,
  network: `<div class="lab-toolbar">
    <label>Library <select data-library><option value="LCI">LCI over verbs</option><option value="MPICH">MPICH over UCX</option></select></label>
    <label>Resources <select data-mode><option value="shared">Shared</option><option value="dedicated">Dedicated</option></select></label>
    <button type="button" data-send>Send a probe →</button>
  </div><div class="lab-display" data-display></div>`,
  allocator: `<div class="lab-toolbar">
    <label>Request size <select data-size><option value="1">1 unit</option><option value="2">2 units</option><option value="3">3 units</option></select></label>
    <button type="button" data-allocate>Allocate</button>
    <button type="button" data-free disabled>Free selected</button>
    <button type="button" data-reset>Reset</button>
  </div><div class="lab-display" data-display></div>`,
  cache: `<div class="lab-toolbar">
    <label>History depth <select data-depth><option value="1">K = 1 (LRU)</option><option value="2" selected>K = 2</option><option value="3">K = 3</option></select></label>
    <fieldset><legend>Access a page</legend><div class="lab-buttons">${['A','B','C','D','E'].map(page => `<button type="button" data-page="${page}" aria-label="Access page ${page}">${page}</button>`).join('')}</div></fieldset>
    <button type="button" data-sequence>Run example</button><button type="button" data-reset>Reset</button>
  </div><div class="lab-display" data-display></div>`,
};

export const demoCopy = {
  sqlite: {
    title: 'Step through a join search',
    intro: 'In this toy equality graph, region joins orders and orders joins lineitem. Pick a mode, then follow what happens when the search tries to combine region and lineitem before reaching orders. The recorded benchmark sits below.',
  },
  network: {
    title: 'Put a probe on the link',
    intro: 'Choose a stack and queue layout, then send a 64 B probe alongside eight workers sending 1 MiB payloads. The queue animation illustrates sharing. The numbers are recorded six-launch means from the two-node QDR experiment.',
  },
  allocator: {
    title: 'Allocate, free, reuse',
    intro: 'This teaching model uses 12 abstract units and first-fit contiguous slots. Allocate a block, select it in the memory strip, then free it and try the same request again. libmemctl itself uses size classes and sharded regions.',
  },
  cache: {
    title: 'Choose what stays in the cache',
    intro: 'This model keeps three resident pages and a reference history. On eviction, pages with fewer than K accesses go first, oldest first access breaking ties. Otherwise the oldest Kth access loses. Correlated windows and history expiry are features of the full simulator.',
  },
};

export function demo(name: keyof typeof controls) {
  const copy = demoCopy[name];
  return `<section class="lab" aria-labelledby="lab-heading" hidden>
    <p class="eyebrow">Interactive figure</p>
    <h2 id="lab-heading">${copy.title}</h2>
    <p>${copy.intro}</p>
    <div data-demo="${name}" hidden>${controls[name]}<p class="lab-status" role="status" data-status></p></div>
  </section>`;
}
