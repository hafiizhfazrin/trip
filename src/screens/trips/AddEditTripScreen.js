import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
  ScrollView, KeyboardAvoidingView, Platform
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAuth } from '../../context/AuthContext';
import { addTrip, updateTrip, getTrips } from '../../services/tripService';
import { scheduleTripReminder } from '../../services/notifService';
import { getWeatherByCity } from '../../services/weatherService';
import { showSuccess, showError } from '../../utils/toast';
import { StatusBar } from 'expo-status-bar';

export default function AddEditTripScreen({ navigation, route }) {
  const { user } = useAuth();
  const existingTrip = route.params?.trip;
  const isEditing = !!existingTrip;

  const [name, setName] = useState('');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date());
  const [budget, setBudget] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  useEffect(() => {
    if (isEditing) {
      setName(existingTrip.name || '');
      setDestination(existingTrip.destination || '');
      setStartDate(existingTrip.startDate ? new Date(existingTrip.startDate) : new Date());
      setEndDate(existingTrip.endDate ? new Date(existingTrip.endDate) : new Date());
      setBudget(existingTrip.budget || '');
      setNotes(existingTrip.notes || '');
    }
  }, []);

  const formatDate = (date) => date.toISOString().split('T')[0];

  const formatDisplayDate = (date) => {
    return date.toLocaleDateString('id-ID', {
      weekday: 'long', day: 'numeric',
      month: 'long', year: 'numeric'
    });
  };

  const checkOverlap = async () => {
    try {
      const existingTrips = await getTrips(user.uid);
      const newStart = new Date(formatDate(startDate));
      const newEnd = new Date(formatDate(endDate));

      return existingTrips.filter(trip => {
        if (isEditing && trip.id === existingTrip.id) return false;
        const tripStart = new Date(trip.startDate);
        const tripEnd = new Date(trip.endDate);
        return newStart <= tripEnd && newEnd >= tripStart;
      });
    } catch (e) {
      return [];
    }
  };

  const saveTrip = async () => {
    setLoading(true);
    try {
      const tripData = {
        name, destination,
        startDate: formatDate(startDate),
        endDate: formatDate(endDate),
        budget, notes
      };

      if (isEditing) {
        await updateTrip(existingTrip.id, tripData);
        showSuccess('Trip berhasil diupdate!');
      } else {
        await addTrip(user.uid, tripData);
        await scheduleTripReminder(name, destination, formatDate(startDate));
        showSuccess('Trip berhasil dibuat!');
      }
      navigation.goBack();
    } catch (error) {
      showError('Gagal menyimpan trip');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!name || !destination) {
      showError('Nama dan destinasi harus diisi!');
      return;
    }
    if (startDate > endDate) {
      showError('Tanggal berangkat tidak boleh lebih dari tanggal pulang!');
      return;
    }

    setLoading(true);

    // 1. Validasi kota
    try {
      await getWeatherByCity(destination);
    } catch (error) {
      showError(`Kota "${destination}" tidak ditemukan!`);
      setLoading(false);
      return;
    }

    // 2. Cek overlap
    const overlapping = await checkOverlap();
    if (overlapping.length > 0) {
      setLoading(false);
      const tripNames = overlapping.map(t => `"${t.name}"`).join(', ');
      Alert.alert(
        '⚠️ Tanggal Bertabrakan',
        `Tanggal trip ini overlap dengan trip ${tripNames}. Tetap lanjutkan?`,
        [
          { text: 'Batal', style: 'cancel' },
          { text: 'Lanjutkan', onPress: async () => await saveTrip() }
        ]
      );
      return;
    }

    // 3. Cek past trip
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const isPastTrip = endDate < today;

    if (isPastTrip && !isEditing) {
      setLoading(false);
      Alert.alert(
        '⚠️ Trip Sudah Lewat',
        'Tanggal trip ini sudah berlalu. Trip ini akan dicatat sebagai trip yang sudah selesai. Lanjutkan?',
        [
          { text: 'Batal', style: 'cancel' },
          { text: 'Lanjutkan', onPress: async () => await saveTrip() }
        ]
      );
      return;
    }

    // 4. Simpan
    await saveTrip();
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar style="dark" backgroundColor="#fff" />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>Info Trip</Text>

        <Text style={styles.label}>Nama Trip</Text>
        <TextInput
          style={styles.input}
          placeholder="contoh: Liburan Bali 2024"
          placeholderTextColor="#9CA3AF"
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.label}>Destinasi</Text>
        <TextInput
          style={styles.input}
          placeholder="contoh: Bali"
          placeholderTextColor="#9CA3AF"
          value={destination}
          onChangeText={setDestination}
        />

        <Text style={styles.label}>Tanggal Berangkat</Text>
        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => setShowStartPicker(true)}
        >
          <Text style={styles.dateButtonText}>📅 {formatDisplayDate(startDate)}</Text>
        </TouchableOpacity>
        {showStartPicker && (
          <DateTimePicker
            value={startDate}
            mode="date"
            display="default"
            minimumDate={new Date()}
            onChange={(event, selectedDate) => {
              setShowStartPicker(false);
              if (selectedDate) setStartDate(selectedDate);
            }}
          />
        )}

        <Text style={styles.label}>Tanggal Pulang</Text>
        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => setShowEndPicker(true)}
        >
          <Text style={styles.dateButtonText}>📅 {formatDisplayDate(endDate)}</Text>
        </TouchableOpacity>
        {showEndPicker && (
          <DateTimePicker
            value={endDate}
            mode="date"
            display="default"
            minimumDate={startDate}
            onChange={(event, selectedDate) => {
              setShowEndPicker(false);
              if (selectedDate) setEndDate(selectedDate);
            }}
          />
        )}

        <Text style={styles.sectionTitle}>Opsional</Text>

        <Text style={styles.label}>Budget (Rp)</Text>
        <TextInput
          style={styles.input}
          placeholder="contoh: 5000000"
          placeholderTextColor="#9CA3AF"
          value={budget}
          onChangeText={setBudget}
          keyboardType="numeric"
        />

        <Text style={styles.label}>Catatan</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Catatan tambahan..."
          placeholderTextColor="#9CA3AF"
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={4}
        />

        <TouchableOpacity
          style={styles.button}
          onPress={handleSave}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.buttonText}>{isEditing ? 'Update Trip' : 'Buat Trip'}</Text>
          }
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.cancelText}>Batal</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F5' },
  content: { padding: 24 },
  sectionTitle: {
    fontSize: 18, fontWeight: 'bold', color: '#C4A882',
    marginTop: 8, marginBottom: 16
  },
  label: { fontSize: 14, fontWeight: '600', color: '#3D2B1F', marginBottom: 6 },
  input: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    marginBottom: 16, fontSize: 16, borderWidth: 1,
    borderColor: '#D4C9BC', color: '#3D2B1F',
  },
  dateButton: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    marginBottom: 16, borderWidth: 1, borderColor: '#D4C9BC',
    flexDirection: 'row', alignItems: 'center'
  },
  dateButtonText: { fontSize: 15, color: '#3D2B1F' },
  textArea: { height: 100, textAlignVertical: 'top' },
  button: {
    backgroundColor: '#C4A882', borderRadius: 12,
    padding: 16, alignItems: 'center', marginTop: 8
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  cancelButton: { borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 8 },
  cancelText: { color: '#8B7355', fontSize: 16 },
});