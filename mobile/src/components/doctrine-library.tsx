
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  BookOpen,
  FileText,
  RefreshCw,
  Search,
} from 'lucide-react-native';

import {
  getPublishedDoctrines,
  type MobileDoctrine,
} from '../lib/publications-api';

const C = {
  navy: '#102B48',
  gold: '#B69762',
  background: '#F7F8FA',
  white: '#FFFFFF',
  muted: '#758497',
  border: '#E4E9EF',
};

const PREVIEW_DOCTRINES = false;// TEMPORAIRE : aperçu local

const DEMO_DOCTRINES: MobileDoctrine[] = Array.from(
  { length: 15 },
  (_, index) => {
    const number = index + 1;

    return {
      number,
      title: `Doctrine ${String(number).padStart(2, '0')}`,
      courte: {
        id: `demo-courte-${number}`,
        title: 'Version courte (démonstration)',
      },
      integrale: {
        id: `demo-integrale-${number}`,
        title: 'Version intégrale (démonstration)',
      },
    };
  },
);


export default function DoctrineLibrary() {
  const { width } = useWindowDimensions();
  const tablet = width >= 768;

  const [items, setItems] = useState<MobileDoctrine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;



if (PREVIEW_DOCTRINES) {
    setItems(DEMO_DOCTRINES);
    setLoading(false);
    setError('');
  
    return () => {
      active = false;
    };
  }
  
    setLoading(true);
    setError('');

    getPublishedDoctrines()
      .then((result) => {
        if (!active) return;

        if (!result.success || !Array.isArray(result.items)) {
          throw new Error('Réponse API invalide.');
        }

        setItems(result.items);
      })
      .catch((err: unknown) => {
        if (!active) return;

        setItems([]);
        setError(
          err instanceof Error
            ? err.message
            : 'Impossible de charger les doctrines.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('fr');

    return items.filter(
      (item) =>
        !term ||
        item.title.toLocaleLowerCase('fr').includes(term) ||
        String(item.number).includes(term),
    );
  }, [items, search]);


if (PREVIEW_DOCTRINES) {
    Alert.alert(
      'Mode aperçu',
      'Cette fiche est une démonstration. Aucun PDF réel n’est ouvert.',
    );
    return;
  }
  
  const openDoctrine = async (id: string) => {
    const baseUrl = process.env.EXPO_PUBLIC_API_URL
      ?.trim()
      .replace(/\/+$/, '');

    if (!baseUrl || !/^https?:\/\//i.test(baseUrl)) {
      Alert.alert(
        'Configuration manquante',
        "L'adresse du serveur n'est pas configurée.",
      );
      return;
    }

    const url =
      `${baseUrl}/publications/${encodeURIComponent(id)}/file`;

    try {
      router.push({ pathname: '/lecteur-pdf', params: { id, title: 'Lecture de la doctrine' } });
    } catch {
      Alert.alert(
        'Doctrine indisponible',
        "Impossible d'ouvrir le PDF. Vérifiez votre connexion.",
      );
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={[
          s.page,
          { paddingHorizontal: tablet ? 32 : 20 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.container}>
          <Pressable
            style={s.back}
            accessibilityRole="button"
            onPress={() =>
              router.canGoBack()
                ? router.back()
                : router.replace('/explorer')
            }
          >
            <ArrowLeft size={19} color={C.navy} />
            <Text style={s.backText}>Retour</Text>
          </Pressable>

          <View style={s.heading}>
            <View style={s.iconBox}>
              <BookOpen size={23} color={C.navy} />
            </View>

            <View style={s.headingCopy}>
              <Text style={s.overline}>
                BIBLIOTHÈQUE CCPD BLOC EST
              </Text>
              <Text style={s.title}>Doctrines</Text>
            </View>
          </View>

          <Text style={s.subtitle}>
            Consultez les doctrines publiées du CCPD,
            disponibles en version courte et intégrale.
          </Text>

          <View style={s.searchBox}>
            <Search size={18} color={C.muted} />

            <TextInput
              style={s.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Rechercher une doctrine"
              placeholderTextColor="#99A5B1"
              accessibilityLabel="Rechercher une doctrine"
            />
          </View>

          <View style={s.listHeading}>
            <Text style={s.listTitle}>Doctrines publiées</Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Actualiser"
              onPress={() => setReloadKey((v) => v + 1)}
              style={s.refreshButton}
            >
              <RefreshCw size={18} color={C.navy} />
            </Pressable>
          </View>

          {loading ? (
            <View style={s.state}>
              <ActivityIndicator color={C.navy} />
              <Text style={s.stateText}>
                Chargement des doctrines...
              </Text>
            </View>
          ) : error ? (
            <View style={s.state}>
              <Text style={s.stateTitle}>
                Connexion indisponible
              </Text>
              <Text style={s.stateText}>{error}</Text>

              <Pressable
                style={s.button}
                onPress={() => setReloadKey((v) => v + 1)}
              >
                <Text style={s.buttonText}>Réessayer</Text>
              </Pressable>
            </View>
          ) : filtered.length === 0 ? (
            <View style={s.state}>
              <BookOpen size={30} color={C.muted} />
              <Text style={s.stateTitle}>
                {search.trim()
                  ? 'Aucune doctrine trouvée'
                  : 'Aucune doctrine publiée'}
              </Text>
              <Text style={s.stateText}>
                {search.trim()
                  ? 'Modifiez votre recherche.'
                  : 'Les doctrines apparaîtront ici après leur publication officielle.'}
              </Text>
            </View>
          ) : (
            <View style={s.list}>
              {filtered.map((item) => (
                <View key={item.number} style={s.card}>
                  <View style={s.cardHeading}>
                    <BookOpen size={21} color={C.navy} />
                    <Text style={s.cardTitle}>
                      {item.title}
                    </Text>
                  </View>

                  <Text style={s.cardSubtitle}>
                    Doctrine n° {String(item.number).padStart(2, '0')}
                  </Text>

                  <View style={s.versions}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Version courte de ${item.title}`}
                      disabled={!item.courte}
                      onPress={() =>
                        item.courte &&
                        openDoctrine(item.courte.id)
                      }
                      style={[
                        s.versionButton,
                        !item.courte && s.disabled,
                      ]}
                    >
                      <FileText size={17} color={C.white} />
                      <Text style={s.versionText}>
                        Version courte
                      </Text>
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Version intégrale de ${item.title}`}
                      disabled={!item.integrale}
                      onPress={() =>
                        item.integrale &&
                        openDoctrine(item.integrale.id)
                      }
                      style={[
                        s.versionButton,
                        !item.integrale && s.disabled,
                      ]}
                    >
                      <BookOpen size={17} color={C.white} />
                      <Text style={s.versionText}>
                        Version intégrale
                      </Text>
                    </Pressable>
                  </View>

                  {(!item.courte || !item.integrale) && (
                    <Text style={s.unavailable}>
                      Les versions non publiées sont
                      temporairement indisponibles.
                    </Text>
                  )}
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: C.background,
  },
  page: {
    paddingTop: 14,
    paddingBottom: 45,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 760,
  },
  back: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 16,
  },
  backText: {
    color: C.navy,
    fontSize: 14,
    fontWeight: '600',
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 12,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#EAF0F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headingCopy: { flex: 1 },
  overline: {
    color: C.gold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 5,
  },
  title: {
    color: C.navy,
    fontSize: 28,
    fontWeight: '800',
  },
  subtitle: {
    color: C.muted,
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 22,
  },
  searchBox: {
    minHeight: 50,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    marginBottom: 27,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: C.navy,
    paddingVertical: 12,
  },
  listHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
  },
  listTitle: {
    fontSize: 17,
    color: C.navy,
    fontWeight: '800',
  },
  refreshButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  state: {
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 13,
    minHeight: 200,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  stateTitle: {
    color: C.navy,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  stateText: {
    color: C.muted,
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
  },
  button: {
    backgroundColor: C.navy,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 9,
    minHeight: 44,
    justifyContent: 'center',
  },
  buttonText: {
    color: C.white,
    fontSize: 13,
    fontWeight: '700',
  },
  list: {
    gap: 14,
  },
  card: {
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 13,
    padding: 20,
  },
  cardHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cardTitle: {
    flex: 1,
    color: C.navy,
    fontSize: 17,
    fontWeight: '800',
  },
  cardSubtitle: {
    color: C.muted,
    fontSize: 12,
    marginTop: 10,
    marginBottom: 18,
  },
  versions: {
    gap: 10,
  },
  versionButton: {
    backgroundColor: C.navy,
    borderRadius: 9,
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 12,
  },
  versionText: {
    color: C.white,
    fontSize: 13,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.35,
  },
  unavailable: {
    color: C.muted,
    fontSize: 12,
    marginTop: 12,
    lineHeight: 19,
  },
});
