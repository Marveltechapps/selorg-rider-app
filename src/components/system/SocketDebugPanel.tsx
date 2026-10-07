import React, {useEffect, useRef, useState} from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {riderSocketService} from '../../services/realtime/riderSocketService';
import {environment} from '../../config/environment';

interface LogEntry {
  id: number;
  ts: string;
  tag: string;
  msg: string;
  color: string;
}

const EVENTS = [
  'realtime:ready',
  'order:assigned',
  'order:status',
  'order:ready_for_dispatch',
  'order.handed_over',
  'order.hhd_scanned',
  'order.picked',
  'order.rider_accepted',
  'order.out_for_delivery',
  'reconnect',
];

let _logSeq = 0;

export function SocketDebugPanel() {
  const [visible, setVisible] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [connected, setConnected] = useState(riderSocketService.isConnected());
  const scrollRef = useRef<ScrollView>(null);

  const push = (tag: string, msg: string, color: string) => {
    const ts = new Date().toLocaleTimeString('en-IN', {hour12: false});
    setLogs(prev => [...prev.slice(-49), {id: ++_logSeq, ts, tag, msg, color}]);
    setTimeout(() => scrollRef.current?.scrollToEnd({animated: true}), 50);
  };

  useEffect(() => {
    const unsubs = EVENTS.map(event =>
      riderSocketService.on(event, payload => {
        const isOrder = event.startsWith('order');
        push(
          event,
          JSON.stringify(payload).slice(0, 120),
          isOrder ? '#22c55e' : '#60a5fa',
        );
        setConnected(riderSocketService.isConnected());
      }),
    );

    // Poll connection status every 3s
    const poll = setInterval(
      () => setConnected(riderSocketService.isConnected()),
      3000,
    );

    return () => {
      unsubs.forEach(u => u());
      clearInterval(poll);
    };
  }, []);

  const pingServer = () => {
    let answered = false;
    const unsub = riderSocketService.on('pong', () => {
      answered = true;
      push('pong', '✅ Pong received — connection is alive', '#22c55e');
      unsub();
    });
    if (!riderSocketService.ping()) {
      unsub();
      push('ping', '❌ Socket not connected — ping not sent', '#ef4444');
      return;
    }
    push('ping', 'Sent ping → waiting for pong…', '#f59e0b');
    setTimeout(() => {
      unsub();
      if (!answered) {
        push('ping', '⚠️ No pong within 5 s', '#ef4444');
      }
    }, 5000);
  };

  const clearLogs = () => setLogs([]);

  return (
    <>
      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, {backgroundColor: connected ? '#166534' : '#7f1d1d'}]}
        onPress={() => setVisible(v => !v)}
        activeOpacity={0.85}>
        <Text style={styles.fabText}>{connected ? '🔌' : '🔴'}</Text>
      </TouchableOpacity>

      {visible && (
        <View style={styles.panel}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.dot,
                  {backgroundColor: connected ? '#22c55e' : '#ef4444'},
                ]}
              />
              <Text style={styles.headerTitle}>
                {connected ? 'Connected' : 'Disconnected'}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setVisible(false)}>
              <Text style={styles.closeBtn}>✕</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.url} numberOfLines={1}>
            {environment.apiBaseUrl.replace('/api/v1', '')}
          </Text>

          {/* Log area */}
          <ScrollView
            ref={scrollRef}
            style={styles.logs}
            showsVerticalScrollIndicator={false}>
            {logs.length === 0 && (
              <Text style={styles.empty}>Waiting for events…</Text>
            )}
            {logs.map(entry => (
              <View key={entry.id} style={styles.logRow}>
                <Text style={styles.logTs}>{entry.ts}</Text>
                <Text style={[styles.logTag, {color: entry.color}]}>
                  {entry.tag}
                </Text>
                <Text style={styles.logMsg} numberOfLines={2}>
                  {entry.msg}
                </Text>
              </View>
            ))}
          </ScrollView>

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity style={styles.btn} onPress={pingServer}>
              <Text style={styles.btnText}>Ping</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, styles.btnGrey]}
              onPress={clearLogs}>
              <Text style={styles.btnText}>Clear</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    // Clears a two-button footer (e.g. Travel's "I've Arrived" + "Open in
    // Maps"), which these used to sit on top of and block.
    bottom: 260,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9998,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.4,
    shadowRadius: 4,
  },
  fabText: {fontSize: 20},

  panel: {
    position: 'absolute',
    bottom: 80,
    left: 12,
    right: 12,
    height: 320,
    backgroundColor: '#0f172a',
    borderRadius: 14,
    overflow: 'hidden',
    zIndex: 9997,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.5,
    shadowRadius: 8,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 6,
  },
  headerLeft: {flexDirection: 'row', alignItems: 'center', gap: 8},
  dot: {width: 10, height: 10, borderRadius: 5},
  headerTitle: {color: '#f1f5f9', fontWeight: '700', fontSize: 13},
  closeBtn: {color: '#94a3b8', fontSize: 16, fontWeight: '700', padding: 4},

  url: {
    color: '#475569',
    fontSize: 10,
    paddingHorizontal: 14,
    marginBottom: 6,
    fontFamily: 'monospace',
  },

  logs: {flex: 1, paddingHorizontal: 10},
  empty: {color: '#334155', fontSize: 12, textAlign: 'center', marginTop: 20},

  logRow: {
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    paddingVertical: 5,
    gap: 2,
  },
  logTs: {color: '#475569', fontSize: 9, fontFamily: 'monospace'},
  logTag: {fontSize: 11, fontWeight: '700', fontFamily: 'monospace'},
  logMsg: {color: '#94a3b8', fontSize: 10, fontFamily: 'monospace'},

  actions: {
    flexDirection: 'row',
    gap: 8,
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
  },
  btn: {
    flex: 1,
    backgroundColor: '#1d4ed8',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  btnGrey: {backgroundColor: '#334155'},
  btnText: {color: '#fff', fontWeight: '700', fontSize: 12},
});
