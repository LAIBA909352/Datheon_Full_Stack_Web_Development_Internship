(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const form = $("#searchForm"),
    cityInput = $("#cityInput"),
    statusEl = $("#status");
  const weatherContent = $("#weatherContent");
  const weatherCodes = {
    0: ["Clear sky", "☀️"],
    1: ["Mainly clear", "🌤️"],
    2: ["Partly cloudy", "⛅"],
    3: ["Overcast", "☁️"],
    45: ["Foggy", "🌫️"],
    48: ["Rime fog", "🌫️"],
    51: ["Light drizzle", "🌦️"],
    53: ["Drizzle", "🌦️"],
    55: ["Dense drizzle", "🌧️"],
    61: ["Slight rain", "🌦️"],
    63: ["Moderate rain", "🌧️"],
    65: ["Heavy rain", "🌧️"],
    71: ["Slight snow", "🌨️"],
    73: ["Snow", "❄️"],
    75: ["Heavy snow", "❄️"],
    80: ["Rain showers", "🌦️"],
    81: ["Rain showers", "🌧️"],
    82: ["Heavy showers", "⛈️"],
    95: ["Thunderstorm", "⛈️"],
    96: ["Thunderstorm with hail", "⛈️"],
    99: ["Thunderstorm with hail", "⛈️"],
  };
  function describe(code) {
    return weatherCodes[code] || ["Unknown conditions", "🌡️"];
  }
  function formatDay(dateString, options) {
    return new Intl.DateTimeFormat(undefined, options).format(
      new Date(dateString + "T12:00:00"),
    );
  }
  async function getJSON(url) {
    const response = await fetch(url);
    if (!response.ok)
      throw new Error(
        `Weather service returned ${response.status}. Please try again.`,
      );
    return response.json();
  }
  async function loadWeather(city) {
    statusEl.classList.remove("error");
    statusEl.textContent = "Finding your city…";
    weatherContent.hidden = true;
    try {
      const geo = await getJSON(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`,
      );
      if (!geo.results?.length)
        throw new Error(
          "We couldn't find that city. Check the spelling and try again.",
        );
      const place = geo.results[0];
      statusEl.textContent = "Loading current conditions and forecast…";
      const params = new URLSearchParams({
        latitude: place.latitude,
        longitude: place.longitude,
        current:
          "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,surface_pressure,wind_speed_10m",
        daily:
          "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
        timezone: "auto",
        forecast_days: "5",
      });
      const data = await getJSON(
        `https://api.open-meteo.com/v1/forecast?${params}`,
      );
      renderWeather(place, data);
      statusEl.textContent = `Showing live weather for ${place.name}${place.country ? ", " + place.country : ""}.`;
    } catch (error) {
      statusEl.textContent =
        error.message || "Something went wrong. Please try again.";
      statusEl.classList.add("error");
    }
  }
  function renderWeather(place, data) {
    const current = data.current,
      [label, icon] = describe(current.weather_code);
    $("#locationName").textContent =
      `${place.name}${place.admin1 ? ", " + place.admin1 : ""}${place.country ? ", " + place.country : ""}`;
    $("#todayDate").textContent = new Intl.DateTimeFormat(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
    }).format(new Date());
    $("#temperature").textContent = Math.round(current.temperature_2m);
    $("#condition").textContent = label;
    $("#weatherIcon").textContent = icon;
    $("#feelsLike").textContent =
      `${Math.round(current.apparent_temperature)}°C`;
    $("#humidity").textContent = `${current.relative_humidity_2m}%`;
    $("#wind").textContent = `${Math.round(current.wind_speed_10m)} km/h`;
    $("#pressure").textContent = `${Math.round(current.surface_pressure)} hPa`;
    $("#forecast").innerHTML = data.daily.time
      .map((date, i) => {
        const [condition, symbol] = describe(data.daily.weather_code[i]);
        return `<article class="day-card"><div class="day">${formatDay(date, { weekday: "short" })}</div><div class="icon" aria-label="${condition}">${symbol}</div><strong>${Math.round(data.daily.temperature_2m_max[i])}°</strong><small>${Math.round(data.daily.temperature_2m_min[i])}° low</small><div class="rain">☂ ${data.daily.precipitation_probability_max?.[i] ?? 0}% rain</div></article>`;
      })
      .join("");
    weatherContent.hidden = false;
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const city = cityInput.value.trim();
    if (city) loadWeather(city);
  });
  loadWeather(cityInput.value);
})();
