import { useLanguage } from '../ui/language';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';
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

const NAVY = '#0A2545';
const GREEN = '#D7BC8C';

export default function BienvenueScreen() {
  const { t } = useLanguage();
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={{alignItems:"flex-end"}}><LanguageSwitcher /></View>
        <View style={styles.main}>
          <Image
            source={require('../../assets/images/ccpdlogo.png')}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="Logo officiel Initiative CCPD Bloc Est RDC"
          />

          <Text style={styles.title}>{t("Bienvenue sur CCPD Bloc Est","Karibu CCPD Bloc Est")}</Text>

          <Text style={styles.subtitle}>{t("Un espace de consultation, de participation, de paix et de développement.","Nafasi ya mashauriano, ushiriki, amani na maendeleo.")}</Text>
        </View>

        <View style={styles.footer}>
          <Pressable
            style={styles.button}
            onPress={() => router.push('/connexion')}
            accessibilityRole="button"
          >
            <Text style={styles.buttonText}>{t("Continuer","Endelea")}</Text>
            <ArrowRight size={21} color={NAVY} />
          </Pressable>

          <Text style={styles.footerText}>{t("Initiative CCPD · Bloc Est RDC","Initiative CCPD · Bloc Est RDC")}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#0A2545',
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
    color: '#FFFFFF',
    textAlign: 'center',
    maxWidth: 320,
  },
  footer: {
    gap: 20,
  },
  button: {
    minHeight: 58,
    backgroundColor: "#D7BC8C",
    borderRadius: 15,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  buttonText: {
    color: NAVY,
    fontSize: 17,
    fontWeight: '800',
  },
  footerText: {
    color: '#8793A0',
    fontSize: 12,
    textAlign: 'center',
  },
});
