import { Controller, Get, Query } from '@nestjs/common';
import { RankingsService } from './rankings.service.js';
import { Logger } from '../../utils/logger.js';
import { BadRequestException } from '@nestjs/common';
import { ApiOkResponse, ApiQuery } from '@nestjs/swagger';
import { RankingDto } from './rankings.dto.js';

const logger = new Logger(false);

@Controller('api/rankings')
export class RankingsController {
  constructor(private readonly rankingsService: RankingsService) {}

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
  @ApiOkResponse({ type: [RankingDto], description: 'List of rankings' })
  search(@Query('tour') tourParam: string, @Query('year') year: number) {
    const tour = tourParam.toLowerCase();

    logger.debug('found tour= ' + tour);

    if (tour !== 'pga' && tour !== 'european') {
      throw new BadRequestException('Invalid tour: ' + tour);
    }

    const thisYear = new Date().getFullYear();

    // [09/16/2020] next year's PGA season now starts in the current
    //              calendar year so allow next year as a valid date
    if (year < 2003 || year > thisYear + 1) {
      throw new BadRequestException('Invalid year: ' + year);
    }

    return this.rankingsService.search(tour, year);
  }
}
