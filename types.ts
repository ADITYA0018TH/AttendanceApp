export interface Employee {
  id: string;
  name: string;
  referencePhoto?: string;
  salaryType: 'Hourly' | 'Daily' | 'Monthly';
  salaryRate: number;
}

export interface AttendanceRecord {
  status: 'Present' | 'Late' | 'Absent';
  time?: string; // Kept for backward compatibility, or strictly use checkInTime
  checkInTime?: string;
  checkOutTime?: string;
  photo?: string;
}

export interface DailyAttendance {
  [employeeId: string]: AttendanceRecord;
}

export interface AttendanceData {
  [dateKey: string]: DailyAttendance;
}

export interface FaceRecognitionResult {
  isMatch: boolean;
  confidence?: number;
  error?: string | boolean;
}
