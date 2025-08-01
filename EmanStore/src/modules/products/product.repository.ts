import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Product, ProductDocument } from './product.schema';
import { IProduct, IProductWithCategory, ProductQueryDto, ProductStatisticsDto } from './product.model';

// Interface for database operations (with ObjectId types)
interface IProductCreate {
  name: string;
  description: string;
  price: number;
  originalPrice: number;
  stockQuantity: number;
  minStockLevel: number;
  status?: string;
  images?: string[];
  tags?: string[];
  categoryId: Types.ObjectId;
  createdBy: Types.ObjectId;
  averageRating?: number;
  totalReviews?: number;
  totalSold?: number;
  sku?: string;
  weight?: number;
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };
  specifications?: Record<string, any>;
  isFeatured?: boolean;
  isOnSale?: boolean;
  saleEndDate?: Date;
}

interface IProductUpdate {
  name?: string;
  description?: string;
  price?: number;
  originalPrice?: number;
  stockQuantity?: number;
  minStockLevel?: number;
  status?: string;
  images?: string[];
  tags?: string[];
  categoryId?: Types.ObjectId;
  averageRating?: number;
  totalReviews?: number;
  totalSold?: number;
  sku?: string;
  weight?: number;
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };
  specifications?: Record<string, any>;
  isFeatured?: boolean;
  isOnSale?: boolean;
  saleEndDate?: Date;
}

@Injectable()
export class ProductRepository {
  constructor(
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
  ) {}

  // Basic CRUD operations
  async create(productData: IProductCreate): Promise<IProduct> {
    const product = new this.productModel(productData);
    const savedProduct = await product.save();
    return this.mapToIProduct(savedProduct);
  }

  async findById(id: string): Promise<IProduct | null> {
    const product = await this.productModel.findById(id).exec();
    return product ? this.mapToIProduct(product) : null;
  }

  async findByIdWithCategory(id: string): Promise<IProductWithCategory | null> {
    const product = await this.productModel
      .findById(id)
      .populate('categoryId', 'name description')
      .exec();
    
    if (!product) return null;

    const productObj = product.toObject() as any;
    return {
      ...this.mapToIProduct(product),
      category: {
        _id: productObj.categoryId._id.toString(),
        name: productObj.categoryId.name,
        description: productObj.categoryId.description,
      },
    } as IProductWithCategory;
  }

  async updateById(id: string, updateData: IProductUpdate): Promise<IProduct | null> {
    const product = await this.productModel
      .findByIdAndUpdate(id, updateData, { new: true })
      .exec();
    return product ? this.mapToIProduct(product) : null;
  }

  async deleteById(id: string): Promise<boolean> {
    const result = await this.productModel.findByIdAndDelete(id).exec();
    return !!result;
  }

