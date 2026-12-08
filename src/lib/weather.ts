import type { EntryLocation, EntryWeather, WeatherCondition } from '../types';

function mapWmoCodeToCondition(code: number, isDay: number): WeatherCondition {
  if (code === 0) return isDay ? 'sunny' : 'clear-night';
  if (code === 1 || code === 2) return isDay ? 'partly-cloudy' : 'clear-night';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'misty';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rainy';
  if (code >= 95 && code <= 99) return 'stormy';
  return 'cloudy';
}

export async function detectLocationAndWeather(): Promise<{
  location?: EntryLocation;
  weather?: EntryWeather;
}> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('Geolocation not supported');
  }

  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout: 8000,
      maximumAge: 300_000,
    });
  });

  const { latitude: lat, longitude: lng } = position.coords;

  const [weatherResult, geoResult] = await Promise.allSettled([
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&current=temperature_2m,weather_code,is_day&timezone=auto`
    ).then((r) => (r.ok ? r.json() : null)),
    fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&localityLanguage=id`
    ).then((r) => (r.ok ? r.json() : null)),
  ]);

  let weather: EntryWeather | undefined;
  if (weatherResult.status === 'fulfilled' && weatherResult.value?.current) {
    const cur = weatherResult.value.current;
    weather = {
      condition: mapWmoCodeToCondition(Number(cur.weather_code ?? 0), Number(cur.is_day ?? 1)),
      tempC: Math.round(Number(cur.temperature_2m ?? 24)),
    };
  }

  let placeName = `${lat.toFixed(2)}, ${lng.toFixed(2)}`;
  if (geoResult.status === 'fulfilled' && geoResult.value) {
    const g = geoResult.value;
    const city = g.city || g.locality || g.principalSubdivision;
    const region = g.principalSubdivision || g.countryName;
    if (city && region && city !== region) {
      placeName = `${city}, ${region}`;
    } else if (city) {
      placeName = city;
    } else if (region) {
      placeName = region;
    }
  }

  return {
    location: { name: placeName, lat, lng },
    weather,
  };
}
