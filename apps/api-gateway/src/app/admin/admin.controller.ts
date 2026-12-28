import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';
import { UsersService } from '../users/application/users.service';
import { Public } from '../users/presentation/public.decorator';
import { AdminGuard } from './admin.guard';
import { CreateSupportAgentDto } from './create-support-agent.dto';

@ApiHeader({
  name: 'x-admin-key',
  description: 'Admin API key',
  required: true,
})
@Public()
@UseGuards(AdminGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly usersService: UsersService) {}

  @Post('support-agents')
  public createSupportAgent(@Body() dto: CreateSupportAgentDto) {
    return this.usersService.createSupportAgent(dto);
  }
}
