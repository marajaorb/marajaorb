# Mapa de Processos

Aplicativo web/PWA para organizar processos, organogramas, checklist internos e rotina diaria em formato kanban.

Stack principal:
- Next.js (App Router)
- TypeScript
- Tailwind CSS
- Supabase (Auth + PostgreSQL + RLS)
- React Hook Form + Zod
- Zustand
- DnD Kit
- Lucide + Recharts
- Deploy pronto para Vercel

---

## Funcionalidades implementadas

- Autenticacao com Supabase Auth:
  - cadastro
  - login
  - logout
  - recuperacao de senha por e-mail
  - sessao persistida
- Dashboard com:
  - resumo de indicadores
  - projetos recentes
  - atalhos
  - grafico de progresso
- Projetos:
  - CRUD completo
  - duplicar
  - arquivar
  - busca e filtros
  - progresso por projeto
- Projeto detalhado:
  - modos Arvore, Organograma e Lista/Checklist
  - niveis hierarquicos de blocos (subniveis)
  - checklist interno por bloco
  - painel de detalhes (desktop) e drawer (mobile)
  - filtros por status/prioridade
  - expandir/recolher tudo
  - exportar projeto em JSON
- Rotina do Dia:
  - quadro kanban por data
  - colunas editaveis
  - tarefas com status/prioridade/horario/observacao
  - drag and drop de colunas e tarefas
  - copiar rotina de ontem
  - resumo diario
- Busca global e painel de pendencias:
  - pesquisa em projetos, blocos, checklist e tarefas
  - filtros por status, prioridade e conclusao
- Backup:
  - exportar tudo em JSON
  - exportar projeto especifico
  - importar JSON
  - opcao de sobrescrever dados
- Configuracoes:
  - nome do usuario
  - tema claro/escuro/sistema
  - modo de visualizacao: automatico, celular, notebook
  - densidade visual
  - cor principal
  - confirmar antes de excluir

---

## Estrutura de pastas

```text
src/
  app/
    (auth)/login/
    (app)/dashboard/
    (app)/projects/
    (app)/projects/[id]/
    (app)/daily/
    (app)/backup/
    (app)/settings/
    (app)/pendencias/
    auth/callback/
  components/
    auth/
    dashboard/
    daily/
    layout/
    nodes/
    projects/
    providers/
    shared/
    ui/
  hooks/
  lib/
    data/
    supabase/
    validations/
  stores/
  types/

supabase/
  migrations/
    20260426170000_init.sql
  seed.sql
```

---

## Variaveis de ambiente

Copie `.env.example` para `.env.local`:

```bash
cp .env.example .env.local
```

### Variaveis publicas (podem aparecer no navegador)
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_SENTRY_DSN` (opcional)

### Variaveis secretas (somente servidor/Vercel)
- `SUPABASE_SERVICE_ROLE_KEY`
- `SENTRY_AUTH_TOKEN`
- `CLOUDINARY_API_SECRET`
- `SENDGRID_API_KEY`
- `NOTION_API_KEY`

Regra importante:
- nunca usar `SUPABASE_SERVICE_ROLE_KEY` no frontend
- qualquer `NEXT_PUBLIC_*` e publico

---

## Setup local

### 1) Instalar dependencias

```bash
npm install
```

### 2) Configurar Supabase

1. Crie um projeto no Supabase.
2. Em `Project Settings > API`, copie:
   - Project URL -> `NEXT_PUBLIC_SUPABASE_URL`
   - anon/public key -> `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Em `Authentication > URL Configuration`, configure:
   - Site URL: `http://localhost:3000`
   - Redirect URLs:
     - `http://localhost:3000/auth/callback`
     - URL de producao (quando publicar)

### 3) Rodar migration SQL

No Supabase SQL Editor, execute o arquivo:

- `supabase/migrations/20260426170000_init.sql`

Esse script cria:
- tabelas
- tipos ENUM
- triggers de `updated_at`
- trigger de criacao automatica de perfil/configuracoes apos cadastro
- RLS em todas as tabelas
- policies por usuario (`auth.uid()`)

### 4) Rodar o projeto

```bash
npm run dev
```

Abra: [http://localhost:3000](http://localhost:3000)

---

## Scripts

- `npm run dev` -> ambiente de desenvolvimento
- `npm run lint` -> validacao de codigo
- `npm run build` -> build de producao
- `npm run start` -> inicia app em producao local

---

## Deploy na Vercel

1. Crie repositorio privado `mapa-de-processos` no GitHub.
2. Suba o codigo.
3. Importe o repositorio na Vercel.
4. Em `Vercel Dashboard > Project Settings > Environment Variables`, configure variaveis para:
   - Development
   - Preview
   - Production
5. Faca deploy.

Observacao:
- apos alterar variaveis na Vercel, normalmente e necessario novo deploy.

---

## Seguranca

- RLS habilitado em todas as tabelas.
- Politicas de leitura/escrita/atualizacao/exclusao por usuario.
- Sem segredo hardcoded no codigo.
- Chaves sensiveis somente em ambiente seguro.
- Sessao gerenciada pelo Supabase Auth.

---

## Integracoes opcionais

- Sentry: monitoramento de erros (opcional)
- Cloudinary: anexos/imagens (opcional)
- SendGrid: notificacoes por e-mail (opcional)
- Notion: exportacoes futuras (opcional)
- Cloudflare: opcional para dominio/performance futura

O app funciona normalmente sem essas integracoes.

---

## Producao

Checklist antes de publicar:
- `npm run lint`
- `npm run build`
- variaveis de ambiente configuradas
- migration aplicada no Supabase
- Redirect URLs de Auth configuradas
