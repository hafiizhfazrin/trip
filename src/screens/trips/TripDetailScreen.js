import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator, ScrollView, SafeAreaView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getTripById } from '../../services/tripService';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { getWeatherByCity, getWeatherBackground } from '../../services/weatherService';
import { sendWeatherWarning } from '../../services/notifService';
import { StatusBar } from 'expo-status-bar';

export default function TripDetailScreen({ navigation, route }) {
  const { tripId, tripName } = route.params;
  const [trip, setTrip] = useState(null);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'trips', tripId), async (snapshot) => {
      if (snapshot.exists()) {
        const tripData = { id: snapshot.id, ...snapshot.data() };
        setTrip(tripData);

        try {
          const weatherData = await getWeatherByCity(tripData.destination);
          setWeather(weatherData);

          const badWeather = ['Rain', 'Thunderstorm', 'Snow'];
          if (badWeather.includes(weatherData.weather[0].main)) {
            await sendWeatherWarning(tripData.destination, weatherData.weather[0].description);
          }
        } catch (e) {
          console.log('Weather error:', e.message);
        }
      }
      setLoading(false);
    }, (error) => {
      Alert.alert('Error', 'Gagal memuat detail trip');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [tripId]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  if (!trip) {
    return (
      <View style={styles.center}>
        <Text>Trip tidak ditemukan</Text>
      </View>
    );
  }

  const weatherBg = weather ? getWeatherBackground(weather.weather[0].main) : '#4F46E5';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#4F46E5' }}>
        <StatusBar style="dark" backgroundColor="#fff" />
        <ScrollView style={styles.container}>
          {<ScrollView style={styles.container}>
                 {/* Weather Banner */}
                 <View style={[styles.weatherBanner, { backgroundColor: weatherBg }]}>
                   <Text style={styles.weatherCity}>📍 {trip.destination}</Text>
                   <Text style={styles.weatherLabel} numberOfLines={1}>🕐 Realtime</Text>
                   {weather ? (
                     <>
                       <Text style={styles.weatherTemp}>{Math.round(weather.main.temp)}°C</Text>
                       <Text style={styles.weatherDesc}>{weather.weather[0].description}</Text>
                       <View style={styles.weatherDetails}>
                         <Text style={styles.weatherInfo}>💧 {weather.main.humidity}%</Text>
                         <Text style={styles.weatherInfo}>💨 {weather.wind.speed} m/s</Text>
                         <Text style={styles.weatherInfo}>🌡️ feels like {Math.round(weather.main.feels_like)}°C</Text>
                       </View>
                     </>
                   ) : (
                     <Text style={styles.weatherDesc}>Cuaca tidak tersedia</Text>
                   )}
                 </View>

                 {/* Trip Info */}
                 <View style={styles.section}>
                   <Text style={styles.tripName}>{trip.name}</Text>

                   <View style={styles.infoRow}>
                     <Ionicons name="calendar-outline" size={16} color="#6B7280" />
                     <Text style={styles.infoText}> {trip.startDate} → {trip.endDate}</Text>
                   </View>

                   {trip.budget ? (
                     <View style={styles.infoRow}>
                       <Ionicons name="wallet-outline" size={16} color="#6B7280" />
                       <Text style={styles.infoText}> Budget: Rp {parseInt(trip.budget).toLocaleString('id-ID')}</Text>
                     </View>
                   ) : null}

                   {trip.notes ? (
                     <View style={styles.notesBox}>
                       <Text style={styles.notesLabel}>📝 Catatan</Text>
                       <Text style={styles.notesText}>{trip.notes}</Text>
                     </View>
                   ) : null}
                 </View>

                 {/* Action Buttons */}
                 <View style={styles.actions}>
                   <TouchableOpacity
                     style={styles.actionBtn}
                     onPress={() => navigation.navigate('Itinerary', { tripId, tripName })}
                   >
                     <Ionicons name="map-outline" size={24} color="#C4A882" />
                     <Text style={styles.actionText}>Itinerary</Text>
                   </TouchableOpacity>

                   <TouchableOpacity
                     style={styles.actionBtn}
                     onPress={() => navigation.navigate('AddEditTrip', { trip })}
                   >
                     <Ionicons name="pencil-outline" size={24} color="#C4A882" />
                     <Text style={styles.actionText}>Edit Trip</Text>
                   </TouchableOpacity>
                 </View>
               </ScrollView>}
        </ScrollView>
      </SafeAreaView>

  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  weatherBanner: {
    padding: 24, paddingTop: 32,
    alignItems: 'center', borderBottomLeftRadius: 24, borderBottomRightRadius: 24,
  },
  weatherCity: { fontSize: 16, color: '#fff', opacity: 0.9, marginBottom: 4 },
  weatherLabel: { fontSize: 11, color: '#fff', opacity: 0.75, fontStyle: 'italic', marginBottom: 8 },
  weatherTemp: { fontSize: 64, fontWeight: 'bold', color: '#fff' },
  weatherDesc: { fontSize: 18, color: '#fff', opacity: 0.9, textTransform: 'capitalize' },
  weatherDetails: { flexDirection: 'row', gap: 16, marginTop: 12 },
  weatherInfo: { fontSize: 13, color: '#fff', opacity: 0.85 },
  section: { padding: 24 },
  tripName: { fontSize: 24, fontWeight: 'bold', color: '#3D2B1F', marginBottom: 12 },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  infoText: { fontSize: 14, color: '#8B7355' },
  notesBox: {
    backgroundColor: '#fff', borderRadius: 12,
    padding: 16, marginTop: 12, borderWidth: 1, borderColor: '#D4C9BC'
  },
  notesLabel: { fontSize: 14, fontWeight: '600', color: '#3D2B1F', marginBottom: 6 },
  notesText: { fontSize: 14, color: '#8B7355', lineHeight: 20 },
  actions: { flexDirection: 'row', paddingHorizontal: 24, gap: 12, marginBottom: 32 },
  actionBtn: {
    flex: 1, backgroundColor: '#fff', borderRadius: 16,
    padding: 20, alignItems: 'center', gap: 8,
    elevation: 2, shadowColor: '#C4A882',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15, shadowRadius: 4,
    borderWidth: 1, borderColor: '#EDE8E1',
  },
  actionText: { fontSize: 14, fontWeight: '600', color: '#C4A882' },
});