import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { BasketRepository } from './basket.repository';
import { Basket, BasketItemStatus } from './basket.schema';
import {
  AddItemToBasketDto,
  UpdateBasketItemDto,
  RemoveItemFromBasketDto,
  BasketResponseDto,
  BasketSummaryDto,
  ClearBasketDto,
  ApplyCouponDto,
  RemoveCouponDto,
  BasketQueryDto,
  BasketStatisticsDto,
  BasketItemResponseDto,
} from './basket.model';
import { ProductsService } from '../products/products.service';

@Injectable()
export class BasketService {
  constructor(
    private readonly basketRepository: BasketRepository,
    private readonly productsService: ProductsService,
  ) {}

  async getBasket(userId: string, query: BasketQueryDto = {}): Promise<BasketResponseDto> {
    let basket = await this.basketRepository.findByUserId(userId);
    
    if (!basket) {
      basket = await this.basketRepository.create(userId);
    }

    return await this.mapToResponseDto(basket, query.includeProducts !== false);
  }

  async addItem(userId: string, addItemDto: AddItemToBasketDto): Promise<BasketResponseDto> {
    // Validate product exists and is active
    const product = await this.productsService.getProductById(addItemDto.productId);
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (product.status !== 'ACTIVE') {
      throw new BadRequestException('Product is not available for purchase');
    }

    // Check stock availability
    if (product.stockQuantity < addItemDto.quantity) {
      throw new BadRequestException(`Insufficient stock. Available: ${product.stockQuantity}`);
    }

    // Get or create basket
    let basket = await this.basketRepository.findByUserId(userId);
    if (!basket) {
      basket = await this.basketRepository.create(userId);
    }

    // Check if adding this quantity would exceed stock
    const existingItem = basket.items.find(
      item => item.productId.toString() === addItemDto.productId
    );
    const currentQuantity = existingItem ? existingItem.quantity : 0;
    const newTotalQuantity = currentQuantity + addItemDto.quantity;

    if (newTotalQuantity > product.stockQuantity) {
      throw new BadRequestException(`Cannot add ${addItemDto.quantity} items. Total quantity would exceed available stock.`);
    }

    // Add item to basket
    const updatedBasket = await this.basketRepository.addItem(
      userId,
      addItemDto.productId,
      addItemDto.quantity,
      product.price,
      product.originalPrice,
      addItemDto.metadata
    );

    return await this.mapToResponseDto(updatedBasket, true);
  }

  async updateItemQuantity(userId: string, updateItemDto: UpdateBasketItemDto): Promise<BasketResponseDto> {
    // Validate product exists and is active
    const product = await this.productsService.getProductById(updateItemDto.productId);
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (product.status !== 'ACTIVE') {
      throw new BadRequestException('Product is not available for purchase');
    }

    // Check stock availability
    if (product.stockQuantity < updateItemDto.quantity) {
      throw new BadRequestException(`Insufficient stock. Available: ${product.stockQuantity}`);
    }

    // Update item quantity
    const updatedBasket = await this.basketRepository.updateItemQuantity(
      userId,
      updateItemDto.productId,
      updateItemDto.quantity,
      updateItemDto.metadata
    );

    return await this.mapToResponseDto(updatedBasket, true);
  }

  async removeItem(userId: string, removeItemDto: RemoveItemFromBasketDto): Promise<BasketResponseDto> {
    const updatedBasket = await this.basketRepository.removeItem(
      userId,
      removeItemDto.productId
    );

    return await this.mapToResponseDto(updatedBasket, true);
  }

  async clearBasket(userId: string, clearBasketDto: ClearBasketDto = {}): Promise<{ message: string }> {
    await this.basketRepository.clearBasket(userId);
    
    return { message: 'Basket cleared successfully' };
  }

  async getBasketSummary(userId: string): Promise<BasketSummaryDto> {
    return await this.basketRepository.getBasketSummary(userId);
  }

  async applyCoupon(userId: string, applyCouponDto: ApplyCouponDto): Promise<BasketResponseDto> {
    // TODO: Implement coupon validation logic
    // For now, we'll use a simple 10% discount as an example
    const basket = await this.basketRepository.findByUserId(userId);
    if (!basket) {
      throw new NotFoundException('Basket not found');
    }

    const discountAmount = basket.subtotal * 0.1; // 10% discount

    const updatedBasket = await this.basketRepository.applyCoupon(
      userId,
      applyCouponDto.couponCode,
      discountAmount
    );

    return await this.mapToResponseDto(updatedBasket, true);
  }

