import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Basket, BasketDocument, BasketItem, BasketItemStatus } from './basket.schema';

@Injectable()
export class BasketRepository {
  constructor(
    @InjectModel(Basket.name) private basketModel: Model<BasketDocument>,
  ) {}

  async findByUserId(userId: string): Promise<Basket | null> {
    return await this.basketModel.findOne({ userId: new Types.ObjectId(userId) }).exec();
  }

  async create(userId: string): Promise<Basket> {
    const basket = new this.basketModel({
      userId: new Types.ObjectId(userId),
      items: [],
      totalItems: 0,
      subtotal: 0,
      totalDiscount: 0,
      total: 0,
      lastUpdated: new Date(),
    });
    return await basket.save();
  }

  async addItem(userId: string, productId: string, quantity: number, price: number, originalPrice: number, metadata?: Record<string, any>): Promise<Basket> {
    const basket = await this.findByUserId(userId);
    if (!basket) {
      throw new Error('Basket not found');
    }

    const existingItemIndex = basket.items.findIndex(
      item => item.productId.toString() === productId
    );

    if (existingItemIndex >= 0) {
      // Update existing item
      basket.items[existingItemIndex].quantity += quantity;
      basket.items[existingItemIndex].price = price;
      basket.items[existingItemIndex].originalPrice = originalPrice;
      basket.items[existingItemIndex].updatedAt = new Date();
      if (metadata) {
        basket.items[existingItemIndex].metadata = { ...basket.items[existingItemIndex].metadata, ...metadata };
      }
    } else {
      // Add new item
      const newItem: BasketItem = {
        productId: new Types.ObjectId(productId),
        quantity,
        price,
        originalPrice,
        status: BasketItemStatus.ACTIVE,
        addedAt: new Date(),
        updatedAt: new Date(),
        metadata: metadata || {},
      };
      basket.items.push(newItem);
    }

    // Recalculate totals
    this.calculateBasketTotals(basket);
    basket.lastUpdated = new Date();

    return await this.basketModel.findByIdAndUpdate(basket._id, basket, { new: true }).exec();
  }

  async updateItemQuantity(userId: string, productId: string, quantity: number, metadata?: Record<string, any>): Promise<Basket> {
    const basket = await this.findByUserId(userId);
    if (!basket) {
      throw new Error('Basket not found');
    }

    const itemIndex = basket.items.findIndex(
      item => item.productId.toString() === productId
    );

    if (itemIndex === -1) {
      throw new Error('Item not found in basket');
    }

    basket.items[itemIndex].quantity = quantity;
    basket.items[itemIndex].updatedAt = new Date();
    if (metadata) {
      basket.items[itemIndex].metadata = { ...basket.items[itemIndex].metadata, ...metadata };
    }

    // Recalculate totals
    this.calculateBasketTotals(basket);
    basket.lastUpdated = new Date();

    return await this.basketModel.findByIdAndUpdate(basket._id, basket, { new: true }).exec();
  }

  async removeItem(userId: string, productId: string): Promise<Basket> {
    const basket = await this.findByUserId(userId);
    if (!basket) {
      throw new Error('Basket not found');
    }

    basket.items = basket.items.filter(
      item => item.productId.toString() !== productId
    );

    // Recalculate totals
    this.calculateBasketTotals(basket);
    basket.lastUpdated = new Date();

    return await this.basketModel.findByIdAndUpdate(basket._id, basket, { new: true }).exec();
  }

  async clearBasket(userId: string): Promise<Basket> {
    const basket = await this.findByUserId(userId);
    if (!basket) {
      throw new Error('Basket not found');
    }

    basket.items = [];
    basket.totalItems = 0;
    basket.subtotal = 0;
    basket.totalDiscount = 0;
    basket.total = 0;
    basket.lastUpdated = new Date();

    return await this.basketModel.findByIdAndUpdate(basket._id, basket, { new: true }).exec();
  }

  async updateItemStatus(userId: string, productId: string, status: BasketItemStatus): Promise<Basket> {
    const basket = await this.findByUserId(userId);
    if (!basket) {
      throw new Error('Basket not found');
    }

    const item = basket.items.find(
      item => item.productId.toString() === productId
    );

    if (!item) {
      throw new Error('Item not found in basket');
    }

    item.status = status;
    item.updatedAt = new Date();

    // Recalculate totals
    this.calculateBasketTotals(basket);
    basket.lastUpdated = new Date();

    return await this.basketModel.findByIdAndUpdate(basket._id, basket, { new: true }).exec();
  }

  async applyCoupon(userId: string, couponCode: string, discountAmount: number): Promise<Basket> {
    const basket = await this.findByUserId(userId);
    if (!basket) {
      throw new Error('Basket not found');
    }

    basket.appliedCoupons[couponCode] = {
      appliedAt: new Date(),
      discountAmount,
    };

    // Recalculate totals
    this.calculateBasketTotals(basket);
    basket.lastUpdated = new Date();

    return await this.basketModel.findByIdAndUpdate(basket._id, basket, { new: true }).exec();
  }

