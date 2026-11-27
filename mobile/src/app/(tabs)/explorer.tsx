
import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowUpRight,
  ArrowLeft,
  BookOpen,
  Building2,
  FileText,
  Landmark,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react-native';
import { router } from 'expo-router';
import { LanguageSwitcher } from '../../ui/LanguageSwitcher';
import { useLanguage } from '../../ui/language';

const NAVY = '#0A2545';
const GOLD = '#B99A65';

type Item = {
  key: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
};

const items: Item[] = [
  {
    key: 'comite',
    title: 'Le Comité',
    subtitle: 'Présentation et organisation du CCPD',
    icon: Building2,
  },
  {
    key: 'politique',
    title: 'Politique',
    subtitle: 'Analyses et orientations politiques',
    icon: Landmark,
  },
  {
    key: 'economie',
    title: 'Économie',
    subtitle: 'Développement et initiatives économiques',
    icon: TrendingUp,
  },
  {
    key: 'documents',
    title: 'Documents',
    subtitle: 'Publications et bibliothèque documentaire',
    icon: FileText,
  },
  {
    key: 'doctrines',
    title: 'Doctrines',
    subtitle: 'Textes de référence et orientations',
    icon: BookOpen,
  },
];

export default function ExplorerScreen() {
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const [selected, setSelected] = useState<string | null>(null);

  const current = items.find((item) => item.key === selected);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, backgroundColor: '#FFFFFF'}}>
        <Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')} style={{minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 8}}>
          <ArrowLeft size={24} color={NAVY} />
          <Text style={{color: NAVY, fontWeight: '700'}}>{t('Retour', 'Rudi')}</Text>
        </Pressable>
        <LanguageSwitcher />
      </View>
      <ScrollView
        contentContainerStyle={[
          styles.page,
          { paddingHorizontal: isTablet ? 36 : 20 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          <Text style={styles.eyebrow}>CCPD BLOC EST RDC</Text>
          <Text style={styles.title}>Explorer</Text>
          <Text style={styles.subtitle}>
            Accédez aux principales rubriques de la plateforme.
          </Text>

          <View style={styles.grid}>
            {items.map((item) => {
              const Icon = item.icon;
              const active = selected === item.key;

              return (
                <Pressable
                  key={item.key}
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({
                      pathname: '/rubrique/[slug]',
                      params: { slug: item.key },
                    })
                  }
                  style={[
                    styles.card,
                    { width: isTablet ? '48.7%' : '100%' },
                    active && styles.activeCard,
                  ]}
                >
                  <View style={styles.cardTop}>
                    <View style={styles.iconBox}>
                      <Icon color={NAVY} size={23} strokeWidth={1.7} />
                    </View>
                    <ArrowUpRight
                      color="#8190A0"
                      size={19}
                      strokeWidth={1.7}
                    />
                  </View>

                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text style={styles.cardSubtitle}>
                    {item.subtitle}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {current && (
            <View style={styles.detail}>
              <Text style={styles.detailLabel}>
                RUBRIQUE SÉLECTIONNÉE
              </Text>
              <Text style={styles.detailTitle}>
                {current.title}
              </Text>
              <Text style={styles.detailDescription}>
                {current.subtitle}
              </Text>
              <Text style={styles.detailNote}>
                Les contenus de cette rubrique seront intégrés
                depuis la plateforme CCPD.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  page: {
    paddingTop: 28,
    paddingBottom: 40,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 1100,
  },
  eyebrow: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  title: {
    color: NAVY,
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 10,
  },
  subtitle: {
    color: '#69798B',
    fontSize: 14,
    lineHeight: 23,
    marginBottom: 30,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    borderColor: '#E2E8F0',
    borderWidth: 1,
    padding: 22,
    marginBottom: 16,
    minHeight: 164,
  },
  activeCard: {
    borderColor: GOLD,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  iconBox: {
    height: 46,
    width: 46,
    borderRadius: 10,
    backgroundColor: '#EEF2F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    color: NAVY,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 7,
  },
  cardSubtitle: {
    color: '#6D7D8E',
    fontSize: 13,
    lineHeight: 20,
  },
  detail: {
    backgroundColor: '#FFFFFF',
    borderLeftColor: GOLD,
    borderLeftWidth: 3,
    borderRadius: 10,
    padding: 23,
    marginTop: 10,
  },
  detailLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: GOLD,
    letterSpacing: 1,
    marginBottom: 12,
  },
  detailTitle: {
    color: NAVY,
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 9,
  },
  detailDescription: {
    color: '#45566A',
    fontSize: 14,
    lineHeight: 22,
  },
  detailNote: {
    color: '#8492A4',
    fontSize: 12,
    marginTop: 18,
  },
});
