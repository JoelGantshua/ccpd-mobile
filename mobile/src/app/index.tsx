import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight } from 'lucide-react-native';

const NAVY = '#102B48';
const GREEN = '#064B32';

export default function BienvenueScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.main}>
          <Image
            source={require('../../assets/images/ccpdlogo.png')}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="Logo officiel Initiative CCPD Bloc Est RDC"
          />

          <Text style={styles.title}>
            Bienvenue sur CCPD Bloc Est
          </Text>

          <Text style={styles.subtitle}>
            Un espace de consultation, de participation,
            de paix et de développement.
          </Text>
        </View>

        <View style={styles.footer}>
          <Pressable
            style={styles.button}
            onPress={() => router.push('/connexion')}
            accessibilityRole="button"
          >
            <Text style={styles.buttonText}>
              Continuer
            </Text>
            <ArrowRight size={21} color="#FFFFFF" />
          </Pressable>

          <Text style={styles.footerText}>
            Initiative CCPD · Bloc Est RDC
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 26,
    paddingVertical: 28,
  },
  main: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: '100%',
    height: 220,
    marginBottom: 30,
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    color: GREEN,
    textAlign: 'center',
    marginBottom: 15,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 24,
    color: '#637487',
    textAlign: 'center',
    maxWidth: 320,
  },
  footer: {
    gap: 20,
  },
  button: {
    minHeight: 58,
    backgroundColor: NAVY,
    borderRadius: 15,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  footerText: {
    color: '#8793A0',
    fontSize: 12,
    textAlign: 'center',
  },
});
