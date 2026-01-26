import React from 'react';
import { View, Button, Text, StyleSheet, ScrollView, Platform } from 'react-native';
import { Audio } from 'expo-av';

export function NativeAudioTest() {
  const [log, setLog] = React.useState<string[]>([]);

  const addLog = (msg: string) => {
    console.log(`[AudioDiagnostics] ${msg}`);
    const timestamp = new Date().toISOString().slice(11, 19);
    setLog(prev => [...prev.slice(-20), `${timestamp} ${msg}`]);
  };

  const runDiagnostics = async () => {
    setLog([]);
    addLog('=== Starting Audio Diagnostics ===');
    
    // 1. Check platform
    addLog(`Platform: ${Platform.OS} ${Platform.Version}`);
    
    // 2. Check Audio API availability
    addLog(`Audio.Sound exists: ${!!Audio.Sound}`);
    addLog(`Audio.setAudioModeAsync exists: ${typeof Audio.setAudioModeAsync === 'function'}`);
    addLog(`Audio.getAudioModeAsync exists: ${typeof Audio.getAudioModeAsync === 'function'}`);
    
    // 3. Try to set audio mode with different configs
    addLog('--- Testing Audio Mode Configurations ---');
    const configs = [
      { name: 'minimal', config: { playsInSilentModeIOS: true } },
      { name: 'with-duck', config: { playsInSilentModeIOS: true, shouldDuckAndroid: true } },
      { name: 'full', config: { 
        playsInSilentModeIOS: true, 
        shouldDuckAndroid: true,
        staysActiveInBackground: false,
      }},
    ];

    for (const { name, config } of configs) {
      try {
        await Audio.setAudioModeAsync(config);
        addLog(`✅ Audio mode "${name}" OK`);
      } catch (e: any) {
        addLog(`❌ Audio mode "${name}" FAILED: ${e.message}`);
      }
    }

    // 4. Test network audio with known working URL
    addLog('--- Testing Network Audio ---');
    const testUrl = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';
    try {
      addLog(`Testing URL: ${testUrl.substring(0, 50)}...`);
      
      // First verify URL is reachable
      const fetchStart = Date.now();
      const fetchRes = await fetch(testUrl, { method: 'HEAD' });
      const fetchMs = Date.now() - fetchStart;
      addLog(`  URL reachable: ${fetchRes.status} (${fetchMs}ms)`);
      addLog(`  Content-Type: ${fetchRes.headers.get('content-type')}`);
      addLog(`  Content-Length: ${fetchRes.headers.get('content-length')} bytes`);
      
      if (!fetchRes.ok) {
        throw new Error(`HTTP ${fetchRes.status}`);
      }

      // Create sound
      addLog(`  Creating sound...`);
      const createStart = Date.now();
      const { sound } = await Audio.Sound.createAsync(
        { uri: testUrl },
        { shouldPlay: false }
      );
      const createMs = Date.now() - createStart;
      addLog(`  Sound created (${createMs}ms)`);
      
      // Check status
      const status = await sound.getStatusAsync();
      if (!status.isLoaded) {
        throw new Error('Sound failed to load');
      }
      addLog(`✅ Network audio loaded`);
      addLog(`  Duration: ${status.durationMillis}ms`);
      addLog(`  Can play: ${status.canPlay}`);
      
      // Try to play
      addLog(`  Attempting to play...`);
      await sound.playAsync();
      addLog(`✅ Network audio playing!`);
      
      // Stop after 3 seconds
      setTimeout(async () => {
        try {
          await sound.stopAsync();
          await sound.unloadAsync();
          addLog(`✅ Stopped and unloaded`);
        } catch (e: any) {
          addLog(`❌ Stop/unload error: ${e.message}`);
        }
      }, 3000);
      
    } catch (e: any) {
      const errorMsg = e?.message || String(e);
      const avErrorMatch = errorMsg.match(/-(\d+)/g);
      const avErrorCodes = avErrorMatch ? avErrorMatch.join(', ') : 'none';
      
      addLog(`❌ Network audio FAILED`);
      addLog(`  Error: ${errorMsg}`);
      addLog(`  AVFoundation codes: ${avErrorCodes}`);
      addLog(`  Error name: ${e?.name || 'unknown'}`);
      
      if (errorMsg.includes('-11800') || errorMsg.includes('-12746')) {
        addLog(`  ⚠️  AVFoundation error detected - likely simulator issue`);
      }
    }

    // 5. Test Deezer preview URL (same format as your app uses)
    addLog('--- Testing Deezer Preview URL ---');
    const deezerUrl = 'https://cdns-preview-d.dzcdn.net/stream/c-deda7fa9316d9e9e880d2c6207e92260-8.mp3';
    try {
      addLog(`Testing Deezer URL...`);
      
      const fetchRes = await fetch(deezerUrl, { method: 'HEAD' });
      addLog(`  Deezer URL reachable: ${fetchRes.status}`);
      addLog(`  Content-Type: ${fetchRes.headers.get('content-type')}`);
      
      if (fetchRes.ok) {
        const { sound } = await Audio.Sound.createAsync(
          { uri: deezerUrl },
          { shouldPlay: false }
        );
        
        const status = await sound.getStatusAsync();
        if (status.isLoaded) {
          addLog(`✅ Deezer preview loaded`);
          await sound.unloadAsync();
        } else {
          addLog(`❌ Deezer preview failed to load`);
        }
      }
    } catch (e: any) {
      addLog(`❌ Deezer test failed: ${e?.message}`);
    }

    addLog('=== Diagnostics Complete ===');
  };

  const clearLog = () => {
    setLog([]);
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>🔬 Audio Diagnostics</Text>
      
      <View style={styles.buttonRow}>
        <Button title="Run Diagnostics" onPress={runDiagnostics} />
        <View style={styles.buttonSpacer} />
        <Button title="Clear Log" onPress={clearLog} color="#888" />
      </View>
      
      <View style={styles.logContainer}>
        {log.length === 0 ? (
          <Text style={styles.logPlaceholder}>Press "Run Diagnostics" to start...</Text>
        ) : (
          log.map((line, i) => (
            <Text 
              key={i} 
              style={[
                styles.logLine,
                line.includes('❌') && styles.logError,
                line.includes('✅') && styles.logSuccess,
                line.includes('⚠️') && styles.logWarning,
              ]}
            >
              {line}
            </Text>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#111',
    margin: 10,
    borderRadius: 10,
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  buttonRow: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  buttonSpacer: {
    width: 10,
  },
  logContainer: {
    backgroundColor: '#000',
    padding: 12,
    borderRadius: 5,
    minHeight: 300,
    maxHeight: 500,
  },
  logPlaceholder: {
    color: '#666',
    fontSize: 12,
    fontStyle: 'italic',
  },
  logLine: {
    color: '#888',
    fontSize: 11,
    fontFamily: 'monospace',
    marginBottom: 4,
    lineHeight: 16,
  },
  logError: {
    color: '#f87171',
  },
  logSuccess: {
    color: '#4ade80',
  },
  logWarning: {
    color: '#fbbf24',
  },
});

