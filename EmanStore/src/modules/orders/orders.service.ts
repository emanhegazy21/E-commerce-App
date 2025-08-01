import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { Types } from 'mongoose';
import { OrderRepository } from './order.repository';
import { BasketService } from '../basket/basket.service';
import { ProductsService } from '../products/products.service';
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
  CheckoutSummaryDto,
  OrderItemResponseDto,
} from './order.model';
import {
  OrderStatus,
  PaymentStatus,
  PaymentMethod,
  DeliveryMethod,
  EgyptianGovernorate,
  OrderItem,
  PaymentDetails,
  ShippingAddress,
  DeliveryDetails,
} from './order.schema';
import { Role } from '@/common/guards/roles.guard';

@Injectable()
export class OrdersService {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly basketService: BasketService,
    private readonly productsService: ProductsService,
  ) {}

  // Checkout and order creation
  async validateCheckout(userId: string, createOrderDto: CreateOrderDto): Promise<CheckoutValidationDto> {
    const errors: string[] = [];
    const validItems: OrderItemResponseDto[] = [];
    const invalidItems: Array<{
      productId: string;
      reason: string;
      suggestedAction: string;
    }> = [];

    // Validate items
    for (const item of createOrderDto.items) {
      try {
        const product = await this.productsService.getProductById(item.productId);
        
        if (!product) {
          invalidItems.push({
            productId: item.productId,
            reason: 'Product not found',
            suggestedAction: 'Remove from order',
          });
          continue;
        }

        if (product.status !== 'ACTIVE') {
          invalidItems.push({
            productId: item.productId,
            reason: 'Product is not available for purchase',
            suggestedAction: 'Remove from order',
          });
          continue;
        }

        if (product.stockQuantity < item.quantity) {
          invalidItems.push({
            productId: item.productId,
            reason: `Insufficient stock. Available: ${product.stockQuantity}`,
            suggestedAction: `Reduce quantity to ${product.stockQuantity}`,
          });
          continue;
        }

        // Item is valid
        const orderItem: OrderItemResponseDto = {
          productId: product._id,
          productName: product.name,
          productImage: product.images?.[0] || '',
          quantity: item.quantity,
          unitPrice: product.price,
          originalPrice: product.originalPrice,
          totalPrice: product.price * item.quantity,
          totalDiscount: (product.originalPrice - product.price) * item.quantity,
          metadata: {},
        };

        validItems.push(orderItem);
      } catch (error) {
        invalidItems.push({
          productId: item.productId,
          reason: 'Error validating product',
          suggestedAction: 'Remove from order',
        });
      }
    }

    if (validItems.length === 0) {
      errors.push('No valid items in order');
    }

    // Calculate summary
    const summary = this.calculateOrderSummary(validItems, createOrderDto.shippingAddress.governorate);

    const isValid = errors.length === 0 && invalidItems.length === 0;

    return {
      isValid,
      errors,
      summary,
      validItems,
      invalidItems,
    };
  }

  async createOrder(userId: string, createOrderDto: CreateOrderDto): Promise<OrderResponseDto> {
    // Validate checkout
    const validation = await this.validateCheckout(userId, createOrderDto);
    if (!validation.isValid) {
      throw new BadRequestException('Checkout validation failed', {
        cause: validation.errors.join(', '),
      });
    }

    // Generate order number
    const orderNumber = await this.orderRepository.generateOrderNumber();

    // Calculate totals
    const summary = this.calculateOrderSummary(validation.validItems, createOrderDto.shippingAddress.governorate);

    // Create order items
    const orderItems: OrderItem[] = validation.validItems.map(item => ({
      productId: new Types.ObjectId(item.productId),
      productName: item.productName,
      productImage: item.productImage,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      originalPrice: item.originalPrice,
      totalPrice: item.totalPrice,
      totalDiscount: item.totalDiscount,
      metadata: item.metadata,
    }));

    // Create payment details
    const paymentDetails: PaymentDetails = {
      method: createOrderDto.payment.method,
      status: PaymentStatus.PENDING,
      transactionId: createOrderDto.payment.transactionId,
      metadata: createOrderDto.payment.metadata || {},
    };

    // Create shipping address
    const shippingAddress: ShippingAddress = {
      firstName: createOrderDto.shippingAddress.firstName,
      lastName: createOrderDto.shippingAddress.lastName,
      phone: createOrderDto.shippingAddress.phone,
      email: createOrderDto.shippingAddress.email,
      address: createOrderDto.shippingAddress.address,
      city: createOrderDto.shippingAddress.city,
      governorate: createOrderDto.shippingAddress.governorate,
      postalCode: createOrderDto.shippingAddress.postalCode,
      additionalInfo: createOrderDto.shippingAddress.additionalInfo,
    };

    // Create delivery details
    const deliveryDetails: DeliveryDetails = {
      method: createOrderDto.delivery?.method || DeliveryMethod.STANDARD,
      shippingCost: summary.shippingCost,
      estimatedDays: this.getEstimatedDeliveryDays(createOrderDto.shippingAddress.governorate, createOrderDto.delivery?.method),
      metadata: createOrderDto.delivery?.metadata || {},
    };

    // Create order
    const order = await this.orderRepository.create({
      orderNumber,
      userId: new Types.ObjectId(userId),
      items: orderItems,
      subtotal: summary.subtotal,
      totalDiscount: summary.totalDiscount,
      shippingCost: summary.shippingCost,
      total: summary.total,
      status: OrderStatus.PENDING,
      payment: paymentDetails,
      shippingAddress,
      delivery: deliveryDetails,
      notes: createOrderDto.notes,
      metadata: {},
    });

    // Reserve stock for all items
    for (const item of orderItems) {
      await this.productsService.reserveStock(item.productId.toString(), item.quantity);
    }

    // Clear user's basket after successful order
    try {
      await this.basketService.clearBasket(userId, { keepInWishlist: false });
    } catch (error) {
      // Log error but don't fail the order creation
      console.error('Failed to clear basket after order creation:', error);
    }

    return this.mapToResponseDto(order);
  }

  // Order retrieval
  async findById(id: string, userId: string, userRole: Role): Promise<OrderResponseDto> {
    const order = await this.orderRepository.findById(id);
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Check if user can access this order
    if (userRole !== Role.ADMIN && userRole !== Role.MANAGER && order.userId.toString() !== userId) {
      throw new ForbiddenException('Access denied. You can only view your own orders.');
    }

    return this.mapToResponseDto(order);
  }

  async findByOrderNumber(orderNumber: string, userId: string, userRole: Role): Promise<OrderResponseDto> {
    const order = await this.orderRepository.findByOrderNumber(orderNumber);
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Check if user can access this order
    if (userRole !== Role.ADMIN && userRole !== Role.MANAGER && order.userId.toString() !== userId) {
      throw new ForbiddenException('Access denied. You can only view your own orders.');
    }

    return this.mapToResponseDto(order);
  }

  async findUserOrders(userId: string, query: OrderQueryDto): Promise<{ orders: OrderResponseDto[]; total: number; page: number; limit: number }> {
    const { orders, total } = await this.orderRepository.findByUserId(userId, query);
    
    return {
      orders: orders.map(order => this.mapToResponseDto(order)),
      total,
      page: query.page || 1,
      limit: query.limit || 10,
    };
  }

  async findAllOrders(query: OrderQueryDto, userRole: Role): Promise<{ orders: OrderResponseDto[]; total: number; page: number; limit: number }> {
    if (userRole !== Role.ADMIN && userRole !== Role.MANAGER) {
      throw new ForbiddenException('Access denied. Admin or manager role required.');
    }

    const { orders, total } = await this.orderRepository.findAll(query);
    
    return {
      orders: orders.map(order => this.mapToResponseDto(order)),
      total,
      page: query.page || 1,
      limit: query.limit || 10,
    };
  }

  // Order status management
  async updateOrderStatus(id: string, updateOrderStatusDto: UpdateOrderStatusDto, userRole: Role): Promise<OrderResponseDto> {
    if (userRole !== Role.ADMIN && userRole !== Role.MANAGER) {
      throw new ForbiddenException('Access denied. Admin or manager role required.');
    }

    const order = await this.orderRepository.updateOrderStatus(id, updateOrderStatusDto.status, updateOrderStatusDto.notes);
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return this.mapToResponseDto(order);
  }

  async updatePaymentStatus(id: string, updatePaymentStatusDto: UpdatePaymentStatusDto, userRole: Role): Promise<OrderResponseDto> {
    if (userRole !== Role.ADMIN && userRole !== Role.MANAGER) {
      throw new ForbiddenException('Access denied. Admin or manager role required.');
    }

    const order = await this.orderRepository.updatePaymentStatus(
      id,
      updatePaymentStatusDto.status,
      updatePaymentStatusDto.transactionId,
      updatePaymentStatusDto.failureReason
    );
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return this.mapToResponseDto(order);
  }

  async updateDeliveryDetails(id: string, updateDeliveryDetailsDto: UpdateDeliveryDetailsDto, userRole: Role): Promise<OrderResponseDto> {
    if (userRole !== Role.ADMIN && userRole !== Role.MANAGER) {
      throw new ForbiddenException('Access denied. Admin or manager role required.');
    }

    const order = await this.orderRepository.updateDeliveryDetails(
      id,
      updateDeliveryDetailsDto.trackingNumber,
      updateDeliveryDetailsDto.deliveryNotes,
      updateDeliveryDetailsDto.markAsShipped,
      updateDeliveryDetailsDto.markAsDelivered
    );
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return this.mapToResponseDto(order);
  }

  // Order cancellation
  async cancelOrder(id: string, cancelOrderDto: CancelOrderDto, userId: string, userRole: Role): Promise<OrderResponseDto> {
    const order = await this.orderRepository.findById(id);
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Check if user can cancel this order
    if (userRole !== Role.ADMIN && userRole !== Role.MANAGER && order.userId.toString() !== userId) {
      throw new ForbiddenException('Access denied. You can only cancel your own orders.');
    }

    // Check if order can be cancelled
    if (order.status === OrderStatus.DELIVERED || order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException('Order cannot be cancelled in its current status.');
    }

    const cancelledOrder = await this.orderRepository.cancelOrder(id, cancelOrderDto.reason, userId);
    if (!cancelledOrder) {
      throw new NotFoundException('Order not found');
    }

    // Restore stock for cancelled items
    for (const item of order.items) {
      await this.productsService.restoreStock(item.productId.toString(), item.quantity);
    }

    return this.mapToResponseDto(cancelledOrder);
  }

  // Statistics
  async getStatistics(userRole: Role): Promise<OrderStatisticsDto> {
    if (userRole !== Role.ADMIN && userRole !== Role.MANAGER) {
      throw new ForbiddenException('Access denied. Admin or manager role required.');
    }

    return await this.orderRepository.getStatistics();
  }

  // Utility methods
  private calculateOrderSummary(items: OrderItemResponseDto[], governorate: EgyptianGovernorate): CheckoutSummaryDto {
    const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
    const totalDiscount = items.reduce((sum, item) => sum + item.totalDiscount, 0);
    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
    const uniqueProducts = items.length;

    // Calculate shipping cost based on Egypt delivery rules
    const shippingCost = this.calculateShippingCost(subtotal, governorate);
    const total = subtotal + shippingCost;
    const isShippingFree = shippingCost === 0;
    const estimatedDeliveryDays = this.getEstimatedDeliveryDays(governorate, DeliveryMethod.STANDARD);

    return {
      subtotal,
      totalDiscount,
      shippingCost,
      total,
      totalItems,
      uniqueProducts,
      estimatedDeliveryDays,
      isShippingFree,
    };
  }

  private calculateShippingCost(subtotal: number, governorate: EgyptianGovernorate): number {
    // Free shipping for orders over 1000 EGP
    if (subtotal >= 1000) {
      return 0;
    }

    // Cairo and Giza: 35 EGP
    if (governorate === EgyptianGovernorate.CAIRO || governorate === EgyptianGovernorate.GIZA) {
      return 35;
    }

    // Other governorates: 50 EGP
    return 50;
  }

  private getEstimatedDeliveryDays(governorate: EgyptianGovernorate, deliveryMethod: DeliveryMethod): number {
    if (deliveryMethod === DeliveryMethod.EXPRESS) {
      // Express delivery: 1-2 days for Cairo/Giza, 2-3 days for others
      if (governorate === EgyptianGovernorate.CAIRO || governorate === EgyptianGovernorate.GIZA) {
        return 2;
      }
      return 3;
    }

    // Standard delivery: 3-5 days for Cairo/Giza, 5-7 days for others
    if (governorate === EgyptianGovernorate.CAIRO || governorate === EgyptianGovernorate.GIZA) {
      return 5;
    }
    return 7;
  }

  private mapToResponseDto(order: any): OrderResponseDto {
    return {
      _id: order._id.toString(),
      orderNumber: order.orderNumber,
      userId: order.userId.toString(),
      items: order.items.map((item: any) => ({
        productId: item.productId.toString(),
        productName: item.productName,
        productImage: item.productImage,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        originalPrice: item.originalPrice,
        totalPrice: item.totalPrice,
        totalDiscount: item.totalDiscount,
        metadata: item.metadata,
      })),
      subtotal: order.subtotal,
      totalDiscount: order.totalDiscount,
      shippingCost: order.shippingCost,
      total: order.total,
      status: order.status,
      payment: {
        method: order.payment.method,
        status: order.payment.status,
        transactionId: order.payment.transactionId,
        paymentDate: order.payment.paymentDate,
        failureReason: order.payment.failureReason,
        metadata: order.payment.metadata,
      },
      shippingAddress: {
        firstName: order.shippingAddress.firstName,
        lastName: order.shippingAddress.lastName,
        phone: order.shippingAddress.phone,
        email: order.shippingAddress.email,
        address: order.shippingAddress.address,
        city: order.shippingAddress.city,
        governorate: order.shippingAddress.governorate,
        postalCode: order.shippingAddress.postalCode,
        additionalInfo: order.shippingAddress.additionalInfo,
      },
      delivery: {
        method: order.delivery.method,
        shippingCost: order.delivery.shippingCost,
        estimatedDays: order.delivery.estimatedDays,
        trackingNumber: order.delivery.trackingNumber,
        shippedAt: order.delivery.shippedAt,
        deliveredAt: order.delivery.deliveredAt,
        deliveryNotes: order.delivery.deliveryNotes,
        metadata: order.delivery.metadata,
      },
      notes: order.notes,
      cancelledAt: order.cancelledAt,
      cancelledBy: order.cancelledBy?.toString(),
      cancellationReason: order.cancellationReason,
      metadata: order.metadata,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }
} 