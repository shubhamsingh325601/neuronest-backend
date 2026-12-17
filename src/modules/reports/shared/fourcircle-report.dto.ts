import { ApiProperty } from '@nestjs/swagger';
import { CompassDomainDto, type CompassDomain } from '@modules/compass/shared/compass.dto';

/** One domain's change between the baseline read and now. */
export class FourCircleDomainDto {
  @ApiProperty({ enum: ['BODY', 'MIND', 'SOCIAL', 'BELONGING'] })
  domain!: CompassDomain;

  @ApiProperty({ type: CompassDomainDto })
  baseline!: CompassDomainDto;

  @ApiProperty({ type: CompassDomainDto })
  current!: CompassDomainDto;

  @ApiProperty({ description: 'current.score - baseline.score. 0 when either side has no data.' })
  delta!: number;

  @ApiProperty({ enum: ['POSITIVE', 'NEUTRAL', 'NEGATIVE'] })
  impact!: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
}

/**
 * Four-Circle Impact Report (NeuroNestle M3.2 — NEURONESTLE_PLAN.md §6): the same
 * Body/Mind/Social/Belonging domains the Whole-Child Compass reads, but as a before/after
 * comparison rather than a single snapshot — reuses `computeCompass` twice (once "as of"
 * the midpoint between the child's earliest record and now, once "as of" now) rather than
 * a second scoring model, so the two reports can never silently disagree.
 */
export class FourCircleReportDto {
  @ApiProperty()
  childId!: string;

  @ApiProperty()
  childName!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  generatedAt!: Date;

  @ApiProperty({ type: String, format: 'date-time', nullable: true, description: "The midpoint used as the baseline's \"as of\" date; null if the child has no activity yet." })
  baselineAsOf!: Date | null;

  @ApiProperty({ type: FourCircleDomainDto, isArray: true })
  domains!: FourCircleDomainDto[];
}
