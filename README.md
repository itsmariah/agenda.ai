# Agenda.AI

Plataforma de agendamento para negócios de serviços (salões, clínicas, barbearias etc.). Clientes marcam horário escolhendo serviço, profissional, dia e horário — ou conversando com um assistente de IA. Donos do negócio administram serviços, funcionários, agenda e clientes, acompanham métricas no dashboard e recebem insights automáticos gerados por IA.

![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=flat&logo=nestjs&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat&logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat&logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=flat&logo=prisma&logoColor=white)
![Electron](https://img.shields.io/badge/Electron-47848F?style=flat&logo=electron&logoColor=white)
![Anthropic Claude](https://img.shields.io/badge/Claude-D97757?style=flat&logo=anthropic&logoColor=white)
![Resend](https://img.shields.io/badge/Resend-000000?style=flat&logo=resend&logoColor=white)

## Sumário

- [Visão geral](#visão-geral)
- [Funcionalidades](#funcionalidades)
- [Regras de agendamento](#regras-de-agendamento)
- [Segurança e permissões](#segurança-e-permissões)
- [Stack técnica](#stack-técnica)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Modelo de dados](#modelo-de-dados)
- [Como rodar localmente](#como-rodar-localmente)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Scripts disponíveis](#scripts-disponíveis)
- [Documentação da API](#documentação-da-api)
- [Build e deploy](#build-e-deploy)

## Visão geral

O agenda.ai é dividido em duas experiências:

- **Área do cliente** — o cliente escolhe um estabelecimento e agenda em poucos passos (serviço → profissional → dia → horário), vendo só os horários realmente livres. Também pode agendar conversando com um assistente de IA (Claude), que consulta serviços, profissionais e horários em tempo real antes de confirmar.
- **Área administrativa** — o dono do estabelecimento acompanha o negócio no dashboard, gerencia a agenda em visão semanal ou diária, consulta o histórico de cada cliente, cadastra serviços e funcionários, edita os dados do negócio, conversa com um assistente de gestão via IA e gera insights automáticos.

A interface tem tema claro e escuro, e o projeto também pode rodar como aplicativo desktop via Electron.

## Funcionalidades

**Cliente**
- Cadastro e login, com opção de mostrar/ocultar senha e confirmação de senha no cadastro
- Recuperação de senha por e-mail
- Listagem de estabelecimentos disponíveis
- Agendamento em passos: serviço (preço e duração), profissional (ou "sem preferência", que junta os horários de todos), dia (próximos 14 dias) e horário, com resumo e campo de observações
- Agendamento por chat com IA (a IA lista serviços, profissionais e horários livres, e confirma o agendamento)
- Histórico de agendamentos (próximos e passados)
- Perfil: foto, nome, telefone, troca de senha e troca de e-mail com confirmação pelo novo endereço

**Administração**
- **Dashboard** — faturamento do mês, agendamentos, ticket médio e taxa de cancelamentos e faltas, com comparação ao mês anterior; gráfico de agendamentos dos últimos 30 dias; agenda de hoje com ações rápidas (confirmar, cancelar, concluir, marcar falta); ranking de serviços e funcionários; checklist de configuração para negócios novos
- **Agendamentos** — calendário semanal em grade e lista do dia, com navegação entre datas, filtro por profissional e janela de detalhes para mudar o status (pendente, confirmado, cancelado, concluído, não compareceu)
- **Clientes** — lista com visitas, total gasto, última visita e próximo horário; busca e ordenação; painel com contato, taxa de comparecimento e histórico completo
- **Serviços** — cadastro (duração, preço, descrição) e ativação/desativação; serviços inativos deixam de aparecer para os clientes
- **Funcionários** — cadastro com horário de trabalho por dia da semana
- **Configurações** — dados do estabelecimento (nome, telefone, endereço, descrição) e exclusão do negócio
- **Assistente de IA** para perguntas sobre o negócio
- **Insights** automáticos gerados por IA a partir dos dados de agendamento

## Regras de agendamento

- Os horários são oferecidos em uma **grade fixa de 30 minutos**, contada a partir do início do expediente de cada profissional (ex.: 08:00, 08:30, 09:00…), para qualquer duração de serviço. O intervalo é definido pela constante `SLOT_STEP_MINUTES` em `backend/src/modules/employees/employees.service.ts`.
- Um agendamento só é aceito se o serviço e o profissional pertencem ao estabelecimento e estão ativos, se o horário é futuro, se está na grade, se cabe inteiro no expediente do profissional e se não conflita com outro agendamento.
- Expedientes e dias da semana são calculados no fuso do servidor, que por padrão é **America/Sao_Paulo** (veja `TZ` em [Variáveis de ambiente](#variáveis-de-ambiente)).

## Segurança e permissões

- Autenticação por JWT, com três tipos de conta: `ADMIN` (dono do negócio), `EMPLOYEE` e `CLIENT`.
- O cadastro público aceita apenas contas `CLIENT` e `ADMIN`. Contas `EMPLOYEE` só têm acesso quando vinculadas a um estabelecimento.
- Endpoints de gestão (agendamentos, estatísticas, clientes, serviços, funcionários, IA) exigem acesso ao estabelecimento específico, e não apenas o tipo de conta: um dono não acessa os dados de outro negócio. A checagem fica em `backend/src/common/establishment-access.ts`.
- As listagens públicas expõem só o necessário para agendar: serviços ativos e, dos funcionários, apenas nome e horários (sem e-mail nem telefone).
- A troca de e-mail só vale depois que o novo endereço confirma pelo link enviado (válido por 24 horas), e o endereço antigo recebe um aviso. Links de redefinição de senha e de confirmação são de uso único e guardados apenas como hash.

## Stack técnica

| Camada | Tecnologias |
|---|---|
| Backend | NestJS 11, TypeScript, Prisma 7 (driver adapter `@prisma/adapter-pg`), PostgreSQL, Swagger |
| Autenticação | JWT (`@nestjs/jwt` + Passport), bcrypt para hash de senha, guards de papel e checagem de acesso por estabelecimento, validação com `class-validator`/`class-transformer` |
| IA | Claude (Anthropic SDK) — chat de agendamento com tool-use, assistente de gestão, geração de insights |
| E-mail | Resend — redefinição de senha e confirmação de troca de e-mail |
| Frontend | React 19, Vite 8, TypeScript, Tailwind CSS v4, React Router 7, Zustand, Axios, Lucide (ícones) |
| Desktop | Electron + electron-builder (Windows, macOS, Linux) |
| Infra | Railway (backend, via Docker), Vercel (frontend) |

## Estrutura do projeto

```
agenda.ai/
├── backend/                    # API NestJS
│   ├── src/
│   │   ├── common/             # checagem de acesso ao estabelecimento
│   │   ├── modules/
│   │   │   ├── auth/           # login, cadastro, JWT, senha, troca de e-mail
│   │   │   ├── users/          # perfil e foto
│   │   │   ├── establishments/
│   │   │   ├── services/
│   │   │   ├── employees/      # horários de trabalho e cálculo de disponibilidade
│   │   │   ├── appointments/   # criação com validações, status, estatísticas, clientes
│   │   │   ├── mail/           # envio de e-mails (Resend)
│   │   │   └── ai/
│   │   │       ├── chat/       # chat de agendamento do cliente (tool-use)
│   │   │       ├── assistant/  # assistente de gestão do admin
│   │   │       └── insights/   # geração de insights estruturados
│   │   ├── prisma/
│   │   ├── timezone.ts         # fuso padrão do servidor
│   │   └── main.ts
│   ├── prisma/                 # schema.prisma e migrations
│   └── Dockerfile
├── frontend/                   # SPA React
│   └── src/
│       ├── pages/
│       │   ├── auth/           # Login, Register, ForgotPassword, ResetPassword, ConfirmEmail
│       │   ├── admin/          # Dashboard, Appointments, Clients, Services, Employees, Settings,
│       │   │                   # Assistant, Insights, EstablishmentOnboarding
│       │   ├── client/         # ClientHome, ManualBooking, BookingChat, MyAppointments
│       │   ├── LandingPage.tsx
│       │   └── Profile.tsx
│       ├── components/
│       │   ├── ui/             # design system (Button, Card, Input, Badge, EmptyState, ThemeToggle…)
│       │   ├── dashboard/      # gráfico, agenda de hoje, checklist
│       │   └── appointments/   # calendário semanal e detalhes do agendamento
│       ├── lib/                # cliente da API e formatação (datas, moeda)
│       └── store/              # autenticação e tema (Zustand)
├── electron/                   # wrapper desktop (main/preload)
└── scripts/                    # db-start.mjs (sobe o PostgreSQL local)
```

## Modelo de dados

Entidades principais (definidas em `backend/prisma/schema.prisma`):

- **User** — usuário do sistema (`ADMIN`, `EMPLOYEE` ou `CLIENT`), incluindo os dados de redefinição de senha e de troca de e-mail pendente
- **Establishment** — o negócio, pertence a um `User` dono
- **Service** — serviço oferecido (nome, duração, preço, ativo/inativo)
- **Employee** — profissional do estabelecimento, com `EmployeeSchedule` (horário por dia da semana)
- **Appointment** — agendamento, ligando cliente, funcionário e serviço, com status
- **Conversation** / **ConversationMessage** — histórico das conversas com a IA (chat do cliente e assistente do admin)

## Como rodar localmente

### Pré-requisitos

- Node.js 24 (a mesma versão da imagem Docker de produção)
- PostgreSQL (local ou remoto)
- Uma chave de API da [Anthropic](https://console.anthropic.com/) para as funcionalidades de IA
- Uma chave de API do [Resend](https://resend.com/) para envio de e-mails (opcional em desenvolvimento)

### 1. Clonar e instalar dependências

```bash
git clone <url-do-repositorio>
cd agenda.ai
npm install
npm install --prefix backend
npm install --prefix frontend
```

### 2. Configurar o backend

```bash
cd backend
cp .env.example .env
```

Preencha o `.env` com sua `DATABASE_URL`, `JWT_SECRET` e `ANTHROPIC_API_KEY` (veja a seção [Variáveis de ambiente](#variáveis-de-ambiente)).

Com o banco no ar, aplique as migrations a partir da raiz do projeto:

```bash
npm run db:migrate
```

O script roda `prisma migrate deploy` e `prisma generate`. Rode-o de novo sempre que baixar alterações com migrations novas. Para **criar** uma migration depois de mudar o `schema.prisma`, use `npx prisma migrate dev --name <nome>` dentro de `backend/`.

#### Banco local com `db:start` (opcional)

Se o PostgreSQL do projeto roda a partir de uma pasta de dados própria (fora de um serviço do sistema), `npm run db:start` o inicia em segundo plano e não faz nada se ele já estiver no ar. Os caminhos padrão podem ser trocados por variáveis de ambiente:

| Variável | Padrão |
|---|---|
| `PG_BIN` | `C:\Program Files\PostgreSQL\17\bin` |
| `PG_DATA` | `~/pgdata-agendaai` |
| `PG_PORT` | `5433` |

### 3. Configurar o frontend

Nenhuma configuração adicional é necessária em desenvolvimento — o Vite já faz proxy de `/api` para `http://localhost:3000`. Caso queira apontar para outro backend, copie `frontend/.env.example` para `.env` e defina `VITE_API_URL`.

### 4. Rodar

Em dois terminais separados, a partir da raiz do projeto:

```bash
npm run dev:backend
npm run dev:frontend
```

A API sobe em `http://localhost:3000` (Swagger em `/docs`) e o frontend em `http://localhost:5173` (ou na próxima porta livre).

> **E-mails em desenvolvimento:** com o remetente de teste do Resend (`onboarding@resend.dev`), os e-mails só chegam ao endereço dono da conta Resend. Fora de produção, o link de confirmação de troca de e-mail também aparece no terminal do backend, em uma linha começando com `[dev] Link de confirmação de e-mail`.

### Rodando como app desktop (Electron)

```bash
npm run electron:dev
```

## Variáveis de ambiente

**backend/.env**

| Variável | Descrição |
|---|---|
| `DATABASE_URL` | Connection string do PostgreSQL |
| `JWT_SECRET` | Segredo usado para assinar os tokens JWT |
| `JWT_EXPIRES_IN` | Validade do token (ex: `7d`) |
| `ANTHROPIC_API_KEY` | Chave de API da Anthropic (Claude) |
| `RESEND_API_KEY` | Chave de API do Resend, para envio de e-mails |
| `RESEND_FROM_EMAIL` | Remetente dos e-mails (padrão `onboarding@resend.dev`) |
| `FRONTEND_URL` | URL do frontend, usada nos links dos e-mails (ex: `http://localhost:5173`) |
| `TZ` | Fuso horário dos expedientes e da agenda (padrão `America/Sao_Paulo`) |
| `PORT` | Porta da API (padrão `3000`) |

**frontend/.env** *(opcional em desenvolvimento)*

| Variável | Descrição |
|---|---|
| `VITE_API_URL` | URL base da API. Em dev, se omitida, usa o proxy `/api` do Vite |

## Scripts disponíveis

Na raiz do projeto:

| Comando | Descrição |
|---|---|
| `npm run dev:backend` | Sobe a API NestJS em modo watch |
| `npm run dev:frontend` | Sobe o frontend Vite em modo dev |
| `npm run db:start` | Inicia o PostgreSQL local do projeto, se ainda não estiver rodando |
| `npm run db:migrate` | Aplica as migrations pendentes e regenera o cliente do Prisma |
| `npm run electron:dev` | Sobe frontend + Electron em modo dev |
| `npm run electron:build` | Builda o frontend e empacota o app Electron |

Dentro de `backend/`: `npm run start:dev`, `npm run build`, `npm run start:prod`, `npm run db:migrate`, `npm run test`, `npm run test:e2e`.

Dentro de `frontend/`: `npm run dev`, `npm run build`, `npm run lint`.

## Documentação da API

Com o backend rodando, a documentação Swagger está disponível em `http://localhost:3000/docs`.

## Build e deploy

- **Backend**: deploy no [Railway](https://railway.app) a partir do `backend/Dockerfile` (`backend/railway.json`). A imagem usa Node 24, define `TZ=America/Sao_Paulo` e, ao iniciar, roda `prisma migrate deploy` antes de subir a API. O health check usa a rota `/health`. Configure no Railway as variáveis do `.env.example` (`DATABASE_URL`, `JWT_SECRET`, `ANTHROPIC_API_KEY`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `FRONTEND_URL`) — o `.env` não entra na imagem.
- **Frontend**: deploy na [Vercel](https://vercel.com) (`frontend/vercel.json`).
- **Desktop**: `npm run electron:build` gera instaladores para Windows, macOS e Linux via `electron-builder` (config em `package.json`).
