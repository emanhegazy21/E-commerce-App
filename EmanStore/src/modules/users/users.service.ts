import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { UserRepository } from './user.repository';
import {
  IUserResponse,
  IAddress,
  UpdateUserProfileDto,
  CreateAddressDto,
  UpdateAddressDto,
} from './user.model';
import { Role } from '@/common/guards/roles.guard';

@Injectable()
export class UsersService {
  constructor(private readonly userRepository: UserRepository) {}

  // User operations
  async getUserProfile(userId: string): Promise<IUserResponse> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async updateUserProfile(userId: string, updateDto: UpdateUserProfileDto): Promise<IUserResponse> {
    // Convert dateOfBirth string to Date if provided
    const updateData: any = { ...updateDto };
    if (updateDto.dateOfBirth) {
      updateData.dateOfBirth = new Date(updateDto.dateOfBirth);
    }

    const user = await this.userRepository.updateById(userId, updateData);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async getAllUsers(currentUser: any): Promise<IUserResponse[]> {
    // Only admins can view all users
    if (currentUser.role !== Role.ADMIN) {
      throw new ForbiddenException('Access denied. Admin role required.');
    }
    return this.userRepository.findActiveUsers();
  }

  async deactivateUser(userId: string, currentUser: any): Promise<boolean> {
    // Only admins can deactivate users
    if (currentUser.role !== Role.ADMIN) {
      throw new ForbiddenException('Access denied. Admin role required.');
    }

    // Prevent admin from deactivating themselves
    if (currentUser._id === userId) {
      throw new BadRequestException('Cannot deactivate your own account');
    }

    const success = await this.userRepository.deactivateUser(userId);
    if (!success) {
      throw new NotFoundException('User not found');
    }
    return success;
  }

  async updateLastLogin(userId: string): Promise<void> {
    await this.userRepository.updateLastLogin(userId);
  }

  // Address operations
  async getUserAddresses(userId: string): Promise<IAddress[]> {
    return this.userRepository.findAddressesByUserId(userId);
  }

  async getAddressById(addressId: string, userId: string): Promise<IAddress> {
    const address = await this.userRepository.findAddressById(addressId);
    if (!address) {
      throw new NotFoundException('Address not found');
    }

    // Ensure user can only access their own addresses
    if (address.userId !== userId) {
      throw new ForbiddenException('Access denied. You can only view your own addresses.');
    }

    return address;
  }

  async createAddress(userId: string, createAddressDto: CreateAddressDto): Promise<IAddress> {
    const addressData = {
      ...createAddressDto,
      userId,
    };

    const address = await this.userRepository.createAddress(addressData);

    // If this is set as default, update other addresses
    if (createAddressDto.isDefault) {
      await this.userRepository.setDefaultAddress(userId, address._id, address.type);
    }

    return address;
  }

  async updateAddress(
    addressId: string,
    userId: string,
    updateAddressDto: UpdateAddressDto,
  ): Promise<IAddress> {
    // Verify address exists and belongs to user
    const existingAddress = await this.userRepository.findAddressById(addressId);
    if (!existingAddress) {
      throw new NotFoundException('Address not found');
    }

    if (existingAddress.userId !== userId) {
      throw new ForbiddenException('Access denied. You can only update your own addresses.');
    }

    const address = await this.userRepository.updateAddress(addressId, updateAddressDto);
    if (!address) {
      throw new NotFoundException('Address not found');
    }

    // If this is set as default, update other addresses
    if (updateAddressDto.isDefault) {
      await this.userRepository.setDefaultAddress(userId, addressId, address.type);
    }

    return address;
  }

  async deleteAddress(addressId: string, userId: string): Promise<boolean> {
    // Verify address exists and belongs to user
    const existingAddress = await this.userRepository.findAddressById(addressId);
    if (!existingAddress) {
      throw new NotFoundException('Address not found');
    }

    if (existingAddress.userId !== userId) {
      throw new ForbiddenException('Access denied. You can only delete your own addresses.');
    }

    const success = await this.userRepository.deleteAddress(addressId);
    if (!success) {
      throw new NotFoundException('Address not found');
    }

    return success;
  }

  async setDefaultAddress(addressId: string, userId: string): Promise<void> {
    // Verify address exists and belongs to user
    const existingAddress = await this.userRepository.findAddressById(addressId);
    if (!existingAddress) {
      throw new NotFoundException('Address not found');
    }

    if (existingAddress.userId !== userId) {
      throw new ForbiddenException('Access denied. You can only set default for your own addresses.');
    }

    await this.userRepository.setDefaultAddress(userId, addressId, existingAddress.type);
  }

  async getDefaultAddress(userId: string, type: string): Promise<IAddress | null> {
    return this.userRepository.findDefaultAddress(userId, type);
  }
} 