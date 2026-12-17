import { ApiProperty } from '@nestjs/swagger';
import { ConsentCategory } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class WithdrawCategoryConsentDto {
  @ApiProperty({ enum: ConsentCategory })
  @IsEnum(ConsentCategory)
  category!: ConsentCategory;
}
