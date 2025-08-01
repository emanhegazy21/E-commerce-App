import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ProductDocument = Product & Document;

export enum ProductStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  OUT_OF_STOCK = 'OUT_OF_STOCK',
  DISCONTINUED = 'DISCONTINUED',
}

@Schema({ _id: false })
export class ProductDimensions {
  @Prop({ required: true, min: 0 })
  length: number;

  @Prop({ required: true, min: 0 })
  width: number;

  @Prop({ required: true, min: 0 })
  height: number;
}

@Schema({ timestamps: true })
export class Product {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  description: string;

  @Prop({ required: true, min: 0 })
  price: number;

  @Prop({ required: true, min: 0 })
  originalPrice: number;

  @Prop({ required: true, min: 0 })
  stockQuantity: number;

  @Prop({ required: true, min: 0 })
  minStockLevel: number;

  @Prop({ type: String, enum: ProductStatus, default: ProductStatus.ACTIVE })
  status: ProductStatus;

  @Prop({ type: [String], default: [] })
  images: string[];

  @Prop({ type: [String], default: [] })
  tags: string[];

  @Prop({ type: Types.ObjectId, ref: 'Category', required: true })
  categoryId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;

  @Prop({ default: 0 })
  averageRating: number;

  @Prop({ default: 0 })
  totalReviews: number;

  @Prop({ default: 0 })
  totalSold: number;

  @Prop()
  sku: string;

  @Prop()
  weight?: number;

  @Prop({ type: ProductDimensions })
  dimensions?: ProductDimensions;

  @Prop({ type: Object, default: {} })
  specifications: Record<string, any>;

  @Prop({ default: true })
  isFeatured: boolean;

  @Prop({ default: false })
  isOnSale: boolean;

  @Prop()
  saleEndDate?: Date;
}

export const ProductDimensionsSchema = SchemaFactory.createForClass(ProductDimensions);
export const ProductSchema = SchemaFactory.createForClass(Product);

// Indexes for better query performance
ProductSchema.index({ name: 'text', description: 'text' });
ProductSchema.index({ categoryId: 1 });
ProductSchema.index({ status: 1 });
ProductSchema.index({ price: 1 });
ProductSchema.index({ isFeatured: 1 });
ProductSchema.index({ isOnSale: 1 });
ProductSchema.index({ averageRating: -1 });
ProductSchema.index({ totalSold: -1 }); 