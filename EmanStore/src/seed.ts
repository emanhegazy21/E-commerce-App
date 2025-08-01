import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AuthService } from './modules/auth/auth.service';
import { Role } from './common/guards/roles.guard';

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const authService = app.get(AuthService);

  console.log('🌱 Starting database seeding...');

  try {
    // Create admin user
    const adminData = {
      email: 'admin@emanstore.com',
      password: 'admin123',
      firstName: 'Admin',
      lastName: 'User',
      role: Role.ADMIN,
    };

    // Create regular user
    const userData = {
      email: 'user@emanstore.com',
      password: 'user123',
      firstName: 'John',
      lastName: 'Doe',
      role: Role.USER,
    };

    console.log('Creating admin user...');
    await authService.register(adminData);
    console.log('✅ Admin user created successfully');

    console.log('Creating regular user...');
    await authService.register(userData);
    console.log('✅ Regular user created successfully');

    console.log('\n🎉 Database seeded successfully!');
    console.log('👤 Admin user: admin@emanstore.com / admin123');
    console.log('👤 Regular user: user@emanstore.com / user123');
  } catch (error) {
    if (error.message.includes('already exists')) {
      console.log('ℹ️  Users already exist, skipping creation');
    } else {
      console.error('❌ Error seeding database:', error.message);
    }
  } finally {
    await app.close();
  }
}

seed(); 