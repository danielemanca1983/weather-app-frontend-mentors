import { fetchGeocoding, fetchWeather } from './api.js';

// State
const state = {
  location: {
    name: 'Berlin',
    admin1: 'State of Berlin',
    country: 'Germany',
    lat: 52.52437,
    lon: 13.41053,
  },
  units: {
    temp: 'celsius',
    wind: 'kmh',
    precip: 'mm',
  },
  weatherData: null,
  selectedHourlyDay: null, // 'YYYY-MM-DD'
  isSearching: false,
};

// DOM Elements
const els = {
  // Search
  searchForm: document.getElementById('search-form'),
  searchInput: document.getElementById('search-input'),
  searchDropdown: document.getElementById('search-dropdown'),
  
  // Units
  unitsBtn: document.getElementById('units-btn'),
  unitsMenu: document.getElementById('units-menu'),
  unitRadios: document.querySelectorAll('input[type="radio"]'),
  
  // Views
  dashboard: document.getElementById('dashboard'),
  loadingState: document.getElementById('loading-state'),
  errorState: document.getElementById('error-state'),
  emptyState: document.getElementById('empty-state'),
  retryBtn: document.getElementById('retry-btn'),
  
  // Current Weather
  locationName: document.getElementById('location-name'),
  currentDate: document.getElementById('current-date'),
  currentIcon: document.getElementById('current-icon'),
  currentTemp: document.getElementById('current-temp'),
  
  // Metrics
  metricFeelsLike: document.getElementById('metric-feels-like'),
  metricHumidity: document.getElementById('metric-humidity'),
  metricWind: document.getElementById('metric-wind'),
  metricPrecip: document.getElementById('metric-precip'),
  
  // Forecasts
  dailyForecastGrid: document.getElementById('daily-forecast-grid'),
  hourlyForecastList: document.getElementById('hourly-forecast-list'),
  daySelectorBtn: document.getElementById('day-selector-btn'),
  daySelectorMenu: document.getElementById('day-selector-menu'),
  selectedDayLabel: document.getElementById('selected-day-label'),
};

// Map WMO Weather codes to local icons
function getWeatherIcon(code) {
  if (code <= 1) return 'icon-sunny.webp';
  if (code === 2) return 'icon-partly-cloudy.webp';
  if (code === 3) return 'icon-overcast.webp';
  if (code === 45 || code === 48) return 'icon-fog.webp';
  if (code >= 51 && code <= 57) return 'icon-drizzle.webp';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'icon-rain.webp';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'icon-snow.webp';
  if (code >= 95) return 'icon-storm.webp';
  return 'icon-sunny.webp';
}

// Format dates
const formatters = {
  currentDate: (dateStr) => {
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(d);
  },
  shortDay: (dateStr) => {
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(d);
  },
  fullDay: (dateStr) => {
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(d);
  },
  time: (dateStr) => {
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat('en-US', { hour: 'numeric', hour12: true }).format(d);
  }
};

// Initialize App
async function init() {
  setupEventListeners();
  await loadWeatherData();
}

