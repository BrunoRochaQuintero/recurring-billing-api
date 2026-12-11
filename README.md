# Recurring Billing & Webhooks API

API RESTful de cobranças recorrentes, gestão de assinaturas e processamento assíncrono de webhooks construída com **PHP 8.4** e **Laravel 13**.

## Arquitetura & Decisões Técnicas

* **Valores Monetários em Centavos (`BIGINT`):** Evita erros de precisão de ponto flutuante (`float`/`double`) em cálculos financeiros.
* **Chaves Primárias UUID:** Previne enumeração de recursos externos em endpoints públicos e autenticados.
* **Idempotência Distribuída (`Idempotency-Key`):** Middleware customizado utilizando `Cache::lock` no **Redis** para impedir duplicidade de cobranças/assinaturas em retentativas de rede.
* **Concorrência & Locks Pessimistas:** O motor de faturamento recorrente (`billing:process-due`) utiliza `DB::transaction()` combinado com `lockForUpdate()` para garantir processamento atômico em ambientes com múltiplos workers.
* **Segurança de Webhooks (HMAC-SHA256):** Validação de assinatura via `hash_equals()` no header `X-Signature`, persistência de eventos em coluna `jsonb` no **PostgreSQL** com trava de unicidade (`event_id`) e processamento em segundo plano.
* **Documentação OpenAPI Automatizada:** Gerada dinamicamente via **Scramble** a partir dos `FormRequests` e `API Resources`.

## Fluxo de Cobrança & Webhooks

    [Cliente API] --(POST /subscriptions + Idempotency-Key)--> [API Laravel] --> [PostgreSQL]
                                                                    |
    [Scheduler Cron] --> [billing:process-due] --> [Redis Queue] --> [Worker (lockForUpdate)]
                                                                    |
    [Gateway Externo] --(POST /webhooks/payments + X-Signature)--> [HMAC Verify] --> [WebhookEvent (jsonb)] --> [Worker]

## Stack Tecnológica

* **Linguagem / Framework:** PHP 8.4, Laravel 13
* **Banco de Dados:** PostgreSQL 16
* **Filas & Cache:** Redis 7
* **Autenticação:** Laravel Sanctum
* **Documentação:** Dedoc Scramble (OpenAPI 3.1)
* **Testes & Qualidade:** Pest PHP, Laravel Pint, GitHub Actions CI
* **Infraestrutura:** Docker & Docker Compose (PHP-FPM, Nginx, Postgres, Redis, Queue Worker)

## Como Executar Localmente

1. **Clone o repositório e configure o ambiente:**

       git clone [https://github.com/BrunoRochaQuintero/recurring-billing-api.git](https://github.com/BrunoRochaQuintero/recurring-billing-api.git)
       cd recurring-billing-api
       cp .env.example .env

2. **Suba os containers:**

       docker compose up -d --build
       docker compose exec app php artisan key:generate
       docker compose exec app php artisan migrate

3. **Gere um token de acesso (Sanctum):**

       docker compose exec app php artisan tinker --execute="echo \App\Models\User::firstOrCreate(['email' => 'admin@billing.local'], ['name' => 'Admin', 'password' => bcrypt('password')])->createToken('dev')->plainTextToken;"

4. **Acesse a documentação interativa:**
   * OpenAPI / Swagger UI: `http://localhost:8000/docs/api`
   * Health Check: `http://localhost:8000/api/v1/health`

## Executando os Testes

    docker compose exec app ./vendor/bin/pest
    docker compose exec app ./vendor/bin/pint --test