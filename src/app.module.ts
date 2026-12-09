import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { RankingsService } from './api/rankings/rankings.service.js';
import { RankingsModule } from './api/rankings/rankings.module.js';
import { ConfigModule } from '@nestjs/config';
import { TournamentsModule } from './api/tournaments/tournaments.module.js';
import { TournamentsService } from './api/tournaments/tournaments.service.js';
import { GamesModule } from './api/games/games.module.js';
import { GamesService } from './api/games/games.service.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true, // Makes ConfigService available everywhere without repeated imports
    }),

    RankingsModule,
    TournamentsModule,
    GamesModule,
  ],
  controllers: [AppController],
  providers: [AppService, RankingsService, TournamentsService, GamesService],
})
export class AppModule {}