function setupEventListeners() {
  // Units Dropdown
  els.unitsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const expanded = els.unitsBtn.getAttribute('aria-expanded') === 'true';
    els.unitsBtn.setAttribute('aria-expanded', !expanded);
    els.unitsMenu.classList.toggle('hidden');
    els.daySelectorMenu.classList.add('hidden');
    els.daySelectorBtn.setAttribute('aria-expanded', 'false');
  });

  // Handle unit changes
  els.unitRadios.forEach(radio => {
    radio.addEventListener('change', async (e) => {
      const { name, value } = e.target;
      if (name === 'temp-unit') state.units.temp = value;
      if (name === 'wind-unit') state.units.wind = value;
      if (name === 'precip-unit') state.units.precip = value;
      
      // Close dropdown
      els.unitsBtn.setAttribute('aria-expanded', 'false');
      els.unitsMenu.classList.add('hidden');
      
      await loadWeatherData();
    });
  });

  // Search functionality
  let debounceTimeout;
  els.searchInput.addEventListener('input', (e) => {
    const query = e.target.value.trim();
    clearTimeout(debounceTimeout);
    
    if (query.length < 2) {
      els.searchDropdown.classList.add('hidden');
      return;
    }
    
    debounceTimeout = setTimeout(async () => {
      try {
        const results = await fetchGeocoding(query);
        renderSearchResults(results);
      } catch (err) {
        console.error(err);
      }
    }, 300);
  });

  els.searchForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = els.searchInput.value.trim();
    if (query.length >= 2) {
      els.searchDropdown.classList.add('hidden');
      try {
        const results = await fetchGeocoding(query);
        if (results.length > 0) {
          selectLocation(results[0]);
        }
      } catch (err) {
        console.error(err);
      }
    }
  });

  // Day Selector for Hourly
  els.daySelectorBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const expanded = els.daySelectorBtn.getAttribute('aria-expanded') === 'true';
    els.daySelectorBtn.setAttribute('aria-expanded', !expanded);
    els.daySelectorMenu.classList.toggle('hidden');
    els.unitsMenu.classList.add('hidden');
    els.unitsBtn.setAttribute('aria-expanded', 'false');
  });

  // Close dropdowns on outside click
  document.addEventListener('click', () => {
    els.unitsMenu.classList.add('hidden');
    els.unitsBtn.setAttribute('aria-expanded', 'false');
    els.searchDropdown.classList.add('hidden');
    els.daySelectorMenu.classList.add('hidden');
    els.daySelectorBtn.setAttribute('aria-expanded', 'false');
  });

  els.unitsMenu.addEventListener('click', e => e.stopPropagation());
  els.searchDropdown.addEventListener('click', e => e.stopPropagation());
  
  els.retryBtn.addEventListener('click', () => loadWeatherData());
}

async function loadWeatherData() {
  showState('loading');
  try {
    const data = await fetchWeather(state.location.lat, state.location.lon, state.units);
    state.weatherData = data;
    
    // Set default selected day for hourly forecast to today
    if (!state.selectedHourlyDay || !data.daily.time.includes(state.selectedHourlyDay)) {
      state.selectedHourlyDay = data.daily.time[0];
    }
    
    renderDashboard();
    showState('dashboard');
  } catch (err) {
    showState('error');
  }
}

function selectLocation(loc) {
  state.location = {
    name: loc.name,
    admin1: loc.admin1,
    country: loc.country,
    lat: loc.latitude,
    lon: loc.longitude,
  };
  els.searchInput.value = '';
  els.searchDropdown.classList.add('hidden');
  loadWeatherData();
}

function renderSearchResults(results) {
  els.searchDropdown.innerHTML = '';
  
  if (results.length === 0) {
    els.searchDropdown.innerHTML = '<div class="search-result-item">No results found</div>';
  } else {
    results.forEach(result => {
      const item = document.createElement('div');
      item.className = 'search-result-item';
      
      const locationText = [result.name, result.admin1, result.country].filter(Boolean).join(', ');
      item.textContent = locationText;
      
      item.addEventListener('click', () => {
        selectLocation(result);
      });
      
      els.searchDropdown.appendChild(item);
    });
  }
  
  els.searchDropdown.classList.remove('hidden');
}

function showState(view) {
  els.dashboard.classList.add('hidden');
  els.loadingState.classList.add('hidden');
  els.errorState.classList.add('hidden');
  els.emptyState.classList.add('hidden');
  
  if (view === 'dashboard') els.dashboard.classList.remove('hidden');
  if (view === 'loading') els.loadingState.classList.remove('hidden');
  if (view === 'error') els.errorState.classList.remove('hidden');
  if (view === 'empty') els.emptyState.classList.remove('hidden');
}

function renderDashboard() {
  renderCurrentWeather();
  renderMetrics();
  renderDailyForecast();
  renderDaySelector();
  renderHourlyForecast();
}

function renderCurrentWeather() {
  const { current, current_units } = state.weatherData;
  
  const locationText = [state.location.name, state.location.country].filter(Boolean).join(', ');
  els.locationName.textContent = locationText;
  
  els.currentDate.textContent = formatters.currentDate(current.time);
  els.currentIcon.src = `./assets/images/${getWeatherIcon(current.weather_code)}`;
  els.currentIcon.alt = `Weather code ${current.weather_code}`;
  els.currentTemp.textContent = `${Math.round(current.temperature_2m)}${current_units.temperature_2m}`;
}

