import { ApiProperty } from '@nestjs/swagger';

/** A parent's notification and archive choices; a user with no saved row gets these defaults. */
export class PreferencesDto {
  @ApiProperty({ default: true, description: 'Tell me in the app when there are new weekly updates.' })
  coachingInApp!: boolean;

  @ApiProperty({ default: false, description: 'Also email me the weekly updates.' })
  coachingEmail!: boolean;

  @ApiProperty({ default: false, description: 'Also WhatsApp me the weekly updates.' })
  coachingWhatsapp!: boolean;

  @ApiProperty({ default: true, description: 'Remind me before scheduled check-ins and about urgent-request updates.' })
  appointmentReminders!: boolean;

  @ApiProperty({ default: true, description: 'Keep check-in summaries in my child’s record.' })
  consultationArchive!: boolean;

  static from(row: Partial<PreferencesDto> | null): PreferencesDto {
    return {
      coachingInApp: row?.coachingInApp ?? true,
      coachingEmail: row?.coachingEmail ?? false,
      coachingWhatsapp: row?.coachingWhatsapp ?? false,
      appointmentReminders: row?.appointmentReminders ?? true,
      consultationArchive: row?.consultationArchive ?? true,
    };
  }
}