  // Search and filtering operations
  async searchProducts(query: ProductQueryDto): Promise<{
    products: IProductWithCategory[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const {
      search,
      categoryId,
      status,
      minPrice,
      maxPrice,
      isFeatured,
      isOnSale,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 10,
    } = query;

    // Build filter object
    const filter: any = {};

    if (search) {
      filter.$text = { $search: search };
    }

    if (categoryId) {
      filter.categoryId = new Types.ObjectId(categoryId);
    }

    if (status) {
      filter.status = status;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined) filter.price.$gte = minPrice;
      if (maxPrice !== undefined) filter.price.$lte = maxPrice;
    }

    if (isFeatured !== undefined) {
      filter.isFeatured = isFeatured;
    }

    if (isOnSale !== undefined) {
      filter.isOnSale = isOnSale;
    }

    // Build sort object
    const sort: any = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      this.productModel
        .find(filter)
        .populate('categoryId', 'name description')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .exec(),
      this.productModel.countDocuments(filter).exec(),
    ]);

    const totalPages = Math.ceil(total / limit);

    const mappedProducts = products.map(product => {
      const productObj = product.toObject() as any;
      return {
        ...this.mapToIProduct(product),
        category: {
          _id: productObj.categoryId._id.toString(),
          name: productObj.categoryId.name,
          description: productObj.categoryId.description,
        },
      } as IProductWithCategory;
    });

    return {
      products: mappedProducts,
      total,
      page,
      limit,
      totalPages,
    };
  }

  async findFeaturedProducts(limit: number = 10): Promise<IProductWithCategory[]> {
    const products = await this.productModel
      .find({ isFeatured: true, status: 'ACTIVE' })
      .populate('categoryId', 'name description')
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();

    return products.map(product => {
      const productObj = product.toObject() as any;
      return {
        ...this.mapToIProduct(product),
        category: {
          _id: productObj.categoryId._id.toString(),
          name: productObj.categoryId.name,
          description: productObj.categoryId.description,
        },
      } as IProductWithCategory;
    });
  }

  async findOnSaleProducts(limit: number = 10): Promise<IProductWithCategory[]> {
    const products = await this.productModel
      .find({ isOnSale: true, status: 'ACTIVE' })
      .populate('categoryId', 'name description')
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();

    return products.map(product => {
      const productObj = product.toObject() as any;
      return {
        ...this.mapToIProduct(product),
        category: {
          _id: productObj.categoryId._id.toString(),
          name: productObj.categoryId.name,
          description: productObj.categoryId.description,
        },
      } as IProductWithCategory;
    });
  }

  async findByCategory(categoryId: string, limit: number = 20): Promise<IProductWithCategory[]> {
    const products = await this.productModel
      .find({ categoryId: new Types.ObjectId(categoryId), status: 'ACTIVE' })
      .populate('categoryId', 'name description')
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();

    return products.map(product => {
      const productObj = product.toObject() as any;
      return {
        ...this.mapToIProduct(product),
        category: {
          _id: productObj.categoryId._id.toString(),
          name: productObj.categoryId.name,
          description: productObj.categoryId.description,
        },
      } as IProductWithCategory;
    });
  }

  async findLowStockProducts(threshold: number = 10): Promise<IProduct[]> {
    const products = await this.productModel
      .find({ stockQuantity: { $lte: threshold } })
      .sort({ stockQuantity: 1 })
      .exec();

    return products.map(product => this.mapToIProduct(product));
  }

  async getStatistics(): Promise<ProductStatisticsDto> {
    const [
      totalProducts,
      activeProducts,
      outOfStockProducts,
      featuredProducts,
      onSaleProducts,
      totalValue,
    ] = await Promise.all([
      this.productModel.countDocuments().exec(),
      this.productModel.countDocuments({ status: 'ACTIVE' }).exec(),
      this.productModel.countDocuments({ stockQuantity: 0 }).exec(),
      this.productModel.countDocuments({ isFeatured: true }).exec(),
      this.productModel.countDocuments({ isOnSale: true }).exec(),
      this.productModel.aggregate([
        { $group: { _id: null, total: { $sum: { $multiply: ['$price', '$stockQuantity'] } } } },
      ]).exec(),
    ]);

    return {
      totalProducts,
      activeProducts,
      outOfStockProducts,
      featuredProducts,
      onSaleProducts,
      totalValue: totalValue.length > 0 ? totalValue[0].total : 0,
    };
  }

  async updateStockQuantity(productId: string, quantity: number): Promise<boolean> {
    const result = await this.productModel
      .findByIdAndUpdate(productId, { stockQuantity: quantity })
      .exec();
    return !!result;
  }

  async updateRating(productId: string, averageRating: number, totalReviews: number): Promise<boolean> {
    const result = await this.productModel
      .findByIdAndUpdate(productId, { averageRating, totalReviews })
      .exec();
    return !!result;
  }

  async updateTotalSold(productId: string, quantity: number): Promise<boolean> {
    const result = await this.productModel
      .findByIdAndUpdate(productId, { $inc: { totalSold: quantity } })
      .exec();
    return !!result;
  }

  async getSearchSuggestions(query: string, limit: number = 5): Promise<string[]> {
    const products = await this.productModel
      .find({ $text: { $search: query } })
      .select('name')
      .limit(limit)
      .exec();

    return products.map(product => product.name);
  }

  async bulkUpdateStatus(productIds: string[], status: string): Promise<number> {
    const result = await this.productModel
      .updateMany(
        { _id: { $in: productIds.map(id => new Types.ObjectId(id)) } },
        { status }
      )
      .exec();
    return result.modifiedCount;
  }

  async bulkUpdateFeatured(productIds: string[], isFeatured: boolean): Promise<number> {
    const result = await this.productModel
      .updateMany(
        { _id: { $in: productIds.map(id => new Types.ObjectId(id)) } },
        { isFeatured }
      )
      .exec();
    return result.modifiedCount;
  }

  private mapToIProduct(product: any): IProduct {
    return {
      _id: product._id.toString(),
      name: product.name,
      description: product.description,
      price: product.price,
      originalPrice: product.originalPrice,
      stockQuantity: product.stockQuantity,
      minStockLevel: product.minStockLevel,
      status: product.status,
      images: product.images,
      tags: product.tags,
      categoryId: product.categoryId.toString(),
      createdBy: product.createdBy.toString(),
      averageRating: product.averageRating,
      totalReviews: product.totalReviews,
      totalSold: product.totalSold,
      sku: product.sku,
      weight: product.weight,
      dimensions: product.dimensions,
      specifications: product.specifications,
      isFeatured: product.isFeatured,
      isOnSale: product.isOnSale,
      saleEndDate: product.saleEndDate,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };
  }
} 