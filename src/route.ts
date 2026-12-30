/** @author Guilherme Conte */
import { MAX_PAGE } from './github';

export interface Route {
  term: string;
  page: number;
}

export function parseRoute(query: string): Route {
  const params = new URLSearchParams(query);
  const page = Number(params.get('page'));

  return {
    term: params.get('q')?.trim() ?? '',
    page: Number.isInteger(page) && page > 0 ? Math.min(page, MAX_PAGE) : 1,
  };
}

export function routeHref({ term, page }: Route): string {
  const params = new URLSearchParams({ q: term });
  if (page > 1) params.set('page', String(page));
  return `?${params}`;
}
