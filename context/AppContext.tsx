import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useEffect, useState } from 'react';
import { AttendanceData, Employee } from '../types';

interface AppContextType {
  employees: Employee[];
  attendance: AttendanceData;
  addEmployee: (name: string, photoUri: string, salaryType: 'Hourly' | 'Daily' | 'Monthly', salaryRate: number) => void;
  removeEmployee: (id: string) => void;
  markAttendance: (dateKey: string, empId: string, status: 'Present' | 'Late' | 'Absent', photoUri?: string) => void;
  markCheckOut: (dateKey: string, empId: string) => void;
}

export const AppContext = createContext<AppContextType | undefined>(undefined);

export const useAppContext = () => {
  const context = React.useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};


interface AppProviderProps {
  children: ReactNode;
}

export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  // Structure: { "2026-01-26": { "empId1": { status: 'Present', time: '10:00 AM' } } }
  const [attendance, setAttendance] = useState<AttendanceData>({});

  useEffect(() => { loadData(); }, []);
  useEffect(() => { saveData(); }, [employees, attendance]);

  const loadData = async () => {
    try {
      const storedEmps = await AsyncStorage.getItem('employees');
      const storedAtt = await AsyncStorage.getItem('attendance');
      if (storedEmps) setEmployees(JSON.parse(storedEmps));
      if (storedAtt) setAttendance(JSON.parse(storedAtt));
    } catch (e) { console.error(e); }
  };

  const saveData = async () => {
    try {
      await AsyncStorage.setItem('employees', JSON.stringify(employees));
      await AsyncStorage.setItem('attendance', JSON.stringify(attendance));
    } catch (e) { console.error(e); }
  };

  const addEmployee = (name: string, photoUri: string, salaryType: 'Hourly' | 'Daily' | 'Monthly', salaryRate: number) => {
    const newEmp: Employee = {
      id: Date.now().toString(),
      name,
      referencePhoto: photoUri,
      salaryType,
      salaryRate
    };
    setEmployees([...employees, newEmp]);
  };

  const removeEmployee = (id: string) => {
    setEmployees(employees.filter(e => e.id !== id));
  };

  const markAttendance = (dateKey: string, empId: string, status: 'Present' | 'Late' | 'Absent', photoUri?: string) => {
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    let finalStatus = status;

    // Logic for "Late" (After 10:00 AM)
    if (status === 'Present') {
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      if (currentHour > 10 || (currentHour === 10 && currentMinute > 0)) {
        finalStatus = 'Late';
      }
    }

    setAttendance(prev => ({
      ...prev,
      [dateKey]: {
        ...(prev[dateKey] || {}),
        [empId]: {
          status: finalStatus,
          checkInTime: (finalStatus === 'Absent') ? '-' : timeString,
          time: (finalStatus === 'Absent') ? '-' : timeString,
          photo: photoUri
        }
      }
    }));
  };

  const markCheckOut = (dateKey: string, empId: string) => {
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setAttendance(prev => {
      const dailyRecord = prev[dateKey] || {};
      const empRecord = dailyRecord[empId];

      if (!empRecord) return prev; // Cannot check out if not checked in

      return {
        ...prev,
        [dateKey]: {
          ...dailyRecord,
          [empId]: {
            ...empRecord,
            checkOutTime: timeString
          }
        }
      };
    });
  };

  return (
    <AppContext.Provider value={{ employees, attendance, addEmployee, removeEmployee, markAttendance, markCheckOut }}>
      {children}
    </AppContext.Provider>
  );
};