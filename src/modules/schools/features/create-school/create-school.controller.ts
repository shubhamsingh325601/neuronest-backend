import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { SchoolDto } from '@modules/schools/shared/school.dto';
import { CreateSchoolDto } from './dto/create-school.dto';
import { CreateSchoolService } from './create-school.service';

@ApiTags('schools')
@Controller({ path: 'schools', version: '1' })
export class CreateSchoolController {
  constructor(private readonly createSchoolService: CreateSchoolService) {}

  @Post()
  @Auth('school:manage')
  @ApiCreatedResponse({ type: SchoolDto })
  @ApiOperation({
    operationId: 'schoolCreate',
    summary: 'Platform admin: onboard a new school.',
  })
  create(@Body() dto: CreateSchoolDto): Promise<SchoolDto> {
    return this.createSchoolService.create(dto);
  }
}
