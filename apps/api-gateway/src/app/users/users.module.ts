import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { UsersService } from './application/users.service';
import { JwtGuard } from './presentation/jwt.guard';
import { UsersController } from './presentation/users.controller';
import { ConfiguredJwtModule } from '../../libs/jwt/jwt.module';

@Module({
  imports: [ConfiguredJwtModule],
  controllers: [UsersController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtGuard,
    },
    UsersService,
  ],
  exports: [UsersService],
})
export class UsersModule {}
