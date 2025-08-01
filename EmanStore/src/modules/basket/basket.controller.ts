import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  Request,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { BasketService } from './basket.service';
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
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/guards/roles.guard';

@ApiTags('basket')
@Controller('basket')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class BasketController {
  constructor(private readonly basketService: BasketService) {}

  @Get()
  @ApiOperation({ summary: 'Get user basket' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Basket retrieved successfully',
    type: BasketResponseDto,
  })
  async getBasket(
    @Request() req,
    @Query() query: BasketQueryDto,
  ): Promise<BasketResponseDto> {
    return await this.basketService.getBasket(req.user.userId, query);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Get basket summary' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Basket summary retrieved successfully',
    type: BasketSummaryDto,
  })
  async getBasketSummary(@Request() req): Promise<BasketSummaryDto> {
    return await this.basketService.getBasketSummary(req.user.userId);
  }

  @Post('items')
  @ApiOperation({ summary: 'Add item to basket' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Item added to basket successfully',
    type: BasketResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Product not found',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid quantity or insufficient stock',
  })
  async addItem(
    @Body() addItemDto: AddItemToBasketDto,
    @Request() req,
  ): Promise<BasketResponseDto> {
    return await this.basketService.addItem(req.user.userId, addItemDto);
  }

  @Patch('items')
  @ApiOperation({ summary: 'Update item quantity in basket' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Item quantity updated successfully',
    type: BasketResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Product not found',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid quantity or insufficient stock',
  })
  async updateItemQuantity(
    @Body() updateItemDto: UpdateBasketItemDto,
    @Request() req,
  ): Promise<BasketResponseDto> {
    return await this.basketService.updateItemQuantity(req.user.userId, updateItemDto);
  }

  @Delete('items')
  @ApiOperation({ summary: 'Remove item from basket' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Item removed from basket successfully',
    type: BasketResponseDto,
  })
  async removeItem(
    @Body() removeItemDto: RemoveItemFromBasketDto,
    @Request() req,
  ): Promise<BasketResponseDto> {
    return await this.basketService.removeItem(req.user.userId, removeItemDto);
  }

  @Delete('clear')
  @ApiOperation({ summary: 'Clear basket' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Basket cleared successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
      },
    },
  })
  async clearBasket(
    @Body() clearBasketDto: ClearBasketDto,
    @Request() req,
  ): Promise<{ message: string }> {
    return await this.basketService.clearBasket(req.user.userId, clearBasketDto);
  }

  @Post('coupons')
  @ApiOperation({ summary: 'Apply coupon to basket' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Coupon applied successfully',
    type: BasketResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Basket not found',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid coupon code',
  })
  async applyCoupon(
    @Body() applyCouponDto: ApplyCouponDto,
    @Request() req,
  ): Promise<BasketResponseDto> {
    return await this.basketService.applyCoupon(req.user.userId, applyCouponDto);
  }

  @Delete('coupons')
  @ApiOperation({ summary: 'Remove coupon from basket' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Coupon removed successfully',
    type: BasketResponseDto,
  })
  async removeCoupon(
    @Body() removeCouponDto: RemoveCouponDto,
    @Request() req,
  ): Promise<BasketResponseDto> {
    return await this.basketService.removeCoupon(req.user.userId, removeCouponDto);
  }

  @Get('validate')
  @ApiOperation({ summary: 'Validate basket items' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Basket validation completed',
    schema: {
      type: 'object',
      properties: {
        validItems: {
          type: 'array',
          items: { $ref: '#/components/schemas/BasketItemResponseDto' },
        },
        invalidItems: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              productId: { type: 'string' },
              reason: { type: 'string' },
              suggestedAction: { type: 'string' },
            },
          },
        },
      },
    },
  })
  async validateBasketItems(@Request() req): Promise<{
    validItems: BasketItemResponseDto[];
    invalidItems: Array<{
      productId: string;
      reason: string;
      suggestedAction: string;
    }>;
  }> {
    return await this.basketService.validateBasketItems(req.user.userId);
  }

  @Get('statistics')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.MANAGER)
  @ApiOperation({ summary: 'Get basket statistics (Admin/Manager only)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Basket statistics retrieved successfully',
    type: BasketStatisticsDto,
  })
  async getStatistics(): Promise<BasketStatisticsDto> {
    return await this.basketService.getStatistics();
  }
} 