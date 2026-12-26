/** @author Guilherme Conte */
import { formatCount, formatDaysAgo, formatNumber } from './format';
import { MAX_REACHABLE_RESULTS, SearchError, type Repository, type SearchPage } from './github';
import { routeHref, type Route } from './route';

const SKELETON_ROWS = 6;

export function summaryText(term: string, { total }: SearchPage): string {
  if (total === 0) {
    return `Nenhum repositório com “${term}” no nome. Confira a grafia ou tente só uma parte do nome.`;
  }
  const summary = `${formatCount(total, 'repositório', 'repositórios')} com “${term}” no nome`;
  if (total <= MAX_REACHABLE_RESULTS) return summary;
  return `${summary}. O GitHub só mostra os primeiros ${formatNumber(MAX_REACHABLE_RESULTS)}.`;
}

export function errorText(error: unknown, now = new Date()): string {
  const reason = error instanceof SearchError ? error.reason : 'unavailable';

  switch (reason) {
    case 'rate-limit':
      return `O GitHub aceita 10 buscas por minuto sem login. ${waitText(error as SearchError, now)}`;
    case 'invalid-query':
      return 'O GitHub não conseguiu ler esse nome. Tente de novo só com letras, números e hífens.';
    case 'offline':
      return 'Não foi possível conectar ao GitHub. Verifique sua internet e tente de novo.';
    case 'unavailable':
      return 'O GitHub não respondeu como esperado. Tente de novo em instantes.';
  }
}

function waitText({ retryAt }: SearchError, now: Date): string {
  if (!retryAt) return 'Tente de novo em um minuto.';
  const seconds = Math.max(1, Math.ceil((retryAt.getTime() - now.getTime()) / 1000));
  return `Tente de novo em ${formatCount(seconds, 'segundo', 'segundos')}.`;
}

export function repositoryList(repositories: Repository[]): HTMLElement {
  const list = element('ul', 'repositories');
  list.append(...repositories.map(repositoryRow));
  return list;
}

export function skeletonList(): HTMLElement {
  const list = element('div', 'skeleton');
  list.setAttribute('aria-hidden', 'true');
  list.append(...Array.from({ length: SKELETON_ROWS }, () => element('div', 'skeleton-row')));
  return list;
}

export function retryButton(onRetry: () => void): HTMLElement {
  const button = element('button', 'secondary', 'Tentar de novo');
  button.type = 'button';
  button.addEventListener('click', onRetry);
  return button;
}

export function pagination(
  route: Route,
  pageCount: number,
  onOpen: (route: Route) => void,
): HTMLElement {
  const nav = element('nav', 'pagination');
  nav.setAttribute('aria-label', 'Páginas de resultados');

  const link = (text: string, page: number) => {
    const target = { ...route, page };
    const anchor = element('a', undefined, text);
    anchor.href = routeHref(target);
    anchor.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      onOpen(target);
    });
    return anchor;
  };

  if (route.page > 1) nav.append(link('Anterior', route.page - 1));
  nav.append(element('span', undefined, `Página ${route.page} de ${pageCount}`));
  if (route.page < pageCount) nav.append(link('Próxima', route.page + 1));
  return nav;
}

function repositoryRow(repository: Repository): HTMLElement {
  const row = element('li');

  const main = element('div', 'repository-main');
  main.append(repositoryLink(repository));
  if (repository.description) {
    main.append(element('p', 'description', repository.description));
  }

  const facts = element('div', 'facts');
  facts.append(
    element('span', 'language', repository.language ?? ''),
    element('span', 'stars', formatCount(repository.stars, 'estrela', 'estrelas')),
  );
  if (repository.pushedAt) {
    const updated = element('time', 'updated', `atualizado ${formatDaysAgo(repository.pushedAt)}`);
    updated.dateTime = repository.pushedAt;
    facts.append(updated);
  }

  row.append(main, facts);
  return row;
}

function repositoryLink({ fullName, url }: Repository): HTMLElement {
  const [owner = '', name = ''] = fullName.split('/');
  const link = element('a');
  link.href = url;
  link.append(element('span', 'owner', `${owner}/`), element('strong', undefined, name));
  return link;
}

function element<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[Tag] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
