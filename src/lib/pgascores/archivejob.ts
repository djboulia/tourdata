/**
 * we periodically save away the tour data for tournaments into
 * cloud storage for prior tournaments that have
 * completed.  this avoids hitting the back end web site and
 * guards against the data disappearing in the future (which happens
 * from time to time)
 */

import { CronJob } from 'cron';
import { ConfigService } from '@nestjs/config';

import { SeasonArchiver } from './archiver/seasonarchiver.js';
import { RankingsArchiver } from './archiver/rankingsarchiver.js';

var archive = function (configService: ConfigService) {
  const tour = 'pga';
  let year = new Date().getFullYear();

  // try to archive the past events for the current season
  let seasonArchiver = new SeasonArchiver(configService, tour);
  seasonArchiver.archive(year);

  // try to archive last year's rankings data (if it's not already archived)
  let rankingsArchiver = new RankingsArchiver(configService, tour);
  rankingsArchiver.archive(year - 1);
};

export const run = function (configService: ConfigService) {
  // run once at the start
  archive(configService);

  // create a cron job to run the archiver weekly
  // we pick every tuesday at 8am since that will
  // likely be between PGA tour events which typically
  // run from Thu-Sun
  //
  // cron fields are as follows:
  //      Seconds: 0-59
  //      Minutes: 0-59
  //      Hours: 0-23
  //      Day of Month: 1-31
  //      Months: 0-11 (Jan-Dec)
  //      Day of Week: 0-6 (Sun-Sat)

  var croninterval = '0 0 8 * * 2';

  var job = new CronJob(
    croninterval,
    function () {
      archive(configService);
    }, // run this job at the specified interval
    function () {
      /* This function is executed when the job stops */
    },
    true /* Start the job right now */,
    'America/New_York' /* Time zone of this job. */,
  );

  job.start();
};
