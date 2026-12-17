import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { CompassDto } from '@modules/compass/shared/compass.dto';
import { GetCompassClassService } from './get-compass-class.service';

@ApiTags('compass')
@Controller({ path: 'children', version: '1' })
export class GetCompassClassController {
  constructor(private readonly getCompassClassService: GetCompassClassService) {}

  @Get(':childId/compass')
  @Auth('compass:read:class')
  @ApiOkResponse({ type: CompassDto })
  @ApiOperation({
    operationId: 'compassGetClass',
    summary: "SENCo/Practice Lead/Teacher-TA: a child's Whole-Child Compass (Body/Mind/Social/Belonging).",
  })
  get(
    @Param('childId', ParseUUIDPipe) childId: string,
    @CurrentUser() caller: AuthenticatedUser,
  ): Promise<CompassDto> {
    return this.getCompassClassService.get(childId, caller);
  }
}
