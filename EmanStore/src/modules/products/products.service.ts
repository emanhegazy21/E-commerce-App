import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { ProductRepository } from './product.repository';
import {
  IProduct,
  IProductWithCategory,
  CreateProductDto,
  UpdateProductDto,
  ProductQueryDto,
  ProductStatisticsDto,
} from './product.model';
import { ProductStatus } from './product.schema';
import { Role } from '@/common/guards/roles.guard';

@Injectable()
export class ProductsService {
  constructor(private readonly productRepository: ProductRepository) {}

  // Product CRUD operations
  async createProduct(createProductDto: CreateProductDto, userId: string): Promise<IProduct> {
    // Validate price logic
    if (createProductDto.price > createProductDto.originalPrice) {
      throw new BadRequestException('Sale price cannot be higher than original price');
    }

    // Generate SKU if not provided
    if (!createProductDto.sku) {
      createProductDto.sku = this.generateSKU(createProductDto.name);
    }

    // Set sale status based on price comparison
    if (createProductDto.price < createProductDto.originalPrice) {
      createProductDto.isOnSale = true;
    }

    const productData = {
      ...createProductDto,
      createdBy: new Types.ObjectId(userId),
      categoryId: new Types.ObjectId(createProductDto.categoryId),
      status: createProductDto.status || ProductStatus.ACTIVE,
      saleEndDate: createProductDto.saleEndDate ? new Date(createProductDto.saleEndDate) : undefined,
    };

    return this.productRepository.create(productData);
  }

