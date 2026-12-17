import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { ChildDto } from '@modules/children/shared/child.dto';
import { ListMyClassService } from './list-my-class.service';

@ApiTags('children')
@Controller({ path: 'children', version: '1' })
export class ListMyClassController {
  constructor(private readonly listMyClassService: ListMyClassService) {}

  // Registered before `GetChildController` in `ChildrenModule` so this literal path is
  // matched before `GET /v1/children/:id` — otherwise `:id` would swallow "my-class" first.
  @Get('my-class')
  @Auth('child:read:class')
  @ApiOkResponse({ type: ChildDto, isArray: true })
  @ApiOperation({
    operationId: 'childrenMyClassList',
    summary: 'Teacher/TA or cover staff: the children assigned to them.',
  })
  list(@CurrentUser() caller: AuthenticatedUser): Promise<ChildDto[]> {
    return this.listMyClassService.list(caller);
  }
}
