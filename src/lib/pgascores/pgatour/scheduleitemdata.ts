/**
 * Methods to manipulate PGA tour schedule data
 *
 * Format details of the schedule coming from golf channel into
 * our standard representation
 */

import {
  CourseDetails,
  NormalizedSchedule,
  TournamentDetails,
} from '../types.js';
import { isDuplicateCourse } from '~/utils/schedule.js';
import { TournamentGraphData } from './eventdata.js';

const THREE_DAYS = 1000 * 60 * 60 * 24 * 3;

export type ScheduleGraphData = {
  tournamentName: string;
  id: string;
  startDate: number;
  purse: string;
  champion: string;
  tournamentRecap?: {
    courses: {
      name: string;
      par: string;
      yardage: string;
    }[];
  };
};

export type SeasonGraphData = {
  tournaments: ScheduleGraphData[];
};

export class ScheduleItemData {
  constructor(
    private readonly tour: string,
    private readonly year: number,
  ) {}

  /**
   * Find the names of the courses played for each round
   * Some golf clubs have multiple courses so check for that
   *
   * @param {Array} golfClubs array of country clubs
   */
  private getCourses(event: ScheduleGraphData): string[] {
    // console.log("getCourses event: ", event);
    const courses = event?.tournamentRecap?.courses;
    if (!courses) return [];

    const result: string[] = [];
    for (let i = 0; i < courses.length; i++) {
      const course = courses[i];

      if (!isDuplicateCourse(result, course.name)) {
        result.push(course.name);
      }
    }
    return result;
  }

  private getCourseDetails(event: ScheduleGraphData): CourseDetails {
    const courses = event?.tournamentRecap?.courses;

    const result = [];

    if (courses) {
      for (let i = 0; i < courses.length; i++) {
        const course = courses[i];

        const record = {
          name: course.name,
          par: course.par,
          yardage: course.yardage,
        };

        result.push(record);
      }
    }

    return {
      name: event.tournamentName,
      start: new Date(event.startDate),
      end: new Date(event.startDate + THREE_DAYS),
      purse: event.purse,
      course: result[0],
    };
  }

  /**
   * chop up the web elements to gather details about the tournament
   *
   * @param {Object} event tournament details
   */
  private getTournamentDetails(event: ScheduleGraphData): TournamentDetails {
    const details: TournamentDetails = {
      name: event.tournamentName,
      url: '/tournament/' + event.id,
      courses: this.getCourses(event),
      courseDetails: this.getCourseDetails(event),
      tour: this.tour,
      year: this.year,
      id: event.id,
    };

    console.log('found event ' + details.name + ' and id ' + details.id);

    return details;
  }

  /**
   * takes the raw pga tour data and munges it into a common format
   * in the past there have been multiple sources of tour data that have
   * been used.  now we just use the pga tour data, but we still map
   * it to the common format established for the earlier data sources.
   * 
   * The returned data is an array of records, one for each tournament
   * with the following fields:
   *  
      {
        "startDate": "Thu Aug 22 2024 20:00:00 GMT-0400 (Eastern Daylight Time)",
        "endDate": "Sun Aug 25 2024 20:00:00 GMT-0400 (Eastern Daylight Time)",
        "tournament": {
          "name": "BMW Championship",
          "url": "/tournament/R2024028",
          "courses": [
            "Castle Pines Golf Club"
          ],
          "courseDetails": {
            "name": "BMW Championship",
            "start": "Thu Aug 22 2024 20:00:00 GMT-0400 (Eastern Daylight Time)",
            "end": "Sun Aug 25 2024 20:00:00 GMT-0400 (Eastern Daylight Time)",
            "purse": "$20,000,000",
            "course": {
              "name": "Castle Pines Golf Club",
              "par": "-",
              "yardage": "-"
            }
          },
          "tour": "pga",
          "year": 2024,
          "id": "R2024028"
        },
        "purse": "$20,000,000",
        "winner": "Viktor Hovland",
        "key": "R2024028"
      }
   *
   */
  public normalize(tournament: ScheduleGraphData): NormalizedSchedule | null {
    if (!tournament) return null;

    // console.log(JSON.stringify(tournament));

    const schedule: NormalizedSchedule = {
      startDate: new Date(tournament.startDate),
      endDate: new Date(tournament.startDate + THREE_DAYS),
      tournament: this.getTournamentDetails(tournament),
      purse: tournament.purse,
      winner: tournament.champion,
      key: tournament.id,
    };

    return schedule;
  }
}
