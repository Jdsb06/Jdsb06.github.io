const filter = document.querySelector('[data-filter]');
if (filter instanceof HTMLInputElement) {
  const container = filter.closest('.filter');
  const results = [...document.querySelectorAll(`${filter.dataset.filter} > *`)];
  const status = container.querySelector('.filter-status');
  container.hidden = false;

  const searchable = results.map((result) => result.textContent.toLowerCase().replace(/\s+/g, ' '));

  function updateResults() {
    const terms = filter.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let matches = 0;
    for (const [index, result] of results.entries()) {
      const match = terms.every((term) => searchable[index].includes(term));
      result.hidden = !match;
      if (match) matches += 1;
    }
    status.textContent = terms.length
      ? (matches ? `${matches} ${matches === 1 ? 'result' : 'results'}` : 'No matches. Try a different search.')
      : '';
  }

  filter.addEventListener('input', updateResults);
  updateResults();
}

const copyEmail = document.querySelector('[data-copy-email]');
if (copyEmail instanceof HTMLButtonElement && navigator.clipboard?.writeText) {
  const status = copyEmail.parentElement.querySelector('.copy-status');
  copyEmail.hidden = false;
  copyEmail.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copyEmail.dataset.copyEmail);
      status.textContent = 'Email copied';
    } catch {
      status.textContent = 'Select the address to copy it.';
    }
  });
}
