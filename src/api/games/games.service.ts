import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getScores } from '~/lib/games/fantasy.js';

@Injectable()
export class GamesService {
  constructor(private readonly configService: ConfigService) {}

  async getEvent(tour: string, year: number, tournamentId: string) {
    const scores = await getScores(
      this.configService,
      tour,
      year,
      tournamentId,
    );
    return scores;
  }
}
