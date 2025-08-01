import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './user.schema';
import { IUser, IUserResponse } from './user.model';

@Injectable()
export class UserRepository {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  async create(userData: Partial<IUser>): Promise<IUserResponse> {
    const user = new this.userModel(userData);
    const savedUser = await user.save();
    return this.toUserResponse(savedUser);
  }

  async findByEmail(email: string): Promise<IUser | null> {
    const user = await this.userModel.findOne({ email }).exec();
    return user ? (user.toObject() as unknown as IUser) : null;
  }

  async findById(id: string): Promise<IUserResponse | null> {
    const user = await this.userModel.findById(id).exec();
    return user ? this.toUserResponse(user) : null;
  }

  async findByIdWithPassword(id: string): Promise<IUser | null> {
    const user = await this.userModel.findById(id).exec();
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

  private toUserResponse(user: UserDocument): IUserResponse {
    const userObj = user.toObject();
    const { password, ...userResponse } = userObj;
    return userResponse as IUserResponse;
  }
} 