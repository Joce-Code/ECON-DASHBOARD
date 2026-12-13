# ECON Dashboard / Focus Tracker

Painel de observabilidade macroeconômica do Brasil: indicadores oficiais do Banco Central (SGS e Boletim Focus), cotações e notícias da B3, simulador de lucro real e central de alertas por e-mail.

**Produção:** <https://econ-dashboard-lac.vercel.app>

## Stack

- **Next.js 16** (App Router + Turbopack) e **React 19**
- **TypeScript** (strict) e **Tailwind CSS 4**
- **Supabase** (Postgres + RLS) para regras de alerta
- **Resend** para envio de e-mails
- **Recharts** e **Motion** para gráficos e animações
- **Vercel Web Analytics** para métricas de acesso
- **Vitest** para testes unitários

## Funcionalidades

| Área | O que faz |
| --- | --- |
| Painel (`/`) | KPIs de IPCA 12m, Selic Meta/Over, CDI e Dólar PTAX; projeções do Focus (IPCA mensal e curva Copom); simulador de sensibilidade cambial; gráfico TradingView. Séries visíveis são personalizáveis (salvas no navegador). |
| Cotações e Notícias (`/news`) | Cotação da B3 (Brapi → Yahoo Finance → fallback), notícias do Google Notícias via RSS, classificação de impacto/tópico, filtros e radar macroeconômico. |
| Simulador Real (`/simulator`) | Compara 12 ativos (CDB, LCI/LCA, CRI/CRA, debênture, Tesouro, FIIs, ações/ETF) descontando IPCA (Fisher), IR regressivo e custódia B3. Gera matriz de trade-off, curva de evolução e SWOT/FOFA. |
| Alertas (`/settings`) | CRUD de regras numéricas (indicador, condição, limite, e-mail). O cron diário verifica as séries do BCB e dispara e-mails via Resend. |

## Estrutura

```text
src/
├─ app/
│  ├─ page.tsx                  # painel macro (Server Component)
│  ├─ news/page.tsx             # cotações + notícias (Client Component)
│  ├─ simulator/page.tsx        # simulador de lucro real
│  ├─ settings/                 # central de alertas + Server Actions
│  └─ api/
│     ├─ asset-news/route.ts    # cotações, RSS e análise quantitativa
│     └─ cron/check-alerts/     # cron protegido por CRON_SECRET
├─ components/                  # UI (painel, simulador, navegação)
├─ domain/                      # tipos de domínio (simulação e mercado)
├─ lib/
│  ├─ analysis/                 # motores de SWOT e trade-off
│  ├─ data-pipeline/            # bronze (ingestão), prata (Zod) e gold (agregação)
│  ├─ engine/                   # simulação, impostos, presets e taxas BCB
│  ├─ market/                   # cotações, RSS e análise de notícias
│  └─ constants.ts              # fallbacks macro centralizados
└─ utils/supabase/              # clients Supabase (server/browser)
old_vanilla/                    # versão anterior em HTML/CSS/JS (referência)
```

## Fontes de dados

| Dado | Fonte | Resiliência |
| --- | --- | --- |
| IPCA 12m, Selic, CDI | SGS/BCB (`api.bcb.gov.br`) | 3 tentativas + timeout de 8s; erro amigável no painel |
| Focus (IPCA mensal, Copom) | Olinda/BCB (OData) | 3 tentativas + timeout |
| Dólar PTAX | SGS 10813 (fallback série 1) | 3 tentativas |
| Cotações B3 | Brapi → Yahoo Finance | fallback com valores de referência estáticos |
| Notícias | Google Notícias RSS | lista padrão quando o RSS falha |

## Rodando localmente

Pré-requisitos: **Node.js >= 20.9** e npm.

```bash
npm install
cp .env.example .env.local   # preencha o que for usar
npm run dev
```

Abra <http://localhost:3000>.

O painel e o simulador funcionam sem nenhuma variável de ambiente (usam apenas APIs públicas). Supabase/Resend só são necessários para a Central de Alertas.

### Scripts

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm start` | Servir build de produção |
| `npm run lint` | ESLint (config do Next) |
| `npm run typecheck` | TypeScript sem emitir arquivos |
| `npm test` | Testes unitários (Vitest, execução única) |
| `npm run test:watch` | Testes em modo watch |

## Variáveis de ambiente

| Variável | Obrigatória | Uso |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Para alertas | URL do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Para alertas | Chave anônima (cliente) |
| `SUPABASE_SERVICE_ROLE_KEY` | Para alertas | Server Actions e cron (nunca expor no cliente) |
| `RESEND_API_KEY` | Para envio de e-mail | Disparo dos alertas |
| `CRON_SECRET` | Recomendada | Protege `/api/cron/check-alerts` (`Authorization: Bearer <secret>`) |
| `BRAPI_TOKEN` | Opcional | Cotações da B3 com mais qualidade |

## Banco de dados (Supabase)

1. Crie um projeto no Supabase.
2. Execute `supabase_schema.sql` no SQL Editor.
3. Preencha as três variáveis do Supabase em `.env.local` (e na Vercel).

O schema cria `portfolios` e `alert_rules` com RLS. Observação: a persistência de portfólio no Supabase ainda não está conectada à UI — hoje a seleção de séries do painel usa `localStorage`.

## Deploy (Vercel)

- Importe o repositório na Vercel e configure as variáveis acima.
- O arquivo `vercel.json` agenda o cron `/api/cron/check-alerts` para dias úteis às 12:00 UTC (09:00 de Brasília).
- Para o Resend enviar a destinatários externos, verifique um domínio próprio. Com `onboarding@resend.dev`, o envio fica restrito ao e-mail dono da conta.

## Segurança

- **Cabeçalhos HTTP** definidos em `next.config.ts` para todas as rotas: `Content-Security-Policy` restrita às origens usadas (TradingView, BCB, Supabase, Vercel Analytics), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` e `Cross-Origin-Opener-Policy`. APIs recebem `Cache-Control: no-store` e `X-Robots-Tag: noindex`.
- **Validação de entrada** em `src/lib/security/validation.ts`: ticker limitado a `[A-Z0-9.^=-]{1,12}` (400 para o resto), e-mail com formato estrito, indicador e condição apenas por allowlist, limite numérico entre -1.000.000 e 1.000.000, e escape de HTML nos campos usados nos e-mails.
- **Limite de requisições** em `src/lib/security/rate-limit.ts` (30 buscas por minuto por IP no `/api/asset-news`), com `Retry-After`. É proteção de melhor esforço por instância; um WAF na Vercel cobre o resto.
- **Cron** exige `Authorization: Bearer $CRON_SECRET` (401 sem token) e devolve mensagens genéricas em erro.
- Dependências: `npm audit --omit=dev` sem vulnerabilidades conhecidas (Next.js 16.5.1).

## Limitações conhecidas / próximos passos

- **SGS instável:** o endpoint `api.bcb.gov.br` respondeu 503 em produção; o painel exibe erro em vez de degradar. Um fallback (BrasilAPI/PTAX Olinda) está mapeado como próxima melhoria.
- **Central de Alertas sem login (decisão de produto):** as Server Actions usam a service role para funcionar sem autenticação. Consequência: qualquer visitante consegue listar, criar e excluir regras. Até que se adote um token por navegador, evite cadastrar e-mails sensíveis.
- **Cotações de fallback** são estáticas e servem apenas para manter a UI preenchida.
- **`old_vanilla/`** preserva a versão anterior do projeto como referência histórica.
