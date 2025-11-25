import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  BaseEntity,
} from 'typeorm';
import { OrderItem } from '../interfaces/order-item.interface';
import { OrderStatus } from '../enums/order-status.enum';

@Entity('orders')
export class Order extends BaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'external_id' })
  externalId: string;

  @Index({ unique: true })
  @Column({ name: 'idempotency_key' })
  idempotencyKey: string;

  @Column({ name: 'customer_email' })
  customerEmail: string;

  @Column({ name: 'customer_name' })
  customerName: string;

  @Column({ type: 'jsonb' })
  items: OrderItem[];

  @Column({ length: 3 })
  currency: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  totalValue: number;

  @Column({
    type: 'smallint',
    default: OrderStatus.RECEIVED,
  })
  status: OrderStatus;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
