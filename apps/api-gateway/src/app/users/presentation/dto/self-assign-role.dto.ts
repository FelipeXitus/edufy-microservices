import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class SelfAssignRoleDto {
  @ApiProperty({ enum: ['student', 'instructor'] })
  @IsIn(['student', 'instructor'])
  role!: 'student' | 'instructor';
}
