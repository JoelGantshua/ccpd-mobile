
import React, {useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, RefreshCw } from 'lucide-react-native';
import WebView from 'react-native-webview/lib/WebView.android';
import type {
  WebViewMessageEvent,
  WebViewErrorEvent,
} from 'react-native-webview/lib/WebViewTypes';
import { ANDROID_PDF_HTML } from '../lib/pdf-reader/generated-html';



const NAVY = '#102B48';

export default function LecteurPdfScreen() {
  const params = useLocalSearchParams<{
    id?: string;
    title?: string;
  }>();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const androidWebView = useRef<{
    injectJavaScript: (script: string) => void;
  } | null>(null);
const [androidReady, setAndroidReady] = useState(false);

const handleAndroidMessage = (event: WebViewMessageEvent) => {
  try {
    const message = JSON.parse(event.nativeEvent.data);

    if (message.type === 'ENGINE_READY') {
      setAndroidReady(true);
    }

    if (message.type === 'READY') {
      setLoading(false);
    }

    if (message.type === 'ERROR') {
      console.error('Erreur PDF.js :', message.message);
      setError(true);
      setLoading(false);
    }
  } catch {
    setError(true);
    setLoading(false);
  }
};

const loadAndroidPdf = async () => {
    if (!pdfUrl || !androidReady) return;
  
    try {
      setLoading(true);
  
      const response = await fetch(pdfUrl);
  
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
  
      const blob = await response.blob();
  
      if (blob.size > 10 * 1024 * 1024) {
        throw new Error('PDF trop volumineux.');
      }
  
      const reader = new FileReader();
  
      reader.onload = () => {
        const result = reader.result;
  
        if (typeof result !== 'string') {
          setError(true);
          setLoading(false);
          return;
        }
  
        const base64 = result.split(',')[1];
  
        androidWebView.current?.injectJavaScript(
          `window.CCPD_renderPdf(${JSON.stringify(base64)}); true;`,
        );
      };
  
      reader.onerror = () => {
        setError(true);
        setLoading(false);
      };
  
      reader.readAsDataURL(blob);
    } catch (error) {
      console.error('Chargement Android PDF :', error);
      setError(true);
      setLoading(false);
    }
  };

  const id = typeof params.id === 'string' ? params.id : '';
  const title =
    typeof params.title === 'string'
      ? params.title
      : 'Lecture du document';

  const baseUrl = process.env.EXPO_PUBLIC_API_URL
    ?.trim()
    .replace(/\/+$/, '');

  const validId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

  const validBaseUrl =
    !!baseUrl && /^https?:\/\//i.test(baseUrl);

  const pdfUrl =
    validId && validBaseUrl
      ? `${baseUrl}/publications/${encodeURIComponent(id)}/file`
      : null;

      const reload = () => {
        setError(false);
        setLoading(true);
        setAndroidReady(false);
        setReloadKey((value) => value + 1);
      };

  useEffect(() => {
    if (Platform.OS !== 'android' || !androidReady || !pdfUrl) {
      return;
    }
  
    void loadAndroidPdf();
  }, [androidReady, pdfUrl, reloadKey]);
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            router.canGoBack()
              ? router.back()
              : router.replace('/explorer')
          }
          style={styles.back}
        >
          <ArrowLeft size={21} color={NAVY} />
          <Text style={styles.backText}>Retour</Text>
        </Pressable>

        <Text
          style={styles.title}
          numberOfLines={1}
        >
          {title}
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Actualiser le document"
          onPress={reload}
          style={styles.refresh}
        >
          <RefreshCw size={19} color={NAVY} />
        </Pressable>
      </View>

      {!pdfUrl ? (
        <View style={styles.message}>
          <Text style={styles.messageTitle}>
            Document indisponible
          </Text>
          <Text style={styles.messageText}>
            L'adresse du document est invalide.
          </Text>
        </View>
      ) : error ? (
        <View style={styles.message}>
          <Text style={styles.messageTitle}>
            Impossible de charger le PDF
          </Text>
          <Text style={styles.messageText}>
            Vérifiez la connexion au serveur CCPD.
          </Text>
          <Pressable onPress={reload} style={styles.retry}>
            <Text style={styles.retryText}>Réessayer</Text>
          </Pressable>
        </View>
      
) : (
    <View style={styles.reader}>
      {Platform.OS === 'android' ? (
        <WebView
          key={reloadKey}
          ref={androidWebView}
          source={{ html: ANDROID_PDF_HTML }}
          originWhitelist={['*']}
          javaScriptEnabled={true}
          domStorageEnabled={false}
          onMessage={handleAndroidMessage}
          onError={(event: WebViewErrorEvent) => {
            console.error(
              'Erreur WebView Android :',
              event.nativeEvent,
            );
            setError(true);
            setLoading(false);
          }}
          style={styles.webview}
        />
      ) : (
        <WebView
          key={reloadKey}
          source={{ uri: pdfUrl }}
          originWhitelist={['http://*', 'https://*']}
          javaScriptEnabled={false}
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
          onError={() => {
            setError(true);
            setLoading(false);
          }}
          onHttpError={() => {
            setError(true);
            setLoading(false);
          }}
          style={styles.webview}
        />
      )}
  
      {loading && (
  
            <View style={styles.loading}>
              <ActivityIndicator size="large" color={NAVY} />
              <Text style={styles.messageText}>
                Chargement du PDF...
              </Text>
            </View>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F7F8FA',
  },
  header: {
    minHeight: 62,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E4E9EF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 10,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 44,
  },
  backText: {
    color: NAVY,
    fontSize: 13,
    fontWeight: '700',
  },
  title: {
    flex: 1,
    color: NAVY,
    fontSize: 14,
    fontWeight: '700',
  },
  refresh: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reader: {
    flex: 1,
  },
  webview: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  loading: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    backgroundColor: '#F7F8FA',
  },
  
  message: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
  messageTitle: {
    color: NAVY,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  messageText: {
    color: '#758497',
    fontSize: 14,
    textAlign: 'center',
  },
  retry: {
    backgroundColor: NAVY,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 9,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
