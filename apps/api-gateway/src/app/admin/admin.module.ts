import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { AdminController } from './admin.controller';
import { AdminGuard } from './admin.guard';

@Module({
  imports: [UsersModule],
  controllers: [AdminController],
  providers: [AdminGuard],
})
export class AdminModule {}
