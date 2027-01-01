import { ApiProperty } from '@nestjs/swagger';

export class SignupUserResponseDto {
  @ApiProperty({ example: '16a02765-2b17-4c29-9cfb-782b8d8e1f37' })
  id!: string;

  @ApiProperty({ example: 'Alice Silva' })
  name!: string;

  @ApiProperty({ example: 'alice@edufy.com' })
  email!: string;

  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  jwtAccessToken!: string;
}
