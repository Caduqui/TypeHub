/** @author Guilherme Conte */
export interface Repository {
  id: number;
  fullName: string;
  url: string;
  description: string | null;
  language: string | null;
  stars: number;
  pushedAt: string | null;
}

export interface SearchPage {
  total: number;
  pageCount: number;
  repositories: Repository[];
}

export type SearchFailure = 'rate-limit' | 'invalid-query' | 'offline' | 'unavailable';

export class SearchError extends Error {
  constructor(
    readonly reason: SearchFailure,
    readonly retryAt: Date | null = null,
  ) {
    super(reason);
    this.name = 'SearchError';
  }
}

interface ApiRepository {
  id: number;
  full_name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  pushed_at: string | null;
}

interface ApiSearchResponse {
  total_count: number;
  items: ApiRepository[];
}

const SEARCH_URL = 'https://api.github.com/search/repositories';
const PAGE_SIZE = 20;
// A API responde 422 para qualquer página além dos primeiros 1000 resultados.
export const MAX_REACHABLE_RESULTS = 1000;
export const MAX_PAGE = MAX_REACHABLE_RESULTS / PAGE_SIZE;

export async function searchRepositories(
  term: string,
  page: number,
  signal?: AbortSignal,
): Promise<SearchPage> {
  const params = new URLSearchParams({
    q: `${term} in:name`,
    per_page: String(PAGE_SIZE),
    page: String(page),
  });

  const response = await request(`${SEARCH_URL}?${params}`, signal);
  if (!response.ok) throw toSearchError(response);

  const body = (await response.json()) as ApiSearchResponse;
  return {
    total: body.total_count,
    pageCount: Math.min(Math.ceil(body.total_count / PAGE_SIZE), MAX_PAGE),
    repositories: body.items.map(toRepository),
  };
}

async function request(url: string, signal?: AbortSignal): Promise<Response> {
  try {
    return await fetch(url, { headers: { Accept: 'application/vnd.github+json' }, signal });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new SearchError('offline');
  }
}

function toSearchError(response: Response): SearchError {
  if (response.status === 403 || response.status === 429) {
    return new SearchError('rate-limit', retryDate(response.headers));
  }
  if (response.status === 422) return new SearchError('invalid-query');
  return new SearchError('unavailable');
}

function retryDate(headers: Headers): Date | null {
  const retryAfter = headers.get('retry-after');
  if (retryAfter) return new Date(Date.now() + Number(retryAfter) * 1000);

  const reset = headers.get('x-ratelimit-reset');
  return reset ? new Date(Number(reset) * 1000) : null;
}

function toRepository(item: ApiRepository): Repository {
  return {
    id: item.id,
    fullName: item.full_name,
    url: item.html_url,
    description: item.description,
    language: item.language,
    stars: item.stargazers_count,
    pushedAt: item.pushed_at,
  };
}
