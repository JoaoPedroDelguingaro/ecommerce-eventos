# ADR-001: Fila de e-mail com lista do Redis

**Status:** Aceita — 2026-11-26

## Contexto

A API enviava o e-mail de confirmação antes de responder ao `POST /orders`. Isso trazia dois problemas: o cliente esperava o envio terminar, e uma falha no servidor de e-mail derrubava o pedido, mesmo com ele já pago e gravado. Também queremos poder rodar mais de um processo de envio quando o volume crescer.

## Decisão

A API grava o pedido, publica-o numa fila e responde. Um worker, em outro container, lê a fila e envia o e-mail.

A fila é uma **lista do Redis**: a API usa `LPUSH` para inserir e o worker usa `BRPOP` para retirar e esperar quando está vazia. Não usamos publish/subscribe porque ele não guarda mensagens: se o worker estiver parado, o pedido publicado se perde, e com dois workers cada um recebe uma cópia, o que enviaria o e-mail em duplicidade. Na lista, o pedido fica guardado até alguém retirá-lo, e o `BRPOP` entrega cada elemento a um único worker.

## Consequências

+ A API responde sem esperar o e-mail, e uma falha no envio não derruba o pedido.
+ Com o worker parado, os pedidos esperam na fila e são enviados quando ele volta.
+ Para aumentar a capacidade basta subir mais workers, sem mudar código.
+ O `OrderService` depende só da interface `IOrderQueue`, então trocar o Redis por outro broker mexe só no `container.ts`.
- Passa a existir mais uma peça para operar: o Redis.
- O `BRPOP` remove o pedido antes do envio. Se o worker cair no meio do envio, aquele e-mail se perde (no máximo uma entrega). Não há retentativa automática.
- Sem volume, os pedidos que estão na fila se perdem se o Redis reiniciar.
- A API não sabe mais se o e-mail foi enviado, por isso a resposta não traz mais o `emailPreview`.