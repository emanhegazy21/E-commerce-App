import { IsString, IsNumber, IsOptional, IsEnum, IsArray, IsBoolean, IsDateString, Min, IsObject } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ProductStatus } from './product.schema';

// Product entity interface
export interface IProduct {
  _id: string;
  name: string;
  description: string;
  price: number;
  originalPrice: number;
  stockQuantity: number;
  minStockLevel: number;
  status: ProductStatus;
  images: string[];
  tags: string[];
  categoryId: string;
  createdBy: string;
  averageRating: number;
  totalReviews: number;
  totalSold: number;
  sku: string;
  weight?: number;
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };
  specifications: Record<string, any>;
  isFeatured: boolean;
  isOnSale: boolean;
  saleEndDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// Product with category details
export interface IProductWithCategory extends IProduct {
  category: {
    _id: string;
    name: string;
    description?: string;
  };
}

// Create Product DTO
export class CreateProductDto {
  @ApiProperty({ example: 'iPhone 15 Pro' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'Latest iPhone with advanced features' })
  @IsString()
  description: string;

  @ApiProperty({ example: 999.99 })
  @IsNumber()
  @Min(0)
  price: number;

  @ApiProperty({ example: 1099.99 })
  @IsNumber()
  @Min(0)
  originalPrice: number;

  @ApiProperty({ example: 100 })
  @IsNumber()
  @Min(0)
  stockQuantity: number;

  @ApiProperty({ example: 10 })
  @IsNumber()
  @Min(0)
  minStockLevel: number;

  @ApiProperty({ enum: ProductStatus, default: ProductStatus.ACTIVE })
  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;

  @ApiProperty({ example: ['image1.jpg', 'image2.jpg'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images?: string[];

  @ApiProperty({ example: ['smartphone', 'apple', '5g'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiProperty({ example: '507f1f77bcf86cd799439011' })
  @IsString()
  categoryId: string;

  @ApiProperty({ example: 'IPHONE15PRO001' })
  @IsOptional()
  @IsString()
  sku?: string;

  @ApiProperty({ example: 0.5 })
  @IsOptional()
  @IsNumber()
  weight?: number;

  @ApiProperty({ example: { length: 10, width: 5, height: 2 } })
  @IsOptional()
  @IsObject()
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };

  @ApiProperty({ example: { color: 'Space Black', storage: '256GB' } })
  @IsOptional()
  @IsObject()
  specifications?: Record<string, any>;

  @ApiProperty({ default: true })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiProperty({ default: false })
  @IsOptional()
  @IsBoolean()
  isOnSale?: boolean;

  @ApiProperty({ example: '2024-12-31T23:59:59.000Z' })
  @IsOptional()
  @IsDateString()
  saleEndDate?: string;
}

// Update Product DTO
export class UpdateProductDto {
  @ApiProperty({ example: 'iPhone 15 Pro' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: 'Latest iPhone with advanced features' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 999.99 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  price?: number;

  @ApiProperty({ example: 1099.99 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  originalPrice?: number;

  @ApiProperty({ example: 100 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  stockQuantity?: number;

  @ApiProperty({ example: 10 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  minStockLevel?: number;

  @ApiProperty({ enum: ProductStatus })
  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;

  @ApiProperty({ example: ['image1.jpg', 'image2.jpg'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images?: string[];

  @ApiProperty({ example: ['smartphone', 'apple', '5g'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiProperty({ example: '507f1f77bcf86cd799439011' })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiProperty({ example: 'IPHONE15PRO001' })
  @IsOptional()
  @IsString()
  sku?: string;

  @ApiProperty({ example: 0.5 })
  @IsOptional()
  @IsNumber()
  weight?: number;

  @ApiProperty({ example: { length: 10, width: 5, height: 2 } })
  @IsOptional()
  @IsObject()
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };

  @ApiProperty({ example: { color: 'Space Black', storage: '256GB' } })
  @IsOptional()
  @IsObject()
  specifications?: Record<string, any>;

  @ApiProperty()
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiProperty()
  @IsOptional()
  @IsBoolean()
  isOnSale?: boolean;

  @ApiProperty({ example: '2024-12-31T23:59:59.000Z' })
  @IsOptional()
  @IsDateString()
  saleEndDate?: string;
}

// Product Response DTO
export class ProductResponseDto {
  @ApiProperty()
  _id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  description: string;

  @ApiProperty()
  price: number;

  @ApiProperty()
  originalPrice: number;

  @ApiProperty()
  stockQuantity: number;

  @ApiProperty()
  minStockLevel: number;

  @ApiProperty({ enum: ProductStatus })
  status: ProductStatus;

  @ApiProperty()
  images: string[];

  @ApiProperty()
  tags: string[];

  @ApiProperty()
  categoryId: string;

  @ApiProperty()
  createdBy: string;

  @ApiProperty()
  averageRating: number;

  @ApiProperty()
  totalReviews: number;

  @ApiProperty()
  totalSold: number;

  @ApiProperty()
  sku: string;

  @ApiProperty({ required: false })
  weight?: number;

  @ApiProperty({ required: false })
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };

  @ApiProperty()
  specifications: Record<string, any>;

  @ApiProperty()
  isFeatured: boolean;

  @ApiProperty()
  isOnSale: boolean;

  @ApiProperty({ required: false })
  saleEndDate?: Date;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

// Product with Category Response DTO
export class ProductWithCategoryResponseDto extends ProductResponseDto {
  @ApiProperty()
  category: {
    _id: string;
    name: string;
    description?: string;
  };
}

// Product Query DTO
export class ProductQueryDto {
  @ApiProperty({ required: false, example: 'iPhone' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ required: false, example: '507f1f77bcf86cd799439011' })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiProperty({ required: false, enum: ProductStatus })
  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;

  @ApiProperty({ required: false, example: 100 })
  @IsOptional()
  @IsNumber()
  minPrice?: number;

  @ApiProperty({ required: false, example: 1000 })
  @IsOptional()
  @IsNumber()
  maxPrice?: number;

  @ApiProperty({ required: false, example: true })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiProperty({ required: false, example: true })
  @IsOptional()
  @IsBoolean()
  isOnSale?: boolean;

  @ApiProperty({ required: false, example: 'price' })
  @IsOptional()
  @IsString()
  sortBy?: 'price' | 'name' | 'averageRating' | 'totalSold' | 'createdAt';

  @ApiProperty({ required: false, example: 'asc' })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc';

  @ApiProperty({ required: false, example: 1 })
  @IsOptional()
  @IsNumber()
  page?: number;

  @ApiProperty({ required: false, example: 10 })
  @IsOptional()
  @IsNumber()
  limit?: number;
}

// Product Statistics DTO
export class ProductStatisticsDto {
  @ApiProperty()
  totalProducts: number;

  @ApiProperty()
  activeProducts: number;

  @ApiProperty()
  outOfStockProducts: number;

  @ApiProperty()
  featuredProducts: number;

  @ApiProperty()
  onSaleProducts: number;

  @ApiProperty()
  totalValue: number;
} 