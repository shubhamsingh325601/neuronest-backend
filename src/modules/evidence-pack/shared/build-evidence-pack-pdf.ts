import PDFDocument from 'pdfkit';
import { GoalDto } from '@modules/goals/shared/goal.dto';
import { QuickLogDto } from '@modules/quick-logs/shared/quick-log.dto';
import { ReviewDto } from '@modules/reviews/shared/review.dto';

export interface EvidencePackData {
  childName: string;
  preferredName: string | null;
  dateOfBirth: Date;
  generatedAt: Date;
  goals: GoalDto[];
  reviews: ReviewDto[];
  quickLogs: QuickLogDto[];
}

const isoDate = (date: Date): string => date.toISOString().slice(0, 10);

/**
 * Renders the School Evidence Pack PDF (NeuroNestle M2.3 — NEURONESTLE_PLAN.md §6): a dated
 * record of a child's Pattern-to-Plan goals, 2-week reviews and quick logs, for SEND evidence
 * purposes. No persisted artifact — regenerated fresh from current data on every request, see
 * the `evidence-pack:read` permission's doc comment in `permissions.ts`.
 */
export function buildEvidencePackPdf(data: EvidencePackData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(20).text('NeuroNestle School Evidence Pack', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Child: ${data.childName}${data.preferredName ? ` (${data.preferredName})` : ''}`);
    doc.text(`Date of birth: ${isoDate(data.dateOfBirth)}`);
    doc.text(`Generated: ${data.generatedAt.toISOString()}`);
    doc.moveDown();

    doc.fontSize(16).text('Goals');
    doc.moveDown(0.5);
    if (data.goals.length === 0) {
      doc.fontSize(11).text('No goals shared for this evidence pack.');
    } else {
      data.goals.forEach((goal) => {
        doc.fontSize(12).text(`- ${goal.title} [${goal.status}]`);
        if (goal.description) {
          doc.fontSize(10).text(goal.description, { indent: 10 });
        }
      });
    }
    doc.moveDown();

    doc.fontSize(16).text('2-week reviews');
    doc.moveDown(0.5);
    if (data.reviews.length === 0) {
      doc.fontSize(11).text('No reviews shared for this evidence pack.');
    } else {
      data.reviews.forEach((review) => {
        const status = review.completedAt
          ? `${review.outcome} — completed ${isoDate(review.completedAt)}`
          : `Pending — scheduled ${isoDate(review.scheduledFor)}`;
        doc.fontSize(12).text(`- ${status}`);
        if (review.notes) {
          doc.fontSize(10).text(review.notes, { indent: 10 });
        }
      });
    }
    doc.moveDown();

    doc.fontSize(16).text('Quick logs');
    doc.moveDown(0.5);
    if (data.quickLogs.length === 0) {
      doc.fontSize(11).text('No quick logs shared for this evidence pack.');
    } else {
      data.quickLogs.forEach((log) => {
        doc.fontSize(12).text(`- [${log.category}] ${isoDate(log.occurredAt)}`);
        doc.fontSize(10).text(log.note, { indent: 10 });
      });
    }

    doc.end();
  });
}
