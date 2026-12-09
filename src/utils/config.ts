//
// access config data in loop back server/config.local.json
//

import { ConfigService } from '@nestjs/config';

export class Config {
  constructor(private readonly configService: ConfigService) {}

  public getStorageConfig() {
    const accessKeyId = this.configService.get<string>('AWS_ACCESS_KEY_ID');
    const secretAccessKey = this.configService.get<string>(
      'AWS_SECRET_ACCESS_KEY',
    );

    if (!accessKeyId || !secretAccessKey) {
      throw new Error('AWS credentials are not set in environment variables');
    }

    const credentials = {
      region: this.configService.get<string>('AWS_REGION'),
      accessKeyId: accessKeyId,
      secretAccessKey: secretAccessKey,
    };

    return credentials;
  }

  // archive config data here
  public archive = {
    getWorldRankingsBucket: function () {
      return 'tourdata-rankings-pga';
    },
    getGolfChannelBucket: function () {
      return 'tourdata-gc-pga';
    },
    getPGATourBucket: function () {
      return 'tourdata-pgatour-pga';
    },
    getWorldRankingsId: function (year: number) {
      return year + '-pga-tour-rankings';
    },
    getTourScheduleId: function (year: number, tour: string) {
      return year + '-' + tour + '-schedule';
    },
    getTourEventId: function (year: number, tour: string, eventid: string) {
      return year + '-' + tour + '-schedule-event-' + eventid;
    },
  };
}
