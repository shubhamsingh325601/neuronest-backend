import { Module } from '@nestjs/common';
import { GenerateEvidencePackController } from './features/generate-evidence-pack/generate-evidence-pack.controller';
import { GenerateEvidencePackService } from './features/generate-evidence-pack/generate-evidence-pack.service';

@Module({
  controllers: [GenerateEvidencePackController],
  providers: [GenerateEvidencePackService],
})
export class EvidencePackModule {}
