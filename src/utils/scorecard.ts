export const parseNetScore = function (score: any): number {
  // parse a score in net format, e.g. -3, E, +1
  // returns NaN if the score isn't valid

  if (typeof score === 'string' || score instanceof String) {
    // look for special case of "even" par as "E"
    if (score.toUpperCase() == 'E') {
      return 0;
    }
  }

  return parseInt(score);
};

export const formatNetScore = function (score: number): string {
  // pretty print the score with zero represented as "even"
  // and above par scores with a leading + sign
  if (score == 0) return 'E';

  if (score > 0) return '+' + score;

  return String(score);
};

export const isValidScore = function (score: number | string): boolean {
  // if it has anything but digits, that's bad
  if (String(score).search(/^\s*\d+\s*$/) != -1) {
    return true;
  }

  return false;
};

export const isValidNetScore = function (score: number | string): boolean {
  return !isNaN(parseNetScore(score));
};

export const isNumber = function (str: any): boolean {
  var result = parseInt(str);
  return !isNaN(result);
};

export const parsePosition = function (posString: string): number | null {
  // pos is a string which could be the position number
  // or (in the case of ties) a number with a T in front of it
  // look for that here
  var pos = null;

  if (isNumber(posString)) {
    pos = parseInt(posString);
  } else if (posString.startsWith('T')) {
    pos = parseInt(posString.substr(1));
  } else {
    // this could be things like "CUT", "WD", etc.
    pos = null;
  }

  return pos;
};
