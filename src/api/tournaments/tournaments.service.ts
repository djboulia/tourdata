import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BadRequestException } from '@nestjs/common';
import { TourDataProvider } from '~/lib/pgascores/tourdataprovider.js';

@Injectable()
export class TournamentsService {
  constructor(private readonly configService: ConfigService) {}

  async search(tour: string, year: number) {
    const tourDataProvider = new TourDataProvider(
      this.configService,
      tour,
      year,
    );
    console.log(
      'searching tour schedule for tour= ' + tour + ', year= ' + year,
    );

    try {
      const result = await tourDataProvider.getSchedule();
      return result ?? [];
    } catch (error) {
      console.error('Error searching tour schedule:', error);
      throw new BadRequestException(
        'Error fetching schedule for tour: ' + tour + ', year: ' + year,
      );
    }
  }

  async getEvent(
    tour: string,
    year: number,
    tournamentId: string,
    includeDetails: boolean,
  ) {
    const tourDataProvider = new TourDataProvider(
      this.configService,
      tour,
      year,
    );
    try {
      return await tourDataProvider.getEvent(tournamentId, includeDetails);
    } catch (error) {
      console.error('Error fetching event details:', error);
      throw new BadRequestException(
        `Error fetching event details for tour: ${tour}, year: ${year}, tournamentId: ${tournamentId}`,
      );
    }
  }
}
