import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WorldRankingsProvider } from '~/lib/pgascores/worldrankingsprovider.js';

@Injectable()
export class RankingsService {
  constructor(private readonly configService: ConfigService) {}

  async search(tour: string, year: number) {
    const rankingsProvider = new WorldRankingsProvider(this.configService);
    console.log('searching rankings for tour= ' + tour + ', year= ' + year);
    const result = await rankingsProvider.get(tour, year);
    return result ?? [];
  }
}
