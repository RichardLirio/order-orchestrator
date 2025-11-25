import {
  IsString,
  IsNotEmpty,
  IsEmail,
  IsArray,
  ValidateNested,
  IsNumber,
  Min,
  Length,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class CustomerDto {
  @ApiProperty({ example: 'user@example.com', description: 'Email do cliente' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    example: 'Ana Silva',
    description: 'Nome completo do cliente',
  })
  @IsString()
  @IsNotEmpty()
  name: string;
}

class OrderItemDto {
  @ApiProperty({ example: 'ABC1234', description: 'Código do produto (SKU)' })
  @IsString()
  @IsNotEmpty()
  sku: string;

  @ApiProperty({ example: 2, description: 'Quantidade do item', minimum: 1 })
  @IsNumber()
  @Min(1)
  qty: number;

  @ApiProperty({ example: 59.9, description: 'Preço unitário' })
  @IsNumber()
  @Min(0)
  unit_price: number;
}

export class CreateOrderDto {
  @ApiProperty({
    example: 'ext-123456',
    description: 'ID do pedido no sistema de origem',
  })
  @IsString()
  @IsNotEmpty()
  order_id: string;

  @ApiProperty({ type: CustomerDto })
  @ValidateNested()
  @Type(() => CustomerDto)
  @IsNotEmpty()
  customer: CustomerDto;

  @ApiProperty({ type: [OrderItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];

  @ApiProperty({
    example: 'USD',
    description: 'Moeda original do pedido (ISO 4217)',
  })
  @IsString()
  @Length(3, 3)
  currency: string;

  @ApiProperty({
    example: 'uuid-unico-v4-ou-hash',
    description: 'Chave de idempotência para evitar duplicidade',
  })
  @IsString()
  @IsNotEmpty()
  idempotencyKey: string;
}
