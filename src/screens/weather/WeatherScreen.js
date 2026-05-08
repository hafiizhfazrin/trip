import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, ScrollView, Alert, Image, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { getWeatherByCity, getForecastByCity, getWeatherIcon, getWeatherBackground } from '../../services/weatherService';
import { sendWeatherWarning } from '../../services/notifService';

export default function WeatherScreen() {
  const [city, setCity] = useState('');
  const [searchCity, setSearchCity] = useState('');
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [loading, setLoading] = useState(true);
  const [locationLoading, setLocationLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(null);
  const [dayDetail, setDayDetail] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [forecast_raw, setForecast_raw] = useState([]);

  const fetchWeather = async (cityName) => {
    setLoading(true);
    try {
      const [weatherData, forecastData] = await Promise.all([
        getWeatherByCity(cityName),
        getForecastByCity(cityName),
      ]);
      setWeather(weatherData);
      setCity(cityName);

      setForecast_raw(forecastData.list);
      const dailyForecast = forecastData.list.filter((_, index) => index % 8 === 0).slice(0, 5);
      setForecast(dailyForecast);

      const badWeather = ['Rain', 'Thunderstorm', 'Snow'];
      if (badWeather.includes(weatherData.weather[0].main)) {
        await sendWeatherWarning(cityName, weatherData.weather[0].description);
      }
    } catch (error) {
      Alert.alert('Error', `Kota "${cityName}" tidak ditemukan!`);
    } finally {
      setLoading(false);
    }
  };

  const getLocationWeather = async () => {
    setLocationLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        await fetchWeather('Bandung');
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Low
      });

      const geocode = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      if (geocode.length > 0) {
        const data = geocode[0];

        // Bersihkan prefix "Kecamatan", "Kabupaten", "Kota" dll
        const cleanName = (name) => {
          if (!name) return null;
          return name
            .replace(/^Kecamatan\s+/i, '')
            .replace(/^Kabupaten\s+/i, '')
            .replace(/^Kota\s+/i, '')
            .trim();
        };

        const cityOptions = [
          cleanName(data.city),
          cleanName(data.subregion),
          cleanName(data.district),
          cleanName(data.region),
        ].filter(Boolean);

        console.log('City options:', cityOptions);

        let found = false;
        for (const cityName of cityOptions) {
          try {
            const { weatherData, forecastData } = await fetchWeatherSilent(cityName);
            setWeather(weatherData);
            setCity(cityName);
            setSearchCity(cityName);
            setForecast_raw(forecastData.list);
            const dailyForecast = forecastData.list.filter((_, i) => i % 8 === 0).slice(0, 5);
            setForecast(dailyForecast);
            found = true;
            break;
          } catch (e) {
            console.log(`"${cityName}" tidak ditemukan, coba berikutnya...`);
          }
        }

        if (!found) {
          await fetchWeather('Bandung');
          setSearchCity('Bandung');
        }
      } else {
        await fetchWeather('Bandung');
      }
    } catch (error) {
      console.log('Error get location:', error);
      await fetchWeather('Bandung');
    } finally {
      setLocationLoading(false);
      setLoading(false);
    }
  };

  const fetchWeatherSilent = async (cityName) => {
    const [weatherData, forecastData] = await Promise.all([
      getWeatherByCity(cityName),
      getForecastByCity(cityName),
    ]);
    return { weatherData, forecastData };
  };

  useEffect(() => {
    getLocationWeather();
  }, []);

  const handleSearch = () => {
    if (!searchCity.trim()) return;
    fetchWeather(searchCity.trim());
  };

  const formatDate = (dt) => {
    const date = new Date(dt * 1000);
    return date.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
  };

  const bgColor = weather ? getWeatherBackground(weather.weather[0].main) : '#D4C9BC';

  const handleForecastPress = (item) => {
    // Ambil semua forecast di hari yang sama
    const selectedDate = new Date(item.dt * 1000).toLocaleDateString('id-ID');
    const details = forecast_raw.filter(f => {
      const fDate = new Date(f.dt * 1000).toLocaleDateString('id-ID');
      return fDate === selectedDate;
    });
    setDayDetail(details);
    setSelectedDay(item);
    setModalVisible(true);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={[styles.header, { backgroundColor: bgColor }]}>
        <Text style={styles.headerTitle}>🌤️ Cek Cuaca</Text>

        {/* Tombol lokasi */}
        <TouchableOpacity style={styles.locationBtn} onPress={getLocationWeather}>
          <Ionicons name="location" size={16} color="#D4C9BC" />
          <Text style={styles.locationBtnText}>Gunakan Lokasi Saya</Text>
        </TouchableOpacity>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <TextInput
            style={styles.searchInput}
            placeholder="Cari kota..."
            placeholderTextColor="#9CA3AF"
            value={searchCity}
            onChangeText={setSearchCity}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          <TouchableOpacity style={styles.searchBtn} onPress={handleSearch}>
            <Ionicons name="search" size={20} color="#D4C9BC" />
          </TouchableOpacity>
        </View>

        {/* Current Weather */}
        {loading ? (
          <ActivityIndicator size="large" color="#fff" style={{ marginTop: 32 }} />
        ) : weather ? (
          <View style={styles.weatherMain}>
            <Text style={styles.cityName}>📍 {weather.name}, {weather.sys.country}</Text>
            <Text style={styles.weatherLabel} numberOfLines={1}>🕐 Realtime</Text>
            <Image
              source={{ uri: getWeatherIcon(weather.weather[0].icon) }}
              style={styles.weatherIcon}
            />
            <Text style={styles.temperature}>{Math.round(weather.main.temp)}°C</Text>
            <Text style={styles.description}>{weather.weather[0].description}</Text>

            <View style={styles.detailsRow}>
              <View style={styles.detailItem}>
                <Ionicons name="water-outline" size={20} color="#fff" />
                <Text style={styles.detailValue}>{weather.main.humidity}%</Text>
                <Text style={styles.detailLabel}>Kelembaban</Text>
              </View>
              <View style={styles.detailItem}>
                <Ionicons name="thermometer-outline" size={20} color="#fff" />
                <Text style={styles.detailValue}>{Math.round(weather.main.feels_like)}°C</Text>
                <Text style={styles.detailLabel}>Terasa</Text>
              </View>
              <View style={styles.detailItem}>
                <Ionicons name="speedometer-outline" size={20} color="#fff" />
                <Text style={styles.detailValue}>{weather.wind.speed} m/s</Text>
                <Text style={styles.detailLabel}>Angin</Text>
              </View>
              <View style={styles.detailItem}>
                <Ionicons name="eye-outline" size={20} color="#fff" />
                <Text style={styles.detailValue}>{(weather.visibility / 1000).toFixed(1)} km</Text>
                <Text style={styles.detailLabel}>Jarak</Text>
              </View>
            </View>
          </View>
        ) : null}
      </View>

      {/* Forecast 5 Hari */}
      {!loading && forecast.length > 0 && (
        <View style={styles.forecastSection}>
          <Text style={styles.forecastTitle}>📅 Prediksi Cuaca 5 Hari</Text>
          {forecast.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.forecastCard}
              onPress={() => handleForecastPress(item)}
            >
              <Text style={styles.forecastDay}>{formatDate(item.dt)}</Text>
              <Image
                source={{ uri: getWeatherIcon(item.weather[0].icon) }}
                style={styles.forecastIcon}
              />
              <Text style={styles.forecastDesc}>{item.weather[0].description}</Text>
              <View style={styles.forecastTemp}>
                <Text style={styles.tempMax}>{Math.round(item.main.temp_max)}°</Text>
                <Text style={styles.tempMin}>{Math.round(item.main.temp_min)}°</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Saran Berdasarkan Cuaca */}
      {!loading && weather && (
        <View style={styles.tipSection}>
          <Text style={styles.tipTitle}>💡 Saran</Text>
          <View style={styles.tipCard}>
            <Text style={styles.tipText}>
              {weather.weather[0].main === 'Rain' || weather.weather[0].main === 'Thunderstorm'
                ? '🌧️ Bawa payung dan jas hujan! Hindari aktivitas outdoor.'
                : weather.weather[0].main === 'Clear'
                ? '☀️ Cuaca cerah! Jangan lupa pakai sunscreen dan bawa air minum.'
                : weather.weather[0].main === 'Clouds'
                ? '⛅ Cuaca berawan, nyaman untuk jalan-jalan!'
                : weather.weather[0].main === 'Snow'
                ? '❄️ Bawa jaket tebal dan sepatu boots!'
                : '👕 Cuaca normal, persiapkan pakaian yang nyaman.'}
            </Text>
          </View>
        </View>
      )}
      {/* Modal Detail Per Jam */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                📅 {selectedDay ? formatDate(selectedDay.dt) : ''}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {dayDetail.map((item, index) => (
                <View key={index} style={styles.hourCard}>
                  <Text style={styles.hourTime}>
                    🕐 {new Date(item.dt * 1000).toLocaleTimeString('id-ID', {
                      hour: '2-digit', minute: '2-digit', hour12: false
                    })}
                  </Text>
                  <Image
                    source={{ uri: getWeatherIcon(item.weather[0].icon) }}
                    style={styles.hourIcon}
                  />
                  <View style={styles.hourInfo}>
                    <Text style={styles.hourTemp}>{Math.round(item.main.temp)}°C</Text>
                    <Text style={styles.hourDesc}>{item.weather[0].description}</Text>
                  </View>
                  <View style={styles.hourDetails}>
                    <Text style={styles.hourDetail}>💧 {item.main.humidity}%</Text>
                    <Text style={styles.hourDetail}>💨 {item.wind.speed} m/s</Text>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F5' },
  header: {
    padding: 24, paddingTop: 56,
    borderBottomLeftRadius: 32, borderBottomRightRadius: 32,
    paddingBottom: 32,
  },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff', marginBottom: 12 },
  locationBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#fff', borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 6,
    alignSelf: 'flex-start', marginBottom: 12,
  },
  locationBtnText: { fontSize: 13, color: '#C4A882', fontWeight: '600' },
  searchBar: {
    flexDirection: 'row', backgroundColor: '#fff',
    borderRadius: 12, overflow: 'hidden',
  },
  searchInput: { flex: 1, padding: 12, fontSize: 15, color: '#3D2B1F' },
  searchBtn: { padding: 12, justifyContent: 'center', alignItems: 'center' },
  weatherMain: { alignItems: 'center', marginTop: 16 },
  cityName: { fontSize: 16, color: '#fff', opacity: 0.9 },
  weatherLabel: { fontSize: 11, color: '#fff', opacity: 0.75, fontStyle: 'italic' },
  weatherIcon: { width: 100, height: 100 },
  temperature: { fontSize: 72, fontWeight: 'bold', color: '#fff', marginTop: -8 },
  description: { fontSize: 18, color: '#fff', opacity: 0.9, textTransform: 'capitalize', marginBottom: 16 },
  detailsRow: { flexDirection: 'row', gap: 16, marginTop: 8 },
  detailItem: { alignItems: 'center', gap: 4 },
  detailValue: { fontSize: 14, fontWeight: 'bold', color: '#fff' },
  detailLabel: { fontSize: 11, color: '#fff', opacity: 0.8 },
  forecastSection: { paddingHorizontal: 16, paddingVertical: 20 },
  forecastTitle: {
    fontSize: 16, fontWeight: 'bold',
    color: '#3D2B1F', marginBottom: 12, paddingHorizontal: 4,
  },
  forecastCard: {
    backgroundColor: '#fff', borderRadius: 12,
    paddingVertical: 12, paddingHorizontal: 16,
    flexDirection: 'row', alignItems: 'center',
    marginBottom: 8, gap: 8,
    elevation: 2, shadowColor: '#C4A882',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1, shadowRadius: 3,
    borderWidth: 1, borderColor: '#EDE8E1',
  },
  forecastDay: { width: 80, fontSize: 13, fontWeight: '600', color: '#3D2B1F' },
  forecastIcon: { width: 36, height: 36 },
  forecastDesc: {
    flex: 1, fontSize: 12, color: '#8B7355',
    textTransform: 'capitalize', textAlign: 'center', paddingHorizontal: 4,
  },
  forecastTemp: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  tempMax: { fontSize: 14, fontWeight: 'bold', color: '#3D2B1F' },
  tempMin: { fontSize: 14, color: '#D4C9BC' },
  tipSection: { paddingHorizontal: 24, paddingBottom: 32 },
  tipTitle: { fontSize: 16, fontWeight: 'bold', color: '#3D2B1F', marginBottom: 12 },
  tipCard: {
    backgroundColor: '#EDE8E1', borderRadius: 12,
    padding: 16, borderLeftWidth: 4, borderLeftColor: '#C4A882'
  },
  tipText: { fontSize: 14, color: '#3D2B1F', lineHeight: 22 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: {
    backgroundColor: '#FAF8F5', borderTopLeftRadius: 24,
    borderTopRightRadius: 24, padding: 24, maxHeight: '80%'
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 16
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#3D2B1F' },
  hourCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 12,
    padding: 12, marginBottom: 8, gap: 8,
    borderWidth: 1, borderColor: '#EDE8E1',
  },
  hourTime: { fontSize: 14, fontWeight: '600', color: '#C4A882', width: 60 },
  hourIcon: { width: 36, height: 36 },
  hourInfo: { flex: 1 },
  hourTemp: { fontSize: 16, fontWeight: 'bold', color: '#3D2B1F' },
  hourDesc: { fontSize: 12, color: '#8B7355', textTransform: 'capitalize' },
  hourDetails: { alignItems: 'flex-end', gap: 4 },
  hourDetail: { fontSize: 11, color: '#8B7355' },
});