import { Controller, Get, Header, Param, ParseUUIDPipe, Res, StreamableFile } from '@nestjs/common';
import { ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { GenerateEvidencePackService } from './generate-evidence-pack.service';

@ApiTags('evidence-pack')
@Controller({ path: 'children', version: '1' })
export class GenerateEvidencePackController {
  constructor(private readonly generateEvidencePackService: GenerateEvidencePackService) {}

  @Get(':childId/evidence-pack')
  @Auth('evidence-pack:read')
  @Header('Content-Type', 'application/pdf')
  @ApiProduces('application/pdf')
  @ApiOperation({
    operationId: 'evidencePackGenerate',
    summary: "A PDF evidence pack of a child's goals, reviews and quick logs, consent-gated for school-side roles.",
  })
  async generate(
    @Param('childId', ParseUUIDPipe) childId: string,
    @CurrentUser() caller: AuthenticatedUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const { buffer, filename } = await this.generateEvidencePackService.generate(childId, caller);
    res.set({ 'Content-Disposition': `attachment; filename="${filename}"` });
    return new StreamableFile(buffer);
  }
}
