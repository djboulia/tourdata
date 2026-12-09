import { Controller, Get, Param, Query } from '@nestjs/common';
import { GamesService } from './games.service.js';
import { Logger } from '../../utils/logger.js';
import { ApiParam } from '@nestjs/swagger';

const logger = new Logger(false);

@Controller('api/games')
export class GamesController {
  constructor(private readonly gamesService: GamesService) {}

  @Get(':year/tour/:tour/event/:event')
  @ApiParam({
    name: 'tour',
    required: true,
    description: 'Filter rankings by tour',
    example: 'pga',
  })
  @ApiParam({
    name: 'year',
    required: true,
    description: 'Filter rankings by year',
    example: 2026,
  })
  @ApiParam({
    name: 'event',
    required: true,
    description: 'Filter rankings by event',
    example: 'R2026006',
  })
  event(
    @Param('tour') tour: string,
    @Param('year') year: number,
    @Param('event') event: string,
  ) {
    return this.gamesService.getEvent(tour, year, event);
  }
}
