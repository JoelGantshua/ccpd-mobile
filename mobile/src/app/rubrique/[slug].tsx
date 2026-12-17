import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import type { ErrorBoundaryProps } from 'expo-router';
import PublicationLibrary from '../../components/publication-library';

import DoctrineLibrary from '../../components/doctrine-library';
import EditorialLibrary from '../../components/editorial-library';


const sections = {
  comite: {
    title: 'Le Comité',
    description: 'Présentation, organisation et activités du CCPD Bloc Est RDC.',
  },
  politique: {
    title: 'Politique',
    description: 'Travaux, réflexions et publications consacrés aux questions politiques.',
  },
  economie: {
    title: 'Économie',
    description: 'Initiatives et publications consacrées au développement économique.',
  },
  documents: {
    title: 'Documents',
    description: 'Bibliothèque des documents officiels du CCPD.',
  },
  doctrines: {
    title: 'Doctrines',
    description: 'Textes de référence et orientations du CCPD.',
  },
} as const;

type SectionKey = keyof typeof sections;

function isSectionKey(value: string): value is SectionKey {
  return Object.prototype.hasOwnProperty.call(sections, value);
}


export function ErrorBoundary({
  error,
  retry,
}: ErrorBoundaryProps) {
  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: '#F5F7FA',
        padding: 24,
        justifyContent: 'center',
      }}
    >
      <Text
        style={{
          color: '#0A2545',
          fontSize: 22,
          fontWeight: '700',
          marginBottom: 15,
        }}
      >
        Erreur de chargement
      </Text>

      <Text
        selectable
        style={{
          color: '#B42318',
          fontSize: 14,
          marginBottom: 20,
        }}
      >
        {error.message}
      </Text>

      <Pressable onPress={retry}>
        <Text style={{ color: '#0A2545', fontWeight: '700' }}>
          Réessayer
        </Text>
      </Pressable>
    </SafeAreaView>
  );
}
export default function RubriqueScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  
if (slug === 'documents') {
  return <PublicationLibrary type="DOCUMENT" />;
}

if (slug === 'doctrines') {
  return <DoctrineLibrary />;
}

  if (typeof slug !== 'string' || !isSectionKey(slug)) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.content}>
          <Text style={styles.title}>Rubrique introuvable</Text>
          <Pressable onPress={() => router.replace('/explorer')}>
            <Text style={styles.link}>Retour à Explorer</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (slug === 'comite') {
    return <EditorialLibrary key="committee" mode="COMMITTEE" />;
  }

  if (slug === 'politique') {
    return <EditorialLibrary key="politique" mode="POLITIQUE" />;
  }

  if (slug === 'economie') {
    return <EditorialLibrary key="economie" mode="ECONOMIE" />;
  }

  const section = sections[slug];

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={[
          styles.page,
          { paddingHorizontal: isTablet ? 36 : 20 },
        ]}
      >
        <View style={styles.container}>
          <Pressable
            style={styles.back}
            onPress={() => router.back()}
          >
            <ArrowLeft size={19} color="#0A2545" />
            <Text style={styles.link}>Retour</Text>
          </Pressable>

          <View style={styles.hero}>
            <Text style={styles.overline}>CCPD BLOC EST RDC</Text>
            <Text
              style={[
                styles.heroTitle,
                isTablet && { fontSize: 42 },
              ]}
            >
              {section.title}
            </Text>
          </View>

          <View style={styles.content}>
            <Text style={styles.title}>{section.title}</Text>
            <Text style={styles.description}>
              {section.description}
            </Text>

            <View style={styles.notice}>
              <Text style={styles.noticeText}>
                Les contenus officiels seront intégrés
                progressivement depuis la plateforme CCPD.
              </Text>
            </View>
          </View>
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
    paddingTop: 20,
    paddingBottom: 45,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 1100,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 9,
    minHeight: 44,
    marginBottom: 15,
  },
  link: {
    color: '#0A2545',
    fontSize: 14,
    fontWeight: '700',
  },
  hero: {
    backgroundColor: '#0A2545',
    borderRadius: 16,
    padding: 30,
    marginBottom: 22,
  },
  overline: {
    color: '#D7BC8C',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 16,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 31,
    fontWeight: '800',
  },
  content: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3E9EF',
    borderRadius: 13,
    padding: 25,
  },
  title: {
    color: '#0A2545',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 14,
  },
  description: {
    color: '#526477',
    fontSize: 15,
    lineHeight: 25,
  },
  notice: {
    marginTop: 28,
    padding: 18,
    borderRadius: 9,
    backgroundColor: '#EDF2F7',
    borderLeftWidth: 3,
    borderLeftColor: '#B99A65',
  },
  noticeText: {
    color: '#53677A',
    fontSize: 13,
    lineHeight: 21,
  },
});
