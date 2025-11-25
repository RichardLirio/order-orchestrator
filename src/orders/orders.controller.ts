import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { GetOrderDto } from './dto/get-order.dto';
import { Pagination } from 'nestjs-typeorm-paginate';
import { Order } from './entities/order.entity';
import { JobCounts } from 'bull';

@ApiTags('Orders')
@Controller()
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('webhooks/orders')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Receber Pedido (Webhook)',
    description:
      'Recebe um pedido, valida idempotência e enfileira para processamento.',
  })
  @ApiResponse({
    status: 200,
    description: 'Pedido recebido com sucesso (ou já existente).',
    type: Order,
  })
  @ApiResponse({ status: 400, description: 'Payload inválido.' })
  create(@Body() createOrderDto: CreateOrderDto): Promise<Order> {
    return this.ordersService.create(createOrderDto);
  }

  @Get('orders')
  @ApiOperation({
    summary: 'Listar Pedidos',
    description: 'Lista pedidos com paginação e filtros.',
  })
  @ApiResponse({ status: 200, description: 'Lista paginada de pedidos.' })
  findAll(@Query() getOrderDto: GetOrderDto): Promise<Pagination<Order>> {
    return this.ordersService.findAll(getOrderDto);
  }

  @Get('orders/:id')
  @ApiOperation({
    summary: 'Detalhes do Pedido',
    description: 'Busca um pedido pelo ID interno (UUID).',
  })
  @ApiParam({ name: 'id', description: 'UUID do pedido' })
  @ApiResponse({ status: 200, description: 'Pedido encontrado.', type: Order })
  @ApiResponse({ status: 404, description: 'Pedido não encontrado.' })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Order> {
    return this.ordersService.findOne(id);
  }

  @Get('queue/metrics')
  @ApiOperation({
    summary: 'Métricas da Fila',
    description:
      'Exibe a contagem de jobs na fila por status (waiting, active, completed, failed, delayed).',
  })
  @ApiResponse({
    status: 200,
    description: 'Métricas recuperadas com sucesso.',
    schema: {
      example: {
        waiting: 0,
        active: 1,
        completed: 15,
        failed: 2,
        delayed: 0,
        paused: 0,
      },
    },
  })
  getMetrics(): Promise<JobCounts> {
    return this.ordersService.getMetrics();
  }
}
