import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { SchoolDto } from '@modules/schools/shared/school.dto';
import { ListSchoolsService } from './list-schools.service';

@ApiTags('schools')
@Controller({ path: 'schools', version: '1' })
export class ListSchoolsController {
  constructor(private readonly listSchoolsService: ListSchoolsService) {}

  @Get()
  @Auth('school:read')
  @ApiOkResponse({ type: SchoolDto, isArray: true })
  @ApiOperation({
    operationId: 'schoolList',
    summary: 'Platform admin: list every onboarded school.',
  })
  list(): Promise<SchoolDto[]> {
    return this.listSchoolsService.list();
  }
}
