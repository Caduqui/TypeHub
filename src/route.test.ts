/** @author Guilherme Conte */
import { describe, expect, it } from 'vitest';
import { parseRoute, routeHref } from './route';

describe('parseRoute', () => {
  it.each([
    ['', { term: '', page: 1 }],
    ['?q=react', { term: 'react', page: 1 }],
    ['?q=react&page=3', { term: 'react', page: 3 }],
    ['?q=react&page=-1', { term: 'react', page: 1 }],
    ['?q=react&page=abc', { term: 'react', page: 1 }],
    ['?q=react&page=999', { term: 'react', page: 50 }],
  ])('lê %s', (query, route) => {
    expect(parseRoute(query)).toEqual(route);
  });
});

describe('routeHref', () => {
  it('preserva caracteres especiais do termo', () => {
    const route = { term: 'c++ & cia', page: 2 };

    expect(parseRoute(routeHref(route))).toEqual(route);
  });

  it('omite a primeira página', () => {
    expect(routeHref({ term: 'react', page: 1 })).toBe('?q=react');
  });
});
