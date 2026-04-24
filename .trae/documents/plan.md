# Weather App Implementation Plan

## 1. Summary
Build a responsive weather application using Vanilla HTML, CSS, and JavaScript. The app will fetch geocoding and weather data from the Open-Meteo API. It will allow users to search for locations, view current weather, daily, and hourly forecasts, and customize measurement units.

## 2. Current State Analysis
- Initial scaffold provided with `index.html`, `style-guide.md`, `README.md`, and design assets.
- No CSS or JavaScript implementation yet.
- Need to adhere strictly to the provided design files (`/design`) and the styling details in `style-guide.md`.

## 3. Proposed Changes

### Step 1: Set up HTML Structure (`index.html`)
- Create a semantic HTML structure with `<header>`, `<main>`, and `<section>` elements.
- Add containers for:
  - Header: Logo and Units Dropdown
  - Search: Title, Search input with autocomplete dropdown, and Search button.
  - Dashboard Layout (CSS Grid/Flexbox):
    - Left Column: Current Weather Card, Metrics Grid, Daily Forecast Row.
    - Right Column: Hourly Forecast List with Day Selector.

### Step 2: CSS Styling (`styles.css`)
- Define CSS Variables for colors, typography, and spacing based on `style-guide.md`.
- Include the provided custom fonts (`DM Sans` and `Bricolage Grotesque`).
- Implement the Desktop and Mobile layouts using Flexbox and CSS Grid.
- Style the components to match the provided JPG designs (backgrounds, padding, border-radius).
- Add hover, focus, and active states for interactive elements.
- Ensure the dropdown menus (Units and Hourly Day selector) are styled correctly and hidden/shown appropriately.

### Step 3: State Management & Logic (`app.js`)
- Define state variables:
  - `location`: Current selected location (lat, lon, name, etc.). Defaults to a specific location if none selected (e.g., Berlin, Germany).
  - `units`: Object storing `temp` (celsius/fahrenheit), `wind` (kmh/mph), `precip` (mm/inch).
  - `weatherData`: Cached data from Open-Meteo.
  - `selectedHourlyDay`: The day currently viewed in the hourly forecast.
- Create mapping functions:
  - Map WMO weather codes to the provided `.webp` icons.
  - Format dates and times (e.g., "Tuesday, Aug 5, 2025", "3 PM").

### Step 4: API Integration (`api.js`)
- `fetchGeocoding(query)`: Call `https://geocoding-api.open-meteo.com/v1/search`.
- `fetchWeather(lat, lon, units)`: Call `https://api.open-meteo.com/v1/forecast` with the appropriate parameters.
- Handle loading and error states.

### Step 5: DOM Updates (`ui.js` / integrated in `app.js`)
- Functions to update the DOM based on state:
  - `renderCurrentWeather()`
  - `renderMetrics()`
  - `renderDailyForecast()`
  - `renderHourlyForecast()`
  - `renderSearchResults()`
- Event Listeners:
  - Search input (debounced) and button click.
  - Unit toggle selections (update state -> re-fetch weather -> re-render).
  - Hourly forecast day dropdown change (update state -> re-render hourly list).

## 4. Assumptions & Decisions
- **Vanilla JS:** No frameworks (React/Vue) or CSS libraries (Tailwind) will be used, per user preference.
- **Units Refetching:** When a unit is changed, the app will re-fetch data from the Open-Meteo API using the new unit parameters rather than calculating conversions locally. This ensures accuracy and simplifies logic.
- **Default Location:** The app will load with a default location (e.g., Berlin) on initial load, similar to the design mockup.
- **Icons:** We will use the provided local assets (`/assets/images`) mapped to standard WMO codes.

## 5. Verification Steps
- Verify the layout on mobile (375px) and desktop (1440px) sizes.
- Test the search functionality with multiple city names.
- Toggle each unit option and verify the UI updates with the correct values and symbols.
- Select different days in the hourly forecast dropdown and ensure the hours correspond to the selected day.
- Check hover and focus states using keyboard navigation.
