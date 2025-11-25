import { IsEnum, IsIn, IsInt, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { OrderStatus } from '../enums/order-status.enum';
import { PaginationDto } from 'src/utils/dto/pagination.dto';

export class GetOrderDto implements PaginationDto {
  @IsOptional()
  @IsInt()
  @Type(() => Number)
  page?: number;

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  limit?: number;

  @IsOptional()
  @Type(() => String)
  customerEmail?: string;

  @IsOptional()
  @IsInt()
  @Type(() => String)
  customerName?: string;

  @IsOptional()
  @IsEnum(OrderStatus)
  @Type(() => Number)
  status?: OrderStatus;

  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  order?: 'ASC' | 'DESC';
}
