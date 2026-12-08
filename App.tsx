// Must come first: the AWS SDK needs crypto.getRandomValues
import 'react-native-get-random-values';
import React, { useEffect, useRef, useState } from 'react';
import { Text, View, Alert, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Ionicons } from '@expo/vector-icons';
import { RekognitionClient, DetectTextCommand } from '@aws-sdk/client-rekognition';
import config from './config';

const rekognition = new RekognitionClient({
  region: config.region,
  credentials: {
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey
  }
});

async function detectLines(uri: string): Promise<string[]> {
  const image = await ImageManipulator.manipulate(uri).resize({ width: 1200 }).renderAsync();
  const { base64 } = await image.saveAsync({ base64: true, compress: 0.8, format: SaveFormat.JPEG });
  const bytes = Uint8Array.from(atob(base64!), c => c.charCodeAt(0));
  const data = await rekognition.send(new DetectTextCommand({ Image: { Bytes: bytes } }));
  // Rekognition returns each line and also each word in it, so keep lines only
  return (data.TextDetections ?? [])
    .filter(e => e.Type === 'LINE')
    .map(e => e.DetectedText ?? '');
}

function TextScanner() {
  const [permission, requestPermission] = useCameraPermissions();
  const [loading, setLoading] = useState(false);
  const [lines, setLines] = useState<string[]>([]);
  const camera = useRef<CameraView>(null);
  const capturing = useRef(false);

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) {
      requestPermission();
    }
  }, [permission, requestPermission]);

  const takePicture = async () => {
    // Ignore extra taps while a capture is already in progress
    if (!camera.current || capturing.current) {
      return;
    }
    capturing.current = true;
    try {
      const photo = await camera.current.takePictureAsync();
      // Set this only after the capture, as it unmounts the camera
      setLoading(true);
      const result = await detectLines(photo.uri);
      setLines(result);
      if (result.length === 0) {
        Alert.alert('No text found', 'Try moving closer or improving the lighting.');
      }
    } catch (err) {
      console.warn(err);
      Alert.alert('Text recognition failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      capturing.current = false;
      setLoading(false);
    }
  };

  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return <View style={styles.centered}><Text>No access to camera</Text></View>;
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#999" />
        <Text style={styles.loadingText}>Getting Text Results...</Text>
      </View>
    );
  }

  if (lines.length > 0) {
    return (
      <ScrollView contentContainerStyle={styles.results} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Predicted Results</Text>
        <Text style={styles.clear} onPress={() => setLines([])}>Clear Results</Text>
        {lines.map((line, i) => (
          <Text key={i} style={styles.line}>{`${i + 1} . ${line}`}</Text>
        ))}
      </ScrollView>
    );
  }

  return (
    <View style={styles.cameraScreen}>
      <CameraView ref={camera} style={styles.camera} facing="back" />
      <TouchableOpacity onPress={takePicture} accessibilityRole="button" accessibilityLabel="Take picture">
        <Ionicons name="radio-button-on" size={70} color="black" />
      </TouchableOpacity>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <TextScanner />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 15 },
  loadingText: { marginTop: 15, fontSize: 18 },
  results: { padding: 15 },
  title: { fontWeight: 'bold', textAlign: 'center', marginBottom: 15, fontSize: 22 },
  clear: { textAlign: 'center', fontSize: 18, color: 'blue', marginBottom: 15, padding: 10 },
  line: { marginTop: 5, padding: 5, fontSize: 16 },
  cameraScreen: { flex: 1, justifyContent: 'space-around', alignItems: 'center' },
  camera: { height: 320, width: 220 }
});
