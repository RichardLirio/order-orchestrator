import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';
import { DataSource } from 'typeorm';
import { getQueueToken } from '@nestjs/bull';
import { Queue } from 'bull';
import { OrderStatus } from './../src/orders/enums/order-status.enum';

describe('Orders Controller (E2E)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let ordersQueue: Queue;

  const validOrderPayload = {
    order_id: 'ext-test-001',
    customer: { email: 'test@example.com', name: 'Tester' },
    items: [{ sku: 'ABC', qty: 1, unit_price: 100 }],
    currency: 'USD',
    idempotencyKey: 'unique-key-123',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();

    dataSource = moduleFixture.get<DataSource>(DataSource);
    ordersQueue = moduleFixture.get<Queue>(getQueueToken('orders-queue'));

    await ordersQueue.pause();
  });

  beforeEach(async () => {
    await dataSource.query(`TRUNCATE TABLE orders CASCADE;`);
    await ordersQueue.empty();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /webhooks/orders', () => {
    it('should create a new order and return 200', async () => {
      const response = await request(app.getHttpServer())
        .post('/webhooks/orders')
        .send(validOrderPayload)
        .expect(200);

      expect(response.body).toHaveProperty('id');
      expect(response.body.status).toBe(OrderStatus.RECEIVED);
      expect(response.body.externalId).toBe(validOrderPayload.order_id);

      const dbOrder = await dataSource.query(
        `SELECT * FROM orders WHERE idempotency_key = '${validOrderPayload.idempotencyKey}'`,
      );

      expect(dbOrder.length).toBe(1);
      expect(dbOrder[0].status).toBe(OrderStatus.RECEIVED);
    });

    it('should return existing order if idempotency_key is repeated', async () => {
      await request(app.getHttpServer())
        .post('/webhooks/orders')
        .send(validOrderPayload)
        .expect(200);

      const response = await request(app.getHttpServer())
        .post('/webhooks/orders')
        .send(validOrderPayload)
        .expect(200);

      const count = await dataSource.query(`SELECT COUNT(*) FROM orders`);
      expect(parseInt(count[0].count)).toBe(1);
    });

    it('should reject invalid payload (Validation)', async () => {
      const invalidPayload = {
        ...validOrderPayload,
        customer: { name: 'No Email' },
      };

      const response = await request(app.getHttpServer())
        .post('/webhooks/orders')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.message).toEqual(
        expect.arrayContaining([
          expect.stringContaining('email must be an email'),
        ]),
      );
    });
  });

  describe('GET /orders', () => {
    it('should return paginated list', async () => {
      await request(app.getHttpServer())
        .post('/webhooks/orders')
        .send(validOrderPayload);

      const response = await request(app.getHttpServer())
        .get('/orders?page=1&limit=10')
        .expect(200);

      expect(response.body).toHaveProperty('items');
      expect(response.body.items).toHaveLength(1);
      expect(response.body.meta.totalItems).toBeGreaterThanOrEqual(1);
    });
  });
});
