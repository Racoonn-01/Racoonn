import React, { useEffect, useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  AppState,
  Modal,
} from 'react-native';
import { WifiOff, RefreshCw } from 'lucide-react-native';
import { useQueryClient } from '@tanstack/react-query';
import Colors from '@/constants/Colors';

async function checkInternetConnection(): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch('https://clients3.google.com/generate_204', {
      method: 'HEAD',
      cache: 'no-store',
      signal: controller.signal,
    });
    return res.ok || res.status === 204;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

export default function OfflineNotice() {
  const queryClient = useQueryClient();
  const [isOffline, setIsOffline] = useState(false);
  const [isChecking, setIsChecking] = useState(false);

  const verifyConnection = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setIsChecking(true);
    const online = await checkInternetConnection();
    setIsOffline(!online);
    if (online && isManualRefresh) {
      queryClient.invalidateQueries();
    }
    if (isManualRefresh) setIsChecking(false);
  }, [queryClient]);

  useEffect(() => {
    verifyConnection(false);

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        verifyConnection(false);
      }
    });

    const interval = setInterval(() => {
      verifyConnection(false);
    }, 10000);

    return () => {
      sub.remove();
      clearInterval(interval);
    };
  }, [verifyConnection]);

  if (!isOffline) return null;

  return (
    <Modal visible={isOffline} animationType="fade" transparent={false} statusBarTranslucent>
      <View style={styles.container}>
        <View style={styles.iconCircle}>
          <WifiOff color={Colors.brand.coral} size={44} />
        </View>

        <Text style={styles.title}>No Internet Connection</Text>
        <Text style={styles.subtitle}>
          You are currently offline. Please connect to Wi-Fi or mobile data to continue using Racoonn.
        </Text>

        <TouchableOpacity
          style={styles.refreshBtn}
          onPress={() => verifyConnection(true)}
          disabled={isChecking}
          activeOpacity={0.85}
        >
          {isChecking ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <>
              <RefreshCw color="#FFFFFF" size={18} style={{ marginRight: 8 }} />
              <Text style={styles.refreshBtnText}>Refresh App</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#FFF1F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.brand.navy,
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 15,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.brand.coral,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 14,
    minWidth: 180,
    shadowColor: Colors.brand.coral,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
  refreshBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
