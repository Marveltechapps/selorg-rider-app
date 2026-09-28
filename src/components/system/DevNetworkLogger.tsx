import React, {useEffect, useState} from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import NetworkLogger, {startNetworkLogging} from 'react-native-network-logger';

export function DevNetworkLogger() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    startNetworkLogging({maxRequests: 100});
  }, []);

  return (
    <>
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setVisible(v => !v)}
        activeOpacity={0.8}>
        <Text style={styles.fabText}>🌐</Text>
      </TouchableOpacity>

      {visible && (
        <View style={StyleSheet.absoluteFill}>
          <NetworkLogger />
          <TouchableOpacity
            style={styles.close}
            onPress={() => setVisible(false)}>
            <Text style={styles.closeText}>✕ Close</Text>
          </TouchableOpacity>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    // Stacked just under the socket-debug FAB, both clear of screen footers.
    bottom: 208,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1a1a2e',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  fabText: {fontSize: 20},
  close: {
    position: 'absolute',
    top: 48,
    right: 12,
    backgroundColor: '#e7000b',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    zIndex: 10000,
  },
  closeText: {color: '#fff', fontWeight: '700', fontSize: 13},
});