  async removeCoupon(userId: string, couponCode: string): Promise<Basket> {
    const basket = await this.findByUserId(userId);
    if (!basket) {
      throw new Error('Basket not found');
    }

    delete basket.appliedCoupons[couponCode];

    // Recalculate totals
    this.calculateBasketTotals(basket);
    basket.lastUpdated = new Date();

    return await this.basketModel.findByIdAndUpdate(basket._id, basket, { new: true }).exec();
  }

  async getBasketSummary(userId: string): Promise<{
    totalItems: number;
    subtotal: number;
    totalDiscount: number;
    total: number;
    uniqueProducts: number;
    isEmpty: boolean;
  }> {
    const basket = await this.findByUserId(userId);
    if (!basket) {
      return {
        totalItems: 0,
        subtotal: 0,
        totalDiscount: 0,
        total: 0,
        uniqueProducts: 0,
        isEmpty: true,
      };
    }

    const activeItems = basket.items.filter(item => item.status === BasketItemStatus.ACTIVE);
    const uniqueProducts = activeItems.length;

    return {
      totalItems: basket.totalItems,
      subtotal: basket.subtotal,
      totalDiscount: basket.totalDiscount,
      total: basket.total,
      uniqueProducts,
      isEmpty: uniqueProducts === 0,
    };
  }

  async getStatistics(): Promise<{
    totalBaskets: number;
    activeBaskets: number;
    averageItemsPerBasket: number;
    averageBasketValue: number;
    totalBasketValue: number;
    popularProducts: Array<{
      productId: string;
      totalQuantity: number;
      totalValue: number;
    }>;
  }> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      totalBaskets,
      activeBaskets,
      basketStats,
      popularProducts,
    ] = await Promise.all([
      this.basketModel.countDocuments().exec(),
      this.basketModel.countDocuments({ lastUpdated: { $gte: thirtyDaysAgo } }).exec(),
      this.basketModel.aggregate([
        {
          $group: {
            _id: null,
            totalValue: { $sum: '$total' },
            totalItems: { $sum: '$totalItems' },
            count: { $sum: 1 },
          },
        },
      ]).exec(),
      this.basketModel.aggregate([
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.productId',
            totalQuantity: { $sum: '$items.quantity' },
            totalValue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
          },
        },
        { $sort: { totalQuantity: -1 } },
        { $limit: 10 },
      ]).exec(),
    ]);

    const stats = basketStats[0] || { totalValue: 0, totalItems: 0, count: 0 };
    const averageBasketValue = stats.count > 0 ? stats.totalValue / stats.count : 0;
    const averageItemsPerBasket = stats.count > 0 ? stats.totalItems / stats.count : 0;

    return {
      totalBaskets,
      activeBaskets,
      averageItemsPerBasket: Math.round(averageItemsPerBasket * 100) / 100,
      averageBasketValue: Math.round(averageBasketValue * 100) / 100,
      totalBasketValue: stats.totalValue,
      popularProducts: popularProducts.map(product => ({
        productId: product._id.toString(),
        totalQuantity: product.totalQuantity,
        totalValue: product.totalValue,
      })),
    };
  }

  async findBasketsWithProduct(productId: string): Promise<Basket[]> {
    return await this.basketModel
      .find({ 'items.productId': new Types.ObjectId(productId) })
      .exec();
  }

  async updateProductPrices(productId: string, newPrice: number, newOriginalPrice: number): Promise<void> {
    await this.basketModel.updateMany(
      { 'items.productId': new Types.ObjectId(productId) },
      {
        $set: {
          'items.$.price': newPrice,
          'items.$.originalPrice': newOriginalPrice,
          'items.$.updatedAt': new Date(),
        },
      }
    ).exec();
  }

  private calculateBasketTotals(basket: Basket): void {
    const activeItems = basket.items.filter(item => item.status === BasketItemStatus.ACTIVE);
    
    let totalItems = 0;
    let subtotal = 0;
    let totalDiscount = 0;

    activeItems.forEach(item => {
      totalItems += item.quantity;
      const itemSubtotal = item.price * item.quantity;
      const itemOriginalTotal = item.originalPrice * item.quantity;
      subtotal += itemSubtotal;
      totalDiscount += itemOriginalTotal - itemSubtotal;
    });

    // Apply coupon discounts
    Object.values(basket.appliedCoupons).forEach((coupon: any) => {
      totalDiscount += coupon.discountAmount;
    });

    basket.totalItems = totalItems;
    basket.subtotal = subtotal;
    basket.totalDiscount = totalDiscount;
    basket.total = Math.max(0, subtotal - totalDiscount);
  }
} 