import { NormalizedEvent } from '../types.js';
import { PlayerData } from './playerdata.js';

/**
 * debug function to dump the top level parts of the JSON structure
 *
 * @param {Object} obj
 */
const dumpData = function (obj: any) {
  for (var key in obj) {
    if (obj.hasOwnProperty(key)) {
      console.log(key + ' -> ' + obj[key]);
    }
  }
};

/**
 * the incoming JSON object is enormous and contains a bunch
 * of stuff we wouldn't need to see.  This allows a check
 * of the data structures we're expecting to see in the object
 *
 * @param {Object} tournament_data
 */
const dumpTournamentData = function (tournament_data: any) {
  dumpData(tournament_data);
  console.log('leaderboard:');
  dumpData(tournament_data.leaderboard);
  console.log('scorecards[0]:');
  dumpData(tournament_data.leaderboard.scorecards[0]);
  if (tournament_data.leaderboard.scorecards[0]) {
    console.log('scores[0]:');
    dumpData(tournament_data.leaderboard.scorecards[0].scores[0]);
  }
  console.log('event:');
  dumpData(tournament_data.event);
  console.log('golfClubs[0]:');
  dumpData(tournament_data.event.golfClubs[0]);
  console.log('courses[0]:');
  dumpData(tournament_data.event.golfClubs[0].courses[0]);
};

/**
 * Format details of a given tournament coming from the golf channel into
 * our standard representation
 *
 * @param {Boolean} includeDetails true to get per hole scoring details
 */
export class EventData {
  constructor(private readonly includeDetails: boolean) {}

  /**
   * check to make sure the data structure is what we're expecting
   */
  public isValid(tournament_data: any) {
    if (!tournament_data || !tournament_data.result) {
      // console.log("EventData.normalize: invalid tournament_data: " + JSON.stringify(tournament_data));
      console.log(
        'EventData.isValid: invalid tournament_data: ' +
          JSON.stringify(tournament_data),
      );
      return false;
    }

    return true;
  }

  /**
   * Main entry point for the module.  Returns tournament data in a common format
   *
   * [djb 06/05/2020]
   * Format of the object changed in mid 2020.  we handle that in here
   *
   * @param {*} tournament_data
   */
  normalize(tournament_data: any, eventDetails: any): NormalizedEvent | null {
    // check for valid format
    if (!this.isValid(tournament_data)) {
      return null;
    }

    // data structure starts at the 'result' property of the incoming object
    tournament_data = tournament_data.result;

    // dumpTournamentData(tournament_data);

    // we should have an object with a valid leaderboard and golfer array
    // check that first before we load up the players
    if (!tournament_data.golfers) {
      console.log("Couldn't find golfer data!!");
      // console.log(JSON.stringify(tournament_data.leaderboard));
      return null;
    }

    const records = [];
    const golfers = tournament_data.golfers;

    // console.log(JSON.stringify(golfers));

    for (var i = 0; i < golfers.length; i++) {
      const golfer = golfers[i];
      const player = new PlayerData(golfer);
      let record = player.normalize();

      if (this.includeDetails) {
        const detailsRecord = player.addRoundDetails(
          record,
          tournament_data.scorecards,
        );
        records.push(detailsRecord);
      } else {
        // console.log(JSON.stringify(record));
        records.push(record);
      }
    }

    const course = eventDetails.tournament?.courseDetails?.course;

    const eventData: NormalizedEvent = {
      name: eventDetails.tournament.name,
      start: eventDetails.startDate,
      end: eventDetails.endDate,
      course: {
        name: course?.name,
        par: course?.par?.toString(),
        yardage: course?.yardage?.toString(),
      },
      scores: records,
    };

    return eventData;
  }
}
