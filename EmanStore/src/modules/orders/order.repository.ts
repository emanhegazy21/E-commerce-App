import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, SortOrder } from 'mongoose';
import { Order, OrderDocument, OrderItem, PaymentDetails, ShippingAddress, DeliveryDetails, PaymentStatus } from './order.schema';
import { OrderQueryDto, OrderStatisticsDto } from './order.model';

// Interface for database operations
interface IOrderCreate {
  orderNumber: string;
  userId: Types.ObjectId;
  items: OrderItem[];
  subtotal: number;
  totalDiscount: number;
  shippingCost: number;
  total: number;
  status: string;
  payment: PaymentDetails;
  shippingAddress: ShippingAddress;
  delivery: DeliveryDetails;
  notes?: string;
  metadata?: Record<string, any>;
}

interface IOrderUpdate {
  status?: string;
  payment?: Partial<PaymentDetails>;
  delivery?: Partial<DeliveryDetails>;
  notes?: string;
  cancelledAt?: Date;
  cancelledBy?: Types.ObjectId;
  cancellationReason?: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class OrderRepository {
  constructor(
    @InjectModel(Order.name) private orderModel: Model<OrderDocument>,
  ) {}

  // Basic CRUD operations
  async create(orderData: IOrderCreate): Promise<Order> {
    const order = new this.orderModel(orderData);
    return await order.save();
  }

  async findById(id: string): Promise<Order | null> {
    return await this.orderModel.findById(id).exec();
  }

  async findByOrderNumber(orderNumber: string): Promise<Order | null> {
    return await this.orderModel.findOne({ orderNumber }).exec();
  }

  async updateById(id: string, updateData: IOrderUpdate): Promise<Order | null> {
    return await this.orderModel
      .findByIdAndUpdate(id, updateData, { new: true })
      .exec();
  }

  async deleteById(id: string): Promise<boolean> {
    const result = await this.orderModel.findByIdAndDelete(id).exec();
    return !!result;
  }

  // User-specific operations
  async findByUserId(userId: string, query: OrderQueryDto = {}): Promise<{ orders: Order[]; total: number }> {
    const {
      status,
      paymentStatus,
      paymentMethod,
      governorate,
      minTotal,
      maxTotal,
      startDate,
      endDate,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const filter: any = { userId: new Types.ObjectId(userId) };

    if (status) {
      filter.status = status;
    }

    if (paymentStatus) {
      filter['payment.status'] = paymentStatus;
    }

    if (paymentMethod) {
      filter['payment.method'] = paymentMethod;
    }

    if (governorate) {
      filter['shippingAddress.governorate'] = governorate;
    }

    if (minTotal !== undefined || maxTotal !== undefined) {
      filter.total = {};
      if (minTotal !== undefined) filter.total.$gte = minTotal;
      if (maxTotal !== undefined) filter.total.$lte = maxTotal;
    }

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const sortDirection: SortOrder = sortOrder === 'desc' ? -1 : 1;
    const sort: Record<string, SortOrder> = { [sortBy]: sortDirection };

    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      this.orderModel
        .find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .exec(),
      this.orderModel.countDocuments(filter).exec(),
    ]);

    return { orders, total };
  }

  // Admin operations
  async findAll(query: OrderQueryDto = {}): Promise<{ orders: Order[]; total: number }> {
    const {
      status,
      paymentStatus,
      paymentMethod,
      governorate,
      minTotal,
      maxTotal,
      startDate,
      endDate,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const filter: any = {};

    if (status) {
      filter.status = status;
    }

    if (paymentStatus) {
      filter['payment.status'] = paymentStatus;
    }

    if (paymentMethod) {
      filter['payment.method'] = paymentMethod;
    }

    if (governorate) {
      filter['shippingAddress.governorate'] = governorate;
    }

    if (minTotal !== undefined || maxTotal !== undefined) {
      filter.total = {};
      if (minTotal !== undefined) filter.total.$gte = minTotal;
      if (maxTotal !== undefined) filter.total.$lte = maxTotal;
    }

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const sortDirection: SortOrder = sortOrder === 'desc' ? -1 : 1;
    const sort: Record<string, SortOrder> = { [sortBy]: sortDirection };

    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      this.orderModel
        .find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .exec(),
      this.orderModel.countDocuments(filter).exec(),
    ]);

