/** @author Guilherme Conte */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import html from '../index.html?raw';
import { startApp } from './app';
import { SearchError, searchRepositories, type SearchPage } from './github';

vi.mock('./github', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./github')>()),
  searchRepositories: vi.fn(),
}));

const search = vi.mocked(searchRepositories);

function pageWith(fullName: string): SearchPage {
  return {
    total: 1,
    pageCount: 1,
    repositories: [
      {
        id: 1,
        fullName,
        url: `https://github.com/${fullName}`,
        description: '<img src=x onerror=alert(1)>',
        language: 'TypeScript',
        stars: 1,
        pushedAt: null,
      },
    ],
  };
}

function submit(term: string) {
  const input = document.querySelector<HTMLInputElement>('#term');
  if (input) input.value = term;
  document
    .querySelector('#search')
    ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}

const statusText = () => document.querySelector('#status')?.textContent;
const links = () => [...document.querySelectorAll<HTMLAnchorElement>('.repositories a')];

beforeEach(() => {
  document.body.innerHTML = new DOMParser().parseFromString(html, 'text/html').body.innerHTML;
  startApp(document);
});

afterEach(() => search.mockReset());

describe('busca', () => {
  it('lista o nome e o link de cada repositório', async () => {
    search.mockResolvedValue(pageWith('microsoft/TypeScript'));

    submit('  typescript ');

    await vi.waitFor(() => expect(links()).toHaveLength(1));
    expect(search.mock.calls[0]?.[0]).toBe('typescript');
    expect(links()[0]?.textContent).toBe('microsoft/TypeScript');
    expect(links()[0]?.href).toBe('https://github.com/microsoft/TypeScript');
    expect(statusText()).toBe('1 repositório com “typescript” no nome');
  });

  it('mostra a descrição como texto, sem interpretar HTML', async () => {
    search.mockResolvedValue(pageWith('a/b'));

    submit('b');

    await vi.waitFor(() => expect(links()).toHaveLength(1));
    expect(document.querySelector('#results img')).toBeNull();
  });

  it('não chama a API sem um nome', () => {
    submit('   ');

    expect(search).not.toHaveBeenCalled();
    expect(statusText()).toBe('Digite um nome para buscar.');
  });

  it('avisa quando nada foi encontrado', async () => {
    search.mockResolvedValue({ total: 0, pageCount: 0, repositories: [] });

    submit('xyz');

    await vi.waitFor(() => expect(statusText()).toContain('Nenhum repositório com “xyz”'));
    expect(document.querySelector('#results')?.children).toHaveLength(0);
  });

  it('explica o erro e permite tentar de novo', async () => {
    search.mockRejectedValueOnce(new SearchError('offline'));
    search.mockResolvedValueOnce(pageWith('a/b'));

    submit('b');
    await vi.waitFor(() => expect(statusText()).toContain('Verifique sua internet'));
    document.querySelector<HTMLButtonElement>('#results button')?.click();

    await vi.waitFor(() => expect(links()).toHaveLength(1));
  });

  it('ignora a resposta de uma busca que já foi substituída', async () => {
    let resolveFirst: (page: SearchPage) => void = () => undefined;
    search.mockReturnValueOnce(new Promise((resolve) => (resolveFirst = resolve)));
    search.mockResolvedValueOnce(pageWith('novo/repo'));

    submit('antigo');
    submit('novo');
    await vi.waitFor(() => expect(links()).toHaveLength(1));
    resolveFirst(pageWith('antigo/repo'));
    await Promise.resolve();

    expect(links()[0]?.textContent).toBe('novo/repo');
  });
});
