import { NormalizedEvent, NormalizedSchedule } from '../types.js';
import { Player, NormalizedPlayer, PlayerData } from './player.js';
import { Rounds } from './playerdetails.js';

export type TournamentGraphData = {
  leaderboardV2: {
    players: PlayerData[];
    rounds: Rounds;
  };
};

/**
 * Format details of a given tournament coming from the pga tour into
 * our standard representation
 *
 * @param {Boolean} includeDetails true to get per hole scoring details
 */
export class EventData {
  constructor(private readonly includeDetails: boolean) {}
  /**
   * check to make sure the data structure is what we're expecting
   */
  public isValid(tournament_data: TournamentGraphData) {
    if (!tournament_data || !tournament_data.leaderboardV2) {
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
   * returned data structure for an event looks like this:
   * 
      {
        "name": "Fortinet Championship",
        "start": "2021-09-16T00:00:00",
        "end": "2021-09-19T00:00:00",
        "scores": [..],
        "created_at": "2024-01-06T16:29:54.440Z",
        "format": "stroke",
        "major": false
      }

      each score in scores[] above looks like this:
      {
          "1": 67,
          "2": 72,
          "3": 65,
          "4": 65,
          "name": "Max Homa",
          "strokes": 269,
          "pos": "1",
          "thru": 18,
          "today": "-7",
          "total": "-19",
          "round_details": {...} // see below
      }

   * @param {Object} tournament_data
   */
  public normalize(
    tournament_data: TournamentGraphData,
    eventDetails: NormalizedSchedule,
  ): NormalizedEvent | null {
    const leaderboard = tournament_data.leaderboardV2;
    // we should have an object with a valid leaderboard and golfer array
    // check that first before we load up the players
    if (!leaderboard) {
      console.log("Couldn't find golfer data!!");
      // console.log(JSON.stringify(tournament_data.leaderboard));
      return null;
    }

    const playerParser = new Player(this.includeDetails);
    const records: NormalizedPlayer[] = [];

    for (const player of leaderboard.players) {
      const record = playerParser.normalize(player, leaderboard.rounds);

      if (record) {
        // console.log("player:", record);
        records.push(record);
      } else {
        console.log(
          'EventData.normalize, skipping player record with invalid data: ',
          player,
        );
      }
    }

    const eventData = {
      name: eventDetails.tournament.name,
      start: eventDetails.startDate,
      end: eventDetails.endDate,
      course: eventDetails.tournament?.courseDetails?.course,
      scores: records,
      created_at: new Date(),
    };

    return eventData;
  }
}
