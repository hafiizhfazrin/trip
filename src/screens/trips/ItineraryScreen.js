import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator, Modal, TextInput,
  KeyboardAvoidingView, Platform, ScrollView
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { addItinerary, updateItinerary, deleteItinerary, getTripById } from '../../services/tripService';
import { scheduleNotification } from '../../services/notifService';
import { showSuccess, showError } from '../../utils/toast';
import { StatusBar } from 'expo-status-bar';

export default function ItineraryScreen({ navigation, route }) {
  const { tripId, tripName } = route.params;
  const [itinerary, setItinerary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(null);
  const [maxDay, setMaxDay] = useState(1);

  // Form state
  const [day, setDay] = useState('');
  const [time, setTime] = useState(new Date());
  const [useTime, setUseTime] = useState(false);
  const [place, setPlace] = useState('');
  const [category, setCategory] = useState('Wisata');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const categories = ['Wisata', 'Makan', 'Hotel', 'Transport', 'Lainnya'];

  useEffect(() => {
    // Fetch durasi trip
    const fetchTripDuration = async () => {
      try {
        const trip = await getTripById(tripId);
        if (trip?.startDate && trip?.endDate) {
          const start = new Date(trip.startDate);
          const end = new Date(trip.endDate);
          const duration = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
          setMaxDay(duration);
        }
      } catch (e) {
        console.log('Error fetch trip duration:', e);
      }
    };
    fetchTripDuration();

    // Snapshot listener itinerary
    const q = query(
      collection(db, 'trips', tripId, 'itinerary'),
      orderBy('day', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setItinerary(data);
      setLoading(false);
    }, (error) => {
      showError('Gagal memuat itinerary');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [tripId]);

  const formatTime = (date) => {
    return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false });
  };

  const resetForm = () => {
    setDay('');
    setTime(new Date());
    setUseTime(false);
    setPlace('');
    setCategory('Wisata');
    setNote('');
    setEditing(null);
  };

  const openAddModal = () => {
    resetForm();
    setModalVisible(true);
  };

  const openEditModal = (item) => {
    setEditing(item);
    setDay(String(item.day));
    if (item.time) {
      try {
        const timeStr = item.time.replace('.', ':');
        const [hours, minutes] = timeStr.split(':').map(Number);
        if (!isNaN(hours) && !isNaN(minutes)) {
          const t = new Date();
          t.setHours(hours, minutes, 0, 0);
          setTime(t);
          setUseTime(true);
        } else {
          setTime(new Date());
          setUseTime(false);
        }
      } catch (e) {
        setTime(new Date());
        setUseTime(false);
      }
    } else {
      setTime(new Date());
      setUseTime(false);
    }
    setPlace(item.place || '');
    setCategory(item.category || 'Wisata');
    setNote(item.note || '');
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!day || !place) {
      showError('Hari dan tempat harus diisi!');
      return;
    }
    if (parseInt(day) < 1) {
      showError('Hari minimal adalah Hari ke-1!');
      return;
    }
    if (parseInt(day) > maxDay) {
      showError(`Hari maksimal adalah Hari ke-${maxDay} sesuai durasi trip!`);
      return;
    }

    setSaving(true);
    try {
      const timeStr = useTime ? formatTime(time) : '';
      const data = { day: parseInt(day), time: timeStr, place, category, note };

      if (editing) {
        await updateItinerary(tripId, editing.id, data);
        showSuccess('Aktivitas berhasil diupdate!');
      } else {
        await addItinerary(tripId, data);
        showSuccess('Aktivitas berhasil ditambahkan!');

        if (useTime) {
          try {
            const trip = await getTripById(tripId);
            if (trip?.startDate) {
              const tripStartDate = new Date(trip.startDate);
              const activityDate = new Date(tripStartDate);
              activityDate.setDate(tripStartDate.getDate() + (parseInt(day) - 1));
              const [hours, minutes] = formatTime(time).split(':').map(Number);
              activityDate.setHours(hours, minutes, 0, 0);

              // Notif 1 jam sebelum
              const notif1Hour = new Date(activityDate);
              notif1Hour.setHours(notif1Hour.getHours() - 1);
              if (notif1Hour > new Date()) {
                await scheduleNotification(
                  '📍 1 Jam Lagi!',
                  `${place} (${category}) - ${tripName} dimulai 1 jam lagi!`,
                  notif1Hour
                );
              }

              // Notif 5 menit sebelum
              const notif5Min = new Date(activityDate);
              notif5Min.setMinutes(notif5Min.getMinutes() - 5);
              if (notif5Min > new Date()) {
                await scheduleNotification(
                  '⏰ 5 Menit Lagi!',
                  `${place} (${category}) - ${tripName} dimulai 5 menit lagi!`,
                  notif5Min
                );
              }

              // Notif tepat saat mulai
              if (activityDate > new Date()) {
                await scheduleNotification(
                  '🚀 Aktivitas Dimulai!',
                  `${place} (${category}) - ${tripName} dimulai sekarang!`,
                  activityDate
                );
              }
            }
          } catch (e) {
            console.log('Error schedule notif itinerary:', e.message);
          }
        }
      }

      setModalVisible(false);
      resetForm();
    } catch (error) {
      showError('Gagal menyimpan itinerary');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (itemId, placeName) => {
    Alert.alert(
      'Hapus Aktivitas',
      `Yakin mau hapus "${placeName}"?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus', style: 'destructive',
          onPress: async () => {
            try {
              await deleteItinerary(tripId, itemId);
              showSuccess('Aktivitas berhasil dihapus!');
            } catch (error) {
              showError('Gagal menghapus aktivitas');
            }
          }
        }
      ]
    );
  };

  const groupedItinerary = itinerary.reduce((acc, item) => {
    const key = `Hari ${item.day}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});

  const categoryColor = {
    Wisata: '#C4A882', Makan: '#F59E0B',
    Hotel: '#10B981', Transport: '#3B82F6', Lainnya: '#8B7355'
  };

  const categoryIcon = {
    Wisata: 'camera-outline', Makan: 'restaurant-outline',
    Hotel: 'bed-outline', Transport: 'car-outline', Lainnya: 'ellipsis-horizontal-outline'
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#C4A882" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" backgroundColor="#fff" />
      <ScrollView contentContainerStyle={styles.scroll}>
        {Object.keys(groupedItinerary).length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🗺️</Text>
            <Text style={styles.emptyText}>Belum ada itinerary</Text>
            <Text style={styles.emptySubText}>Tambah aktivitas pertamamu!</Text>
          </View>
        ) : (
          Object.entries(groupedItinerary).map(([day, items]) => (
            <View key={day} style={styles.dayGroup}>
              <Text style={styles.dayTitle}>{day}</Text>
              {items.map((item) => (
                <View key={item.id} style={styles.card}>
                  <View style={[styles.categoryDot, { backgroundColor: categoryColor[item.category] || '#8B7355' }]} />
                  <View style={styles.cardContent}>
                    <View style={styles.cardHeader}>
                      <View style={styles.categoryBadge}>
                        <Ionicons name={categoryIcon[item.category] || 'ellipsis-horizontal-outline'} size={12} color={categoryColor[item.category] || '#8B7355'} />
                        <Text style={[styles.categoryText, { color: categoryColor[item.category] || '#8B7355' }]}> {item.category}</Text>
                      </View>
                      {item.time ? <Text style={styles.time}>⏰ {item.time}</Text> : null}
                    </View>
                    <Text style={styles.place}>{item.place}</Text>
                    {item.note ? <Text style={styles.noteText}>{item.note}</Text> : null}
                  </View>
                  <View style={styles.actions}>
                    <TouchableOpacity onPress={() => openEditModal(item)}>
                      <Ionicons name="pencil-outline" size={18} color="#C4A882" />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDelete(item.id, item.place)}>
                      <Ionicons name="trash-outline" size={18} color="#8B7355" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          ))
        )}
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={openAddModal}>
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      {/* Modal Add/Edit */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalContent}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalTitle}>{editing ? 'Edit Aktivitas' : 'Tambah Aktivitas'}</Text>

              <Text style={styles.label}>Hari ke-</Text>
              <TextInput
                style={styles.input}
                placeholder={`Hari ke- (maks. hari ke-${maxDay})`}
                placeholderTextColor="#9CA3AF"
                value={day}
                onChangeText={setDay}
                keyboardType="numeric"
              />

              <View style={styles.timeRow}>
                <Text style={styles.label}>Jam (opsional)</Text>
                <TouchableOpacity
                  onPress={() => setUseTime(!useTime)}
                  style={[styles.toggleBtn, useTime && styles.toggleBtnActive]}
                >
                  <Text style={[styles.toggleText, useTime && styles.toggleTextActive]}>
                    {useTime ? 'ON' : 'OFF'}
                  </Text>
                </TouchableOpacity>
              </View>

              {useTime && (
                <TouchableOpacity
                  style={styles.dateButton}
                  onPress={() => setShowTimePicker(true)}
                >
                  <Text style={styles.dateButtonText}>⏰ {formatTime(time)}</Text>
                </TouchableOpacity>
              )}

              {showTimePicker && (
                <DateTimePicker
                  value={time}
                  mode="time"
                  display="default"
                  is24Hour={true}
                  onChange={(event, selectedTime) => {
                    setShowTimePicker(false);
                    if (selectedTime) setTime(selectedTime);
                  }}
                />
              )}

              <Text style={styles.label}>Tempat / Aktivitas</Text>
              <TextInput
                style={styles.input}
                placeholder="contoh: Pantai Kuta"
                placeholderTextColor="#9CA3AF"
                value={place}
                onChangeText={setPlace}
              />

              <Text style={styles.label}>Kategori</Text>
              <View style={styles.categoryRow}>
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.catBtn, category === cat && { backgroundColor: categoryColor[cat] }]}
                    onPress={() => setCategory(cat)}
                  >
                    <Text style={[styles.catBtnText, category === cat && { color: '#fff' }]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Catatan (opsional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Catatan tambahan..."
                placeholderTextColor="#9CA3AF"
                value={note}
                onChangeText={setNote}
                multiline
              />

              <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
                {saving
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.saveBtnText}>{editing ? 'Update' : 'Tambah'}</Text>
                }
              </TouchableOpacity>

              <TouchableOpacity style={styles.cancelBtn} onPress={() => { setModalVisible(false); resetForm(); }}>
                <Text style={styles.cancelText}>Batal</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { padding: 16, paddingBottom: 100 },
  dayGroup: { marginBottom: 24 },
  dayTitle: { fontSize: 16, fontWeight: 'bold', color: '#C4A882', marginBottom: 8 },
  card: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    flexDirection: 'row', alignItems: 'center', marginBottom: 8,
    elevation: 2, shadowColor: '#C4A882', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1, shadowRadius: 3,
    borderWidth: 1, borderColor: '#EDE8E1',
  },
  categoryDot: { width: 4, height: '100%', borderRadius: 2, marginRight: 12, minHeight: 40 },
  cardContent: { flex: 1 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  categoryBadge: { flexDirection: 'row', alignItems: 'center' },
  categoryText: { fontSize: 12, fontWeight: '600' },
  time: { fontSize: 12, color: '#8B7355' },
  place: { fontSize: 15, fontWeight: '600', color: '#3D2B1F' },
  noteText: { fontSize: 12, color: '#D4C9BC', marginTop: 2 },
  actions: { flexDirection: 'column', gap: 8, marginLeft: 8 },
  fab: {
    position: 'absolute', bottom: 24, right: 24,
    backgroundColor: '#C4A882', width: 56, height: 56,
    borderRadius: 28, justifyContent: 'center', alignItems: 'center',
    elevation: 6,
  },
  empty: { alignItems: 'center', marginTop: 80 },
  emptyIcon: { fontSize: 64, marginBottom: 16 },
  emptyText: { fontSize: 18, fontWeight: 'bold', color: '#3D2B1F' },
  emptySubText: { fontSize: 14, color: '#8B7355', marginTop: 4 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: {
    backgroundColor: '#FAF8F5', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, maxHeight: '90%',
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#3D2B1F', marginBottom: 16 },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  toggleBtn: {
    paddingHorizontal: 16, paddingVertical: 6,
    borderRadius: 20, borderWidth: 1, borderColor: '#D4C9BC'
  },
  toggleBtnActive: { backgroundColor: '#C4A882', borderColor: '#C4A882' },
  toggleText: { fontSize: 13, color: '#8B7355', fontWeight: '600' },
  toggleTextActive: { color: '#fff' },
  dateButton: {
    backgroundColor: '#fff', borderRadius: 12, padding: 12,
    marginBottom: 12, borderWidth: 1, borderColor: '#D4C9BC',
  },
  dateButtonText: { fontSize: 15, color: '#3D2B1F' },
  label: { fontSize: 14, fontWeight: '600', color: '#3D2B1F', marginBottom: 6 },
  input: {
    backgroundColor: '#fff', borderRadius: 12, padding: 12,
    marginBottom: 12, fontSize: 15, borderWidth: 1,
    borderColor: '#D4C9BC', color: '#3D2B1F',
  },
  textArea: { height: 80, textAlignVertical: 'top' },
  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  catBtn: {
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 20, borderWidth: 1, borderColor: '#D4C9BC',
    backgroundColor: '#EDE8E1',
  },
  catBtnText: { fontSize: 13, color: '#8B7355' },
  saveBtn: {
    backgroundColor: '#C4A882', borderRadius: 12,
    padding: 14, alignItems: 'center', marginTop: 4
  },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  cancelBtn: { padding: 14, alignItems: 'center' },
  cancelText: { color: '#8B7355', fontSize: 15 },
});