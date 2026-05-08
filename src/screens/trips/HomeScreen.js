import React, { useState, useEffect} from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator, RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { deleteTrip } from '../../services/tripService';
import { cancelAllNotifications } from '../../services/notifService';
import { showSuccess, showError } from '../../utils/toast';

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'trips'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTrips(data);
      setLoading(false);
      setRefreshing(false);
    }, (error) => {
      showError('Gagal memuat trips');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const filteredTrips = trips.filter(trip => {
    const start = new Date(trip.startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(trip.endDate);
    end.setHours(23, 59, 59, 999);

    if (filter === 'upcoming') return start > today;
    if (filter === 'ongoing') return start <= today && end >= today;
    if (filter === 'completed') return end < today;
    return true;
  });

  const nextTrip = trips
    .filter(t => {
      const start = new Date(t.startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(t.endDate);
      end.setHours(23, 59, 59, 999);
      // Ambil upcoming DAN ongoing
      return start >= today || (start <= today && end >= today);
    })
    .sort((a, b) => new Date(a.startDate) - new Date(b.startDate))[0];

  const daysLeft = nextTrip
    ? Math.round((new Date(nextTrip.startDate).setHours(0,0,0,0) - today.getTime()) / (1000 * 60 * 60 * 24))
    : null;


  const handleDelete = (tripId, tripName) => {
    Alert.alert(
      'Hapus Trip',
      `Yakin mau hapus trip "${tripName}"?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteTrip(tripId);
              await cancelAllNotifications();
              showSuccess('Trip berhasil dihapus!');
            } catch (error) {
              showError('Gagal menghapus trip');
            }
          }
        }
      ]
    );
  };

  const renderTrip = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('TripDetail', { tripId: item.id, tripName: item.name })}
    >
      <View style={styles.cardHeader}>
        <View style={styles.cardLeft}>
          <Text style={styles.tripName}>{item.name}</Text>
          <View style={styles.row}>
            <Ionicons name="location-outline" size={14} color="#8B7355" />
            <Text style={styles.destination}> {item.destination}</Text>
          </View>
          <View style={styles.row}>
            <Ionicons name="calendar-outline" size={14} color="#8B7355" />
            <Text style={styles.date}> {item.startDate} → {item.endDate}</Text>
          </View>
        </View>
        <View style={styles.cardActions}>
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => navigation.navigate('AddEditTrip', { trip: item })}
          >
            <Ionicons name="pencil-outline" size={18} color="#C4A882" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() => handleDelete(item.id, item.name)}
          >
            <Ionicons name="trash-outline" size={18} color="#8B7355" />
          </TouchableOpacity>
        </View>
      </View>
      {item.budget ? (
        <View style={styles.budgetBadge}>
          <Text style={styles.budgetText}>💰 Budget: Rp {parseInt(item.budget).toLocaleString('id-ID')}</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#C4A882" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.dateText}>
              {new Date().toLocaleDateString('id-ID', {
                weekday: 'long', day: 'numeric',
                month: 'long', year: 'numeric'
              })}
            </Text>
            <Text style={styles.greeting}>Halo, {user?.displayName}! 👋</Text>
            <Text style={styles.subGreeting}>Mau trip kemana hari ini?</Text>
          </View>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>
              {user?.displayName?.charAt(0).toUpperCase() || 'U'}
            </Text>
          </View>
        </View>

        {/* Trip Terdekat */}
        {nextTrip ? (
          <View style={styles.nextTripBox}>
            <View style={{ flex: 1 }}>
              <Text style={styles.nextTripLabel}>🗓️ Trip Terdekat</Text>
              <Text style={styles.nextTripName}>{nextTrip.name}</Text>
              <Text style={styles.nextTripDest}>📍 {nextTrip.destination}</Text>
            </View>
            <View style={styles.countdownBox}>
              {daysLeft <= 0 ? (
                <>
                  <Text style={styles.countdownOngoing}>✈️</Text>
                  <Text style={styles.countdownLabel}>Ongoing!</Text>
                </>
              ) : daysLeft === 1 ? (
                <>
                  <Text style={styles.countdownNumber}>Besok</Text>
                  <Text style={styles.countdownLabel}>berangkat!</Text>
                </>
              ) : (
                <>
                  <Text style={styles.countdownNumber}>{daysLeft}</Text>
                  <Text style={styles.countdownLabel}>hari lagi</Text>
                </>
              )}
            </View>
          </View>
        ) : (
          <View style={styles.nextTripBox}>
            <Text style={styles.nextTripEmpty}>✈️ Belum ada trip yang akan datang</Text>
          </View>
        )}
      </View>

      {/* Filter */}
      <View style={styles.filterContainer}>
        {[
          { key: 'all', label: '🗂️ Semua' },
          { key: 'upcoming', label: '🔜 Upcoming' },
          { key: 'ongoing', label: '✈️ Ongoing' },
          { key: 'completed', label: '✅ Selesai' },
        ].map(item => (
          <TouchableOpacity
            key={item.key}
            style={[styles.filterBtn, filter === item.key && styles.filterBtnActive]}
            onPress={() => setFilter(item.key)}
          >
            <Text style={[styles.filterText, filter === item.key && styles.filterTextActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* List Trip */}
      <FlatList
        data={filteredTrips}
        keyExtractor={(item) => item.id}
        renderItem={renderTrip}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => {
            setRefreshing(true);
          }} />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>✈️</Text>
            <Text style={styles.emptyText}>Belum ada trip nih!</Text>
            <Text style={styles.emptySubText}>Yuk buat trip pertamamu</Text>
          </View>
        }
        contentContainerStyle={filteredTrips.length === 0 && styles.emptyContainer}
      />

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddEditTrip', { trip: null })}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FAF8F5' },
  header: {
    backgroundColor: '#C4A882', padding: 24,
    paddingTop: 56, borderBottomLeftRadius: 28, borderBottomRightRadius: 28,
  },
  headerTop: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'flex-start', marginBottom: 16,
  },
  dateText: { fontSize: 12, color: '#F5EFE6', marginBottom: 4 },
  greeting: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  subGreeting: { fontSize: 13, color: '#F5EFE6', marginTop: 2 },
  avatarCircle: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#D4B896', justifyContent: 'center',
    alignItems: 'center', borderWidth: 2, borderColor: '#fff',
  },
  avatarText: { fontSize: 18, fontWeight: 'bold', color: '#fff' },
  nextTripBox: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 16, padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nextTripLabel: { fontSize: 11, color: '#F5EFE6', marginBottom: 4 },
  nextTripName: { fontSize: 15, fontWeight: 'bold', color: '#fff' },
  nextTripDest: { fontSize: 12, color: '#F5EFE6', marginTop: 2 },
  nextTripEmpty: { fontSize: 13, color: '#F5EFE6', flex: 1, textAlign: 'center' },
  countdownBox: { alignItems: 'center', marginLeft: 12 },
  countdownNumber: { fontSize: 32, fontWeight: 'bold', color: '#fff' },
  countdownLabel: { fontSize: 11, color: '#F5EFE6' },
  filterContainer: {
    flexDirection: 'row', flexWrap: 'wrap',
    paddingHorizontal: 16, paddingVertical: 12, gap: 8,
  },
  filterBtn: {
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 20, borderWidth: 1, borderColor: '#D4C9BC',
    backgroundColor: '#EDE8E1',
  },
  filterBtnActive: { backgroundColor: '#C4A882', borderColor: '#C4A882' },
  filterText: { fontSize: 12, color: '#8B7355', fontWeight: '600' },
  filterTextActive: { color: '#fff' },
  card: {
    backgroundColor: '#fff', borderRadius: 16, marginHorizontal: 16,
    marginTop: 12, padding: 16, elevation: 2,
    shadowColor: '#C4A882', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15, shadowRadius: 4,
    borderWidth: 1, borderColor: '#EDE8E1',
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  cardLeft: { flex: 1 },
  tripName: { fontSize: 16, fontWeight: 'bold', color: '#3D2B1F', marginBottom: 4 },
  destination: { fontSize: 13, color: '#8B7355' },
  date: { fontSize: 13, color: '#8B7355', marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  cardActions: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  editBtn: { padding: 6 },
  deleteBtn: { padding: 6 },
  budgetBadge: {
    backgroundColor: '#F5EFE6', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 4,
    marginTop: 8, alignSelf: 'flex-start',
    borderWidth: 1, borderColor: '#D4C9BC',
  },
  budgetText: { fontSize: 12, color: '#8B7355', fontWeight: '600' },
  fab: {
    position: 'absolute', bottom: 24, right: 24,
    backgroundColor: '#C4A882', width: 56, height: 56,
    borderRadius: 28, justifyContent: 'center', alignItems: 'center',
    elevation: 6, shadowColor: '#C4A882',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 8,
  },
  empty: { alignItems: 'center', marginTop: 40 },
  emptyIcon: { fontSize: 64, marginBottom: 16 },
  emptyText: { fontSize: 18, fontWeight: 'bold', color: '#3D2B1F' },
  emptySubText: { fontSize: 14, color: '#8B7355', marginTop: 4 },
  emptyContainer: { flexGrow: 1, justifyContent: 'center' },
  countdownOngoing: { fontSize: 28 },
  countdownNumber: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
});