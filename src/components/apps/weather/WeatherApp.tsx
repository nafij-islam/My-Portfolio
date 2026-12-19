"use client";

import { useEffect, useMemo, useState } from "react";
import { Droplets, MapPin, RefreshCw, Thermometer, Umbrella, Wind } from "lucide-react";

import { WeatherIcon } from "@/components/os/WeatherIcon";
import { getWeatherWidgetBackground } from "@/components/os/weather-theme";
import {
  convertTemp,
  readSavedTempUnit,
  saveTempUnit,
  useWeatherData,
  type WeatherTempUnit,
} from "@/lib/weather-client";

function formatWindCompass(deg: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return dirs[idx] ?? "N";
}

export default function WeatherApp() {
  const weather = useWeatherData();
  const [unit, setUnit] = useState<WeatherTempUnit>("C");

  useEffect(() => {
    setUnit(readSavedTempUnit());
  }, []);

  const handleUnitChange = (nextUnit: WeatherTempUnit) => {
    setUnit(nextUnit);
    saveTempUnit(nextUnit);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("nafij-weather-unit-change"));
    }
  };

  const data = weather.status === "ready" ? weather.data : null;

  const weekTempBounds = useMemo(() => {
    if (!data || data.daily.length === 0) return { min: 15, max: 35, span: 20 };
    const lows = data.daily.map((d) => d.lowC);
    const highs = data.daily.map((d) => d.highC);
    const min = Math.min(...lows);
    const max = Math.max(...highs);
    return { min, max, span: Math.max(1, max - min) };
  }, [data]);

  const heroGradient = data
    ? getWeatherWidgetBackground(data.current.conditionKind, data.current.isDay)
    : undefined;

  return (
    <div className="flex h-full min-h-0 bg-[var(--bg)] text-[var(--text)]">
      {/* Apple Weather Location Sidebar */}
      <aside className="os-sidebar hidden sm:flex w-52 shrink-0 flex-col justify-between p-3">
        <div className="space-y-2">
          <p className="os-sidebar-header px-1">Locations</p>

          <div
            data-selected="true"
            className="os-sidebar-row px-3 py-2.5 flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <p className="text-[13px] font-semibold truncate">Dhaka</p>
              <p className="text-[11px] opacity-85 truncate">
                {data ? data.current.conditionLabel : weather.status === "error" ? "Unavailable" : "Loading…"}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[18px] font-light tabular-nums leading-none">
                {data ? `${convertTemp(data.current.temperatureC, unit)}°` : "--°"}
              </p>
              {data && (
                <p className="text-[10px] opacity-80 tabular-nums mt-1">
                  H:{convertTemp(data.todayHighC, unit)}° L:{convertTemp(data.todayLowC, unit)}°
                </p>
              )}
            </div>
          </div>
        </div>

        <p className="px-1 text-[11px] text-[var(--text-3)]">
          23.81° N, 90.41° E · Studio
        </p>
      </aside>

      {/* Main Forecast Area */}
      <main className="os-scroll flex flex-1 min-w-0 flex-col justify-between overflow-y-auto p-4 sm:p-5 space-y-4">
        {/* Top Controls Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-[12px] text-[var(--text-2)]">
            <MapPin size={13} aria-hidden="true" />
            <span>Dhaka, Bangladesh</span>
          </div>

          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="Temperature unit"
              className="os-segmented inline-flex items-center"
            >
              {(["C", "F"] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  aria-pressed={unit === u}
                  data-active={unit === u ? "true" : "false"}
                  onClick={() => handleUnitChange(u)}
                  className="os-segmented-item os-focus-ring rounded-[5px] px-2.5 py-0.5 text-[12px] font-medium text-[var(--text-2)] hover:text-[var(--text)]"
                >
                  °{u}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={weather.refresh}
              disabled={weather.status === "loading"}
              aria-label="Refresh forecast"
              className="os-btn-secondary os-focus-ring inline-flex h-7 w-7 items-center justify-center p-0"
            >
              <RefreshCw
                size={13}
                className={weather.status === "loading" ? "animate-spin" : ""}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Loading State */}
        {(weather.status === "loading" || weather.status === "idle") && !data && (
          <div className="flex-1 flex flex-col items-center justify-center py-12 space-y-2 text-[var(--text-2)]">
            <WeatherIcon condition="partly-cloudy" isDay size={40} />
            <p className="text-[13px] font-medium">Loading Dhaka forecast…</p>
          </div>
        )}

        {/* Unavailable Error State */}
        {weather.status === "error" && !data && (
          <div className="os-card flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
            <WeatherIcon condition="cloudy" isDay size={44} />
            <div className="space-y-1">
              <h2 className="text-[16px] font-semibold text-[var(--text)]">
                Weather unavailable
              </h2>
              <p className="text-[12px] text-[var(--text-2)] max-w-sm">
                {weather.errorMessage ??
                  "Unable to load live conditions right now. Please try again shortly."}
              </p>
            </div>
            <button
              type="button"
              onClick={weather.refresh}
              className="os-btn-primary os-focus-ring px-4 py-1.5"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Active Forecast Dashboard */}
        {data && (
          <div className="space-y-4">
            {/* Hero Temperature Card */}
            <section
              style={heroGradient ? { background: heroGradient } : undefined}
              className="os-card p-5 flex items-center justify-between gap-4"
            >
              <div>
                <h2 className="text-[18px] font-semibold text-[var(--text)]">
                  {data.location}
                </h2>
                <p className="mt-1 text-[48px] font-light leading-none tabular-nums text-[var(--text)]">
                  {convertTemp(data.current.temperatureC, unit)}°
                </p>
                <p className="mt-2 text-[13px] font-medium text-[var(--text)]">
                  {data.current.conditionLabel}
                </p>
                <p className="text-[12px] text-[var(--text-2)] tabular-nums">
                  High {convertTemp(data.todayHighC, unit)}° · Low{" "}
                  {convertTemp(data.todayLowC, unit)}°
                </p>
              </div>

              <WeatherIcon
                condition={data.current.conditionKind}
                isDay={data.current.isDay}
                size={68}
              />
            </section>

            {/* 24-Hour Forecast Strip */}
            <section aria-label="24-hour forecast" className="os-card p-3.5 space-y-2.5">
              <p className="os-sidebar-header">24-Hour Forecast</p>
              <div className="os-scroll flex items-center gap-4 overflow-x-auto pb-1">
                {data.hourly.map((hourItem) => (
                  <div
                    key={hourItem.timeIso}
                    className="flex min-w-[46px] shrink-0 flex-col items-center gap-2 text-center"
                  >
                    <span className="text-[11px] font-medium text-[var(--text-2)] whitespace-nowrap">
                      {hourItem.hourLabel}
                    </span>
                    <WeatherIcon
                      condition={hourItem.conditionKind}
                      isDay={hourItem.isDay}
                      size={20}
                    />
                    <span className="text-[13px] font-medium tabular-nums text-[var(--text)]">
                      {convertTemp(hourItem.tempC, unit)}°
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* 7-Day Forecast List */}
            <section aria-label="7-day forecast" className="os-card p-3.5 space-y-2">
              <p className="os-sidebar-header">7-Day Forecast</p>
              <div className="divide-y divide-[var(--separator)]">
                {data.daily.map((dayItem) => {
                  const leftPct =
                    ((dayItem.lowC - weekTempBounds.min) / weekTempBounds.span) *
                    100;
                  const widthPct = Math.max(
                    10,
                    ((dayItem.highC - dayItem.lowC) / weekTempBounds.span) * 100
                  );

                  return (
                    <div
                      key={dayItem.dateKey}
                      className="grid grid-cols-[64px_32px_36px_minmax(0,1fr)_36px] items-center gap-2.5 py-2 text-[13px]"
                    >
                      <span className="font-medium text-[var(--text)]">
                        {dayItem.dayLabel}
                      </span>

                      <WeatherIcon
                        condition={dayItem.conditionKind}
                        isDay
                        size={20}
                      />

                      <span className="text-right tabular-nums text-[var(--text-2)]">
                        {convertTemp(dayItem.lowC, unit)}°
                      </span>

                      <div
                        aria-hidden="true"
                        className="os-weather-range-track relative h-1.5 w-full overflow-hidden rounded-full"
                      >
                        <div
                          style={{
                            left: `${Math.min(90, Math.max(0, leftPct))}%`,
                            width: `${Math.min(100, widthPct)}%`,
                          }}
                          className="os-weather-range-fill absolute top-0 bottom-0 rounded-full"
                        />
                      </div>

                      <span className="text-right font-medium tabular-nums text-[var(--text)]">
                        {convertTemp(dayItem.highC, unit)}°
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Detail Cards Grid */}
            <section
              aria-label="Current condition metrics"
              className="grid grid-cols-2 lg:grid-cols-4 gap-2.5"
            >
              <div className="os-card p-3.5 space-y-1">
                <p className="os-sidebar-header flex items-center gap-1.5">
                  <Thermometer size={12} aria-hidden="true" />
                  Feels like
                </p>
                <p className="text-[22px] font-light tabular-nums text-[var(--text)]">
                  {convertTemp(data.current.feelsLikeC, unit)}°
                </p>
                <p className="text-[11px] text-[var(--text-2)]">
                  Apparent temperature
                </p>
              </div>

              <div className="os-card p-3.5 space-y-1">
                <p className="os-sidebar-header flex items-center gap-1.5">
                  <Droplets size={12} aria-hidden="true" />
                  Humidity
                </p>
                <p className="text-[22px] font-light tabular-nums text-[var(--text)]">
                  {data.current.humidity}%
                </p>
                <p className="text-[11px] text-[var(--text-2)]">
                  Relative air moisture
                </p>
              </div>

              <div className="os-card p-3.5 space-y-1">
                <p className="os-sidebar-header flex items-center gap-1.5">
                  <Wind size={12} aria-hidden="true" />
                  Wind
                </p>
                <p className="text-[22px] font-light tabular-nums text-[var(--text)]">
                  {data.current.windSpeedKmh} <span className="text-[12px]">km/h</span>
                </p>
                <p className="text-[11px] text-[var(--text-2)]">
                  Direction {formatWindCompass(data.current.windDirectionDeg)} (
                  {data.current.windDirectionDeg}°)
                </p>
              </div>

              <div className="os-card p-3.5 space-y-1">
                <p className="os-sidebar-header flex items-center gap-1.5">
                  <Umbrella size={12} aria-hidden="true" />
                  Precipitation
                </p>
                <p className="text-[22px] font-light tabular-nums text-[var(--text)]">
                  {data.current.precipitationMm} <span className="text-[12px]">mm</span>
                </p>
                <p className="text-[11px] text-[var(--text-2)]">
                  Next 1-hour total
                </p>
              </div>
            </section>
          </div>
        )}

        {/* Attribution Footer */}
        <footer className="pt-2 border-t border-[var(--separator)] flex items-center justify-between text-[11px] text-[var(--text-3)]">
          <span>Weather data from MET Norway</span>
          <span>Dhaka, BD</span>
        </footer>
      </main>
    </div>
  );
}
