import {
  Controller,
  Get,
  Put,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { UsersService } from './users.service';
import {
  IUserResponse,
  IAddress,
  UpdateUserProfileDto,
  CreateAddressDto,
  UpdateAddressDto,
  UserResponseDto,
  AddressResponseDto,
} from './user.model';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { Role } from '@/common/guards/roles.guard';
import { AddressType } from './address.schema';

@ApiTags('users')
@Controller('users')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // User Profile endpoints
  @Get('profile')
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({
    status: 200,
    description: 'User profile retrieved successfully',
    type: UserResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getProfile(@CurrentUser() user: any): Promise<IUserResponse> {
    return this.usersService.getUserProfile(user._id);
  }

  @Put('profile')
  @ApiOperation({ summary: 'Update current user profile' })
  @ApiResponse({
    status: 200,
    description: 'User profile updated successfully',
    type: UserResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async updateProfile(
    @CurrentUser() user: any,
    @Body() updateDto: UpdateUserProfileDto,
  ): Promise<IUserResponse> {
    return this.usersService.updateUserProfile(user._id, updateDto);
  }

  // Admin endpoints
  @Get()
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Get all users (Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Users retrieved successfully',
    type: [UserResponseDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  async getAllUsers(@CurrentUser() user: any): Promise<IUserResponse[]> {
    return this.usersService.getAllUsers(user);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Deactivate user (Admin only)' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({
    status: 200,
    description: 'User deactivated successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async deactivateUser(
    @Param('id') userId: string,
    @CurrentUser() user: any,
  ): Promise<{ message: string }> {
    await this.usersService.deactivateUser(userId, user);
    return { message: 'User deactivated successfully' };
  }

  // Address endpoints
  @Get('addresses')
  @ApiOperation({ summary: 'Get user addresses' })
  @ApiResponse({
    status: 200,
    description: 'Addresses retrieved successfully',
    type: [AddressResponseDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getUserAddresses(@CurrentUser() user: any): Promise<IAddress[]> {
    return this.usersService.getUserAddresses(user._id);
  }

  @Get('addresses/:id')
  @ApiOperation({ summary: 'Get address by ID' })
  @ApiParam({ name: 'id', description: 'Address ID' })
  @ApiResponse({
    status: 200,
    description: 'Address retrieved successfully',
    type: AddressResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Access denied' })
  @ApiResponse({ status: 404, description: 'Address not found' })
  async getAddressById(
    @Param('id') addressId: string,
    @CurrentUser() user: any,
  ): Promise<IAddress> {
    return this.usersService.getAddressById(addressId, user._id);
  }

  @Post('addresses')
  @ApiOperation({ summary: 'Create new address' })
  @ApiResponse({
    status: 201,
    description: 'Address created successfully',
    type: AddressResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async createAddress(
    @CurrentUser() user: any,
    @Body() createAddressDto: CreateAddressDto,
  ): Promise<IAddress> {
    return this.usersService.createAddress(user._id, createAddressDto);
  }

  @Put('addresses/:id')
  @ApiOperation({ summary: 'Update address' })
  @ApiParam({ name: 'id', description: 'Address ID' })
  @ApiResponse({
    status: 200,
    description: 'Address updated successfully',
    type: AddressResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Access denied' })
  @ApiResponse({ status: 404, description: 'Address not found' })
  async updateAddress(
    @Param('id') addressId: string,
    @CurrentUser() user: any,
    @Body() updateAddressDto: UpdateAddressDto,
  ): Promise<IAddress> {
    return this.usersService.updateAddress(addressId, user._id, updateAddressDto);
  }

  @Delete('addresses/:id')
  @ApiOperation({ summary: 'Delete address' })
  @ApiParam({ name: 'id', description: 'Address ID' })
  @ApiResponse({
    status: 200,
    description: 'Address deleted successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Access denied' })
  @ApiResponse({ status: 404, description: 'Address not found' })
  async deleteAddress(
    @Param('id') addressId: string,
    @CurrentUser() user: any,
  ): Promise<{ message: string }> {
    await this.usersService.deleteAddress(addressId, user._id);
    return { message: 'Address deleted successfully' };
  }

  @Put('addresses/:id/default')
  @ApiOperation({ summary: 'Set address as default' })
  @ApiParam({ name: 'id', description: 'Address ID' })
  @ApiResponse({
    status: 200,
    description: 'Address set as default successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Access denied' })
  @ApiResponse({ status: 404, description: 'Address not found' })
  async setDefaultAddress(
    @Param('id') addressId: string,
    @CurrentUser() user: any,
  ): Promise<{ message: string }> {
    await this.usersService.setDefaultAddress(addressId, user._id);
    return { message: 'Address set as default successfully' };
  }

  @Get('addresses/default/:type')
  @ApiOperation({ summary: 'Get default address by type' })
  @ApiParam({ name: 'type', enum: AddressType, description: 'Address type' })
  @ApiResponse({
    status: 200,
    description: 'Default address retrieved successfully',
    type: AddressResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Default address not found' })
  async getDefaultAddress(
    @Param('type') type: AddressType,
    @CurrentUser() user: any,
  ): Promise<IAddress | null> {
    return this.usersService.getDefaultAddress(user._id, type);
  }
} 