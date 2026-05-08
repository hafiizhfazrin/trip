import {
  collection, addDoc, getDocs, getDoc,
  doc, updateDoc, deleteDoc, query, where, orderBy
} from 'firebase/firestore';
import { db } from '../config/firebase';

// ==================== TRIPS ====================

// Get semua trip milik user
export const getTrips = async (userId) => {
  const q = query(
    collection(db, 'trips'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

// Get detail 1 trip
export const getTripById = async (tripId) => {
  const snapshot = await getDoc(doc(db, 'trips', tripId));
  if (snapshot.exists()) return { id: snapshot.id, ...snapshot.data() };
  return null;
};

// Tambah trip baru
export const addTrip = async (userId, tripData) => {
  const docRef = await addDoc(collection(db, 'trips'), {
    ...tripData,
    userId,
    createdAt: new Date().toISOString(),
  });
  return docRef.id;
};

// Edit trip
export const updateTrip = async (tripId, tripData) => {
  await updateDoc(doc(db, 'trips', tripId), {
    ...tripData,
    updatedAt: new Date().toISOString(),
  });
};

// Hapus trip
export const deleteTrip = async (tripId) => {
  await deleteDoc(doc(db, 'trips', tripId));
};

// ==================== ITINERARY ====================

// Get semua itinerary dalam 1 trip
export const getItinerary = async (tripId) => {
  const q = query(
    collection(db, 'trips', tripId, 'itinerary'),
    orderBy('day', 'asc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

// Tambah itinerary
export const addItinerary = async (tripId, data) => {
  const docRef = await addDoc(collection(db, 'trips', tripId, 'itinerary'), {
    ...data,
    createdAt: new Date().toISOString(),
  });
  return docRef.id;
};

// Edit itinerary
export const updateItinerary = async (tripId, itemId, data) => {
  await updateDoc(doc(db, 'trips', tripId, 'itinerary', itemId), {
    ...data,
    updatedAt: new Date().toISOString(),
  });
};

// Hapus itinerary
export const deleteItinerary = async (tripId, itemId) => {
  await deleteDoc(doc(db, 'trips', tripId, 'itinerary', itemId));
};