  async getProductById(id: string): Promise<IProductWithCategory> {
    const product = await this.productRepository.findByIdWithCategory(id);
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  async updateProduct(
    id: string,
    updateProductDto: UpdateProductDto,
    userId: string,
    userRole: Role,
  ): Promise<IProduct> {
    // Check if product exists
    const existingProduct = await this.productRepository.findById(id);
    if (!existingProduct) {
      throw new NotFoundException('Product not found');
    }

    // Only admin or product creator can update
    if (userRole !== Role.ADMIN && existingProduct.createdBy !== userId) {
      throw new ForbiddenException('Access denied. You can only update your own products.');
    }

    // Validate price logic
    if (updateProductDto.price && updateProductDto.originalPrice) {
      if (updateProductDto.price > updateProductDto.originalPrice) {
        throw new BadRequestException('Sale price cannot be higher than original price');
      }
    } else if (updateProductDto.price && existingProduct.originalPrice) {
      if (updateProductDto.price > existingProduct.originalPrice) {
        throw new BadRequestException('Sale price cannot be higher than original price');
      }
    } else if (updateProductDto.originalPrice && existingProduct.price) {
      if (existingProduct.price > updateProductDto.originalPrice) {
        throw new BadRequestException('Sale price cannot be higher than original price');
      }
    }

    // Update sale status based on price comparison
    const newPrice = updateProductDto.price ?? existingProduct.price;
    const newOriginalPrice = updateProductDto.originalPrice ?? existingProduct.originalPrice;
    
    if (newPrice < newOriginalPrice) {
      updateProductDto.isOnSale = true;
    } else if (newPrice === newOriginalPrice) {
      updateProductDto.isOnSale = false;
    }

    // Convert saleEndDate string to Date if provided
    const updateData = {
      ...updateProductDto,
      categoryId: updateProductDto.categoryId ? new Types.ObjectId(updateProductDto.categoryId) : undefined,
      saleEndDate: updateProductDto.saleEndDate ? new Date(updateProductDto.saleEndDate) : undefined,
    };

    const product = await this.productRepository.updateById(id, updateData);
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  async deleteProduct(id: string, userId: string, userRole: Role): Promise<boolean> {
    // Check if product exists
    const existingProduct = await this.productRepository.findById(id);
    if (!existingProduct) {
      throw new NotFoundException('Product not found');
    }

    // Only admin or product creator can delete
    if (userRole !== Role.ADMIN && existingProduct.createdBy !== userId) {
      throw new ForbiddenException('Access denied. You can only delete your own products.');
    }

    const success = await this.productRepository.deleteById(id);
    if (!success) {
      throw new NotFoundException('Product not found');
    }
    return success;
  }

  // Product search and filtering
  async searchProducts(query: ProductQueryDto): Promise<{
    products: IProductWithCategory[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    return this.productRepository.searchProducts(query);
  }

  async getFeaturedProducts(limit: number = 10): Promise<IProductWithCategory[]> {
    return this.productRepository.findFeaturedProducts(limit);
  }

  async getOnSaleProducts(limit: number = 10): Promise<IProductWithCategory[]> {
    return this.productRepository.findOnSaleProducts(limit);
  }

  async getProductsByCategory(categoryId: string, limit: number = 20): Promise<IProductWithCategory[]> {
    return this.productRepository.findByCategory(categoryId, limit);
  }

  // Admin and manager specific operations
  async getLowStockProducts(threshold: number = 10, userRole: Role): Promise<IProduct[]> {
    if (userRole !== Role.ADMIN && userRole !== Role.MANAGER) {
      throw new ForbiddenException('Access denied. Admin or manager role required.');
    }
    return this.productRepository.findLowStockProducts(threshold);
  }

  async getProductStatistics(userRole: Role): Promise<ProductStatisticsDto> {
    if (userRole !== Role.ADMIN && userRole !== Role.MANAGER) {
      throw new ForbiddenException('Access denied. Admin or manager role required.');
    }
    return this.productRepository.getStatistics();
  }

  async bulkUpdateProductStatus(
    productIds: string[],
    status: ProductStatus,
    userRole: Role,
  ): Promise<number> {
    if (userRole !== Role.ADMIN && userRole !== Role.MANAGER) {
      throw new ForbiddenException('Access denied. Admin or manager role required.');
    }
    return this.productRepository.bulkUpdateStatus(productIds, status);
  }

  async bulkUpdateFeatured(
    productIds: string[],
    isFeatured: boolean,
    userRole: Role,
  ): Promise<number> {
    if (userRole !== Role.ADMIN && userRole !== Role.MANAGER) {
      throw new ForbiddenException('Access denied. Admin or manager role required.');
    }
    return this.productRepository.bulkUpdateFeatured(productIds, isFeatured);
  }

  async updateStockQuantity(
    productId: string,
    quantity: number,
    userRole: Role,
  ): Promise<boolean> {
    if (userRole !== Role.ADMIN && userRole !== Role.MANAGER) {
      throw new ForbiddenException('Access denied. Admin or manager role required.');
    }
    return this.productRepository.updateStockQuantity(productId, quantity);
  }

  // Stock management operations
  async reserveStock(productId: string, quantity: number): Promise<boolean> {
    const product = await this.productRepository.findById(productId);
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (product.stockQuantity < quantity) {
      throw new BadRequestException(`Insufficient stock. Available: ${product.stockQuantity}`);
    }

    const success = await this.productRepository.updateStockQuantity(
      productId,
      product.stockQuantity - quantity,
    );

    if (success) {
      // Update total sold
      await this.updateTotalSold(productId, quantity);
    }

    return success;
  }

  async restoreStock(productId: string, quantity: number): Promise<boolean> {
    const product = await this.productRepository.findById(productId);
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return this.productRepository.updateStockQuantity(
      productId,
      product.stockQuantity + quantity,
    );
  }

  // Rating and review operations
  async updateProductRating(
    productId: string,
    averageRating: number,
    totalReviews: number,
  ): Promise<boolean> {
    return this.productRepository.updateRating(productId, averageRating, totalReviews);
  }

  async updateTotalSold(productId: string, quantity: number): Promise<boolean> {
    return this.productRepository.updateTotalSold(productId, quantity);
  }

  // Search suggestions
  async getSearchSuggestions(query: string, limit: number = 5): Promise<string[]> {
    return this.productRepository.getSearchSuggestions(query, limit);
  }

  // Utility methods
  private generateSKU(productName: string): string {
    const timestamp = Date.now().toString().slice(-6);
    const namePrefix = productName
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 6);
    return `${namePrefix}${timestamp}`;
  }

  // Validation methods
  async validateProductExists(productId: string): Promise<IProduct> {
    const product = await this.productRepository.findById(productId);
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  async validateProductAvailability(productId: string, quantity: number): Promise<IProduct> {
    const product = await this.validateProductExists(productId);
    
    if (product.status !== ProductStatus.ACTIVE) {
      throw new BadRequestException('Product is not available for purchase');
    }

    if (product.stockQuantity < quantity) {
      throw new BadRequestException(`Insufficient stock. Available: ${product.stockQuantity}`);
    }

    return product;
  }
} 