import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { AttendanceData, Employee } from '../types';

export const generateExcel = async (employees: Employee[], attendance: AttendanceData): Promise<void> => {
  try {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthName = now.toLocaleString('default', { month: 'long' });
    
    let htmlContent = `
      <html>
        <head>
          <style>
            table { border-collapse: collapse; width: 100%; font-family: Arial, sans-serif; }
            th, td { border: 1px solid black; padding: 5px; text-align: center; font-size: 12px; }
            th { background-color: #f2f2f2; }
            .present { background-color: #90EE90; } /* Green */
            .absent { background-color: #FF7F7F; } /* Red */
            .late { background-color: #FFFACD; }   /* Yellow */
          </style>
        </head>
        <body>
          <h2>Attendance Report - ${monthName} ${year}</h2>
          <table>
            <tr>
              <th style="width: 150px;">Employee Name</th>
              <th style="width: 100px;">Salary (Est.)</th>
              ${Array.from({ length: daysInMonth }, (_, i) => `<th>${i + 1}</th>`).join('')}
            </tr>
    `;

    // Helper to parse "10:00 AM" to minutes
    const parseTimeToMinutes = (timeStr?: string) => {
      if (!timeStr) return 0;
      const [time, modifier] = timeStr.split(' ');
      let [hours, minutes] = time.split(':').map(Number);
      if (modifier === 'PM' && hours < 12) hours += 12;
      if (modifier === 'AM' && hours === 12) hours = 0;
      return hours * 60 + minutes;
    };

    employees.forEach(emp => {
      let presentDays = 0;
      let totalHours = 0;

      // First pass to calculate totals (we can do this in the same loop if we buffer the row content)
      // But simpler to build the row string and calc simultaneously? 
      // We need to insert the salary cell at the beginning, so we need to calc first?
      // Or just append it? The header has "Salary" after "Name". So we need it 2nd.
      // Let's loop days first to calc salary, then generate row. Or just use a buffer.
      
      let rowCells = '';
      
      for (let d = 1; d <= daysInMonth; d++) {
        const dayStr = d < 10 ? `0${d}` : d;
        const monthStr = (month + 1) < 10 ? `0${month + 1}` : month + 1;
        const dateKey = `${year}-${monthStr}-${dayStr}`;
        
        const record = attendance[dateKey]?.[emp.id];
        const status = record?.status;
        const checkIn = record?.checkInTime || record?.time;
        const checkOut = record?.checkOutTime;
        
        let cellClass = '';
        let cellContent = '';

        if (status === 'Present' || status === 'Late') {
            presentDays++;
            
            if (emp.salaryType === 'Hourly' && checkIn && checkOut) {
                const start = parseTimeToMinutes(checkIn);
                const end = parseTimeToMinutes(checkOut);
                if (end > start) {
                    totalHours += (end - start) / 60;
                }
            }

            cellClass = status === 'Present' ? 'present' : 'late';
            cellContent = `${status === 'Present' ? 'P' : 'L'}${checkIn ? `<br/><span style="font-size:9px">${checkIn}</span>` : ''}${checkOut ? `<br/><span style="font-size:9px">${checkOut}</span>` : ''}`;
        }
        else if (status === 'Absent') { 
          cellClass = 'absent'; 
          cellContent = 'A'; 
        }

        rowCells += `<td class="${cellClass}">${cellContent}</td>`;
      }

      // Calculate Salary
      let calculatedSalary = 0;
      if (emp.salaryType === 'Hourly') {
          calculatedSalary = totalHours * (emp.salaryRate || 0);
      } else if (emp.salaryType === 'Daily') {
          calculatedSalary = presentDays * (emp.salaryRate || 0);
      } else {
          // Monthly: Pro-rated by days present vs days in month
          // usage: (MonthlyRate / DaysInMonth) * PresentDays
          calculatedSalary = ((emp.salaryRate || 0) / daysInMonth) * presentDays;
      }

      htmlContent += `<tr>
        <td style="text-align: left; padding-left: 10px;">
            <b>${emp.name}</b><br/>
            <span style="font-size: 10px; color: #555">
                ${emp.salaryType} @ ${emp.salaryRate || 0}
            </span>
        </td>
        <td style="font-weight: bold;">${calculatedSalary.toFixed(2)}</td>
        ${rowCells}
      </tr>`;
    });

    htmlContent += `</table></body></html>`;

    const fileName = `Attendance_${monthName}_${year}.xls`;
    
    // @ts-ignore: Expo FileSystem types might be missing in this environment
    const fileUri = (FileSystem.documentDirectory || FileSystem.cacheDirectory) + fileName;

    // @ts-ignore: Expo FileSystem types might be missing in this environment
    await FileSystem.writeAsStringAsync(fileUri, htmlContent, { encoding: 'utf8' });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri);
    } else {
      alert('Sharing is not available on this device');
    }
  } catch (error) {
    console.error("Export Error:", error);
    alert(`Failed to export: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};