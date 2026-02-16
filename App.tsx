import { createDrawerNavigator } from '@react-navigation/drawer';
import { NavigationContainer } from '@react-navigation/native';
import React from 'react';
import 'react-native-gesture-handler';
import { AppProvider } from './context/AppContext';
import HomeScreen from './screens/HomeScreen';
import ManageScreen from './screens/ManageScreen';

const Drawer = createDrawerNavigator();

export default function App() {
  return (
    <AppProvider>
      <NavigationContainer>
        <Drawer.Navigator initialRouteName="Daily Attendance">
          <Drawer.Screen name="Daily Attendance" component={HomeScreen} />
          <Drawer.Screen name="Manage Staff" component={ManageScreen} />
        </Drawer.Navigator>
      </NavigationContainer>
    </AppProvider>
  );
}
