/** @author Guilherme Conte */
import { searchRepositories } from './github';
import { errorText, repositoryList, retryButton, skeletonList, summaryText } from './view';

export function startApp(root: ParentNode): void {
  const form = find<HTMLFormElement>(root, '#search');
  const input = find<HTMLInputElement>(root, '#term');
  const status = find(root, '#status');
  const results = find(root, '#results');
  let current: AbortController | undefined;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const term = input.value.trim();
    if (term) {
      void load(term);
      return;
    }
    status.textContent = 'Digite um nome para buscar.';
    input.focus();
  });

  async function load(term: string): Promise<void> {
    current?.abort();
    const request = new AbortController();
    current = request;

    status.textContent = 'Buscando…';
    results.replaceChildren(skeletonList());

    try {
      const page = await searchRepositories(term, 1, request.signal);
      if (request.signal.aborted) return;
      status.textContent = summaryText(term, page);
      results.replaceChildren(...(page.total > 0 ? [repositoryList(page.repositories)] : []));
    } catch (error) {
      if (request.signal.aborted) return;
      status.textContent = errorText(error);
      results.replaceChildren(retryButton(() => void load(term)));
    }
  }
}

function find<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const node = root.querySelector<T>(selector);
  if (!node) throw new Error(`Elemento ausente no HTML: ${selector}`);
  return node;
}
