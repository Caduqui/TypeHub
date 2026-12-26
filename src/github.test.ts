/** @author Guilherme Conte */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { searchRepositories } from './github';

const apiRepository = {
  id: 1,
  full_name: 'microsoft/TypeScript',
  html_url: 'https://github.com/microsoft/TypeScript',
  description: null,
  language: 'TypeScript',
  stargazers_count: 100,
  pushed_at: '2026-12-01T10:00:00Z',
};

function stubFetch(response: Response) {
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(response);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('searchRepositories', () => {
  it('busca só pelo nome e escapa o termo digitado', async () => {
    const fetchMock = stubFetch(Response.json({ total_count: 0, items: [] }));

    await searchRepositories('c++ & cia', 3);

    const url = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(url.origin + url.pathname).toBe('https://api.github.com/search/repositories');
    expect(url.searchParams.get('q')).toBe('c++ & cia in:name');
    expect(url.searchParams.get('page')).toBe('3');
  });

  it('converte a resposta da API', async () => {
    stubFetch(Response.json({ total_count: 41, items: [apiRepository] }));

    await expect(searchRepositories('typescript', 1)).resolves.toEqual({
      total: 41,
      pageCount: 3,
      repositories: [
        {
          id: 1,
          fullName: 'microsoft/TypeScript',
          url: 'https://github.com/microsoft/TypeScript',
          description: null,
          language: 'TypeScript',
          stars: 100,
          pushedAt: '2026-12-01T10:00:00Z',
        },
      ],
    });
  });

  it('limita as páginas aos 1000 resultados que a API entrega', async () => {
    stubFetch(Response.json({ total_count: 50000, items: [] }));

    await expect(searchRepositories('react', 1)).resolves.toMatchObject({ pageCount: 50 });
  });

  it('informa quando o limite de buscas será liberado', async () => {
    stubFetch(new Response(null, { status: 403, headers: { 'x-ratelimit-reset': '1800000000' } }));

    await expect(searchRepositories('react', 1)).rejects.toMatchObject({
      reason: 'rate-limit',
      retryAt: new Date(1800000000 * 1000),
    });
  });

  it('dá preferência ao retry-after quando a API o envia', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-26T12:00:00Z') });
    stubFetch(
      new Response(null, {
        status: 429,
        headers: { 'retry-after': '60', 'x-ratelimit-reset': '1800000000' },
      }),
    );

    await expect(searchRepositories('react', 1)).rejects.toMatchObject({
      reason: 'rate-limit',
      retryAt: new Date('2026-12-26T12:01:00Z'),
    });
  });

  it.each([
    [422, 'invalid-query'],
    [500, 'unavailable'],
  ])('traduz o status %i para %s', async (status, reason) => {
    stubFetch(new Response(null, { status }));

    await expect(searchRepositories('react', 1)).rejects.toMatchObject({ reason });
  });

  it('identifica falha de conexão', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await expect(searchRepositories('react', 1)).rejects.toMatchObject({ reason: 'offline' });
  });

  it('não trata busca cancelada como falha de conexão', async () => {
    const controller = new AbortController();
    controller.abort();
    const aborted = new DOMException('Aborted', 'AbortError');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(aborted));

    await expect(searchRepositories('react', 1, controller.signal)).rejects.toBe(aborted);
  });
});
