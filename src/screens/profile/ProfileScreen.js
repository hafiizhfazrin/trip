import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator, ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { logout } from '../../services/authService';
import { getTrips } from '../../services/tripService';
import { cancelAllNotifications } from '../../services/notifService';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';

export default function ProfileScreen() {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchTrips();
    }, [])
  );

  const fetchTrips = async () => {
    try {
      const data = await getTrips(user.uid);
      setTrips(data);
    } catch (error) {
      console.log('Error fetching trips:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Yakin mau keluar?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            setLoggingOut(true);
            try {
              await cancelAllNotifications();
              await logout();
            } catch (error) {
              Alert.alert('Error', 'Gagal logout');
              setLoggingOut(false);
            }
          }
        }
      ]
    );
  };

  // Hitung statistik trip
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const totalTrips = trips.length;
  const upcomingTrips = trips.filter(t => {
    const start = new Date(t.startDate);
    start.setHours(0, 0, 0, 0);
    return start > today;
  }).length;
  const ongoingTrips = trips.filter(t => {
    const start = new Date(t.startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(t.endDate);
    end.setHours(23, 59, 59, 999);
    return start <= today && end >= today;
  }).length;
  const pastTrips = trips.filter(t => {
    const end = new Date(t.endDate);
    end.setHours(23, 59, 59, 999);
    return end < today;
  }).length;
  const destinations = [...new Set(trips.map(t => t.destination))].length;

  return (
    <ScrollView style={styles.container}>
      {/* Header Profil */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {user?.displayName?.charAt(0).toUpperCase() || 'U'}
          </Text>
        </View>
        <Text style={styles.name}>{user?.displayName || 'User'}</Text>
        <Text style={styles.email}>{user?.email}</Text>
      </View>

      {/* Statistik */}
      {loading ? (
        <ActivityIndicator size="small" color="#4F46E5" style={{ marginTop: 24 }} />
      ) : (
        <View style={styles.statsContainer}>
          <Text style={styles.sectionTitle}>📊 Statistik Trip</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{totalTrips}</Text>
              <Text style={styles.statLabel}>Total Trip</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{upcomingTrips}</Text>
              <Text style={styles.statLabel}>Upcoming</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{ongoingTrips}</Text>
              <Text style={styles.statLabel}>Ongoing</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{destinations}</Text>
              <Text style={styles.statLabel}>Destinasi</Text>
            </View>
            <View style={[styles.statCard, { minWidth: '100%' }]}>
              <Text style={styles.statValue}>{pastTrips}</Text>
              <Text style={styles.statLabel}>Selesai</Text>
            </View>
          </View>
        </View>
      )}

      {/* Info Akun */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>👤 Info Akun</Text>

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Ionicons name="person-outline" size={20} color="#C4A882" />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Nama</Text>
              <Text style={styles.infoValue}>{user?.displayName || '-'}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Ionicons name="mail-outline" size={20} color="#C4A882" />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Email</Text>
              <Text style={styles.infoValue}>{user?.email || '-'}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Ionicons name="calendar-outline" size={20} color="#C4A882" />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Bergabung Sejak</Text>
              <Text style={styles.infoValue}>
                {user?.metadata?.creationTime
                  ? new Date(user.metadata.creationTime).toLocaleDateString('id-ID', {
                      day: 'numeric', month: 'long', year: 'numeric'
                    })
                  : '-'}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Tombol Logout */}
      <View style={styles.section}>
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut
            ? <ActivityIndicator color="#fff" />
            : (
              <View style={styles.logoutContent}>
                <Ionicons name="log-out-outline" size={20} color="#fff" />
                <Text style={styles.logoutText}>Logout</Text>
              </View>
            )
          }
        </TouchableOpacity>
      </View>

      <Text style={styles.version}>Trip Planner v1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F5' },
  header: {
    backgroundColor: '#C4A882', padding: 32,
    alignItems: 'center', borderBottomLeftRadius: 32, borderBottomRightRadius: 32,
  },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: '#D4B896', justifyContent: 'center',
    alignItems: 'center', marginBottom: 12,
  },
  avatarText: { fontSize: 32, fontWeight: 'bold', color: '#fff' },
  name: { fontSize: 22, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  email: { fontSize: 14, color: '#F5EFE6' },
  statsContainer: { padding: 24 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  statCard: {
    flex: 1, minWidth: '40%', backgroundColor: '#fff',
    borderRadius: 16, padding: 16, alignItems: 'center',
    elevation: 2, shadowColor: '#C4A882',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1, shadowRadius: 3,
    borderWidth: 1, borderColor: '#EDE8E1',
  },
  statValue: { fontSize: 28, fontWeight: 'bold', color: '#C4A882' },
  statLabel: { fontSize: 12, color: '#8B7355', marginTop: 4 },
  section: { paddingHorizontal: 24, marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#3D2B1F', marginBottom: 12 },
  infoCard: {
    backgroundColor: '#fff', borderRadius: 16, padding: 16,
    elevation: 2, shadowColor: '#C4A882',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1, shadowRadius: 3,
    borderWidth: 1, borderColor: '#EDE8E1',
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  infoContent: { marginLeft: 12 },
  infoLabel: { fontSize: 12, color: '#D4C9BC' },
  infoValue: { fontSize: 15, color: '#3D2B1F', fontWeight: '500', marginTop: 2 },
  divider: { height: 1, backgroundColor: '#EDE8E1', marginVertical: 4 },
  logoutBtn: {
    backgroundColor: '#8B7355', borderRadius: 16,
    padding: 16, alignItems: 'center',
  },
  logoutContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoutText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  version: { textAlign: 'center', color: '#D4C9BC', fontSize: 12, marginBottom: 32 },
});