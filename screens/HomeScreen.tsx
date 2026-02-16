import { format } from 'date-fns';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Button, FlatList, ListRenderItem, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import CameraModal from '../components/CameraModal';
import { useAppContext } from '../context/AppContext';
import { Employee } from '../types';
import { generateExcel } from '../utils/ExcelGenerator';
import { verifyFace } from '../utils/FaceRecognition';

export default function HomeScreen() {
  const { employees, attendance, markAttendance, markCheckOut } = useAppContext();
  const [currentDate, setCurrentDate] = useState(new Date());

  // Camera States
  const [isCameraVisible, setCameraVisible] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null);
  const [verifying, setVerifying] = useState(false);

  const dateKey = format(currentDate, 'yyyy-MM-dd');

  useEffect(() => {
    const timer = setInterval(() => setCurrentDate(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const handlePresentClick = (employee: Employee) => {
    setSelectedEmp(employee);
    setCameraVisible(true);
  };

  const handlePictureTaken = async (capturedUri: string) => {
    setCameraVisible(false);

    // START VERIFICATION
    setVerifying(true);

    if (!selectedEmp) {
      Alert.alert("Error", "No employee selected.");
      setVerifying(false);
      return;
    }

    // 1. Check if employee has a reference photo
    if (!selectedEmp.referencePhoto) {
      Alert.alert("Error", "This employee has no reference photo enrolled! Delete and re-add them.");
      setVerifying(false);
      return;
    }

    // 2. Call the AI API
    const result = await verifyFace(selectedEmp.referencePhoto, capturedUri);

    setVerifying(false);

    // 3. Handle Result
    if (result.isMatch) {
      markAttendance(dateKey, selectedEmp.id, 'Present', capturedUri);
      Alert.alert("Verified!", `Face match confirmed (${result.confidence ? result.confidence.toFixed(1) : 0}%). Attendance Marked.`);
    } else {
      Alert.alert("Verification Failed", "Face does not match the enrolled employee. Attendance NOT marked.");
    }
  };

  const handleCheckOut = (employee: Employee) => {
    Alert.alert(
      "Check Out",
      `Mark Check-Out for ${employee.name}?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Check Out", onPress: () => markCheckOut(dateKey, employee.id) }
      ]
    );
  };

  const renderItem: ListRenderItem<Employee> = ({ item }) => {
    const record = attendance[dateKey]?.[item.id];
    const status = record?.status;
    const checkIn = record?.checkInTime || record?.time;
    const checkOut = record?.checkOutTime;

    let statusStyle = styles.btnOutline;
    if (status === 'Present') statusStyle = styles.btnGreen;
    if (status === 'Late') statusStyle = styles.btnYellow;

    return (
      <View style={styles.card}>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.subText}>
            {status
              ? `${status} \nIn: ${checkIn || '-'} ${checkOut ? `| Out: ${checkOut}` : ''}`
              : 'Not Marked'}
          </Text>
        </View>
        <View style={styles.buttons}>
          {!status || status === 'Absent' ? (
            <>
              <TouchableOpacity
                style={[styles.btn, styles.btnOutline]}
                onPress={() => handlePresentClick(item)}
              >
                <Text style={styles.btnTextBlack}>Check In</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.btn, status === 'Absent' ? styles.btnRed : styles.btnOutline]}
                onPress={() => markAttendance(dateKey, item.id, 'Absent')}
              >
                <Text style={styles.btnTextBlack}>Absent</Text>
              </TouchableOpacity>
            </>
          ) : (
            record.status !== 'Absent' && (
              !checkOut ? (
                <TouchableOpacity
                  style={[styles.btn, styles.btnOutline]}
                  onPress={() => handleCheckOut(item)}
                >
                  <Text style={styles.btnTextBlack}>Check Out</Text>
                </TouchableOpacity>
              ) : (
                <View style={[styles.btn, { backgroundColor: '#e2e3e5', borderColor: '#d6d8db' }]}>
                  <Text style={{ color: '#383d41', fontSize: 12 }}>Completed</Text>
                </View>
              )
            )
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.dateText}>{format(currentDate, 'EEEE, d MMMM')}</Text>
        <Text style={styles.timeText}>{format(currentDate, 'hh:mm a')}</Text>
      </View>

      {/* Loading Overlay */}
      {verifying && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={{ color: 'white', marginTop: 10 }}>Verifying Face Identity...</Text>
        </View>
      )}

      <FlatList
        data={employees}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        ListEmptyComponent={<Text style={styles.emptyText}>No staff added. Go to menu to add.</Text>}
      />

      <View style={styles.footer}>
        <Button title="Export Monthly Report" onPress={() => generateExcel(employees, attendance)} />
      </View>

      <CameraModal
        isVisible={isCameraVisible}
        onClose={() => setCameraVisible(false)}
        onPictureTaken={handlePictureTaken}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f8f9fa' },
  header: { marginBottom: 20, alignItems: 'center' },
  dateText: { fontSize: 18, color: '#666' },
  timeText: { fontSize: 32, fontWeight: 'bold', color: '#333' },
  card: { flexDirection: 'row', alignItems: 'center', padding: 15, backgroundColor: 'white', marginBottom: 10, borderRadius: 10, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  name: { fontSize: 16, fontWeight: 'bold' },
  subText: { fontSize: 12, color: '#888', marginTop: 2 },
  buttons: { flexDirection: 'row', gap: 8 },
  btn: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 6, borderWidth: 1, borderColor: '#ddd' },
  btnOutline: { backgroundColor: 'white' },
  btnGreen: { backgroundColor: '#d4edda', borderColor: '#c3e6cb' },
  btnRed: { backgroundColor: '#f8d7da', borderColor: '#f5c6cb' },
  btnYellow: { backgroundColor: '#fff3cd', borderColor: '#ffeeba' },
  btnTextBlack: { color: '#333', fontSize: 12 },
  footer: { marginTop: 10, marginBottom: 20 },
  emptyText: { textAlign: 'center', marginTop: 50, color: '#aaa' },
  loadingOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', zIndex: 10
  }
});