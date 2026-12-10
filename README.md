# MyFinance — Frontend

Interface web do MyFinance (gestão financeira pessoal). React 19 + Vite + Tailwind CSS 4, React Router, Axios e Recharts.

## Como rodar

```bash
npm install
cp .env.example .env     # opcional em desenvolvimento
npm run dev              # http://localhost:5173
```

Em desenvolvimento o Vite encaminha `/api` para `http://localhost:3000` (backend Express). Para outro endereço: `VITE_PROXY_TARGET=http://host:porta npm run dev`.

Produção: defina `VITE_API_URL` com a URL pública da API (ex.: `https://minha-api.onrender.com/api`), rode `npm run build` e publique a pasta `dist/` (Vercel, Netlify…). Em hospedagem estática, configure o fallback de SPA para `index.html`. No backend, restrinja o CORS ao domínio do front.

## Estrutura

```
src/
├── components/     ui/ (Button, Field, Modal, DataTable…), charts/, Logo, CategoryIcon
├── contexts/       Auth (JWT), Theme (claro/escuro), Toast, RefData (contas/categorias/cartões)
├── hooks/          useFetch
├── layouts/        PublicLayout, AuthShell, AppLayout (menu lateral responsivo)
├── pages/          public, auth, dashboard, accounts, categories, transactions, transfers,
│                   recurring, credit-cards, goals, budgets, reports, profile, admin
├── routes/         rotas + guardas (ProtectedRoute, AdminRoute, GuestRoute)
├── services/api.js axios + todos os endpoints
└── utils/          format (moeda em centavos, datas), constants
```

## Decisões

- **Valores monetários**: a API devolve strings decimais; somas no front são feitas em centavos inteiros.
- **Paginação/ordenação**: a API não pagina, então as tabelas paginam e ordenam no cliente.
- **Vencida** (RN037) é calculada no front: pendente com data anterior a hoje.
- **Fatura**: o backend não tem entidade de fatura; as faturas são agrupadas no front pelo dia de fechamento (RN047/RN048).
- **PDF**: relatórios usam "Salvar em PDF" (impressão do navegador, com estilo de impressão). CSV vem do backend e respeita os filtros.
- Rotas autenticadas ficam em `/app/*`; administrativas em `/app/admin/*` (papel `admin`).
