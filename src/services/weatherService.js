import axios from 'axios';

const API_KEY = '607525eecac58f83361025d20dadf8be';
const BASE_URL = 'https://api.openweathermap.org/data/2.5';

// Cek cuaca berdasarkan nama kota
export const getWeatherByCity = async (city) => {
  const response = await axios.get(`${BASE_URL}/weather`, {
    params: {
      q: city,
      appid: API_KEY,
      units: 'metric', // Celsius
      lang: 'id',      // Bahasa Indonesia
    },
  });
  return response.data;
};

// Forecast 5 hari ke depan
export const getForecastByCity = async (city) => {
  const response = await axios.get(`${BASE_URL}/forecast`, {
    params: {
      q: city,
      appid: API_KEY,
      units: 'metric',
      lang: 'id',
    },
  });
  return response.data;
};

// Helper: icon cuaca
export const getWeatherIcon = (iconCode) => {
  return `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
};

// Helper: warna background berdasarkan cuaca
export const getWeatherBackground = (main) => {
  switch (main) {
    case 'Clear': return '#C4A882';
    case 'Clouds': return '#B5A898';
    case 'Rain': return '#9E8E82';
    case 'Thunderstorm': return '#7D6E65';
    case 'Snow': return '#D4C9BC';
    default: return '#C4A882';
  }
};