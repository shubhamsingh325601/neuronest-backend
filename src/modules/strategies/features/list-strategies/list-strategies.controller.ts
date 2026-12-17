import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { StrategyDto } from '@modules/strategies/shared/strategy.dto';
import { ListStrategiesQueryDto } from './dto/list-strategies.query.dto';
import { ListStrategiesService } from './list-strategies.service';

@ApiTags('strategies')
@Controller({ path: 'strategies', version: '1' })
export class ListStrategiesController {
  constructor(private readonly listStrategiesService: ListStrategiesService) {}

  @Get()
  @Auth('strategy:read')
  @ApiOkResponse({ type: StrategyDto, isArray: true })
  @ApiOperation({
    operationId: 'strategyList',
    summary: 'The active Help Now strategy library, optionally filtered by situation.',
  })
  list(@Query() query: ListStrategiesQueryDto): Promise<StrategyDto[]> {
    return this.listStrategiesService.list(query);
  }
}
