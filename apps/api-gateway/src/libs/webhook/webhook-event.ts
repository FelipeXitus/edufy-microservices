import { ApiProperty } from '@nestjs/swagger';
import {
  IsDateString,
  IsNotEmpty,
  IsNotEmptyObject,
  IsString,
} from 'class-validator';

export class WebhookEventDto {
  @ApiProperty({ example: 'purchase.confirmed' })
  @IsString()
  @IsNotEmpty()
  type!: string;

  @ApiProperty({ example: { id: '00000000-0000-0000-0000-000000000000' } })
  @IsNotEmpty()
  @IsNotEmptyObject()
  data!: Record<string, unknown>;

  @ApiProperty({ example: '2026-12-30T12:00:00.000Z' })
  @IsNotEmpty()
  @IsDateString()
  timestamp!: string;
}
