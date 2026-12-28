import { IsIn, IsUUID } from 'class-validator';

export class SelfAssignRoleDto {
  @IsUUID()
  sub!: string;

  @IsIn(['student', 'instructor'])
  role!: 'student' | 'instructor';
}
