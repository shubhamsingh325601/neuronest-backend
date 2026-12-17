import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { CompassDto } from '@modules/compass/shared/compass.dto';
import { GetCompassOwnService } from './get-compass-own.service';

@ApiTags('compass')
@Controller({ path: 'compass', version: '1' })
export class GetCompassOwnController {
  constructor(private readonly getCompassOwnService: GetCompassOwnService) {}

  @Get()
  @Auth('compass:read:own')
  @ApiOkResponse({ type: CompassDto })
  @ApiOperation({
    operationId: 'compassGetOwn',
    summary: "Parent: their own child's Whole-Child Compass (Body/Mind/Social/Belonging).",
  })
  get(@CurrentUser() caller: AuthenticatedUser): Promise<CompassDto> {
    return this.getCompassOwnService.get(caller);
  }
}
