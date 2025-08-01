import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  Request,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import {
  CreateOrderDto,
  OrderResponseDto,
  OrderQueryDto,
  OrderStatisticsDto,
  UpdateOrderStatusDto,
  UpdatePaymentStatusDto,
  UpdateDeliveryDetailsDto,
  CancelOrderDto,
  CheckoutValidationDto,
} from './order.model';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/guards/roles.guard';

@ApiTags('orders')
@Controller('orders')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  // Checkout and order creation
  @Post('checkout/validate')
  @ApiOperation({ summary: 'Validate checkout before creating order' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Checkout validation completed',
    type: CheckoutValidationDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid checkout data',
  })
  async validateCheckout(
    @Body() createOrderDto: CreateOrderDto,
    @Request() req,
  ): Promise<CheckoutValidationDto> {
    return await this.ordersService.validateCheckout(req.user.userId, createOrderDto);
  }

  @Post('checkout')
  @ApiOperation({ summary: 'Create a new order (checkout)' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Order created successfully',
    type: OrderResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid order data or checkout validation failed',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Insufficient stock or product not available',
  })
  async createOrder(
    @Body() createOrderDto: CreateOrderDto,
    @Request() req,
  ): Promise<OrderResponseDto> {
    return await this.ordersService.createOrder(req.user.userId, createOrderDto);
  }

  // Order retrieval
  @Get()
  @ApiOperation({ summary: 'Get user orders with filtering and pagination' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Orders retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        orders: {
          type: 'array',
          items: { $ref: '#/components/schemas/OrderResponseDto' },
        },
        total: { type: 'number' },
        page: { type: 'number' },
        limit: { type: 'number' },
      },
    },
  })
  async findUserOrders(
    @Query() query: OrderQueryDto,
    @Request() req,
  ): Promise<{ orders: OrderResponseDto[]; total: number; page: number; limit: number }> {
    return await this.ordersService.findUserOrders(req.user.userId, query);
  }

  @Get('admin/all')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.MANAGER)
  @ApiOperation({ summary: 'Get all orders (Admin/Manager only)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'All orders retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        orders: {
          type: 'array',
          items: { $ref: '#/components/schemas/OrderResponseDto' },
        },
        total: { type: 'number' },
        page: { type: 'number' },
        limit: { type: 'number' },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Access denied. Admin or manager role required.',
  })
  async findAllOrders(
    @Query() query: OrderQueryDto,
    @Request() req,
  ): Promise<{ orders: OrderResponseDto[]; total: number; page: number; limit: number }> {
    return await this.ordersService.findAllOrders(query, req.user.role);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get order by ID' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Order retrieved successfully',
    type: OrderResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Order not found',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Access denied. You can only view your own orders.',
  })
  async findById(
    @Param('id') id: string,
    @Request() req,
  ): Promise<OrderResponseDto> {
    return await this.ordersService.findById(id, req.user.userId, req.user.role);
  }

  @Get('number/:orderNumber')
  @ApiOperation({ summary: 'Get order by order number' })
  @ApiParam({ name: 'orderNumber', description: 'Order number' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Order retrieved successfully',
    type: OrderResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Order not found',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Access denied. You can only view your own orders.',
  })
  async findByOrderNumber(
    @Param('orderNumber') orderNumber: string,
    @Request() req,
  ): Promise<OrderResponseDto> {
    return await this.ordersService.findByOrderNumber(orderNumber, req.user.userId, req.user.role);
  }

  // Order status management (Admin/Manager only)
  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.MANAGER)
  @ApiOperation({ summary: 'Update order status (Admin/Manager only)' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Order status updated successfully',
    type: OrderResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Order not found',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Access denied. Admin or manager role required.',
  })
  async updateOrderStatus(
    @Param('id') id: string,
    @Body() updateOrderStatusDto: UpdateOrderStatusDto,
    @Request() req,
  ): Promise<OrderResponseDto> {
    return await this.ordersService.updateOrderStatus(id, updateOrderStatusDto, req.user.role);
  }

  @Patch(':id/payment')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.MANAGER)
  @ApiOperation({ summary: 'Update payment status (Admin/Manager only)' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Payment status updated successfully',
    type: OrderResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Order not found',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Access denied. Admin or manager role required.',
  })
  async updatePaymentStatus(
    @Param('id') id: string,
    @Body() updatePaymentStatusDto: UpdatePaymentStatusDto,
    @Request() req,
  ): Promise<OrderResponseDto> {
    return await this.ordersService.updatePaymentStatus(id, updatePaymentStatusDto, req.user.role);
  }

  @Patch(':id/delivery')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.MANAGER)
  @ApiOperation({ summary: 'Update delivery details (Admin/Manager only)' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Delivery details updated successfully',
    type: OrderResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Order not found',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Access denied. Admin or manager role required.',
  })
  async updateDeliveryDetails(
    @Param('id') id: string,
    @Body() updateDeliveryDetailsDto: UpdateDeliveryDetailsDto,
    @Request() req,
  ): Promise<OrderResponseDto> {
    return await this.ordersService.updateDeliveryDetails(id, updateDeliveryDetailsDto, req.user.role);
  }

  // Order cancellation
  @Delete(':id/cancel')
  @ApiOperation({ summary: 'Cancel an order' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Order cancelled successfully',
    type: OrderResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Order not found',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Order cannot be cancelled in its current status',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Access denied. You can only cancel your own orders.',
  })
  async cancelOrder(
    @Param('id') id: string,
    @Body() cancelOrderDto: CancelOrderDto,
    @Request() req,
  ): Promise<OrderResponseDto> {
    return await this.ordersService.cancelOrder(id, cancelOrderDto, req.user.userId, req.user.role);
  }

  // Statistics (Admin/Manager only)
  @Get('admin/statistics')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.MANAGER)
  @ApiOperation({ summary: 'Get order statistics (Admin/Manager only)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Order statistics retrieved successfully',
    type: OrderStatisticsDto,
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Access denied. Admin or manager role required.',
  })
  async getStatistics(@Request() req): Promise<OrderStatisticsDto> {
    return await this.ordersService.getStatistics(req.user.role);
  }

  // Additional endpoints for better UX
  @Get('tracking/:orderNumber')
  @ApiOperation({ summary: 'Track order by order number (public endpoint)' })
  @ApiParam({ name: 'orderNumber', description: 'Order number' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Order tracking information retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        orderNumber: { type: 'string' },
        status: { type: 'string' },
        estimatedDelivery: { type: 'string' },
        trackingNumber: { type: 'string' },
        lastUpdate: { type: 'string' },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Order not found',
  })
  async trackOrder(@Param('orderNumber') orderNumber: string): Promise<{
    orderNumber: string;
    status: string;
    estimatedDelivery: string;
    trackingNumber?: string;
    lastUpdate: string;
  }> {
    const order = await this.ordersService.findByOrderNumber(orderNumber, '', Role.ADMIN);
    
    const estimatedDelivery = new Date();
    estimatedDelivery.setDate(estimatedDelivery.getDate() + order.delivery.estimatedDays);

    return {
      orderNumber: order.orderNumber,
      status: order.status,
      estimatedDelivery: estimatedDelivery.toISOString(),
      trackingNumber: order.delivery.trackingNumber,
      lastUpdate: order.updatedAt.toISOString(),
    };
  }

  @Get('recent/orders')
  @ApiOperation({ summary: 'Get recent orders for dashboard' })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of recent orders', type: Number })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Recent orders retrieved successfully',
    type: [OrderResponseDto],
  })
  async getRecentOrders(
    @Query('limit') limit: number = 5,
    @Request() req,
  ): Promise<OrderResponseDto[]> {
    const result = await this.ordersService.findUserOrders(req.user.userId, { limit, page: 1 });
    return result.orders;
  }

  @Get('admin/recent/orders')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.MANAGER)
  @ApiOperation({ summary: 'Get recent orders for admin dashboard' })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of recent orders', type: Number })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Recent orders retrieved successfully',
    type: [OrderResponseDto],
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Access denied. Admin or manager role required.',
  })
  async getAdminRecentOrders(
    @Query('limit') limit: number = 10,
    @Request() req,
  ): Promise<OrderResponseDto[]> {
    const result = await this.ordersService.findAllOrders({ limit, page: 1 }, req.user.role);
    return result.orders;
  }
} 