import {
  BadRequestException,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../users/presentation/current-user.decorator';
import { EnrollmentsService } from '../../application/enrollments.service';

@ApiTags('purchases')
@ApiBearerAuth()
@Controller('purchases')
export class PurchasesController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  @Get(':id')
  getPurchaseById(
    @Param(
      'id',
      new ParseUUIDPipe({
        exceptionFactory: () =>
          new BadRequestException('Invalid purchase ID format'),
      }),
    )
    id: string,
    @CurrentUser() userSub: string,
  ) {
    return this.enrollmentsService.getPurchaseByIdForUser(id, userSub);
  }
}
