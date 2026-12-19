export type WeatherConditionKind =
  | "clear"
  | "fair"
  | "partly-cloudy"
  | "cloudy"
  | "fog"
  | "rain"
  | "thunder"
  | "snow";

export interface HourlyForecastPoint {
  timeIso: string;
  hourLabel: string;
  tempC: number;
  symbolCode: string;
  conditionKind: WeatherConditionKind;
  isDay: boolean;
  precipMm: number;
}

export interface DailyForecastPoint {
  dateKey: string;
  dayLabel: string;
  highC: number;
  lowC: number;
  symbolCode: string;
  conditionKind: WeatherConditionKind;
  conditionLabel: string;
  precipMm: number;
}

export interface WeatherSuccessPayload {
  ok: true;
  location: string;
  latitude: number;
  longitude: number;
  updatedAtIso: string;
  fetchedAtIso: string;
  current: {
    temperatureC: number;
    feelsLikeC: number;
    humidity: number;
    windSpeedKmh: number;
    windDirectionDeg: number;
    precipitationMm: number;
    symbolCode: string;
    conditionKind: WeatherConditionKind;
    conditionLabel: string;
    isDay: boolean;
  };
  todayHighC: number;
  todayLowC: number;
  hourly: HourlyForecastPoint[];
  daily: DailyForecastPoint[];
}

export type WeatherErrorCode =
  | "UPSTREAM_ERROR"
  | "INVALID_RESPONSE"
  | "NETWORK_ERROR";

export interface WeatherErrorPayload {
  ok: false;
  code: WeatherErrorCode;
  message: string;
}

export type WeatherApiResponse = WeatherSuccessPayload | WeatherErrorPayload;
