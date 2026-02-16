import React, { useState } from 'react';
import { Alert, FlatList, Image, ListRenderItem, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import CameraModal from '../components/CameraModal';
import { useAppContext } from '../context/AppContext';
import { Employee } from '../types';

export default function ManageScreen() {
  const { employees, attendance, addEmployee, removeEmployee } = useAppContext();
  const [name, setName] = useState<string>('');
  const [salaryType, setSalaryType] = useState<'Monthly' | 'Daily' | 'Hourly'>('Monthly');
  const [salaryRate, setSalaryRate] = useState<string>('');
  const [tempPhoto, setTempPhoto] = useState<string | null>(null); // Stores photo before saving
  const [isCameraVisible, setCameraVisible] = useState<boolean>(false);

  const handleAdd = () => {
    if (!name.trim()) {
      Alert.alert("Missing Name", "Please enter a name.");
      return;
    }
    if (!tempPhoto) {
      Alert.alert("Missing Photo", "You MUST take a reference photo for face recognition.");
      return;
    }

    if (!salaryRate.trim()) {
      Alert.alert("Missing Salary", "Please enter a salary rate.");
      return;
    }

    addEmployee(name, tempPhoto, salaryType, parseFloat(salaryRate));
    setName('');
    setSalaryRate('');
    setSalaryType('Monthly');
    setTempPhoto(null);
    Alert.alert("Success", "Staff enrolled with Face ID!");
  };

  const getEstimatedSalary = (emp: Employee) => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    let presentDays = 0;
    let totalHours = 0;

    for (let d = 1; d <= daysInMonth; d++) {
      const dayStr = d < 10 ? `0${d}` : d;
      const monthStr = (month + 1) < 10 ? `0${month + 1}` : month + 1;
      const dateKey = `${year}-${monthStr}-${dayStr}`;

      const record = attendance[dateKey]?.[emp.id];
      if (record && (record.status === 'Present' || record.status === 'Late')) {
        presentDays++;

        if (emp.salaryType === 'Hourly' && record.checkInTime && record.checkOutTime) {
          const parseTime = (t: string) => {
            const [time, mod] = t.split(' ');
            let [h, m] = time.split(':').map(Number);
            if (mod === 'PM' && h < 12) h += 12;
            if (mod === 'AM' && h === 12) h = 0;
            return h * 60 + m;
          };
          const start = parseTime(record.checkInTime);
          const end = parseTime(record.checkOutTime);
          if (end > start) totalHours += (end - start) / 60;
        }
      }
    }

    if (emp.salaryType === 'Hourly') return (totalHours * emp.salaryRate).toFixed(2);
    if (emp.salaryType === 'Daily') return (presentDays * emp.salaryRate).toFixed(2);
    return ((emp.salaryRate / daysInMonth) * presentDays).toFixed(2);
  };

  const renderItem: ListRenderItem<Employee> = ({ item }) => (
    <View style={styles.row}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {/* Show tiny thumbnail of reference face */}
        <Image source={{ uri: item.referencePhoto }} style={styles.thumb} />
        <View>
          <Text style={styles.empName}>{item.name}</Text>
          <Text style={styles.subText}>
            {item.salaryType} @ {item.salaryRate} | Est: {getEstimatedSalary(item)}
          </Text>
        </View>
      </View>
      <TouchableOpacity onPress={() => removeEmployee(item.id)}>
        <Text style={styles.deleteText}>Delete</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Enroll New Staff</Text>

      {/* 1. Name Input */}
      <TextInput
        style={styles.input}
        placeholder="Employee Name"
        value={name}
        onChangeText={setName}
      />

      {/* 2. Salary Section */}
      <View style={{ marginBottom: 15 }}>
        <Text style={{ marginBottom: 5, fontWeight: '500' }}>Salary Type:</Text>
        <View style={styles.salaryTypeContainer}>
          {(['Monthly', 'Daily', 'Hourly'] as const).map((type) => (
            <TouchableOpacity
              key={type}
              style={[styles.typeBtn, salaryType === type && styles.typeBtnActive]}
              onPress={() => setSalaryType(type)}
            >
              <Text style={[styles.typeBtnText, salaryType === type && styles.typeBtnTextActive]}>{type}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TextInput
          style={styles.input}
          placeholder="Rate (e.g. 50000 or 500)"
          value={salaryRate}
          onChangeText={setSalaryRate}
          keyboardType="numeric"
        />
      </View>

      {/* 2. Photo Enrollment Section */}
      <View style={styles.photoSection}>
        <TouchableOpacity style={styles.photoBtn} onPress={() => setCameraVisible(true)}>
          <Text style={styles.btnText}>{tempPhoto ? "Retake Photo" : "Take Reference Photo"}</Text>
        </TouchableOpacity>

        {tempPhoto && (
          <Image source={{ uri: tempPhoto }} style={styles.previewImage} />
        )}
      </View>

      {/* 3. Add Button */}
      <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
        <Text style={styles.btnText}>Save Employee</Text>
      </TouchableOpacity>

      <View style={styles.divider} />

      <Text style={styles.title}>Enrolled Staff</Text>
      <FlatList
        data={employees}
        keyExtractor={item => item.id}
        renderItem={renderItem}
      />

      <CameraModal
        isVisible={isCameraVisible}
        onClose={() => setCameraVisible(false)}
        onPictureTaken={(uri) => {
          setTempPhoto(uri);
          setCameraVisible(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 18, fontWeight: 'bold', marginVertical: 10 },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 10, borderRadius: 8, marginBottom: 10 },
  photoSection: { flexDirection: 'row', alignItems: 'center', marginBottom: 15, gap: 10 },
  photoBtn: { backgroundColor: '#6c757d', padding: 10, borderRadius: 8 },
  previewImage: { width: 50, height: 50, borderRadius: 25, borderWidth: 1, borderColor: '#ccc' },
  addBtn: { backgroundColor: '#007AFF', padding: 15, borderRadius: 8, alignItems: 'center' },
  btnText: { color: 'white', fontWeight: 'bold' },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 20 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 10, borderBottomWidth: 1, borderColor: '#f0f0f0' },
  thumb: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#eee' },
  empName: { fontSize: 16 },
  subText: { fontSize: 12, color: '#666' },
  salaryTypeContainer: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  typeBtn: { padding: 8, borderWidth: 1, borderColor: '#ddd', borderRadius: 6, flex: 1, alignItems: 'center' },
  typeBtnActive: { backgroundColor: '#007AFF', borderColor: '#007AFF' },
  typeBtnText: { color: '#333' },
  typeBtnTextActive: { color: 'white' },
  deleteText: { color: 'red' }
});