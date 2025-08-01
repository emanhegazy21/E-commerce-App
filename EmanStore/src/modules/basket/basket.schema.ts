import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type BasketDocument = Basket & Document;
export type BasketItemDocument = BasketItem & Document;

export enum BasketItemStatus {
  ACTIVE = 'ACTIVE',
  REMOVED = 'REMOVED',
  OUT_OF_STOCK = 'OUT_OF_STOCK',
}

@Schema({ _id: false })
export class BasketItem {
  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  productId: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  quantity: number;

  @Prop({ required: true, min: 0 })
  price: number;

  @Prop({ required: true, min: 0 })
  originalPrice: number;

  @Prop({ type: String, enum: BasketItemStatus, default: BasketItemStatus.ACTIVE })
  status: BasketItemStatus;

  @Prop({ default: Date.now })
  addedAt: Date;

  @Prop({ default: Date.now })
  updatedAt: Date;

  @Prop({ type: Object, default: {} })
  metadata: Record<string, any>;
}

@Schema({ timestamps: true })
export class Basket extends Document {
  _id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, unique: true })
  userId: Types.ObjectId;

  @Prop({ type: [BasketItem], default: [] })
  items: BasketItem[];

  @Prop({ default: 0 })
  totalItems: number;

  @Prop({ default: 0 })
  subtotal: number;

  @Prop({ default: 0 })
  totalDiscount: number;

  @Prop({ default: 0 })
  total: number;

  @Prop({ default: Date.now })
  lastUpdated: Date;

  @Prop({ type: Object, default: {} })
  appliedCoupons: Record<string, any>;

  @Prop({ type: Object, default: {} })
  metadata: Record<string, any>;

  createdAt: Date;
  updatedAt: Date;
}

export const BasketItemSchema = SchemaFactory.createForClass(BasketItem);
export const BasketSchema = SchemaFactory.createForClass(Basket);

// Indexes for better query performance
BasketSchema.index({ userId: 1 });
BasketSchema.index({ 'items.productId': 1 });
BasketSchema.index({ lastUpdated: -1 });
BasketSchema.index({ totalItems: -1 }); 