import { Alert } from 'react-native';

export const showSuccess = (message) => {
  Alert.alert('Berhasil', message);
};

export const showError = (message) => {
  Alert.alert('Error', message);
};

export const showInfo = (message) => {
  Alert.alert('Info', message);
};