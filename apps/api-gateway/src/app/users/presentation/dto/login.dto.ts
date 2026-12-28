import { PickType } from '@nestjs/swagger';
import { SignupUserDto } from './signup-user.dto';

export class LoginDto extends PickType(SignupUserDto, [
  'email',
  'password',
] as const) {}
