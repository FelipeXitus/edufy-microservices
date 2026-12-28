import { PickType } from '@nestjs/mapped-types';
import { SignupUserDto } from './signup-user.dto';

export class CreateSupportAgentDto extends PickType(SignupUserDto, [
  'email',
  'password',
] as const) {}
