import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

// Cek apakah push notif didukung
const isPushSupported = () => {
  return Device.isDevice && Platform.OS !== 'web';
};

// Daftar & ambil Expo Push Token
export const registerForPushNotifications = async () => {
  if (!isPushSupported()) {
    console.log('Push notifikasi tidak didukung di environment ini');
    return null;
  }

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('Izin notifikasi ditolak');
      return null;
    }

    const token = await Notifications.getExpoPushTokenAsync();
    return token.data;
  } catch (error) {
    console.log('Error registrasi notifikasi:', error);
    return null;
  }
};

// Notifikasi lokal langsung
export const sendLocalNotification = async (title, body) => {
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: null,
    });
  } catch (error) {
    console.log('Error send notifikasi:', error);
  }
};

// Notifikasi terjadwal
export const scheduleNotification = async (title, body, date) => {
  try {
    const trigger = {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: date,
    };
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: true,
      },
      trigger,
    });
    console.log('Notif dijadwalkan untuk:', date);
  } catch (error) {
    console.log('Error schedule notifikasi:', error);
  }
};

// Notifikasi sebelum trip
export const scheduleTripReminder = async (tripName, destination, startDate) => {
  try {
    const tripDate = new Date(startDate);

    // Notif H-7 (1 minggu sebelum)
    const reminderWeek = new Date(tripDate);
    reminderWeek.setDate(reminderWeek.getDate() - 7);
    reminderWeek.setHours(8, 0, 0, 0);

    if (reminderWeek > new Date()) {
      await scheduleNotification(
        '✈️ 1 Minggu Lagi Berangkat!',
        `Trip "${tripName}" ke ${destination} tinggal 1 minggu lagi. Yuk persiapkan semuanya!`,
        reminderWeek
      );
    }

    // Notif H-1 (1 hari sebelum)
    const reminderDay = new Date(tripDate);
    reminderDay.setDate(reminderDay.getDate() - 1);
    reminderDay.setHours(8, 0, 0, 0);

    if (reminderDay > new Date()) {
      await scheduleNotification(
        '✈️ Besok Berangkat!',
        `Besok kamu berangkat ke ${destination} untuk trip "${tripName}". Apakah kamu sudah siap dengan barang bawaan mu?`,
        reminderDay
      );
    }

  } catch (error) {
    console.log('Error schedule trip reminder:', error);
  }
};

// Notifikasi peringatan cuaca buruk
export const sendWeatherWarning = async (destination, condition) => {
  try {
    await sendLocalNotification(
      '⚠️ Peringatan Cuaca!',
      `Cuaca di ${destination} sedang ${condition}. Persiapkan dirimu!`
    );
  } catch (error) {
    console.log('Error send weather warning:', error);
  }
};

// Cancel semua notifikasi
export const cancelAllNotifications = async () => {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.log('Error cancel notifikasi:', error);
  }
};