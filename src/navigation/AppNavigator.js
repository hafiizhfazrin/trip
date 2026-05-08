import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';

// Auth Screens
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';

// Main Screens
import HomeScreen from '../screens/trips/HomeScreen';
import AddEditTripScreen from '../screens/trips/AddEditTripScreen';
import TripDetailScreen from '../screens/trips/TripDetailScreen';
import ItineraryScreen from '../screens/trips/ItineraryScreen';
import WeatherScreen from '../screens/weather/WeatherScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Bottom Tab Navigator (setelah login)
const MainTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: '#C4A882',
      tabBarInactiveTintColor: '#D4C9BC',
      tabBarIcon: ({ focused, color, size }) => {
        let iconName;
        if (route.name === 'Home') iconName = focused ? 'home' : 'home-outline';
        else if (route.name === 'Weather') iconName = focused ? 'cloudy' : 'cloudy-outline';
        else if (route.name === 'Profile') iconName = focused ? 'person' : 'person-outline';
        return <Ionicons name={iconName} size={size} color={color} />;
      },
    })}
  >
    <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Trips' }} />
    <Tab.Screen name="Weather" component={WeatherScreen} options={{ title: 'Cuaca' }} />
    <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profil' }} />
  </Tab.Navigator>
);

// Root Navigator
const AppNavigator = () => {
  const { user } = useAuth();

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          // Sudah login → masuk ke main app
          <>
            <Stack.Screen name="MainTabs" component={MainTabs} />
            <Stack.Screen name="AddEditTrip" component={AddEditTripScreen} options={{ headerShown: true, title: 'Trip' }} />
            <Stack.Screen name="TripDetail" component={TripDetailScreen} options={{ headerShown: true, title: 'Detail Trip' }} />
            <Stack.Screen name="Itinerary" component={ItineraryScreen} options={{ headerShown: true, title: 'Itinerary' }} />
          </>
        ) : (
          // Belum login → ke auth screen
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;