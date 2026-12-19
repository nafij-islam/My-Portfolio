// PLACEHOLDER: set my real working hours and days

export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sun ... 6 = Sat

export interface AvailabilityConfig {
  timezone: string;
  days: WeekdayIndex[];
  /** Start time in 24h HH:MM format in `timezone` */
  start: string;
  /** End time in 24h HH:MM format in `timezone` */
  end: string;
  note: string;
}

// PLACEHOLDER: set my real working hours and days
export const availability: AvailabilityConfig = {
  timezone: "Asia/Dhaka",
  days: [0, 1, 2, 3, 4],
  start: "10:00",
  end: "18:00",
  note: "Available for calls",
};
