import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BasketController } from './basket.controller';
import { BasketService } from './basket.service';
import { BasketRepository } from './basket.repository';
import { Basket, BasketSchema } from './basket.schema';
import { ProductsModule } from '../products/products.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Basket.name, schema: BasketSchema },
    ]),
    ProductsModule,
  ],
  controllers: [BasketController],
  providers: [BasketService, BasketRepository],
  exports: [BasketService, BasketRepository],
})
export class BasketModule {} 