# TypeHub

Busca de repositórios do GitHub pelo nome, feita em TypeScript.

Digite um nome, ou parte dele, e o TypeHub lista os repositórios com nome igual ou parecido. Cada item tem o link para o repositório no GitHub, a descrição, a linguagem, o número de estrelas e a data da última atualização do código.

## Como rodar

Você precisa do Node.js 24 ou mais recente.

```bash
git clone https://github.com/Caduqui/TypeHub.git
cd TypeHub
npm install
npm run dev
```

Abra o endereço que aparece no terminal, normalmente `http://localhost:5173`.

## Comandos

- `npm run dev`: ambiente de desenvolvimento
- `npm run build`: checagem de tipos e versão de produção em `dist/`
- `npm run preview`: abre a versão de produção
- `npm test`: testes
- `npm run lint`: ESLint
- `npm run format`: Prettier

## API do GitHub

A busca usa o endpoint [`GET /search/repositories`](https://docs.github.com/pt/rest/search/search#search-repositories) com o filtro `in:name`, que restringe a pesquisa ao nome do repositório.

As chamadas são feitas sem token, porque ele ficaria visível no navegador. Por isso, valem dois limites do GitHub:

- 10 buscas por minuto. Ao passar disso, a tela informa quanto tempo falta para tentar de novo.
- No máximo 1.000 resultados por busca, em 50 páginas de 20.

## Organização

- `src/github.ts`: chamada à API e tradução dos erros
- `src/route.ts`: busca e página guardadas na URL
- `src/view.ts`: elementos e textos da tela
- `src/app.ts`: liga o formulário, a URL, a API e a tela
- `src/format.ts`: números e datas em português

## Tecnologias

TypeScript, Vite, Vitest, ESLint e Prettier, sem framework.

---

@author Guilherme Conte