function renderMetrics() {
  const { current, current_units } = state.weatherData;
  
  els.metricFeelsLike.textContent = `${Math.round(current.apparent_temperature)}${current_units.apparent_temperature}`;
  els.metricHumidity.textContent = `${Math.round(current.relative_humidity_2m)}${current_units.relative_humidity_2m}`;
  els.metricWind.textContent = `${current.wind_speed_10m} ${current_units.wind_speed_10m}`;
  els.metricPrecip.textContent = `${current.precipitation} ${current_units.precipitation}`;
}

function renderDailyForecast() {
  const { daily, daily_units } = state.weatherData;
  els.dailyForecastGrid.innerHTML = '';
  
  daily.time.forEach((timeStr, index) => {
    const isToday = index === 0;
    const maxTemp = Math.round(daily.temperature_2m_max[index]);
    const minTemp = Math.round(daily.temperature_2m_min[index]);
    const icon = getWeatherIcon(daily.weather_code[index]);
    
    const card = document.createElement('div');
    card.className = 'daily-card';
    card.innerHTML = `
      <div class="daily-day">${isToday ? 'Today' : formatters.shortDay(timeStr)}</div>
      <img src="./assets/images/${icon}" alt="Weather" class="daily-icon">
      <div class="daily-temps">
        <span class="daily-temp-high">${maxTemp}°</span>
        <span class="daily-temp-low">${minTemp}°</span>
      </div>
    `;
    els.dailyForecastGrid.appendChild(card);
  });
}

function renderDaySelector() {
  const { daily } = state.weatherData;
  els.daySelectorMenu.innerHTML = '';
  
  daily.time.forEach((timeStr, index) => {
    const isToday = index === 0;
    const label = isToday ? 'Today' : formatters.fullDay(timeStr);
    
    if (timeStr === state.selectedHourlyDay) {
      els.selectedDayLabel.textContent = label;
    }
    
    const li = document.createElement('li');
    li.className = `day-option ${timeStr === state.selectedHourlyDay ? 'selected' : ''}`;
    li.textContent = label;
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', timeStr === state.selectedHourlyDay);
    li.tabIndex = 0;
    
    li.addEventListener('click', (e) => {
      e.stopPropagation();
      state.selectedHourlyDay = timeStr;
      els.selectedDayLabel.textContent = label;
      els.daySelectorMenu.classList.add('hidden');
      els.daySelectorBtn.setAttribute('aria-expanded', 'false');
      
      // Update selected class visually
      document.querySelectorAll('.day-option').forEach(el => el.classList.remove('selected', 'active'));
      li.classList.add('selected');
      
      renderHourlyForecast();
    });
    
    els.daySelectorMenu.appendChild(li);
  });
}

function renderHourlyForecast() {
  const { hourly, hourly_units } = state.weatherData;
  els.hourlyForecastList.innerHTML = '';
  
  // Find index of the start of the selected day
  const dayPrefix = state.selectedHourlyDay;
  const startIndex = hourly.time.findIndex(t => t.startsWith(dayPrefix));
  
  if (startIndex === -1) return;
  
  // Render 24 hours for the selected day
  for (let i = startIndex; i < startIndex + 24; i++) {
    // If we're looking at today, skip hours that have already passed
    const timeStr = hourly.time[i];
    const isToday = state.selectedHourlyDay === state.weatherData.daily.time[0];
    
    if (isToday) {
      const currentHour = new Date(state.weatherData.current.time).getHours();
      const forecastHour = new Date(timeStr).getHours();
      // Skip past hours, except the current one
      if (forecastHour < currentHour) continue;
    }
    
    const temp = Math.round(hourly.temperature_2m[i]);
    const icon = getWeatherIcon(hourly.weather_code[i]);
    const formattedTime = formatters.time(timeStr);
    
    const item = document.createElement('div');
    item.className = 'hourly-item';
    item.innerHTML = `
      <div class="hourly-time">${formattedTime}</div>
      <img src="./assets/images/${icon}" alt="Weather" class="hourly-icon">
      <div class="hourly-temp">${temp}°</div>
    `;
    els.hourlyForecastList.appendChild(item);
  }
}

// Start
init();
