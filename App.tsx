import React from 'react';
import { Text, View, Alert, TouchableOpacity, StyleSheet, Dimensions, ActivityIndicator, SafeAreaView, ScrollView } from 'react-native';
import Constants from 'expo-constants';
import * as Permissions from 'expo-permissions';
import { Camera } from 'expo-camera';
import * as ImageManipulator from 'expo-image-manipulator';
import { Ionicons } from '@expo/vector-icons';
import { decode as atob, encode as btoa } from 'base-64';
import * as AWS from 'aws-sdk';
import credential from './config';

export default class CameraExample extends React.Component {
  camera: any;
  capturing = false;
  state = {
    hasCameraPermission: null,
    type: Camera.Constants.Type.back,
    loading: false,
    response: []
  };

  async componentDidMount() {
    const { status } = await Permissions.askAsync(Permissions.CAMERA);
    this.setState({ hasCameraPermission: status === 'granted' });
  }

  takePicture = async () => {
    // Ignore extra taps while a capture is already in progress
    if (!this.camera || this.capturing) {
      return;
    }
    this.capturing = true;
    try {
      const photo = await this.camera.takePictureAsync();
      // Set this only after the capture, as it unmounts the camera
      this.setState({ loading: true });
      await this.onProcess(photo.uri);
    } catch (err) {
      console.warn(err);
      Alert.alert('Text recognition failed', (err && err.message) || 'Please try again.');
    } finally {
      this.capturing = false;
      this.setState({ loading: false });
    }
  };

  onProcess = async (photo) => {
    const compressed = await ImageManipulator.manipulateAsync(
      photo,
      [{ resize: { width: 1200 } }],
      { base64: true, compress: 0.8 }
    );
    const params = {
      Image: {
        Bytes: this.getBinary(compressed.base64)
      }
    };
    const rekognition = new AWS.Rekognition(credential);
    const data = await rekognition.detectText(params).promise();
    // Rekognition returns each line and also each word in it, so keep lines only
    const lines = data.TextDetections
      .filter(e => e.Type === 'LINE')
      .map(e => e.DetectedText);
    this.setState({ response: lines });
    if (lines.length === 0) {
      Alert.alert('No text found', 'Try moving closer or improving the lighting.');
    }
  }

  getBinary(base64Image) {
    let binaryImg = atob(base64Image);
    let length = binaryImg.length;
    let ab = new ArrayBuffer(length);
    let ua = new Uint8Array(ab);
    for (let i = 0; i < length; i++) {
      ua[i] = binaryImg.charCodeAt(i);
    }
    return ab;
  }

  render() {
    const { hasCameraPermission } = this.state;
    if (hasCameraPermission === null) {
      return <View />;
    } else if (hasCameraPermission === false) {
      return <Text>No access to camera</Text>;
    } else {
      return (
        <SafeAreaView style={styles.container}>
          <ScrollView showsVerticalScrollIndicator={false}>
            {
              this.state.loading === true &&
              <View style={{ backgroundColor: '#fff', padding: 15, height: Dimensions.get('window').height, justifyContent: 'center', flexDirection: 'column' }}>
                <ActivityIndicator size="large" color="#999" />
                <Text style={{ marginTop: 15, fontSize: 18, textAlign: 'center' }}>Getting Text Results...</Text>
              </View>

            }
            {
              this.state.loading === false && this.state.response.length > 0 &&
              <View style={{ padding: 15 }}>
                <Text style={{ fontWeight: 'bold', textAlign: 'center', marginBottom: 15, fontSize: 22 }}>Predicted Results</Text>
                <Text style={{ textAlign: 'center', fontSize: 18, color: 'blue', marginTop: 0, marginBottom: 15, padding: 10 }} onPress={() => {
                  this.setState({
                    response: []
                  })
                }}>Clear Results</Text>
                {
                  this.state.response.map((data, i) => (
                    < Text key={i} style={{ marginTop: 5, padding: 5, fontSize: 16 }}>
                      {(i + 1) + ' . '} {data}
                    </Text>
                  ))
                }
              </View>

            }
            {
              this.state.loading === false && this.state.response.length === 0 &&
              <View style={{ display: 'flex', height: Dimensions.get('window').height, justifyContent: 'space-around', alignItems: 'center', flexDirection: 'column' }}>
                <Camera
                  autoFocus={true}
                  ref={ref => {
                    this.camera = ref;
                  }}
                  style={{ height: 320, width: 220 }} type={this.state.type}>
                </Camera>
                <View>
                  <TouchableOpacity
                    onPress={this.takePicture}
                    style={{ alignSelf: 'center' }}
                  >
                    <Ionicons name="ios-radio-button-on" size={70} color="black" />
                  </TouchableOpacity>
                </View>
              </View>
            }
          </ScrollView>
        </SafeAreaView>
      );
    }
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: Constants.statusBarHeight,
    backgroundColor: '#fff'
  }
});