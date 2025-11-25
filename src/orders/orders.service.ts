import {
  Injectable,
  NotFoundException,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { Order } from './entities/order.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderStatus } from './enums/order-status.enum';
import { PostgresError } from './interfaces/postgres-error.interface';
import { GetOrderDto } from './dto/get-order.dto';
import {
  IPaginationOptions,
  Pagination,
  paginate,
} from 'nestjs-typeorm-paginate';
import { JobCounts } from 'bull';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectQueue('orders-queue')
    private readonly orderQueue: Queue,
  ) {}

  async create(createOrderDto: CreateOrderDto): Promise<Order> {
    const { idempotencyKey, ...orderData } = createOrderDto;

    const newOrder = this.orderRepository.create({
      externalId: orderData.order_id,
      idempotencyKey: idempotencyKey,
      customerEmail: orderData.customer.email,
      customerName: orderData.customer.name,
      items: orderData.items,
      currency: orderData.currency,
      status: OrderStatus.RECEIVED,
      totalValue: undefined,
    });

    try {
      const savedOrder = await this.orderRepository.save(newOrder);
      this.logger.log(`Order ${savedOrder.id} created. Status: RECEIVED`);

      await this.orderQueue.add(
        'enrich-order',
        { orderId: savedOrder.id },
        {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 5000,
          },
          removeOnComplete: 1000,
          removeOnFail: 1000,
        },
      );

      return savedOrder;
    } catch (error: unknown) {
      const pgError = error as PostgresError;

      if (pgError?.code === '23505') {
        this.logger.warn(
          `Idempotency check: Order with key ${idempotencyKey} already exists.`,
        );
        return await this.orderRepository.findOneByOrFail({
          idempotencyKey: idempotencyKey,
        });
      }

      this.logger.error(`Error creating order: ${pgError.message}`);
      throw new BadRequestException('Could not process order');
    }
  }

  async findAll(getOrderDto: GetOrderDto): Promise<Pagination<Order>> {
    const queryBuilder = this.orderRepository.createQueryBuilder('orders');

    queryBuilder.orderBy('orders.created_at', getOrderDto.order || 'DESC');

    if (getOrderDto.customerEmail) {
      queryBuilder.andWhere('orders.customer_email ILIKE :customerEmail', {
        customerEmail: `%${getOrderDto.customerEmail}%`,
      });
    }

    if (getOrderDto.customerName) {
      queryBuilder.andWhere('orders.customer_name ILIKE :customerName', {
        customerName: `%${getOrderDto.customerName}%`,
      });
    }

    if (getOrderDto.status) {
      queryBuilder.andWhere('orders.status = :status', {
        status: getOrderDto.status,
      });
    }

    const paginateOptions: IPaginationOptions = {
      page: getOrderDto.page || 1,
      limit: getOrderDto.limit || 10,
    };

    return paginate(queryBuilder, paginateOptions);
  }

  async findOne(id: string): Promise<Order> {
    const order = await this.orderRepository.findOneBy({ id });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return order;
  }

  async getMetrics(): Promise<JobCounts> {
    return this.orderQueue.getJobCounts();
  }
}
