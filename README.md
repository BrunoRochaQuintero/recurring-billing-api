# Recurring Billing & Webhooks Platform

Plataforma Full-Stack de cobranças recorrentes, gestão de assinaturas e processamento assíncrono de webhooks construída com **PHP 8.4**, **Laravel 13**, **React 19** e **TypeScript**.

## Arquitetura & Decisões Técnicas

* **Valores Monetários em Centavos (`BIGINT`):** Evita erros de precisão de ponto flutuante (`float`/`double`) em cálculos financeiros.
* **Chaves Primárias UUID:** Previne enumeração de recursos externos em endpoints públicos e autenticados.
* **Idempotência Distribuída (`Idempotency-Key`):** Middleware customizado utilizando `Cache::lock` no **Redis** para impedir duplicidade de cobranças/assinaturas em retentativas de rede, com suporte a replay via header `X-Idempotent-Replay`.
* **Concorrência & Locks Pessimistas:** O motor de faturamento recorrente (`billing:process-due`) utiliza `DB::transaction()` combinado com `lockForUpdate()` para garantir processamento atômico em ambientes com múltiplos workers.
* **Segurança de Webhooks (HMAC-SHA256):** Validação de assinatura via `hash_equals()` no header `X-Signature`, persistência imutável de eventos em coluna `jsonb` no **PostgreSQL** com trava de unicidade (`event_id`) e processamento assíncrono em fila.
* **Console Operacional SPA (React + TypeScript):** Painel administrativo com cálculo de MRR em tempo real, demonstração interativa de *idempotent replay* e simulador de webhooks assinados via Web Crypto API (`HMAC-SHA256`).
* **Documentação OpenAPI Automatizada:** Gerada dinamicamente via **Scramble** a partir dos `FormRequests` e `API Resources`.

## Fluxo de Cobrança & Webhooks

```text
[Console React (5173)] --(Bearer Token + Idempotency-Key)--> [API Laravel (8000)] --> [PostgreSQL]
                                                                      |
[Scheduler Cron] --------> [billing:process-due] ----------> [Redis Queue] ---------> [Worker (lockForUpdate)]
                                                                      |
[Simulador / Gateway] ---(POST /webhooks/payments + X-Signature)---> [HMAC Verify] --> [WebhookEvent (jsonb)]
```

## Stack Tecnológica

* **Back-end:** PHP 8.4, Laravel 13, Laravel Sanctum, Dedoc Scramble (OpenAPI 3.1)
* **Front-end:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
* **Banco de Dados & Cache:** PostgreSQL 16, Redis 7
* **Testes & Qualidade:** Pest PHP, Laravel Pint, ESLint, GitHub Actions CI
* **Infraestrutura:** Docker & Docker Compose (PHP-FPM, Nginx, Postgres, Redis, Queue Worker, Vite Node)

## Como Executar Localmente

1. **Clone o repositório e configure os arquivos de ambiente:**
   ```bash
   git clone [https://github.com/BrunoRochaQuintero/recurring-billing-api.git](https://github.com/BrunoRochaQuintero/recurring-billing-api.git)
   cd recurring-billing-api
   cp .env.example .env
   cp frontend/.env.example frontend/.env
   ```

2. **Suba todos os containers (Back-end, Banco, Redis, Worker e Front-end):**
   ```bash
   docker compose up -d --build
   docker compose exec app php artisan key:generate
   docker compose exec app php artisan migrate
   ```

3. **Crie o usuário administrador padrão para acesso ao painel:**
   ```bash
   docker compose exec app php artisan tinker --execute="\App\Models\User::firstOrCreate(['email' => 'admin@billing.local'], ['name' => 'Admin', 'password' => bcrypt('password')]);"
   ```

4. **Acesse as interfaces:**
   * **Console Web (React SPA):** `http://localhost:5173` (Login: `admin@billing.local` / `password`)
   * **Documentação OpenAPI / Swagger UI:** `http://localhost:8000/docs/api`
   * **Health Check da API:** `http://localhost:8000/api/v1/health`

## Executando os Testes e Linters

```bash
# Back-end (Pest PHP & Laravel Pint)
docker compose exec app ./vendor/bin/pest
docker compose exec app ./vendor/bin/pint --test

# Front-end (ESLint & TypeScript Build)
docker compose exec frontend npm run lint
docker compose exec frontend npm run build
```