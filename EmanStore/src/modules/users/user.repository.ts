import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from './user.schema';
import { Address, AddressDocument } from './address.schema';
import { IUser, IUserResponse, IAddress } from './user.model';

@Injectable()
export class UserRepository {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Address.name) private addressModel: Model<AddressDocument>,
  ) {}

  // User operations
  async findById(id: string): Promise<IUserResponse | null> {
    const user = await this.userModel.findById(id).exec();
    return user ? this.toUserResponse(user) : null;
  }

  async findByIdWithPassword(id: string): Promise<IUser | null> {
    const user = await this.userModel.findById(id).exec();
    return user ? (user.toObject() as unknown as IUser) : null;
  }

  async findByEmail(email: string): Promise<IUser | null> {
    const user = await this.userModel.findOne({ email }).exec();
    return user ? (user.toObject() as unknown as IUser) : null;
  }

  async updateById(id: string, updateData: Partial<IUser>): Promise<IUserResponse | null> {
    const user = await this.userModel
      .findByIdAndUpdate(id, updateData, { new: true })
      .exec();
    return user ? this.toUserResponse(user) : null;
  }

  async findActiveUsers(): Promise<IUserResponse[]> {
    const users = await this.userModel.find({ isActive: true }).exec();
    return users.map(user => this.toUserResponse(user));
  }

  async deactivateUser(id: string): Promise<boolean> {
    const result = await this.userModel
      .findByIdAndUpdate(id, { isActive: false })
      .exec();
    return !!result;
  }

  async updateLastLogin(id: string): Promise<void> {
    await this.userModel
      .findByIdAndUpdate(id, { lastLoginAt: new Date() })
      .exec();
  }

  // Address operations
  async findAddressesByUserId(userId: string): Promise<IAddress[]> {
    const addresses = await this.addressModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ isDefault: -1, createdAt: -1 })
      .exec();
    return addresses.map(address => (address.toObject() as unknown as IAddress));
  }

  async findAddressById(addressId: string): Promise<IAddress | null> {
    const address = await this.addressModel.findById(addressId).exec();
    return address ? (address.toObject() as unknown as IAddress) : null;
  }

  async createAddress(addressData: Partial<IAddress>): Promise<IAddress> {
    const address = new this.addressModel(addressData);
    const savedAddress = await address.save();
    return savedAddress.toObject() as unknown as IAddress;
  }

  async updateAddress(addressId: string, updateData: Partial<IAddress>): Promise<IAddress | null> {
    const address = await this.addressModel
      .findByIdAndUpdate(addressId, updateData, { new: true })
      .exec();
    return address ? (address.toObject() as unknown as IAddress) : null;
  }

  async deleteAddress(addressId: string): Promise<boolean> {
    const result = await this.addressModel.findByIdAndDelete(addressId).exec();
    return !!result;
  }

  async setDefaultAddress(userId: string, addressId: string, type: string): Promise<void> {
    // Remove default flag from all addresses of this type for the user
    await this.addressModel.updateMany(
      { userId: new Types.ObjectId(userId), type },
      { isDefault: false }
    ).exec();

    // Set the specified address as default
    await this.addressModel.findByIdAndUpdate(addressId, { isDefault: true }).exec();
  }

  async findDefaultAddress(userId: string, type: string): Promise<IAddress | null> {
    const address = await this.addressModel
      .findOne({ 
        userId: new Types.ObjectId(userId), 
        type, 
        isDefault: true 
      })
      .exec();
    return address ? (address.toObject() as unknown as IAddress) : null;
  }

  private toUserResponse(user: UserDocument): IUserResponse {
    const userObj = user.toObject();
    const { password, ...userResponse } = userObj;
    return userResponse as IUserResponse;
  }
} 