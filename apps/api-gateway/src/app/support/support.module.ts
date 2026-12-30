import { Module } from '@nestjs/common';
import { ConfiguredJwtModule } from 'src/libs/jwt/jwt.module';
import { LegacySupportController } from './presentation/controllers/legacy-support.controller';
import { SupportController } from './presentation/controllers/support.controller';
import { SupportService } from './support.service';

@Module({
  imports: [ConfiguredJwtModule],
  providers: [SupportService],
  controllers: [SupportController, LegacySupportController],
  exports: [SupportService],
})
export class SupportModule {}
