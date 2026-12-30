import { Module } from '@nestjs/common';
import { UsersService } from './application/users.service';
import { UsersController } from './presentation/users.controller';
import { ConfiguredJwtModule } from '../../libs/jwt/jwt.module';

@Module({
  imports: [ConfiguredJwtModule],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
