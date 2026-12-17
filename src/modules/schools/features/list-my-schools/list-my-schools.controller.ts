import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import { MySchoolDto } from '@modules/schools/shared/my-school.dto';
import { ListMySchoolsService } from './list-my-schools.service';

@ApiTags('users')
@Controller({ path: 'users/me/schools', version: '1' })
export class ListMySchoolsController {
  constructor(private readonly listMySchoolsService: ListMySchoolsService) {}

  @Get()
  @Auth('school:read:self')
  @ApiOkResponse({ type: [MySchoolDto] })
  @ApiOperation({
    operationId: 'usersGetMySchools',
    summary: 'The schools the authenticated user belongs to, and their role at each.',
  })
  list(@CurrentUser('id') userId: string): Promise<MySchoolDto[]> {
    return this.listMySchoolsService.list(userId);
  }
}
