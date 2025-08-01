import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsEnum, IsNumber, IsArray, IsObject, Min, Max, IsMongoId, IsBoolean } from 'class-validator';
import { Transform } from 'class-transformer';
import { BasketItemStatus } from './basket.schema';

export class AddItemToBasketDto {
  @ApiProperty({ description: 'Product ID', example: '507f1f77bcf86cd799439011' })
  @IsMongoId()
  productId: string;

  @ApiProperty({ description: 'Quantity to add', example: 2, minimum: 1 })
  @IsNumber()
  @Min(1)
  @Max(100)
  quantity: number;

  @ApiPropertyOptional({ description: 'Additional metadata', type: Object })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class UpdateBasketItemDto {
  @ApiProperty({ description: 'Product ID', example: '507f1f77bcf86cd799439011' })
  @IsMongoId()
  productId: string;

  @ApiProperty({ description: 'New quantity', example: 3, minimum: 1 })
  @IsNumber()
  @Min(1)
  @Max(100)
  quantity: number;

  @ApiPropertyOptional({ description: 'Additional metadata', type: Object })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class RemoveItemFromBasketDto {
  @ApiProperty({ description: 'Product ID to remove', example: '507f1f77bcf86cd799439011' })
  @IsMongoId()
  productId: string;
}

export class BasketItemResponseDto {
  @ApiProperty({ description: 'Product ID' })
  productId: string;

  @ApiProperty({ description: 'Product name' })
  productName: string;

  @ApiProperty({ description: 'Product image' })
  productImage: string;

  @ApiProperty({ description: 'Quantity in basket' })
  quantity: number;

  @ApiProperty({ description: 'Current price per item' })
  price: number;

  @ApiProperty({ description: 'Original price per item' })
  originalPrice: number;

  @ApiProperty({ description: 'Total price for this item' })
  totalPrice: number;

  @ApiProperty({ description: 'Total discount for this item' })
  totalDiscount: number;

  @ApiProperty({ description: 'Item status', enum: BasketItemStatus })
  status: BasketItemStatus;

  @ApiProperty({ description: 'When item was added' })
  addedAt: Date;

  @ApiProperty({ description: 'When item was last updated' })
  updatedAt: Date;

  @ApiProperty({ description: 'Additional metadata', type: Object })
  metadata: Record<string, any>;

  @ApiProperty({ description: 'Stock availability' })
  inStock: boolean;

  @ApiProperty({ description: 'Available stock quantity' })
  availableStock: number;
}

export class BasketResponseDto {
  @ApiProperty({ description: 'Basket ID' })
  _id: string;

  @ApiProperty({ description: 'User ID' })
  userId: string;

  @ApiProperty({ description: 'Basket items', type: [BasketItemResponseDto] })
  items: BasketItemResponseDto[];

  @ApiProperty({ description: 'Total number of items' })
  totalItems: number;

  @ApiProperty({ description: 'Subtotal before discounts' })
  subtotal: number;

  @ApiProperty({ description: 'Total discount amount' })
  totalDiscount: number;

  @ApiProperty({ description: 'Final total amount' })
  total: number;

  @ApiProperty({ description: 'When basket was last updated' })
  lastUpdated: Date;

  @ApiProperty({ description: 'Applied coupons', type: Object })
  appliedCoupons: Record<string, any>;

  @ApiProperty({ description: 'Additional metadata', type: Object })
  metadata: Record<string, any>;

  @ApiProperty({ description: 'Creation date' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update date' })
  updatedAt: Date;
}

export class BasketSummaryDto {
  @ApiProperty({ description: 'Total number of items' })
  totalItems: number;

  @ApiProperty({ description: 'Subtotal before discounts' })
  subtotal: number;

  @ApiProperty({ description: 'Total discount amount' })
  totalDiscount: number;

  @ApiProperty({ description: 'Final total amount' })
  total: number;

  @ApiProperty({ description: 'Number of unique products' })
  uniqueProducts: number;

  @ApiProperty({ description: 'Whether basket is empty' })
  isEmpty: boolean;
}

export class ClearBasketDto {
  @ApiPropertyOptional({ description: 'Whether to keep items in wishlist', default: false })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  keepInWishlist?: boolean;
}

export class ApplyCouponDto {
  @ApiProperty({ description: 'Coupon code', example: 'SAVE20' })
  @IsString()
  couponCode: string;
}

export class RemoveCouponDto {
  @ApiProperty({ description: 'Coupon code to remove', example: 'SAVE20' })
  @IsString()
  couponCode: string;
}

export class BasketQueryDto {
  @ApiPropertyOptional({ description: 'Include product details', default: true })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  includeProducts?: boolean = true;

  @ApiPropertyOptional({ description: 'Include only active items', default: true })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  activeOnly?: boolean = true;
}

export class BasketStatisticsDto {
  @ApiProperty({ description: 'Total number of baskets' })
  totalBaskets: number;

  @ApiProperty({ description: 'Active baskets (updated in last 30 days)' })
  activeBaskets: number;

  @ApiProperty({ description: 'Average items per basket' })
  averageItemsPerBasket: number;

  @ApiProperty({ description: 'Average basket value' })
  averageBasketValue: number;

  @ApiProperty({ description: 'Total value of all baskets' })
  totalBasketValue: number;

  @ApiProperty({ description: 'Most popular products in baskets' })
  popularProducts: Array<{
    productId: string;
    productName: string;
    totalQuantity: number;
    totalValue: number;
  }>;
} 