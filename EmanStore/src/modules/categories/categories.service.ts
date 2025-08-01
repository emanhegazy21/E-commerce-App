import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { Types } from 'mongoose';
import { CategoryRepository } from './category.repository';
import { Category, CategoryStatus } from './category.schema';
import {
  CreateCategoryDto,
  UpdateCategoryDto,
  CategoryResponseDto,
  CategoryWithChildrenResponseDto,
  CategoryQueryDto,
  CategoryStatisticsDto,
} from './category.model';

@Injectable()
export class CategoriesService {
  constructor(private readonly categoryRepository: CategoryRepository) {}

  async create(createCategoryDto: CreateCategoryDto, userId: string): Promise<CategoryResponseDto> {
    // Check if category name already exists
    const existingCategory = await this.categoryRepository.findByName(createCategoryDto.name);
    if (existingCategory) {
      throw new ConflictException('Category with this name already exists');
    }

    // Validate parent category if provided
    if (createCategoryDto.parentId) {
      const parentCategory = await this.categoryRepository.findById(createCategoryDto.parentId);
      if (!parentCategory) {
        throw new NotFoundException('Parent category not found');
      }
      if (parentCategory.status === CategoryStatus.INACTIVE) {
        throw new BadRequestException('Cannot create subcategory under inactive parent');
      }
    }

    const categoryData = {
      ...createCategoryDto,
      createdBy: new Types.ObjectId(userId),
      level: createCategoryDto.parentId ? 1 : 0,
      path: [],
      parentId: createCategoryDto.parentId ? new Types.ObjectId(createCategoryDto.parentId) : undefined,
    };

    const category = await this.categoryRepository.create(categoryData);

    // Update path after creation
    await this.categoryRepository.updatePath(category._id.toString());

    return this.mapToResponseDto(category);
  }

  async findAll(query: CategoryQueryDto): Promise<{ categories: CategoryResponseDto[]; total: number; page: number; limit: number }> {
    const { categories, total } = await this.categoryRepository.findAll(query);
    
    return {
      categories: categories.map(category => this.mapToResponseDto(category)),
      total,
      page: query.page || 1,
      limit: query.limit || 10,
    };
  }

  async findById(id: string): Promise<CategoryResponseDto> {
    const category = await this.categoryRepository.findById(id);
    if (!category) {
      throw new NotFoundException('Category not found');
    }

    return this.mapToResponseDto(category);
  }

  async findHierarchy(): Promise<CategoryWithChildrenResponseDto[]> {
    const hierarchy = await this.categoryRepository.findHierarchy();
    return hierarchy.map(category => this.mapToHierarchyResponseDto(category));
  }

  async findRootCategories(): Promise<CategoryResponseDto[]> {
    const categories = await this.categoryRepository.findRootCategories();
    return categories.map(category => this.mapToResponseDto(category));
  }

  async findChildren(parentId: string): Promise<CategoryResponseDto[]> {
    // Verify parent category exists
    const parentCategory = await this.categoryRepository.findById(parentId);
    if (!parentCategory) {
      throw new NotFoundException('Parent category not found');
    }

    const children = await this.categoryRepository.findChildren(parentId);
    return children.map(category => this.mapToResponseDto(category));
  }

  async update(id: string, updateCategoryDto: UpdateCategoryDto): Promise<CategoryResponseDto> {
    const category = await this.categoryRepository.findById(id);
    if (!category) {
      throw new NotFoundException('Category not found');
    }

    // Check if name is being changed and if it conflicts with existing category
    if (updateCategoryDto.name && updateCategoryDto.name !== category.name) {
      const existingCategory = await this.categoryRepository.findByName(updateCategoryDto.name);
      if (existingCategory && existingCategory._id.toString() !== id) {
        throw new ConflictException('Category with this name already exists');
      }
    }

    // Validate parent category if being changed
    if (updateCategoryDto.parentId && updateCategoryDto.parentId !== category.parentId?.toString()) {
      const parentCategory = await this.categoryRepository.findById(updateCategoryDto.parentId);
      if (!parentCategory) {
        throw new NotFoundException('Parent category not found');
      }
      if (parentCategory.status === CategoryStatus.INACTIVE) {
        throw new BadRequestException('Cannot move category under inactive parent');
      }

      // Prevent circular reference
      if (await this.wouldCreateCircularReference(id, updateCategoryDto.parentId)) {
        throw new BadRequestException('Cannot create circular reference in category hierarchy');
      }
    }

    const updateData = {
      ...updateCategoryDto,
      parentId: updateCategoryDto.parentId ? new Types.ObjectId(updateCategoryDto.parentId) : undefined,
    };

    const updatedCategory = await this.categoryRepository.update(id, updateData);
    if (!updatedCategory) {
      throw new NotFoundException('Category not found');
    }

    // Update path if parent changed
    if (updateCategoryDto.parentId && updateCategoryDto.parentId !== category.parentId?.toString()) {
      await this.categoryRepository.updatePath(id);
    }

    return this.mapToResponseDto(updatedCategory);
  }

  async delete(id: string): Promise<{ message: string }> {
    const category = await this.categoryRepository.findById(id);
    if (!category) {
      throw new NotFoundException('Category not found');
    }

    // Check if category has children
    const children = await this.categoryRepository.findChildren(id);
    if (children.length > 0) {
      throw new BadRequestException('Cannot delete category with subcategories. Please delete subcategories first.');
    }

    // Check if category has products
    if (category.productCount > 0) {
      throw new BadRequestException('Cannot delete category with products. Please remove or reassign products first.');
    }

    const deleted = await this.categoryRepository.delete(id);
    if (!deleted) {
      throw new NotFoundException('Category not found');
    }

    return { message: 'Category deleted successfully' };
  }

  async getStatistics(): Promise<CategoryStatisticsDto> {
    return await this.categoryRepository.getStatistics();
  }

  async searchCategories(searchTerm: string, limit: number = 10): Promise<CategoryResponseDto[]> {
    const categories = await this.categoryRepository.searchCategories(searchTerm, limit);
    return categories.map(category => this.mapToResponseDto(category));
  }

  async updateProductCount(categoryId: string, increment: boolean = true): Promise<void> {
    await this.categoryRepository.updateProductCount(categoryId, increment);
  }

  private async wouldCreateCircularReference(categoryId: string, newParentId: string): Promise<boolean> {
    let currentParentId = newParentId;
    
    while (currentParentId) {
      if (currentParentId === categoryId) {
        return true; // Circular reference detected
      }
      
      const parent = await this.categoryRepository.findById(currentParentId);
      if (!parent || !parent.parentId) {
        break; // Reached root category
      }
      
      currentParentId = parent.parentId.toString();
    }
    
    return false;
  }

  private mapToResponseDto(category: Category): CategoryResponseDto {
    return {
      _id: category._id.toString(),
      name: category.name,
      description: category.description,
      status: category.status,
      parentId: category.parentId?.toString(),
      images: category.images,
      productCount: category.productCount,
      level: category.level,
      path: category.path,
      isVisible: category.isVisible,
      sortOrder: category.sortOrder,
      createdBy: category.createdBy.toString(),
      metadata: category.metadata,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
    };
  }

  private mapToHierarchyResponseDto(category: any): CategoryWithChildrenResponseDto {
    return {
      ...this.mapToResponseDto(category),
      children: category.children?.map((child: any) => this.mapToHierarchyResponseDto(child)),
    };
  }
} 