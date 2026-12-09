import { Controller, Get, Param, Query } from '@nestjs/common';
import { TournamentsService } from './tournaments.service.js';
import { Logger } from '~/utils/logger.js';
import { BadRequestException } from '@nestjs/common';
import { ApiOkResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { TournamentsDto } from './tournaments.dto.js';
import { TournamentDto } from './tournament.dto.js';

const logger = new Logger(false);

@Controller('api/tournaments')
export class TournamentsController {
  constructor(private readonly tournamentsService: TournamentsService) {}

  @Get('search')
  @ApiQuery({
    name: 'tour',
    required: true,
    description: 'Filter rankings by tour',
    example: 'pga',
  })
  @ApiQuery({
    name: 'year',
    required: true,
    description: 'Filter rankings by year',
    example: 2026,
  })
  @ApiOkResponse({
    type: [TournamentsDto],
    description: 'Tournament schedule for given tour and year',
  })
  search(@Query('tour') tourParam: string, @Query('year') year: number) {
    const tour = tourParam.toLowerCase();

    logger.debug('found tour= ' + tour);

    if (tour !== 'pga' && tour !== 'european') {
      throw new BadRequestException('Invalid tour: ' + tour);
    }

    const thisYear = new Date().getFullYear();

    if (year < 2013 || year > thisYear + 1) {
      throw new BadRequestException('Invalid year: ' + year);
    }

    return this.tournamentsService.search(tour, year);
  }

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
  @ApiQuery({
    name: 'details',
    required: false,
    description: 'Include detailed per player scoring information',
    example: false,
  })
  @ApiOkResponse({
    type: TournamentDto,
    description: 'Tournament details for given tour, year and event',
  })
  event(
    @Param('tour') tour: string,
    @Param('year') year: number,
    @Param('event') event: string,
    @Query('details') includeDetails: boolean,
  ) {
    return this.tournamentsService.getEvent(
      tour,
      year,
      event,
      includeDetails?.toString() === 'true', // query parms still come in as strings, convert here
    );
  }
}
