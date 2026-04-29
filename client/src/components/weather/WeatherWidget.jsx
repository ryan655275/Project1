import useSWR from 'swr';
import { fetcher } from '../../api/client.js';
import { PageSpinner } from '../ui/Spinner.jsx';

const WMO_CODES = {
  0: ['☀️', 'Clear'],
  1: ['🌤️', 'Mostly clear'], 2: ['⛅', 'Partly cloudy'], 3: ['☁️', 'Overcast'],
  45: ['🌫️', 'Foggy'], 48: ['🌫️', 'Icy fog'],
  51: ['🌦️', 'Light drizzle'], 53: ['🌦️', 'Drizzle'], 55: ['🌧️', 'Heavy drizzle'],
  61: ['🌧️', 'Light rain'], 63: ['🌧️', 'Rain'], 65: ['🌧️', 'Heavy rain'],
  71: ['🌨️', 'Light snow'], 73: ['🌨️', 'Snow'], 75: ['❄️', 'Heavy snow'],
  80: ['🌦️', 'Showers'], 81: ['🌧️', 'Heavy showers'], 82: ['⛈️', 'Violent showers'],
  95: ['⛈️', 'Thunderstorm'], 96: ['⛈️', 'Thunderstorm w/ hail'], 99: ['⛈️', 'Severe thunderstorm'],
};

function WeatherCard({ lat, lon, locationName }) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&daily=temperature_2m_max,temperature_2m_min,weathercode&timezone=auto&forecast_days=4`;
  const { data, error } = useSWR(lat && lon ? url : null, url => fetch(url).then(r => r.json()), { refreshInterval: 30 * 60 * 1000 });

  if (!lat || !lon) return (
    <div className="px-4 pb-4 text-sm text-slate-400 text-center py-4">
      Weather location not set. Go to Settings → Weather.
    </div>
  );
  if (!data && !error) return <div className="flex justify-center py-4"><PageSpinner /></div>;
  if (error || !data?.current_weather) return <p className="px-4 pb-4 text-sm text-red-500">Could not load weather.</p>;

  const cw = data.current_weather;
  const [icon, desc] = WMO_CODES[cw.weathercode] || ['🌡️', 'Unknown'];
  const daily = data.daily;

  return (
    <div className="px-4 pb-4">
      <div className="flex items-center gap-3 mb-4">
        <span className="text-5xl">{icon}</span>
        <div>
          <p className="text-3xl font-bold text-slate-800">{Math.round(cw.temperature)}°</p>
          <p className="text-sm text-slate-500">{desc}{locationName ? ` · ${locationName}` : ''}</p>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 mt-2">
        {[1, 2, 3].map(i => {
          const [dicon] = WMO_CODES[daily.weathercode[i]] || ['🌡️'];
          const day = new Date(daily.time[i]).toLocaleDateString('en', { weekday: 'short' });
          return (
            <div key={i} className="bg-slate-50 rounded-xl p-2 text-center">
              <p className="text-xs text-slate-500 font-medium">{day}</p>
              <p className="text-xl my-1">{dicon}</p>
              <p className="text-xs text-slate-700 font-medium">
                {Math.round(daily.temperature_2m_max[i])}° / {Math.round(daily.temperature_2m_min[i])}°
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function WeatherWidget() {
  const { data: settings } = useSWR('/settings', fetcher);
  return (
    <WeatherCard
      lat={settings?.weather_lat}
      lon={settings?.weather_lon}
      locationName={settings?.weather_location_name}
    />
  );
}
