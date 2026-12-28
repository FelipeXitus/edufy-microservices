import { Module } from '@nestjs/common';
import { UsersService } from './application/users.service';
import { UserRepository } from './domain/user.repository';
import { KyselyUserRepository } from './infrastructure/kysely.user.repository';
import { UsersController } from './presentation/users.controller';
import { ConfiguredJwtModule } from '../../libs/jwt/jwt.module';

@Module({
  imports: [ConfiguredJwtModule],
  controllers: [UsersController],
  providers: [
    {
      provide: UserRepository,
      useClass: KyselyUserRepository,
    },
    UsersService,
  ],
  exports: [UsersService, UserRepository],
})
export class UsersModule {}
