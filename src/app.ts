/** @author Guilherme Conte */
import { searchRepositories, type SearchPage } from './github';
import { parseRoute, routeHref, type Route } from './route';
import {
  errorText,
  pagination,
  repositoryList,
  retryButton,
  skeletonList,
  summaryText,
} from './view';

export function startApp(root: ParentNode): void {
  const form = find<HTMLFormElement>(root, '#search');
  const input = find<HTMLInputElement>(root, '#term');
  const status = find(root, '#status');
  const results = find(root, '#results');
  const initialStatus = status.textContent;
  let current: AbortController | undefined;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const term = input.value.trim();
    if (term) {
      open({ term, page: 1 });
      return;
    }
    status.textContent = 'Digite um nome para buscar.';
    input.focus();
  });

  window.addEventListener('popstate', showCurrentRoute);
  showCurrentRoute();

  function showCurrentRoute(): void {
    const route = parseRoute(location.search);
    input.value = route.term;
    if (route.term) {
      void load(route);
      return;
    }
    current?.abort();
    document.title = 'TypeHub';
    status.textContent = initialStatus;
    results.replaceChildren();
    input.focus();
  }

  function open(route: Route): void {
    const href = routeHref(route);
    if (href !== location.search) history.pushState(null, '', href);
    void load(route);
  }

  function openPage(route: Route): void {
    open(route);
    window.scrollTo(0, 0);
    // O link clicado sai da tela; sem isto, quem usa teclado volta ao início do documento.
    status.focus();
  }

  async function load(route: Route): Promise<void> {
    current?.abort();
    const request = new AbortController();
    current = request;

    document.title = `${route.term} · TypeHub`;
    status.textContent = 'Buscando…';
    results.replaceChildren(skeletonList());

    try {
      const page = await searchRepositories(route.term, route.page, request.signal);
      if (request.signal.aborted) return;
      showPage(route, page);
    } catch (error) {
      if (request.signal.aborted) return;
      status.textContent = errorText(error);
      results.replaceChildren(retryButton(() => void load(route)));
    }
  }

  function showPage(route: Route, page: SearchPage): void {
    if (page.total > 0 && route.page > page.pageCount) {
      const lastPage = { ...route, page: page.pageCount };
      history.replaceState(null, '', routeHref(lastPage));
      void load(lastPage);
      return;
    }

    status.textContent = summaryText(route.term, page);
    results.replaceChildren();
    if (page.total > 0) results.append(repositoryList(page.repositories));
    if (page.pageCount > 1) results.append(pagination(route, page.pageCount, openPage));
  }
}

function find<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const node = root.querySelector<T>(selector);
  if (!node) throw new Error(`Elemento ausente no HTML: ${selector}`);
  return node;
}
