import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type OrderDocument = Order & Document;
export type OrderItemDocument = OrderItem & Document;

export enum OrderStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  PROCESSING = 'PROCESSING',
  SHIPPED = 'SHIPPED',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
  REFUNDED = 'REFUNDED',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

export enum PaymentMethod {
  CASH = 'CASH',
  CARD = 'CARD',
  BANK_TRANSFER = 'BANK_TRANSFER',
}

export enum DeliveryMethod {
  STANDARD = 'STANDARD',
  EXPRESS = 'EXPRESS',
}

// Egyptian governorates
export enum EgyptianGovernorate {
  CAIRO = 'CAIRO',
  GIZA = 'GIZA',
  ALEXANDRIA = 'ALEXANDRIA',
  ASWAN = 'ASWAN',
  ASYUT = 'ASYUT',
  BEHEIRA = 'BEHEIRA',
  BENI_SUEF = 'BENI_SUEF',
  DAKAHLIA = 'DAKAHLIA',
  DAMIETTA = 'DAMIETTA',
  FAYOUM = 'FAYOUM',
  GHARBIA = 'GHARBIA',
  ISMAILIA = 'ISMAILIA',
  KAFR_EL_SHEIKH = 'KAFR_EL_SHEIKH',
  LUXOR = 'LUXOR',
  MATRUH = 'MATRUH',
  MINYA = 'MINYA',
  MONUFIA = 'MONUFIA',
  NEW_VALLEY = 'NEW_VALLEY',
  NORTH_SINAI = 'NORTH_SINAI',
  PORT_SAID = 'PORT_SAID',
  QALYUBIA = 'QALYUBIA',
  QENA = 'QENA',
  RED_SEA = 'RED_SEA',
  SHARQIA = 'SHARQIA',
  SOHAG = 'SOHAG',
  SOUTH_SINAI = 'SOUTH_SINAI',
  SUEZ = 'SUEZ',
}

@Schema({ _id: false })
export class OrderItem {
  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  productId: Types.ObjectId;

  @Prop({ required: true })
  productName: string;

  @Prop({ required: true })
  productImage: string;

  @Prop({ required: true, min: 1 })
  quantity: number;

  @Prop({ required: true, min: 0 })
  unitPrice: number;

  @Prop({ required: true, min: 0 })
  originalPrice: number;

  @Prop({ required: true, min: 0 })
  totalPrice: number;

  @Prop({ required: true, min: 0 })
  totalDiscount: number;

  @Prop({ type: Object, default: {} })
  metadata: Record<string, any>;
}

@Schema({ _id: false })
export class ShippingAddress {
  @Prop({ required: true })
  firstName: string;

  @Prop({ required: true })
  lastName: string;

  @Prop({ required: true })
  phone: string;

  @Prop({ required: true })
  email: string;

  @Prop({ required: true })
  address: string;

  @Prop({ required: true })
  city: string;

  @Prop({ required: true, enum: EgyptianGovernorate })
  governorate: EgyptianGovernorate;

  @Prop()
  postalCode?: string;

  @Prop()
  additionalInfo?: string;
}

@Schema({ _id: false })
export class PaymentDetails {
  @Prop({ required: true, enum: PaymentMethod })
  method: PaymentMethod;

  @Prop({ required: true, enum: PaymentStatus, default: PaymentStatus.PENDING })
  status: PaymentStatus;

  @Prop()
  transactionId?: string;

  @Prop()
  paymentDate?: Date;

  @Prop()
  failureReason?: string;

  @Prop({ type: Object, default: {} })
  metadata: Record<string, any>;
}

@Schema({ _id: false })
export class DeliveryDetails {
  @Prop({ required: true, enum: DeliveryMethod, default: DeliveryMethod.STANDARD })
  method: DeliveryMethod;

  @Prop({ required: true, min: 0 })
  shippingCost: number;

  @Prop({ required: true, min: 0 })
  estimatedDays: number;

  @Prop()
  trackingNumber?: string;

  @Prop()
  shippedAt?: Date;

  @Prop()
  deliveredAt?: Date;

  @Prop()
  deliveryNotes?: string;

  @Prop({ type: Object, default: {} })
  metadata: Record<string, any>;
}

@Schema({ timestamps: true })
export class Order extends Document {
  _id: Types.ObjectId;

  @Prop({ required: true, unique: true })
  orderNumber: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ type: [OrderItem], required: true })
  items: OrderItem[];

  @Prop({ required: true, min: 0 })
  subtotal: number;

  @Prop({ required: true, min: 0 })
  totalDiscount: number;

  @Prop({ required: true, min: 0 })
  shippingCost: number;

  @Prop({ required: true, min: 0 })
  total: number;

  @Prop({ type: String, enum: OrderStatus, default: OrderStatus.PENDING })
  status: OrderStatus;

  @Prop({ type: PaymentDetails, required: true })
  payment: PaymentDetails;

  @Prop({ type: ShippingAddress, required: true })
  shippingAddress: ShippingAddress;

  @Prop({ type: DeliveryDetails, required: true })
  delivery: DeliveryDetails;

  @Prop()
  notes?: string;

  @Prop()
  cancelledAt?: Date;

  @Prop()
  cancelledBy?: Types.ObjectId;

  @Prop()
  cancellationReason?: string;

  @Prop({ type: Object, default: {} })
  metadata: Record<string, any>;

  createdAt: Date;
  updatedAt: Date;
}

export const OrderItemSchema = SchemaFactory.createForClass(OrderItem);
export const ShippingAddressSchema = SchemaFactory.createForClass(ShippingAddress);
export const PaymentDetailsSchema = SchemaFactory.createForClass(PaymentDetails);
export const DeliveryDetailsSchema = SchemaFactory.createForClass(DeliveryDetails);
export const OrderSchema = SchemaFactory.createForClass(Order);

// Indexes for better query performance
OrderSchema.index({ orderNumber: 1 }, { unique: true });
OrderSchema.index({ userId: 1 });
OrderSchema.index({ status: 1 });
OrderSchema.index({ 'payment.status': 1 });
OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ 'shippingAddress.governorate': 1 });
OrderSchema.index({ total: -1 }); 