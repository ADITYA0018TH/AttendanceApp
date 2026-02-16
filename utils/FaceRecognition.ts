import { FaceRecognitionResult } from '../types';

// ⚠️ PASTE YOUR KEYS INSIDE THE QUOTES BELOW ⚠️
const API_KEY = 'RzL3WJh_rAAHLyZ3SeMzZ43I2KfSn3RW'; 
const API_SECRET = 'PPoYREzkMcygdAvSNiSr72nzgrqxdyQw'; 

const COMPARE_URL = 'https://api-us.faceplusplus.com/facepp/v3/compare';

export const verifyFace = async (referenceUri: string, checkUri: string): Promise<FaceRecognitionResult> => {
  try {
    const formData = new FormData();
    
    // 1. Append the Reference Photo (The Master Face from Enrollment)
    // @ts-ignore: FormData expects Blob but React Native handles object with uri/type/name
    formData.append('image_file1', {
      uri: referenceUri,
      type: 'image/jpeg',
      name: 'reference.jpg',
    });

    // 2. Append the Check Photo (The Selfie from Attendance)
    // @ts-ignore: FormData expects Blob but React Native handles object with uri/type/name
    formData.append('image_file2', {
      uri: checkUri,
      type: 'image/jpeg',
      name: 'check.jpg',
    });

    formData.append('api_key', API_KEY);
    formData.append('api_secret', API_SECRET);

    // 3. Send to Face++ AI
    const response = await fetch(COMPARE_URL, {
      method: 'POST',
      body: formData,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    const data = await response.json();

    // 4. Analyze the Result
    if (data.confidence) {
      // Confidence is a number from 0 to 100.
      // 80+ is usually a solid match.
      console.log(`Face Match Confidence: ${data.confidence}%`);
      
      if (data.confidence > 80) {
        return { isMatch: true, confidence: data.confidence };
      } else {
        return { isMatch: false, confidence: data.confidence };
      }
    } else {
      // If the API returns an error (e.g., no face found in one of the photos)
      console.log("API Error:", data.error_message);
      return { isMatch: false, error: data.error_message || true };
    }

  } catch (error) {
    console.error("Network/Server Error:", error);
    return { isMatch: false, error: "Network Error" };
  }
};
