import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, SortOrder } from 'mongoose';
import { Category, CategoryDocument } from './category.schema';
import { CategoryQueryDto } from './category.model';

@Injectable()
export class CategoryRepository {
  constructor(
    @InjectModel(Category.name) private categoryModel: Model<CategoryDocument>,
  ) {}

  async create(categoryData: Partial<Category>): Promise<Category> {
    const category = new this.categoryModel(categoryData);
    return await category.save();
  }

  async findById(id: string): Promise<Category | null> {
    return await this.categoryModel.findById(id).exec();
  }

  async findByName(name: string): Promise<Category | null> {
    return await this.categoryModel.findOne({ name }).exec();
  }

  async findAll(query: CategoryQueryDto = {}): Promise<{ categories: Category[]; total: number }> {
    const {
      search,
      parentId,
      status,
      isVisible,
      level,
      page = 1,
      limit = 10,
      sortBy = 'sortOrder',
      sortOrder = 'asc',
    } = query;

    const filter: any = {};

    if (search) {
      filter.$text = { $search: search };
    }

    if (parentId) {
      filter.parentId = new Types.ObjectId(parentId);
    } else if (parentId === null) {
      filter.parentId = { $exists: false };
    }

    if (status) {
      filter.status = status;
    }

    if (isVisible !== undefined) {
      filter.isVisible = isVisible;
    }

    if (level !== undefined) {
      filter.level = level;
    }

    const sortDirection: SortOrder = sortOrder === 'desc' ? -1 : 1;
    const sort: Record<string, SortOrder> = { [sortBy]: sortDirection };

    const skip = (page - 1) * limit;

    const [categories, total] = await Promise.all([
      this.categoryModel
        .find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .exec(),
      this.categoryModel.countDocuments(filter).exec(),
    ]);

    return { categories, total };
  }

  async findRootCategories(): Promise<Category[]> {
    return await this.categoryModel
      .find({ parentId: { $exists: false } })
      .sort({ sortOrder: 1, name: 1 })
      .exec();
  }

  async findChildren(parentId: string): Promise<Category[]> {
    return await this.categoryModel
      .find({ parentId: new Types.ObjectId(parentId) })
      .sort({ sortOrder: 1, name: 1 })
      .exec();
  }

  async findHierarchy(): Promise<Category[]> {
    const rootCategories = await this.findRootCategories();
    const hierarchy = [];

    for (const root of rootCategories) {
      const children = await this.findChildrenRecursive(root._id.toString());
      hierarchy.push({
        ...root.toObject(),
        children,
      });
    }

    return hierarchy;
  }

  private async findChildrenRecursive(parentId: string): Promise<any[]> {
    const children = await this.findChildren(parentId);
    const result = [];

    for (const child of children) {
      const grandChildren = await this.findChildrenRecursive(child._id.toString());
      result.push({
        ...child.toObject(),
        children: grandChildren,
      });
    }

    return result;
  }

  async update(id: string, updateData: Partial<Category>): Promise<Category | null> {
    return await this.categoryModel
      .findByIdAndUpdate(id, updateData, { new: true })
      .exec();
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.categoryModel.findByIdAndDelete(id).exec();
    return !!result;
  }

  async updateProductCount(categoryId: string, increment: boolean = true): Promise<void> {
    const change = increment ? 1 : -1;
    await this.categoryModel
      .findByIdAndUpdate(categoryId, { $inc: { productCount: change } })
      .exec();
  }

  async updatePath(categoryId: string): Promise<void> {
    const category = await this.findById(categoryId);
    if (!category) return;

    let path: string[] = [category.name];
    let level = 0;

    if (category.parentId) {
      const parent = await this.findById(category.parentId.toString());
      if (parent) {
        path = [...parent.path, category.name];
        level = parent.level + 1;
      }
    }

    await this.update(categoryId, { path, level });

    // Update children paths
    const children = await this.findChildren(categoryId);
    for (const child of children) {
      await this.updatePath(child._id.toString());
    }
  }

  async getStatistics(): Promise<{
    totalCategories: number;
    activeCategories: number;
    inactiveCategories: number;
    rootCategories: number;
    subCategories: number;
    categoriesWithProducts: number;
    averageProductsPerCategory: number;
  }> {
    const [
      totalCategories,
      activeCategories,
      inactiveCategories,
      rootCategories,
      subCategories,
      categoriesWithProducts,
      totalProducts,
    ] = await Promise.all([
      this.categoryModel.countDocuments().exec(),
      this.categoryModel.countDocuments({ status: 'ACTIVE' }).exec(),
      this.categoryModel.countDocuments({ status: 'INACTIVE' }).exec(),
      this.categoryModel.countDocuments({ parentId: { $exists: false } }).exec(),
      this.categoryModel.countDocuments({ parentId: { $exists: true } }).exec(),
      this.categoryModel.countDocuments({ productCount: { $gt: 0 } }).exec(),
      this.categoryModel.aggregate([
        { $group: { _id: null, total: { $sum: '$productCount' } } },
      ]).exec(),
    ]);

    const averageProductsPerCategory = totalProducts.length > 0 ? totalProducts[0].total / totalCategories : 0;

    return {
      totalCategories,
      activeCategories,
      inactiveCategories,
      rootCategories,
      subCategories,
      categoriesWithProducts,
      averageProductsPerCategory: Math.round(averageProductsPerCategory * 100) / 100,
    };
  }

  async findByIds(ids: string[]): Promise<Category[]> {
    const objectIds = ids.map(id => new Types.ObjectId(id));
    return await this.categoryModel.find({ _id: { $in: objectIds } }).exec();
  }

  async searchCategories(searchTerm: string, limit: number = 10): Promise<Category[]> {
    return await this.categoryModel
      .find({ $text: { $search: searchTerm } })
      .limit(limit)
      .exec();
  }
} 