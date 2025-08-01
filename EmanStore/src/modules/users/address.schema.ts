import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AddressDocument = Address & Document;

export enum AddressType {
  SHIPPING = 'SHIPPING',
  BILLING = 'BILLING',
}

@Schema({ timestamps: true })
export class Address {
  @Prop({ type: String, enum: AddressType, required: true })
  type: AddressType;

  @Prop({ required: true })
  street: string;

  @Prop({ required: true })
  city: string;

  @Prop({ required: true })
  state: string;

  @Prop({ required: true })
  postalCode: string;

  @Prop({ required: true })
  country: string;

  @Prop({ default: false })
  isDefault: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  userId: Types.ObjectId;
}

export const AddressSchema = SchemaFactory.createForClass(Address); 