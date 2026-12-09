import { ApiProperty } from '@nestjs/swagger';

export class RankingDto {
  @ApiProperty({
    description: 'World Ranking Position',
    example: '1',
  })
  readonly ramnk!: string;

  @ApiProperty({
    description: 'Player Name',
    example: 'Tiger Woods',
  })
  readonly name!: string;

  @ApiProperty({
    description: 'Player ID',
    example: 'tiger_woods',
  })
  readonly player_id!: string;
}
