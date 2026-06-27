import React, { useContext } from 'react';
import { View, StyleSheet, Platform, Alert } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text, IconButton } from 'react-native-paper';
import { AuthContext } from '../context/AuthContext';
import { SCHOOL_NAME, PRIMARY_COLOR, BACKGROUND_COLOR } from '../config/school';

import DashboardScreen from '../screens/dashboard/DashboardScreen';
import HomeworkScreen from '../screens/homework/HomeworkScreen';
import TimetableScreen from '../screens/timetable/TimetableScreen';
import AttendanceScreen from '../screens/attendance/AttendanceScreen';
import AnnouncementsScreen from '../screens/announcements/AnnouncementsScreen';
import ProfileScreen from '../screens/auth/ProfileScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function TabNavigator({ navigation }: any) {
  const { signOut } = useContext(AuthContext);

  const handleLogoutPress = () => {
    Alert.alert(
      'Confirm Logout',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log Out', onPress: () => signOut(), style: 'destructive' },
      ]
    );
  };

  const tabs = [
    { name: 'Dashboard', label: 'Home',      icon: 'view-dashboard',         iconOff: 'view-dashboard-outline' },
    { name: 'Homework',  label: 'Homework',  icon: 'book-open-page-variant',  iconOff: 'book-open-page-variant-outline' },
    { name: 'Timetable', label: 'Timetable', icon: 'calendar-clock',          iconOff: 'calendar-clock-outline' },
    { name: 'Attendance',label: 'Attendance',icon: 'clipboard-check',          iconOff: 'clipboard-check-outline' },
    { name: 'Notices',   label: 'Notices',   icon: 'bullhorn',                iconOff: 'bullhorn-outline' },
  ];

  return (
    <Tab.Navigator
      screenOptions={({ route }) => {
        const tab = tabs.find(t => t.name === route.name)!;
        return {
          tabBarIcon: ({ focused, color, size }) => (
            <Icon
              name={focused ? tab.icon : tab.iconOff}
              size={focused ? size + 1 : size}
              color={color}
            />
          ),
          tabBarLabel: ({ focused, color }) => (
            <Text
              style={{
                color,
                fontSize: 10,
                fontWeight: focused ? '700' : '500',
                marginTop: -2,
              }}
            >
              {tab.label}
            </Text>
          ),
          tabBarActiveTintColor: PRIMARY_COLOR,
          tabBarInactiveTintColor: '#9BA8C0',
          tabBarStyle: {
            backgroundColor: '#FFFFFF',
            borderTopWidth: 0,
            height: Platform.OS === 'ios' ? 82 : 62,
            paddingBottom: Platform.OS === 'ios' ? 22 : 6,
            paddingTop: 6,
            shadowColor: '#1A2B5E',
            shadowOffset: { width: 0, height: -3 },
            shadowOpacity: 0.07,
            shadowRadius: 12,
            elevation: 12,
          },
          headerStyle: {
            backgroundColor: PRIMARY_COLOR,
            elevation: 0,
            shadowOpacity: 0,
          },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: {
            fontWeight: '700',
            fontSize: 16,
            letterSpacing: 0.3,
          },
          headerTitle: SCHOOL_NAME,
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 8 }}>
              <IconButton
                icon="account-circle-outline"
                iconColor="#FFFFFF"
                size={22}
                onPress={() => navigation.navigate('Profile')}
                style={{ margin: 0 }}
              />
              <IconButton
                icon="logout"
                iconColor="#FFFFFF"
                size={20}
                onPress={handleLogoutPress}
                style={{ margin: 0 }}
              />
            </View>
          ),
        };
      }}
    >
      <Tab.Screen name="Dashboard"  component={DashboardScreen}      options={{ tabBarLabel: () => <Text style={{ color: undefined, fontSize: 10, fontWeight: '500', marginTop: -2 }}>Home</Text> }} />
      <Tab.Screen name="Homework"   component={HomeworkScreen} />
      <Tab.Screen name="Timetable"  component={TimetableScreen} />
      <Tab.Screen name="Attendance" component={AttendanceScreen} />
      <Tab.Screen name="Notices"    component={AnnouncementsScreen} />
    </Tab.Navigator>
  );
}

export default function MainNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen 
        name="HomeTabs" 
        component={TabNavigator} 
        options={{ headerShown: false }}
      />
      <Stack.Screen 
        name="Profile" 
        component={ProfileScreen} 
        options={{
          title: 'My Profile',
          headerStyle: {
            backgroundColor: PRIMARY_COLOR,
          },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: {
            fontWeight: '700',
            fontSize: 16,
          },
        }}
      />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({});