    return { orders, total };
  }

  // Statistics
  async getStatistics(): Promise<OrderStatisticsDto> {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const [
      totalOrders,
      pendingOrders,
      confirmedOrders,
      processingOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,
      recentOrders,
      revenueStats,
      paymentMethodStats,
      governorateStats,
    ] = await Promise.all([
      this.orderModel.countDocuments().exec(),
      this.orderModel.countDocuments({ status: 'PENDING' }).exec(),
      this.orderModel.countDocuments({ status: 'CONFIRMED' }).exec(),
      this.orderModel.countDocuments({ status: 'PROCESSING' }).exec(),
      this.orderModel.countDocuments({ status: 'SHIPPED' }).exec(),
      this.orderModel.countDocuments({ status: 'DELIVERED' }).exec(),
      this.orderModel.countDocuments({ status: 'CANCELLED' }).exec(),
      this.orderModel.countDocuments({ createdAt: { $gte: sevenDaysAgo } }).exec(),
      this.orderModel.aggregate([
        { $match: { status: { $in: ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'] } } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$total' },
            averageOrderValue: { $avg: '$total' },
          },
        },
      ]).exec(),
      this.orderModel.aggregate([
        { $group: { _id: '$payment.method', count: { $sum: 1 } } },
      ]).exec(),
      this.orderModel.aggregate([
        { $group: { _id: '$shippingAddress.governorate', count: { $sum: 1 } } },
      ]).exec(),
    ]);

    const revenue = revenueStats.length > 0 ? revenueStats[0] : { totalRevenue: 0, averageOrderValue: 0 };

    const ordersByPaymentMethod = paymentMethodStats.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {} as Record<string, number>);

    const ordersByGovernorate = governorateStats.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalOrders,
      pendingOrders,
      confirmedOrders,
      processingOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,
      totalRevenue: revenue.totalRevenue,
      averageOrderValue: Math.round(revenue.averageOrderValue * 100) / 100,
      ordersByPaymentMethod,
      ordersByGovernorate,
      recentOrders,
    };
  }

  // Order status management
  async updateOrderStatus(id: string, status: string, notes?: string): Promise<Order | null> {
    const updateData: IOrderUpdate = { status };
    
    if (notes) {
      updateData.notes = notes;
    }

    return await this.updateById(id, updateData);
  }

  async updatePaymentStatus(id: string, paymentStatus: string, transactionId?: string, failureReason?: string): Promise<Order | null> {
    // Validate or cast paymentStatus to PaymentStatus enum
    if (!Object.values(PaymentStatus).includes(paymentStatus as PaymentStatus)) {
      throw new Error('Invalid payment status');
    }
    const updateData: IOrderUpdate = {
      payment: {
        status: paymentStatus as PaymentStatus,
        ...(transactionId && { transactionId }),
        ...(failureReason && { failureReason }),
        ...(paymentStatus === PaymentStatus.PAID && { paymentDate: new Date() }),
      },
    };

    return await this.updateById(id, updateData);
  }

  async updateDeliveryDetails(
    id: string,
    trackingNumber?: string,
    deliveryNotes?: string,
    markAsShipped?: boolean,
    markAsDelivered?: boolean,
  ): Promise<Order | null> {
    const updateData: IOrderUpdate = {
      delivery: {},
    };

    if (trackingNumber) {
      updateData.delivery.trackingNumber = trackingNumber;
    }

    if (deliveryNotes) {
      updateData.delivery.deliveryNotes = deliveryNotes;
    }

    if (markAsShipped) {
      updateData.delivery.shippedAt = new Date();
      updateData.status = 'SHIPPED';
    }

    if (markAsDelivered) {
      updateData.delivery.deliveredAt = new Date();
      updateData.status = 'DELIVERED';
    }

    return await this.updateById(id, updateData);
  }

  // Cancellation
  async cancelOrder(id: string, reason: string, cancelledBy: string): Promise<Order | null> {
    const updateData: IOrderUpdate = {
      status: 'CANCELLED',
      cancelledAt: new Date(),
      cancelledBy: new Types.ObjectId(cancelledBy),
      cancellationReason: reason,
    };

    return await this.updateById(id, updateData);
  }

  // Order number generation
  async generateOrderNumber(): Promise<string> {
    const today = new Date();
    const datePrefix = today.getFullYear().toString().slice(-2) +
      (today.getMonth() + 1).toString().padStart(2, '0') +
      today.getDate().toString().padStart(2, '0');

    const lastOrder = await this.orderModel
      .findOne({ orderNumber: new RegExp(`^${datePrefix}`) })
      .sort({ orderNumber: -1 })
      .exec();

    let sequence = 1;
    if (lastOrder) {
      const lastSequence = parseInt(lastOrder.orderNumber.slice(-4));
      sequence = lastSequence + 1;
    }

    return `${datePrefix}${sequence.toString().padStart(4, '0')}`;
  }

  // Find orders by product
  async findOrdersByProduct(productId: string): Promise<Order[]> {
    return await this.orderModel
      .find({ 'items.productId': new Types.ObjectId(productId) })
      .exec();
  }

  // Find orders by date range
  async findOrdersByDateRange(startDate: Date, endDate: Date): Promise<Order[]> {
    return await this.orderModel
      .find({
        createdAt: {
          $gte: startDate,
          $lte: endDate,
        },
      })
      .sort({ createdAt: -1 })
      .exec();
  }

  // Find orders by status
  async findOrdersByStatus(status: string): Promise<Order[]> {
    return await this.orderModel
      .find({ status })
      .sort({ createdAt: -1 })
      .exec();
  }

  // Find orders by payment method
  async findOrdersByPaymentMethod(paymentMethod: string): Promise<Order[]> {
    return await this.orderModel
      .find({ 'payment.method': paymentMethod })
      .sort({ createdAt: -1 })
      .exec();
  }

  // Find orders by governorate
  async findOrdersByGovernorate(governorate: string): Promise<Order[]> {
    return await this.orderModel
      .find({ 'shippingAddress.governorate': governorate })
      .sort({ createdAt: -1 })
      .exec();
  }

  // Get recent orders
  async getRecentOrders(limit: number = 10): Promise<Order[]> {
    return await this.orderModel
      .find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();
  }

  // Get orders requiring attention (pending payment, low stock, etc.)
  async getOrdersRequiringAttention(): Promise<Order[]> {
    return await this.orderModel
      .find({
        $or: [
          { 'payment.status': 'PENDING' },
          { status: 'PENDING' },
          { status: 'CONFIRMED' },
        ],
      })
      .sort({ createdAt: -1 })
      .exec();
  }
}