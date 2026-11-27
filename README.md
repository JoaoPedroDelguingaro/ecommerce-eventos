# E-commerce — Projeto 4

E-commerce com InversifyJS, PostgreSQL e Redis, em containers. O e-mail de confirmação não é mais enviado pela API: ela publica o pedido numa fila do Redis, e um **worker**, em outro container, lê a fila e envia o e-mail.

## Como rodar

Pré-requisito: Docker em execução.

```bash
cp .env.example .env
docker compose up --build
```

No Windows (PowerShell), use `copy .env.example .env`.

A API sobe em http://localhost:3000. O Compose cria quatro serviços: `banco` (PostgreSQL), `redis` (sem porta publicada), `api` e `worker`.

## Como funciona

1. `POST /orders` grava o pedido e o publica na fila (`LPUSH`). A resposta não espera o e-mail.
2. O worker (`src/worker.ts`) lê a fila com `BRPOP` e envia o e-mail pelo `NotificationService`. O e-mail aparece no log do worker.

```bash
curl -X POST http://localhost:3000/orders \
-H "Content-Type: application/json" \
-d '{"customer":"cliente@ethereal.email","items":[{"productId":1,"quantity":1}],"paymentMethod":"pix"}'

docker compose logs worker
```

## Testes úteis

```bash
# worker parado: os pedidos esperam na fila
docker compose stop worker
docker compose exec redis redis-cli LLEN fila:email-pedidos
docker compose start worker

# dois workers: cada pedido é enviado uma vez só
docker compose up -d --scale worker=2
```

## Decisão de arquitetura

Por que lista do Redis (`LPUSH` / `BRPOP`) e não publish/subscribe: veja o [ADR-001](docs/adr-001-fila-de-email.md).