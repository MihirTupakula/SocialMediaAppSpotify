import React, { useState } from 'react';
import { View, Button, Text, StyleSheet, ScrollView } from 'react-native';
import { Audio } from 'expo-av';

// Known working public MP3 URLs for testing
const TEST_URLS = {
  // Simple MP3 file (public domain)
  publicMP3: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  // Another test MP3
  sampleMP3: 'https://filesamples.com/samples/audio/mp3/sample3.mp3',
  // A Deezer preview (same format your app uses)
  deezerPreview: 'https://cdns-preview-d.dzcdn.net/stream/c-deda7fa9316d9e9e880d2c6207e92260-8.mp3',
};

export function AudioTest() {
  const [status, setStatus] = useState<string>('Ready');
  const [sound, setSound] = useState<Audio.Sound | null>(null);

  const testBasicAudio = async (urlKey: keyof typeof TEST_URLS) => {
    const url = TEST_URLS[urlKey];
    setStatus(`Testing ${urlKey}...`);

    try {
      // Clean up previous sound
      if (sound) {
        await sound.unloadAsync();
        setSound(null);
      }

      // Step 1: Configure audio mode (minimal config)
      setStatus(`[1/4] Configuring audio mode...`);
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
      });
      setStatus(`[1/4] ✅ Audio mode configured`);

      // Step 2: Create sound (without auto-play)
      setStatus(`[2/4] Creating sound...`);
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: url },
        { shouldPlay: false }
      );
      setSound(newSound);
      setStatus(`[2/4] ✅ Sound created`);

      // Step 3: Get status to verify it loaded
      setStatus(`[3/4] Checking load status...`);
      const statusResult = await newSound.getStatusAsync();
      if (!statusResult.isLoaded) {
        throw new Error('Sound failed to load');
      }
      setStatus(`[3/4] ✅ Loaded (duration: ${statusResult.durationMillis}ms)`);

      // Step 4: Play
      setStatus(`[4/4] Playing...`);
      await newSound.playAsync();
      setStatus(`✅ SUCCESS - Playing ${urlKey}!`);

    } catch (error: any) {
      const errorMsg = error?.message || String(error);
      console.error('Audio test failed:', error);
      setStatus(`❌ FAILED: ${errorMsg}`);
    }
  };

  const stopAudio = async () => {
    if (sound) {
      await sound.stopAsync();
      await sound.unloadAsync();
      setSound(null);
      setStatus('Stopped');
    }
  };

  const testFetch = async (urlKey: keyof typeof TEST_URLS) => {
    const url = TEST_URLS[urlKey];
    setStatus(`Fetching ${urlKey}...`);

    try {
      const response = await fetch(url, { method: 'HEAD' });
      const contentType = response.headers.get('content-type');
      const contentLength = response.headers.get('content-length');
      
      setStatus(
        `Fetch OK:\n` +
        `Status: ${response.status}\n` +
        `Type: ${contentType}\n` +
        `Size: ${contentLength} bytes`
      );
    } catch (error: any) {
      setStatus(`Fetch failed: ${error?.message}`);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>🔊 Audio Debug Test</Text>
      
      <Text style={styles.status}>{status}</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Test Audio Playback:</Text>
        <Button title="Test Public MP3" onPress={() => testBasicAudio('publicMP3')} />
        <View style={styles.spacer} />
        <Button title="Test Sample MP3" onPress={() => testBasicAudio('sampleMP3')} />
        <View style={styles.spacer} />
        <Button title="Test Deezer Preview" onPress={() => testBasicAudio('deezerPreview')} />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Test Network Fetch:</Text>
        <Button title="Fetch Public MP3" onPress={() => testFetch('publicMP3')} />
        <View style={styles.spacer} />
        <Button title="Fetch Deezer Preview" onPress={() => testFetch('deezerPreview')} />
      </View>

      <View style={styles.section}>
        <Button title="Stop Audio" onPress={stopAudio} color="red" />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#1a1a1a',
    borderRadius: 10,
    margin: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
  },
  status: {
    fontSize: 12,
    color: '#4ade80',
    backgroundColor: '#000',
    padding: 10,
    borderRadius: 5,
    fontFamily: 'monospace',
    marginBottom: 15,
    minHeight: 80,
  },
  section: {
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 14,
    color: '#888',
    marginBottom: 8,
  },
  spacer: {
    height: 8,
  },
});

