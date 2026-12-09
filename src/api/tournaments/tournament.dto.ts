import { ApiProperty } from '@nestjs/swagger';

class RoundScoresDto {
  @ApiProperty({
    description: 'Per hole score for the round',
    example: ['4', '4'],
  })
  readonly round_values!: string[];

  @ApiProperty({
    description: 'Per hole par for this course',
    example: [4, 4],
  })
  readonly par_values!: number[];

  @ApiProperty({
    description: 'Per hole net score for the round',
    example: ['E', 'E'],
  })
  readonly net_values!: string[];
}

class RoundDetailsDto {
  @ApiProperty({
    description: 'Round 1 score',
    example: {
      round_values: ['4'],
      par_values: [4],
      net_values: ['E'],
    },
  })
  readonly 1!: RoundScoresDto;

  @ApiProperty({
    description: 'Round 2 score',
    example: {
      round_values: ['4'],
      par_values: [4],
      net_values: ['E'],
    },
  })
  readonly 2!: RoundScoresDto;

  @ApiProperty({
    description: 'Round 3 score',
    example: {
      round_values: ['4'],
      par_values: [4],
      net_values: ['E'],
    },
  })
  readonly 3!: RoundScoresDto;

  @ApiProperty({
    description: 'Round 4 score',
    example: {
      round_values: ['4'],
      par_values: [4],
      net_values: ['E'],
    },
  })
  readonly 4!: RoundScoresDto;
}

class CourseDto {
  @ApiProperty({
    description: 'Course name',
    example: 'Waialae Country Club',
  })
  readonly name!: string;

  @ApiProperty({
    description: 'Course par',
    example: '72',
  })
  readonly par!: string;

  @ApiProperty({
    description: 'Course yardage',
    example: '7,000',
  })
  readonly yardage!: string;
}
class ScoresDto {
  @ApiProperty({
    description: 'Round 1 score',
    example: '70',
  })
  readonly 1!: string;

  @ApiProperty({
    description: 'Round 2 score',
    example: '70',
  })
  readonly 2!: string;

  @ApiProperty({
    description: 'Round 3 score',
    example: '70',
  })
  readonly 3!: string;

  @ApiProperty({
    description: 'Round 4 score',
    example: '70',
  })
  readonly 4!: string;

  @ApiProperty({
    description: 'Chris Gotterup',
    example: 'Sony Open in Hawaii',
  })
  readonly name!: string;

  @ApiProperty({
    description: 'Total strokes of the player',
    example: '264',
  })
  readonly strokes!: string;

  @ApiProperty({
    description: 'Position of the player',
    example: '1',
  })
  readonly pos!: string;

  @ApiProperty({
    description:
      'Number of holes completed for the current round. Can be "-" if not started.',
    example: 18,
  })
  readonly thru!: string | number;

  @ApiProperty({
    description: 'Score for the current round (net to par)',
    example: '-6',
  })
  readonly today!: string;

  @ApiProperty({
    description: 'Total score for the tournament (net to par)',
    example: '-16',
  })
  readonly total!: string;

  @ApiProperty({
    description: 'Per hole scoring for this player',
    example: {
      1: {
        round_values: ['4'],
        par_values: [4],
        net_values: ['E'],
      },
      2: {
        round_values: ['4'],
        par_values: [4],
        net_values: ['E'],
      },
      3: {
        round_values: ['4'],
        par_values: [4],
        net_values: ['E'],
      },
      4: {
        round_values: ['4'],
        par_values: [4],
        net_values: ['E'],
      },
    },
  })
  readonly round_details!: RoundDetailsDto;
}

export class TournamentDto {
  @ApiProperty({
    description: 'Tournament Name',
    example: 'Sony Open in Hawaii',
  })
  readonly name!: string;

  @ApiProperty({
    description: 'Start date of the tournament',
    example: '2026-01-15T00:00:00.000Z',
  })
  readonly start!: string;

  @ApiProperty({
    description: 'End date of the tournament',
    example: '2026-01-18T00:00:00.000Z',
  })
  readonly end!: string;

  @ApiProperty({
    description: 'Course details for the tournament',
    example: {
      name: 'Waialae Country Club',
      par: '72',
      yardage: '7,000',
    },
  })
  readonly course!: CourseDto;

  @ApiProperty({
    description: 'Scoring for this player in the tournament',
    example: [
      {
        1: '70',
        2: '70',
        3: '70',
        4: '70',
        name: 'Chris Gotterup',
        strokes: '264',
        pos: '1',
        thru: 18,
        today: '-6',
        total: '-16',
      },
    ],
  })
  readonly scores?: ScoresDto[];

  @ApiProperty({
    description: 'Date of request',
    example: '2026-12-09T13:24:06.120Z',
  })
  readonly created_at!: string;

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
}
