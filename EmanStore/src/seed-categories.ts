import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { CategoriesService } from './modules/categories/categories.service';
import { CategoryStatus } from './modules/categories/category.schema';

async function seedCategories() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const categoriesService = app.get(CategoriesService);

  console.log('🌱 Starting category seeding...');

  try {
    // Create root categories
    const electronics = await categoriesService.create({
      name: 'Electronics',
      description: 'Electronic devices and gadgets',
      status: CategoryStatus.ACTIVE,
      isVisible: true,
      sortOrder: 1,
    }, 'system');

    const clothing = await categoriesService.create({
      name: 'Clothing & Fashion',
      description: 'Apparel and fashion accessories',
      status: CategoryStatus.ACTIVE,
      isVisible: true,
      sortOrder: 2,
    }, 'system');

    const home = await categoriesService.create({
      name: 'Home & Garden',
      description: 'Home improvement and garden supplies',
      status: CategoryStatus.ACTIVE,
      isVisible: true,
      sortOrder: 3,
    }, 'system');

    const sports = await categoriesService.create({
      name: 'Sports & Outdoors',
      description: 'Sports equipment and outdoor gear',
      status: CategoryStatus.ACTIVE,
      isVisible: true,
      sortOrder: 4,
    }, 'system');

    const books = await categoriesService.create({
      name: 'Books & Media',
      description: 'Books, movies, and digital media',
      status: CategoryStatus.ACTIVE,
      isVisible: true,
      sortOrder: 5,
    }, 'system');

    // Create subcategories for Electronics
    await categoriesService.create({
      name: 'Smartphones',
      description: 'Mobile phones and accessories',
      parentId: electronics._id,
      status: CategoryStatus.ACTIVE,
      isVisible: true,
      sortOrder: 1,
    }, 'system');

    await categoriesService.create({
      name: 'Laptops & Computers',
      description: 'Computers, laptops, and accessories',
      parentId: electronics._id,
      status: CategoryStatus.ACTIVE,
      isVisible: true,
      sortOrder: 2,
    }, 'system');

    await categoriesService.create({
      name: 'Audio & Video',
      description: 'Speakers, headphones, and video equipment',
      parentId: electronics._id,
      status: CategoryStatus.ACTIVE,
      isVisible: true,
      sortOrder: 3,
    }, 'system');

    // Create subcategories for Clothing
    await categoriesService.create({
      name: 'Men\'s Clothing',
      description: 'Clothing for men',
      parentId: clothing._id,
      status: CategoryStatus.ACTIVE,
      isVisible: true,
      sortOrder: 1,
    }, 'system');

    await categoriesService.create({
      name: 'Women\'s Clothing',
      description: 'Clothing for women',
      parentId: clothing._id,
      status: CategoryStatus.ACTIVE,
      isVisible: true,
      sortOrder: 2,
    }, 'system');

    await categoriesService.create({
      name: 'Kids & Baby',
      description: 'Clothing for children and babies',
      parentId: clothing._id,
      status: CategoryStatus.ACTIVE,
      isVisible: true,
      sortOrder: 3,
    }, 'system');

    // Create subcategories for Home & Garden
    await categoriesService.create({
      name: 'Furniture',
      description: 'Home and office furniture',
      parentId: home._id,
      status: CategoryStatus.ACTIVE,
      isVisible: true,
      sortOrder: 1,
    }, 'system');

    await categoriesService.create({
      name: 'Kitchen & Dining',
      description: 'Kitchen appliances and dining accessories',
      parentId: home._id,
      status: CategoryStatus.ACTIVE,
      isVisible: true,
      sortOrder: 2,
    }, 'system');

    await categoriesService.create({
      name: 'Garden & Outdoor',
      description: 'Garden tools and outdoor furniture',
      parentId: home._id,
      status: CategoryStatus.ACTIVE,
      isVisible: true,
      sortOrder: 3,
    }, 'system');

    // Create subcategories for Sports
    await categoriesService.create({
      name: 'Fitness & Exercise',
      description: 'Exercise equipment and fitness accessories',
      parentId: sports._id,
      status: CategoryStatus.ACTIVE,
      isVisible: true,
      sortOrder: 1,
    }, 'system');

    await categoriesService.create({
      name: 'Team Sports',
      description: 'Equipment for team sports',
      parentId: sports._id,
      status: CategoryStatus.ACTIVE,
      isVisible: true,
      sortOrder: 2,
    }, 'system');

    await categoriesService.create({
      name: 'Outdoor Recreation',
      description: 'Camping, hiking, and outdoor activities',
      parentId: sports._id,
      status: CategoryStatus.ACTIVE,
      isVisible: true,
      sortOrder: 3,
    }, 'system');

    // Create subcategories for Books & Media
    await categoriesService.create({
      name: 'Books',
      description: 'Physical and digital books',
      parentId: books._id,
      status: CategoryStatus.ACTIVE,
      isVisible: true,
      sortOrder: 1,
    }, 'system');

    await categoriesService.create({
      name: 'Movies & TV',
      description: 'DVDs, Blu-rays, and streaming content',
      parentId: books._id,
      status: CategoryStatus.ACTIVE,
      isVisible: true,
      sortOrder: 2,
    }, 'system');

    await categoriesService.create({
      name: 'Music',
      description: 'CDs, vinyl records, and digital music',
      parentId: books._id,
      status: CategoryStatus.ACTIVE,
      isVisible: true,
      sortOrder: 3,
    }, 'system');

    console.log('✅ Categories seeded successfully!');
    console.log(`📊 Created ${5} root categories and ${12} subcategories`);

  } catch (error) {
    console.error('❌ Error seeding categories:', error);
  } finally {
    await app.close();
  }
}

seedCategories(); 