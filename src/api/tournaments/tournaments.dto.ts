import { ApiProperty } from '@nestjs/swagger';

class LinkDto {
  @ApiProperty({
    description: 'Type of link (self is the only valid value at present)',
    example: 'self',
  })
  readonly rel!: string;

  @ApiProperty({
    description: 'URL for tournament details',
    example: '/2026/tour/pga-tour/event/R2026006',
  })
  readonly href!: string;
}

class ScheduleDto {
  @ApiProperty({
    description: 'Start date of the tournament',
    example: '2026-01-15T00:00:00.000Z',
  })
  readonly startDate!: string;

  @ApiProperty({
    description: 'End date of the tournament',
    example: '2026-01-18T00:00:00.000Z',
  })
  readonly endDate!: string;

  @ApiProperty({
    description: 'Tournament Name',
    example: 'Sony Open in Hawaii',
  })
  readonly tournament!: string;

  @ApiProperty({
    description: 'Tournament Format (stroke or match play)',
    example: 'stroke',
  })
  readonly format!: string;

  @ApiProperty({
    description: 'Whether the tournament is a major',
    example: false,
  })
  readonly major!: boolean;

  @ApiProperty({
    description: 'Total purse of the tournament',
    example: '$9,100,000',
  })
  readonly purse!: string;

  @ApiProperty({
    description: 'Winner of the tournament',
    example: 'Chris Gotterup',
  })
  readonly winner!: string;

  @ApiProperty({
    description:
      'Courses of the tournament; some tournaments may play multiple courses',
    example: ['Waialae Country Club'],
  })
  readonly courses!: string[];

  @ApiProperty({
    description: 'Link to tournament details',
    example: [
      {
        rel: 'self',
        href: '/2026/tour/pga-tour/event/R2026006',
      },
    ],
  })
  readonly link!: LinkDto;
}

export class TournamentsDto {
  @ApiProperty({
    description: 'Schedule of tournaments',
    example: {
      schedule: [
        {
          startDate: '2026-01-15T00:00:00.000Z',
          endDate: '2026-01-18T00:00:00.000Z',
          tournament: 'Sony Open in Hawaii',
          link: {
            rel: 'self',
            href: '/2026/tour/pga-tour/event/R2026006',
          },
          courses: ['Waialae Country Club'],
          format: 'stroke',
          major: false,
          purse: '$9,100,000',
          winner: 'Chris Gotterup',
        },
      ],
      created_at: '2026-12-09T13:36:08.804Z',
    },
  })
  readonly schedule!: ScheduleDto[];

  @ApiProperty({
    description: 'Date of request',
    example: '2026-12-09T13:24:06.120Z',
  })
  readonly created_at!: string;
}
