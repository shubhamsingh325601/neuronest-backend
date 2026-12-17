import { Body, Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { ChildDto } from '@modules/children/shared/child.dto';
import { CreateChildDto } from '@modules/children/features/create-child/dto/create-child.dto';
import { CreateSchoolChildService } from './create-school-child.service';

@ApiTags('schools')
@Controller({ path: 'schools', version: '1' })
export class CreateSchoolChildController {
  constructor(private readonly createSchoolChildService: CreateSchoolChildService) {}

  @Post(':id/children')
  @Auth('child:manage:school')
  @ApiCreatedResponse({ type: ChildDto })
  @ApiOperation({
    operationId: 'schoolChildCreate',
    summary: 'SENCo/Practice Lead/platform admin: add a child at a school.',
  })
  create(
    @Param('id', ParseUUIDPipe) schoolId: string,
    @Body() dto: CreateChildDto,
    @CurrentUser() caller: AuthenticatedUser,
  ): Promise<ChildDto> {
    return this.createSchoolChildService.create(schoolId, dto, caller);
  }
}
