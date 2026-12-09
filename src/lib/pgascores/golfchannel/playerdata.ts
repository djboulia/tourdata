/**
 *
 * helper class for normalizing the player record obtained from the Golf Channel
 * to fit the format we are looking for
 *
 **/

type LeaderBoardRound = {
  roundNumber: string;
  roundScore: number;
};

type Golfer = {
  firstName: string;
  lastName: string;
  golferId: string;
  status: string;
  teeTime: string;
  totalStrokes: string;
  position: string;
  thruHole: string | number;
  todayPar: number | null;
  overallPar: number | null;
  leaderboardRounds: LeaderBoardRound[];
};

type RoundData = {
  round_values: string[];
  par_values: number[];
  net_values: string[];
};

type Rounds = {
  1: RoundData;
  2: RoundData;
  3: RoundData;
  4: RoundData;
};

type PlayerDataEntry = {
  name: string;
  strokes: string;
  pos: string;
  thru: string | number;
  today: string;
  total: string;
  1: string;
  2: string;
  3: string;
  4: string;
  round_details?: Rounds;
};

const formatNetScore = function (score: number) {
  // pretty print the score with zero represented as "even"
  // and above par scores with a leading + sign
  if (score == 0) return 'E';

  if (score > 0) return '+' + score;

  return String(score);
};

//
// if you didn't make the cut (CUT), withdrew (WD), or did not start (DNS) you
// didn't finish the tournament
//
const playerFinishedTournament = function (player: PlayerDataEntry) {
  const pos = player['pos'];

  if (pos === 'WD') {
    return false;
  }
  if (pos === 'CUT') {
    return false;
  }
  if (pos === 'MDF') {
    return false;
  }
  if (pos === 'DNS') {
    return false;
  }

  return true;
};

const isValidScore = function (score: string) {
  // if it has anything but digits, that's bad
  if (String(score).search(/^\s*\d+\s*$/) != -1) {
    return true;
  }

  return false;
};

const fixEmptyRoundScore = function (
  golfer: Golfer,
  playerData: PlayerDataEntry,
) {
  const rounds = ['1', '2', '3', '4'];
  const status = golfer.status.toLowerCase();

  if (status === 'cut') {
    // console.log("cut player: " + JSON.stringify(record));

    if (playerData['3'] === '0' || playerData['3'] == '-') {
      playerData['3'] = 'CUT';
      playerData['4'] = 'CUT';
      playerData.pos = 'CUT';
    } else {
      // some tournaments employ a secondary cut after day three
      // these players will still be "cut" but have a day 3
      // score. MDF == Made Cut Didn't Finish
      playerData['4'] = 'MDF';
      playerData.pos = 'MDF';
    }
  } else if (status === 'did not start') {
    playerData['1'] = 'DNS';
    playerData['2'] = 'DNS';
    playerData['3'] = 'DNS';
    playerData['4'] = 'DNS';
    playerData.pos = 'DNS';
  } else if (status === 'withdrawn') {
    for (const round of rounds) {
      if ((playerData as any)[round] === '-') {
        (playerData as any)[round] = 'WD';
      }
    }
    playerData.pos = 'WD';
  } else if (status === '') {
    // look for the case where the golfer is still active in the
    // tournament, but has not completed all of his rounds
    // in this case, we put his tee time in the next scoring slot
    // this mimics old behavior in a prior golf data provider

    for (const round of rounds) {
      if ((playerData as any)[round] === '-') {
        (playerData as any)[round] = golfer.teeTime;
        break;
      }
    }
  }
};

//
// public interface
//

export class PlayerData {
  constructor(private readonly golfer: Golfer) {}

  // data is player scoring information for this tournament.
  // It should be of the form:
  //
  // {
  //      "name": 'Jason Day',/* player name in First<sp>Last format */
  //      "1": "71",          /* round 1-4 scores.  '-' for rounds not played */
  //      "2": "72",
  //      "3": "72",
  //      "4": "73",
  //      "pos": "T7",        /* can be a score or status, e.g. "WD", "CUT", "DNS", "MDF"
  //      "total": "E",       /* total relative to par */
  //      "thru": "18",        /* how many holes played in last round (1-18) */
  //      "today": "+1",      /* score in last round played */
  //      "strokes": "288"    /* total strokes so far in tournament */
  // }
  //
  // unfortunately, it doesn't always come in from the back end service
  // provider (e.g. golfchannel.com) in exactly the right format.  so
  // we use this object to turn the data into the normalized format above

  public normalize(): PlayerDataEntry {
    const record: PlayerDataEntry = {
      name: '',
      strokes: '-',
      pos: '-',
      thru: '-',
      today: '-',
      total: '-',
      1: '-',
      2: '-',
      3: '-',
      4: '-',
    };

    record.name = this.golfer.firstName + ' ' + this.golfer.lastName;
    record.strokes = this.golfer.totalStrokes.toString();

    if (this.golfer.position) {
      record.pos = this.golfer.position;
    }

    if (this.golfer.thruHole) {
      record.thru = this.golfer.thruHole;
    }

    if (this.golfer.todayPar != null) {
      record.today = formatNetScore(this.golfer.todayPar);
    }

    if (this.golfer.overallPar != null) {
      record.total = formatNetScore(this.golfer.overallPar);
    }

    for (var j = 0; j < this.golfer.leaderboardRounds.length; j++) {
      const roundInfo = this.golfer.leaderboardRounds[j];
      const roundNumber = roundInfo.roundNumber.toString();
      switch (roundNumber) {
        case '1':
        case '2':
        case '3':
        case '4':
          record[roundNumber] = roundInfo.roundScore.toString();
          break;
        default:
          console.warn(`Unexpected round number: ${roundNumber}`);
          break;
      }
    }

    fixEmptyRoundScore(this.golfer, record);

    // The Golf Channel site puts scores in even for players who didn't make the
    // cut, withdrew, etc.  We fix that here
    if (!playerFinishedTournament(record)) {
      record['today'] = '-';
      record['thru'] = '-';
    }

    // strokes can be blank if the player hasn't started yet.  fix that
    if (!isValidScore(record['strokes'])) {
      record['strokes'] = '-';
    }

    // console.log('Normalized player record:', record);
    return record;
  }

  addRoundDetails(record: Record<string, any>, scorecards: any[]) {
    // go through the scorecards, find this golfer's per hole
    // scoring information
    for (let i = 0; i < scorecards.length; i++) {
      const scorecard = scorecards[i];

      if (scorecard.golferId === this.golfer.golferId) {
        const round = scorecard.round;
        const currentRound = {
          round_values: [] as any,
          par_values: [] as any,
          net_values: [] as any,
        };

        if (round === null) {
          console.error('Found null round for ' + record.name);
          return record;
        }

        // console.log("found per hole scores for " + record.name + " round " + round);

        for (let j = 1; j <= 18; j++) {
          currentRound.round_values.push('');
          currentRound.par_values.push('');
          currentRound.net_values.push('');
        }

        for (let j = 0; j < scorecard.scores.length; j++) {
          const score = scorecard.scores[j];
          const netScore = score.score === '' ? '' : score.score - score.par;

          currentRound.round_values[j] = score.score;
          currentRound.par_values[j] = score.par;
          currentRound.net_values[j] =
            netScore === '' ? '' : formatNetScore(netScore);
        }

        // console.log(round.name + " round " + round + ": " + JSON.stringify(currentRound));

        if (!record.round_details) {
          record.round_details = {};
        }
        record.round_details[round] = currentRound;
      }
    }

    return record;
  }
}
