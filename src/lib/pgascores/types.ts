/**
 * TourDataSchedule and TourDataEvent are the two types exposed to consumers of the tour data module
 * They represent a unified format for schedule and event data regardless of the underlying provider
 * (Golf Channel or PGA Tour)
 */

export type TourDataSchedule = {
  startDate: Date;
  endDate: Date;
  tournament: string;
  link: {
    rel: string;
    href: string;
  };
  courses: string[];
  format: string;
  major: boolean;
  purse: string;
  winner: string;
};

export type TourDataEvent = {
  name: string;
  start: Date;
  end: Date;
  scores: any[];
  major: boolean;
  format: string;
  created_at: Date;
};

export type TourRanking = {
  rank: string;
  name: string;
  player_id: string;
};

/**
 * These classes represent the normalized internal structure for event and schedule data
 * used within the tour data module, before being transformed into the unified format
 * exposed to consumers.
 */

type Course = {
  name: string;
  par: string;
  yardage: string;
};

export type NormalizedEvent = {
  name: string;
  start: Date;
  end: Date;
  course: Course;
  scores: any[];
};

export type CourseDetails = {
  name: string;
  start: Date;
  end: Date;
  purse: string;
  course: Course;
};

export type TournamentDetails = {
  name: string;
  url: string;
  courses: string[];
  courseDetails: CourseDetails;
  tour: string;
  year: number;
  id: string;
};

export type NormalizedSchedule = {
  startDate: Date;
  endDate: Date;
  tournament: TournamentDetails;
  purse: string;
  winner: string;
  key: string;
};
