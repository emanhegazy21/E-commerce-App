import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type CategoryDocument = Category & Document;

export enum CategoryStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

@Schema({ timestamps: true })
export class Category extends Document {
  _id: Types.ObjectId;

  @Prop({ required: true, unique: true })
  name: string;

  @Prop({ required: true })
  description: string;

  @Prop({ type: String, enum: CategoryStatus, default: CategoryStatus.ACTIVE })
  status: CategoryStatus;

  @Prop({ type: Types.ObjectId, ref: 'Category' })
  parentId?: Types.ObjectId;

  @Prop({ type: [String], default: [] })
  images: string[];

  @Prop({ default: 0 })
  productCount: number;

  @Prop({ default: 0 })
  level: number;

  @Prop({ type: [String], default: [] })
  path: string[];

  @Prop({ default: true })
  isVisible: boolean;

  @Prop({ default: 0 })
  sortOrder: number;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;

  @Prop({ type: Object, default: {} })
  metadata: Record<string, any>;

  createdAt: Date;
  updatedAt: Date;
}

export const CategorySchema = SchemaFactory.createForClass(Category);

// Indexes for better query performance
CategorySchema.index({ name: 'text', description: 'text' });
CategorySchema.index({ parentId: 1 });
CategorySchema.index({ status: 1 });
CategorySchema.index({ level: 1 });
CategorySchema.index({ isVisible: 1 });
CategorySchema.index({ sortOrder: 1 });
CategorySchema.index({ path: 1 }); 