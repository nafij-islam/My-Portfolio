import type { WeatherConditionKind } from "@/lib/weather-types";

interface WeatherIconProps {
  condition: WeatherConditionKind;
  isDay?: boolean;
  size?: number;
  className?: string;
}

/**
 * Original minimal macOS-style vector weather icons styled exclusively via CSS classes
 * in globals.css (no emojis, no raw color literals).
 */
export function WeatherIcon({
  condition,
  isDay = true,
  size = 24,
  className = "",
}: WeatherIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {condition === "clear" && isDay && (
        <g>
          <circle cx="12" cy="12" r="4.5" className="os-weather-sun" />
          <path
            d="M12 2.5V4.8M12 19.2V21.5M2.5 12H4.8M19.2 12H21.5M5.3 5.3L6.9 6.9M17.1 17.1L18.7 18.7M18.7 5.3L17.1 6.9M6.9 17.1L5.3 18.7"
            className="os-weather-sun-ray"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>
      )}

      {condition === "clear" && !isDay && (
        <path
          d="M17.5 14.8A6.2 6.2 0 0 1 9.2 6.5a6.4 6.4 0 1 0 8.3 8.3Z"
          className="os-weather-moon"
        />
      )}

      {(condition === "fair" || condition === "partly-cloudy") && (
        <g>
          {isDay ? (
            <>
              <circle cx="8.5" cy="8.5" r="3.4" className="os-weather-sun" />
              <path
                d="M8.5 2.8V4.1M2.8 8.5H4.1M4.6 4.6L5.5 5.5M12.4 4.6L11.5 5.5"
                className="os-weather-sun-ray"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </>
          ) : (
            <path
              d="M11.6 10.6A3.6 3.6 0 0 1 7.2 5.4a3.9 3.9 0 1 0 4.4 5.2Z"
              className="os-weather-moon"
            />
          )}
          <path
            d="M8.4 18.5h8.2a3.1 3.1 0 0 0 .3-6.2 4.3 4.3 0 0 0-8.2-1 3.3 3.3 0 0 0-.3 7.2Z"
            className="os-weather-cloud"
          />
        </g>
      )}

      {condition === "cloudy" && (
        <g>
          <path
            d="M7 17.5h10.2a3.4 3.4 0 0 0 .4-6.8 4.8 4.8 0 0 0-9.1-1.1A3.7 3.7 0 0 0 7 17.5Z"
            className="os-weather-cloud"
          />
        </g>
      )}

      {condition === "fog" && (
        <g>
          <path
            d="M6.8 13h10.4a3 3 0 0 0 .3-6 4.2 4.2 0 0 0-8-1 3.2 3.2 0 0 0-2.7 7Z"
            className="os-weather-cloud"
          />
          <path
            d="M4.5 16.5H19.5M6.5 19.5H17.5"
            className="os-weather-fog-line"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>
      )}

      {condition === "rain" && (
        <g>
          <path
            d="M6.8 14.5h10.4a3.2 3.2 0 0 0 .3-6.4 4.4 4.4 0 0 0-8.3-1 3.4 3.4 0 0 0-2.4 7.4Z"
            className="os-weather-cloud"
          />
          <path
            d="M8.5 17L7.5 20M12.2 17L11.2 20M15.8 17L14.8 20"
            className="os-weather-rain-drop"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </g>
      )}

      {condition === "thunder" && (
        <g>
          <path
            d="M6.8 14h10.4a3.2 3.2 0 0 0 .3-6.4 4.4 4.4 0 0 0-8.3-1 3.4 3.4 0 0 0-2.4 7.4Z"
            className="os-weather-cloud"
          />
          <path
            d="M12.8 14.5L10.3 18h2.6l-1.1 3.2L15.2 17h-2.5l.1-2.5Z"
            className="os-weather-bolt"
          />
        </g>
      )}

      {condition === "snow" && (
        <g>
          <path
            d="M6.8 14.5h10.4a3.2 3.2 0 0 0 .3-6.4 4.4 4.4 0 0 0-8.3-1 3.4 3.4 0 0 0-2.4 7.4Z"
            className="os-weather-cloud"
          />
          <circle cx="8.8" cy="18.2" r="1.1" className="os-weather-snow-dot" />
          <circle cx="12.2" cy="19.5" r="1.1" className="os-weather-snow-dot" />
          <circle cx="15.6" cy="18.2" r="1.1" className="os-weather-snow-dot" />
        </g>
      )}
    </svg>
  );
}
