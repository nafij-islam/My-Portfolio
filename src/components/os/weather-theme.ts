import type { WeatherConditionKind } from "@/lib/weather-types";

/**
 * Exempt from check:colors.
 * Provides subtle desaturated sky gradients keyed by condition and day/night.
 */
export function getWeatherWidgetBackground(
  conditionKind: WeatherConditionKind,
  isDay: boolean
): string {
  if (conditionKind === "clear" || conditionKind === "fair") {
    return isDay
      ? "linear-gradient(155deg, rgba(46, 72, 102, 0.68) 0%, rgba(28, 43, 66, 0.78) 100%)"
      : "linear-gradient(155deg, rgba(24, 32, 54, 0.76) 0%, rgba(16, 20, 34, 0.84) 100%)";
  }

  if (conditionKind === "partly-cloudy") {
    return isDay
      ? "linear-gradient(155deg, rgba(54, 70, 88, 0.68) 0%, rgba(30, 38, 48, 0.78) 100%)"
      : "linear-gradient(155deg, rgba(30, 36, 50, 0.76) 0%, rgba(20, 24, 34, 0.84) 100%)";
  }

  if (conditionKind === "cloudy" || conditionKind === "fog") {
    return "linear-gradient(155deg, rgba(54, 58, 66, 0.72) 0%, rgba(30, 32, 38, 0.82) 100%)";
  }

  if (conditionKind === "rain" || conditionKind === "thunder") {
    return "linear-gradient(155deg, rgba(38, 50, 64, 0.76) 0%, rgba(22, 28, 36, 0.86) 100%)";
  }

  // Snow / Sleet
  return "linear-gradient(155deg, rgba(64, 74, 88, 0.72) 0%, rgba(36, 42, 52, 0.82) 100%)";
}
