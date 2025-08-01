import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { ProductsService } from './products.service';
import {
  IProduct,
  IProductWithCategory,
  CreateProductDto,
  UpdateProductDto,
  ProductQueryDto,
  ProductResponseDto,
  ProductWithCategoryResponseDto,
  ProductStatisticsDto,
} from './product.model';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { Role } from '@/common/guards/roles.guard';
import { ProductStatus } from './product.schema';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  // Public endpoints (no authentication required)
  @Get()
  @Public()
  @ApiOperation({ summary: 'Search and filter products' })
  @ApiResponse({
    status: 200,
    description: 'Products retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        products: {
          type: 'array',
          items: { $ref: '#/components/schemas/ProductWithCategoryResponseDto' },
        },
        total: { type: 'number' },
        page: { type: 'number' },
        limit: { type: 'number' },
        totalPages: { type: 'number' },
      },
    },
  })
  async searchProducts(@Query() query: ProductQueryDto): Promise<{
    products: IProductWithCategory[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    return this.productsService.searchProducts(query);
  }

  @Get('featured')
  @Public()
  @ApiOperation({ summary: 'Get featured products' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiResponse({
    status: 200,
    description: 'Featured products retrieved successfully',
    type: [ProductWithCategoryResponseDto],
  })
  async getFeaturedProducts(
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 10,
  ): Promise<IProductWithCategory[]> {
    return this.productsService.getFeaturedProducts(limit);
  }

  @Get('on-sale')
  @Public()
  @ApiOperation({ summary: 'Get products on sale' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiResponse({
    status: 200,
    description: 'On-sale products retrieved successfully',
    type: [ProductWithCategoryResponseDto],
  })
  async getOnSaleProducts(
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 10,
  ): Promise<IProductWithCategory[]> {
    return this.productsService.getOnSaleProducts(limit);
  }

  @Get('category/:categoryId')
  @Public()
  @ApiOperation({ summary: 'Get products by category' })
  @ApiParam({ name: 'categoryId', description: 'Category ID' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiResponse({
    status: 200,
    description: 'Products by category retrieved successfully',
    type: [ProductWithCategoryResponseDto],
  })
  async getProductsByCategory(
    @Param('categoryId') categoryId: string,
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 20,
  ): Promise<IProductWithCategory[]> {
    return this.productsService.getProductsByCategory(categoryId, limit);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get product by ID' })
  @ApiParam({ name: 'id', description: 'Product ID' })
  @ApiResponse({
    status: 200,
    description: 'Product retrieved successfully',
    type: ProductWithCategoryResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async getProductById(@Param('id') id: string): Promise<IProductWithCategory> {
    return this.productsService.getProductById(id);
  }

  @Get('search/suggestions')
  @Public()
  @ApiOperation({ summary: 'Get search suggestions' })
  @ApiQuery({ name: 'q', required: true, description: 'Search query' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 5 })
  @ApiResponse({
    status: 200,
    description: 'Search suggestions retrieved successfully',
    type: [String],
  })
  async getSearchSuggestions(
    @Query('q') query: string,
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 5,
  ): Promise<string[]> {
    return this.productsService.getSearchSuggestions(query, limit);
  }

  // Protected endpoints (authentication required)
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create new product (Admin only)' })
  @ApiResponse({
    status: 201,
    description: 'Product created successfully',
    type: ProductResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async createProduct(
    @Body() createProductDto: CreateProductDto,
    @CurrentUser() user: any,
  ): Promise<IProduct> {
    return this.productsService.createProduct(createProductDto, user._id);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update product' })
  @ApiParam({ name: 'id', description: 'Product ID' })
  @ApiResponse({
    status: 200,
    description: 'Product updated successfully',
    type: ProductResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Access denied' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async updateProduct(
    @Param('id') id: string,
    @Body() updateProductDto: UpdateProductDto,
    @CurrentUser() user: any,
  ): Promise<IProduct> {
    return this.productsService.updateProduct(id, updateProductDto, user._id, user.role);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete product' })
  @ApiParam({ name: 'id', description: 'Product ID' })
  @ApiResponse({
    status: 200,
    description: 'Product deleted successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Access denied' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async deleteProduct(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ): Promise<{ message: string }> {
    await this.productsService.deleteProduct(id, user._id, user.role);
    return { message: 'Product deleted successfully' };
  }

  // Admin-only endpoints
  @Get('admin/low-stock')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get low stock products (Admin only)' })
  @ApiQuery({ name: 'threshold', required: false, type: Number, example: 10 })
  @ApiResponse({
    status: 200,
    description: 'Low stock products retrieved successfully',
    type: [ProductResponseDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  async getLowStockProducts(
    @Query('threshold', new ParseIntPipe({ optional: true })) threshold: number = 10,
    @CurrentUser() user: any,
  ): Promise<IProduct[]> {
    return this.productsService.getLowStockProducts(threshold, user.role);
  }

  @Get('admin/statistics')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get product statistics (Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Product statistics retrieved successfully',
    type: ProductStatisticsDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  async getProductStatistics(@CurrentUser() user: any): Promise<ProductStatisticsDto> {
    return this.productsService.getProductStatistics(user.role);
  }

  @Put('admin/bulk/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Bulk update product status (Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Product status updated successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        updatedCount: { type: 'number' },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async bulkUpdateStatus(
    @Body() body: { productIds: string[]; status: ProductStatus },
    @CurrentUser() user: any,
  ): Promise<{ message: string; updatedCount: number }> {
    const updatedCount = await this.productsService.bulkUpdateProductStatus(
      body.productIds,
      body.status,
      user.role,
    );
    return { message: 'Product status updated successfully', updatedCount };
  }

  @Put('admin/bulk/featured')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Bulk update featured status (Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Featured status updated successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        updatedCount: { type: 'number' },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  async bulkUpdateFeatured(
    @Body() body: { productIds: string[]; isFeatured: boolean },
    @CurrentUser() user: any,
  ): Promise<{ message: string; updatedCount: number }> {
    const updatedCount = await this.productsService.bulkUpdateFeatured(
      body.productIds,
      body.isFeatured,
      user.role,
    );
    return { message: 'Featured status updated successfully', updatedCount };
  }

  @Put('admin/:id/stock')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update product stock quantity (Admin only)' })
  @ApiParam({ name: 'id', description: 'Product ID' })
  @ApiResponse({
    status: 200,
    description: 'Stock quantity updated successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async updateStockQuantity(
    @Param('id') id: string,
    @Body() body: { quantity: number },
    @CurrentUser() user: any,
  ): Promise<{ message: string }> {
    await this.productsService.updateStockQuantity(id, body.quantity, user.role);
    return { message: 'Stock quantity updated successfully' };
  }
} 