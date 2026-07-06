import React, {useState} from 'react';
import {StatusBar, StyleSheet, View} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {BleProvider} from './src/ble/BleProvider';
import {DeviceScreen} from './src/screens/DeviceScreen';
import {ScannerScreen} from './src/screens/ScannerScreen';
import {ServiceDetailScreen} from './src/screens/ServiceDetailScreen';
import {colors} from './src/theme';

type RouteName = 'scanner' | 'device' | 'service';

function App() {
  const [route, setRoute] = useState<RouteName>('scanner');

  return (
    <SafeAreaProvider>
      <BleProvider>
        <StatusBar barStyle="light-content" backgroundColor={colors.background} />
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.container}>
            {route === 'scanner' ? <ScannerScreen onOpenDevice={() => setRoute('device')} /> : null}
            {route === 'device' ? (
              <DeviceScreen onBack={() => setRoute('scanner')} onOpenService={() => setRoute('service')} />
            ) : null}
            {route === 'service' ? <ServiceDetailScreen onBack={() => setRoute('device')} /> : null}
          </View>
        </SafeAreaView>
      </BleProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    flex: 1,
  },
  safeArea: {
    backgroundColor: colors.background,
    flex: 1,
  },
});

export default App;
