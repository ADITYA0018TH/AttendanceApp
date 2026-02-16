import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Button, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface CameraModalProps {
  isVisible: boolean;
  onClose: () => void;
  onPictureTaken: (uri: string) => void;
}

export default function CameraModal({ isVisible, onClose, onPictureTaken }: CameraModalProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const [processing, setProcessing] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  if (!permission) return <View />;

  if (!permission.granted) {
    return (
      <Modal visible={isVisible} animationType="slide">
        <View style={styles.permissionContainer}>
          <Text style={{ marginBottom: 20 }}>Camera access is needed for verification.</Text>
          <Button onPress={requestPermission} title="Grant Permission" />
          <Button onPress={onClose} title="Cancel" color="red" />
        </View>
      </Modal>
    );
  }

  const takePicture = async () => {
    if (cameraRef.current && !processing) {
      setProcessing(true);
      try {
        const photo = await cameraRef.current.takePictureAsync({ quality: 0.5 });
        if (photo?.uri) {
          onPictureTaken(photo.uri);
        } else {
          throw new Error("Failed to capture photo URI");
        }
      } catch (error) {
        console.log(error);
        Alert.alert("Error", "Could not process photo.");
      } finally {
        setProcessing(false);
      }
    }
  };

  return (
    <Modal visible={isVisible} animationType="slide">
      <View style={styles.container}>
        <CameraView style={styles.camera} ref={cameraRef} facing="back">
          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.text}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.captureBtn, processing && styles.disabledBtn]}
              onPress={takePicture}
              disabled={processing}
            >
              {processing ? (
                <ActivityIndicator color="black" />
              ) : (
                <View style={styles.innerCircle} />
              )}
            </TouchableOpacity>

            <View style={{ width: 60 }} />
          </View>
        </CameraView>

        {/* Helper Text Overlay */}
        <View style={styles.overlay}>
          <Text style={styles.overlayText}>Ensure face is clearly visible</Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'black' },
  permissionContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  camera: { flex: 1 },
  buttonContainer: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', margin: 40, zIndex: 2 },
  captureBtn: { width: 70, height: 70, borderRadius: 35, backgroundColor: 'white', justifyContent: 'center', alignItems: 'center' },
  disabledBtn: { backgroundColor: '#ccc' },
  innerCircle: { width: 60, height: 60, borderRadius: 30, borderWidth: 2, borderColor: 'black' },
  cancelBtn: { padding: 10, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 5, marginBottom: 15 },
  text: { color: 'white', fontWeight: 'bold' },
  overlay: { position: 'absolute', top: 50, width: '100%', alignItems: 'center', zIndex: 1 },
  overlayText: { color: 'white', backgroundColor: 'rgba(0,0,0,0.5)', padding: 8, borderRadius: 5 }
});