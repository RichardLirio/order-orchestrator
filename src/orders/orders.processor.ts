import { Process, Processor, OnQueueFailed } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { lastValueFrom } from 'rxjs';
import { Order } from './entities/order.entity';
import { OrderStatus } from './enums/order-status.enum';

@Processor('orders-queue')
export class OrderProcessor {
  private readonly logger = new Logger(OrderProcessor.name);

  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  @Process('enrich-order')
  async handleEnrichment(job: Job<{ orderId: string }>) {
    const { orderId } = job.data;
    this.logger.debug(
      `Processing order: ${orderId} | Attempt: ${job.attemptsMade + 1}`,
    );

    const order = await this.orderRepository.findOneBy({ id: orderId });
    if (!order) {
      this.logger.error(`Order ${orderId} not found in database.`);
      return;
    }

    if (order.status === OrderStatus.PROCESSED) {
      this.logger.log(`Order ${orderId} already processed.`);
      return;
    }

    try {
      const exchangeApiUrl = this.configService.get<string>('EXCHANGE_API_URL');

      if (!exchangeApiUrl) {
        throw new Error('EXCHANGE_API_URL not add on env file');
      }
      const response = await lastValueFrom(
        this.httpService.get(exchangeApiUrl),
      );

      const exchangeRate = parseFloat(response.data.USDBRL.bid);

      const totalInUsd = order.items.reduce((acc, item) => {
        return acc + item.unit_price * item.qty;
      }, 0);

      const totalInBrl = totalInUsd * exchangeRate;

      order.totalValue = parseFloat(totalInBrl.toFixed(2));
      order.status = OrderStatus.PROCESSED;

      await this.orderRepository.save(order);

      this.logger.log(
        `Order ${orderId} enriched! Total USD: ${totalInUsd} -> Total BRL: ${order.totalValue} (Rate: ${exchangeRate})`,
      );
    } catch (error) {
      this.logger.error(`Failed to enrich order ${orderId}: ${error.message}`);
      throw error;
    }
  }

  @OnQueueFailed()
  async onFailed(job: Job, error: Error) {
    if (job.name === 'enrich-order') {
      const { orderId } = job.data;
      this.logger.error(
        `Job for order ${orderId} failed completely. Moving to DLQ status. Error message: ${error.message}`,
      );

      await this.orderRepository.update(orderId, {
        status: OrderStatus.FAILED_ENRICHMENT,
      });
    }
  }
}
