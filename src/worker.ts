import 'reflect-metadata';
import 'dotenv/config';
import { createClient } from 'redis';
import { container } from './container/container';
import { NotificationService } from './services/NotificationService';
import { ORDER_EMAIL_QUEUE } from './queue/RedisOrderQueue';
import { Order } from './domain/Order';
import logger from './lib/logger';

async function main() {
  const notification = container.get(NotificationService);

  const redis = createClient({ url: process.env.REDIS_URL });
  redis.on('error', (err) => logger.error(`Redis: ${err.message}`));
  await redis.connect();
  logger.info('Worker aguardando pedidos na fila...');

  while (true) {
    const item = await redis.brPop(ORDER_EMAIL_QUEUE, 0);
    if (!item) continue;

    try {
      const order: Order = JSON.parse(item.element);
      const preview = await notification.orderConfirmed(order);
      logger.info(`E-mail do pedido #${order.id} enviado: ${preview}`);
    } catch (err: any) {
      logger.error(`Falha ao enviar e-mail: ${err.message}`);
    }
  }
}

main().catch((err) => {
  logger.error(err.message);
  process.exit(1);
});