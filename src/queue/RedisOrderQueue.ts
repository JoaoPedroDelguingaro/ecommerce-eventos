import { injectable } from 'inversify';
import { createClient } from 'redis';
import logger from '../lib/logger';
import { Order } from '../domain/Order';
import { IOrderQueue } from './IOrderQueue';

export const ORDER_EMAIL_QUEUE = 'fila:email-pedidos';

@injectable()
export class RedisOrderQueue implements IOrderQueue {
  private client = createClient({ url: process.env.REDIS_URL });
  private ready: Promise<unknown> | null = null;

  constructor() {
    this.client.on('error', (err) => logger.error(`Redis: ${err.message}`));
  }

  private connect() {
    return (this.ready ??= this.client.connect());
  }

  async publish(order: Order): Promise<void> {
    await this.connect();
    await this.client.lPush(ORDER_EMAIL_QUEUE, JSON.stringify(order));
  }
}