  async removeCoupon(userId: string, removeCouponDto: RemoveCouponDto): Promise<BasketResponseDto> {
    const updatedBasket = await this.basketRepository.removeCoupon(
      userId,
      removeCouponDto.couponCode
    );

    return await this.mapToResponseDto(updatedBasket, true);
  }

  async getStatistics(): Promise<BasketStatisticsDto> {
    const stats = await this.basketRepository.getStatistics();
    
    // Get product names for popular products
    const popularProductsWithNames = await Promise.all(
      stats.popularProducts.map(async (product) => {
        try {
          const productDetails = await this.productsService.getProductById(product.productId);
          return {
            productId: product.productId,
            productName: productDetails?.name || 'Unknown Product',
            totalQuantity: product.totalQuantity,
            totalValue: product.totalValue,
          };
        } catch {
          return {
            productId: product.productId,
            productName: 'Unknown Product',
            totalQuantity: product.totalQuantity,
            totalValue: product.totalValue,
          };
        }
      })
    );

    return {
      totalBaskets: stats.totalBaskets,
      activeBaskets: stats.activeBaskets,
      averageItemsPerBasket: stats.averageItemsPerBasket,
      averageBasketValue: stats.averageBasketValue,
      totalBasketValue: stats.totalBasketValue,
      popularProducts: popularProductsWithNames,
    };
  }

  async validateBasketItems(userId: string): Promise<{
    validItems: BasketItemResponseDto[];
    invalidItems: Array<{
      productId: string;
      reason: string;
      suggestedAction: string;
    }>;
  }> {
    const basket = await this.basketRepository.findByUserId(userId);
    if (!basket) {
      return { validItems: [], invalidItems: [] };
    }

    const validItems: BasketItemResponseDto[] = [];
    const invalidItems: Array<{
      productId: string;
      reason: string;
      suggestedAction: string;
    }> = [];

    for (const item of basket.items) {
      try {
        const product = await this.productsService.getProductById(item.productId.toString());
        
        if (!product) {
          invalidItems.push({
            productId: item.productId.toString(),
            reason: 'Product no longer exists',
            suggestedAction: 'Remove from basket',
          });
          continue;
        }

        if (product.status !== 'ACTIVE') {
          invalidItems.push({
            productId: item.productId.toString(),
            reason: 'Product is not available for purchase',
            suggestedAction: 'Remove from basket',
          });
          continue;
        }

        if (product.stockQuantity < item.quantity) {
          invalidItems.push({
            productId: item.productId.toString(),
            reason: `Insufficient stock. Available: ${product.stockQuantity}`,
            suggestedAction: `Reduce quantity to ${product.stockQuantity}`,
          });
          continue;
        }

        // Item is valid
        validItems.push(await this.mapToItemResponseDto(item, product));
      } catch (error) {
        invalidItems.push({
          productId: item.productId.toString(),
          reason: 'Error validating product',
          suggestedAction: 'Remove from basket',
        });
      }
    }

    return { validItems, invalidItems };
  }

  async updateProductPricesInBaskets(productId: string, newPrice: number, newOriginalPrice: number): Promise<void> {
    await this.basketRepository.updateProductPrices(productId, newPrice, newOriginalPrice);
  }

  private async mapToResponseDto(basket: Basket, includeProducts: boolean = true): Promise<BasketResponseDto> {
    const items: BasketItemResponseDto[] = [];

    if (includeProducts) {
      for (const item of basket.items) {
        try {
          const product = await this.productsService.getProductById(item.productId.toString());
          if (product) {
            items.push(await this.mapToItemResponseDto(item, product));
          }
        } catch {
          // Skip items with invalid products
        }
      }
    }

    return {
      _id: basket._id.toString(),
      userId: basket.userId.toString(),
      items,
      totalItems: basket.totalItems,
      subtotal: basket.subtotal,
      totalDiscount: basket.totalDiscount,
      total: basket.total,
      lastUpdated: basket.lastUpdated,
      appliedCoupons: basket.appliedCoupons,
      metadata: basket.metadata,
      createdAt: basket.createdAt,
      updatedAt: basket.updatedAt,
    };
  }

  private async mapToItemResponseDto(item: any, product: any): Promise<BasketItemResponseDto> {
    const totalPrice = item.price * item.quantity;
    const totalDiscount = (item.originalPrice - item.price) * item.quantity;

    return {
      productId: item.productId.toString(),
      productName: product.name,
      productImage: product.images?.[0] || '',
      quantity: item.quantity,
      price: item.price,
      originalPrice: item.originalPrice,
      totalPrice,
      totalDiscount,
      status: item.status,
      addedAt: item.addedAt,
      updatedAt: item.updatedAt,
      metadata: item.metadata,
      inStock: product.stockQuantity > 0,
      availableStock: product.stockQuantity,
    };
  }
} 