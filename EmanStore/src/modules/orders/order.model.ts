import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsEnum, IsNumber, IsArray, IsObject, Min, MaxLength, IsMongoId, IsEmail, IsBoolean } from 'class-validator';
import { Transform } from 'class-transformer';
import { OrderStatus, PaymentStatus, PaymentMethod, DeliveryMethod, EgyptianGovernorate } from './order.schema';

// Checkout DTOs
export class CheckoutItemDto {
  @ApiProperty({ description: 'Product ID', example: '507f1f77bcf86cd799439011' })
  @IsMongoId()
  productId: string;

  @ApiProperty({ description: 'Quantity to order', example: 2, minimum: 1 })
  @IsNumber()
  @Min(1)
  quantity: number;
}

export class ShippingAddressDto {
  @ApiProperty({ description: 'First name', example: 'Ahmed' })
  @IsString()
  @MaxLength(50)
  firstName: string;

  @ApiProperty({ description: 'Last name', example: 'Mohamed' })
  @IsString()
  @MaxLength(50)
  lastName: string;

  @ApiProperty({ description: 'Phone number', example: '+201234567890' })
  @IsString()
  phone: string;

  @ApiProperty({ description: 'Email address', example: 'ahmed@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ description: 'Street address', example: '123 Main Street' })
  @IsString()
  @MaxLength(200)
  address: string;

  @ApiProperty({ description: 'City', example: 'Cairo' })
  @IsString()
  @MaxLength(100)
  city: string;

  @ApiProperty({ description: 'Egyptian governorate', enum: EgyptianGovernorate, example: EgyptianGovernorate.CAIRO })
  @IsEnum(EgyptianGovernorate)
  governorate: EgyptianGovernorate;

  @ApiPropertyOptional({ description: 'Postal code', example: '12345' })
  @IsOptional()
  @IsString()
  postalCode?: string;

  @ApiPropertyOptional({ description: 'Additional delivery information' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  additionalInfo?: string;
}

export class PaymentDetailsDto {
  @ApiProperty({ description: 'Payment method', enum: PaymentMethod, example: PaymentMethod.CASH })
  @IsEnum(PaymentMethod)
  method: PaymentMethod;

  @ApiPropertyOptional({ description: 'Transaction ID for card payments' })
  @IsOptional()
  @IsString()
  transactionId?: string;

  @ApiPropertyOptional({ description: 'Additional payment metadata', type: Object })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class DeliveryDetailsDto {
  @ApiProperty({ description: 'Delivery method', enum: DeliveryMethod, default: DeliveryMethod.STANDARD })
  @IsEnum(DeliveryMethod)
  method: DeliveryMethod = DeliveryMethod.STANDARD;

  @ApiPropertyOptional({ description: 'Additional delivery metadata', type: Object })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class CreateOrderDto {
  @ApiProperty({ description: 'Items to order', type: [CheckoutItemDto] })
  @IsArray()
  items: CheckoutItemDto[];

  @ApiProperty({ description: 'Shipping address', type: ShippingAddressDto })
  @IsObject()
  shippingAddress: ShippingAddressDto;

  @ApiProperty({ description: 'Payment details', type: PaymentDetailsDto })
  @IsObject()
  payment: PaymentDetailsDto;

  @ApiPropertyOptional({ description: 'Delivery details', type: DeliveryDetailsDto })
  @IsOptional()
  @IsObject()
  delivery?: DeliveryDetailsDto;

  @ApiPropertyOptional({ description: 'Order notes' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

// Order Response DTOs
export class OrderItemResponseDto {
  @ApiProperty({ description: 'Product ID' })
  productId: string;

  @ApiProperty({ description: 'Product name' })
  productName: string;

  @ApiProperty({ description: 'Product image' })
  productImage: string;

  @ApiProperty({ description: 'Quantity ordered' })
  quantity: number;

  @ApiProperty({ description: 'Unit price' })
  unitPrice: number;

  @ApiProperty({ description: 'Original unit price' })
  originalPrice: number;

  @ApiProperty({ description: 'Total price for this item' })
  totalPrice: number;

  @ApiProperty({ description: 'Total discount for this item' })
  totalDiscount: number;

  @ApiProperty({ description: 'Additional metadata', type: Object })
  metadata: Record<string, any>;
}

export class ShippingAddressResponseDto {
  @ApiProperty({ description: 'First name' })
  firstName: string;

  @ApiProperty({ description: 'Last name' })
  lastName: string;

  @ApiProperty({ description: 'Phone number' })
  phone: string;

  @ApiProperty({ description: 'Email address' })
  email: string;

  @ApiProperty({ description: 'Street address' })
  address: string;

  @ApiProperty({ description: 'City' })
  city: string;

  @ApiProperty({ description: 'Egyptian governorate', enum: EgyptianGovernorate })
  governorate: EgyptianGovernorate;

  @ApiPropertyOptional({ description: 'Postal code' })
  postalCode?: string;

  @ApiPropertyOptional({ description: 'Additional delivery information' })
  additionalInfo?: string;
}

export class PaymentDetailsResponseDto {
  @ApiProperty({ description: 'Payment method', enum: PaymentMethod })
  method: PaymentMethod;

  @ApiProperty({ description: 'Payment status', enum: PaymentStatus })
  status: PaymentStatus;

  @ApiPropertyOptional({ description: 'Transaction ID' })
  transactionId?: string;

  @ApiPropertyOptional({ description: 'Payment date' })
  paymentDate?: Date;

  @ApiPropertyOptional({ description: 'Failure reason' })
  failureReason?: string;

  @ApiProperty({ description: 'Additional metadata', type: Object })
  metadata: Record<string, any>;
}

export class DeliveryDetailsResponseDto {
  @ApiProperty({ description: 'Delivery method', enum: DeliveryMethod })
  method: DeliveryMethod;

  @ApiProperty({ description: 'Shipping cost' })
  shippingCost: number;

  @ApiProperty({ description: 'Estimated delivery days' })
  estimatedDays: number;

  @ApiPropertyOptional({ description: 'Tracking number' })
  trackingNumber?: string;

  @ApiPropertyOptional({ description: 'Shipment date' })
  shippedAt?: Date;

  @ApiPropertyOptional({ description: 'Delivery date' })
  deliveredAt?: Date;

  @ApiPropertyOptional({ description: 'Delivery notes' })
  deliveryNotes?: string;

  @ApiProperty({ description: 'Additional metadata', type: Object })
  metadata: Record<string, any>;
}

export class OrderResponseDto {
  @ApiProperty({ description: 'Order ID' })
  _id: string;

  @ApiProperty({ description: 'Order number' })
  orderNumber: string;

  @ApiProperty({ description: 'User ID' })
  userId: string;

  @ApiProperty({ description: 'Order items', type: [OrderItemResponseDto] })
  items: OrderItemResponseDto[];

  @ApiProperty({ description: 'Subtotal before discounts' })
  subtotal: number;

  @ApiProperty({ description: 'Total discount amount' })
  totalDiscount: number;

  @ApiProperty({ description: 'Shipping cost' })
  shippingCost: number;

  @ApiProperty({ description: 'Final total amount' })
  total: number;

  @ApiProperty({ description: 'Order status', enum: OrderStatus })
  status: OrderStatus;

  @ApiProperty({ description: 'Payment details', type: PaymentDetailsResponseDto })
  payment: PaymentDetailsResponseDto;

  @ApiProperty({ description: 'Shipping address', type: ShippingAddressResponseDto })
  shippingAddress: ShippingAddressResponseDto;

  @ApiProperty({ description: 'Delivery details', type: DeliveryDetailsResponseDto })
  delivery: DeliveryDetailsResponseDto;

  @ApiPropertyOptional({ description: 'Order notes' })
  notes?: string;

  @ApiPropertyOptional({ description: 'Cancellation date' })
  cancelledAt?: Date;

  @ApiPropertyOptional({ description: 'Cancelled by user ID' })
  cancelledBy?: string;

  @ApiPropertyOptional({ description: 'Cancellation reason' })
  cancellationReason?: string;

  @ApiProperty({ description: 'Additional metadata', type: Object })
  metadata: Record<string, any>;

  @ApiProperty({ description: 'Creation date' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update date' })
  updatedAt: Date;
}

// Order Update DTOs
export class UpdateOrderStatusDto {
  @ApiProperty({ description: 'New order status', enum: OrderStatus })
  @IsEnum(OrderStatus)
  status: OrderStatus;

  @ApiPropertyOptional({ description: 'Notes about the status change' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class UpdatePaymentStatusDto {
  @ApiProperty({ description: 'New payment status', enum: PaymentStatus })
  @IsEnum(PaymentStatus)
  status: PaymentStatus;

  @ApiPropertyOptional({ description: 'Transaction ID' })
  @IsOptional()
  @IsString()
  transactionId?: string;

  @ApiPropertyOptional({ description: 'Failure reason' })
  @IsOptional()
  @IsString()
  failureReason?: string;
}

export class UpdateDeliveryDetailsDto {
  @ApiPropertyOptional({ description: 'Tracking number' })
  @IsOptional()
  @IsString()
  trackingNumber?: string;

  @ApiPropertyOptional({ description: 'Delivery notes' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  deliveryNotes?: string;

  @ApiPropertyOptional({ description: 'Mark as shipped', default: false })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  markAsShipped?: boolean;

  @ApiPropertyOptional({ description: 'Mark as delivered', default: false })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  markAsDelivered?: boolean;
}

export class CancelOrderDto {
  @ApiProperty({ description: 'Cancellation reason' })
  @IsString()
  @MaxLength(500)
  reason: string;
}

// Order Query DTOs
export class OrderQueryDto {
  @ApiPropertyOptional({ description: 'Order status filter', enum: OrderStatus })
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @ApiPropertyOptional({ description: 'Payment status filter', enum: PaymentStatus })
  @IsOptional()
  @IsEnum(PaymentStatus)
  paymentStatus?: PaymentStatus;

  @ApiPropertyOptional({ description: 'Payment method filter', enum: PaymentMethod })
  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  @ApiPropertyOptional({ description: 'Governorate filter', enum: EgyptianGovernorate })
  @IsOptional()
  @IsEnum(EgyptianGovernorate)
  governorate?: EgyptianGovernorate;

  @ApiPropertyOptional({ description: 'Minimum order total' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  minTotal?: number;

  @ApiPropertyOptional({ description: 'Maximum order total' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  maxTotal?: number;

  @ApiPropertyOptional({ description: 'Start date (ISO string)' })
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date (ISO string)' })
  @IsOptional()
  @IsString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Page number', default: 1 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Items per page', default: 10 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  limit?: number = 10;

  @ApiPropertyOptional({ description: 'Sort field', default: 'createdAt' })
  @IsOptional()
  @IsString()
  sortBy?: string = 'createdAt';

  @ApiPropertyOptional({ description: 'Sort order', enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc' = 'desc';
}

// Order Statistics DTOs
export class OrderStatisticsDto {
  @ApiProperty({ description: 'Total number of orders' })
  totalOrders: number;

  @ApiProperty({ description: 'Pending orders' })
  pendingOrders: number;

  @ApiProperty({ description: 'Confirmed orders' })
  confirmedOrders: number;

  @ApiProperty({ description: 'Processing orders' })
  processingOrders: number;

  @ApiProperty({ description: 'Shipped orders' })
  shippedOrders: number;

  @ApiProperty({ description: 'Delivered orders' })
  deliveredOrders: number;

  @ApiProperty({ description: 'Cancelled orders' })
  cancelledOrders: number;

  @ApiProperty({ description: 'Total revenue' })
  totalRevenue: number;

  @ApiProperty({ description: 'Average order value' })
  averageOrderValue: number;

  @ApiProperty({ description: 'Orders by payment method' })
  ordersByPaymentMethod: Record<PaymentMethod, number>;

  @ApiProperty({ description: 'Orders by governorate' })
  ordersByGovernorate: Record<EgyptianGovernorate, number>;

  @ApiProperty({ description: 'Recent orders (last 7 days)' })
  recentOrders: number;
}

// Checkout Response DTOs
export class CheckoutSummaryDto {
  @ApiProperty({ description: 'Subtotal before discounts' })
  subtotal: number;

  @ApiProperty({ description: 'Total discount amount' })
  totalDiscount: number;

  @ApiProperty({ description: 'Shipping cost' })
  shippingCost: number;

  @ApiProperty({ description: 'Final total amount' })
  total: number;

  @ApiProperty({ description: 'Number of items' })
  totalItems: number;

  @ApiProperty({ description: 'Number of unique products' })
  uniqueProducts: number;

  @ApiProperty({ description: 'Estimated delivery days' })
  estimatedDeliveryDays: number;

  @ApiProperty({ description: 'Whether shipping is free' })
  isShippingFree: boolean;
}

export class CheckoutValidationDto {
  @ApiProperty({ description: 'Whether checkout is valid' })
  isValid: boolean;

  @ApiProperty({ description: 'Validation errors', type: [String] })
  errors: string[];

  @ApiProperty({ description: 'Checkout summary', type: CheckoutSummaryDto })
  summary: CheckoutSummaryDto;

  @ApiProperty({ description: 'Valid items', type: [OrderItemResponseDto] })
  validItems: OrderItemResponseDto[];

  @ApiProperty({ description: 'Invalid items with reasons' })
  invalidItems: Array<{
    productId: string;
    reason: string;
    suggestedAction: string;
  }>;
} 