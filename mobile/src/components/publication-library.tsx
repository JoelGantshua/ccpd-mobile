
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  Alert,
Linking,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FileText,
  RefreshCw,
  Search,
} from 'lucide-react-native';

import {
  getPublications,
  type MobilePublication,
  type PublicationType,
  type PublicationsResponse,
} from '../lib/publications-api';


const C = {
  navy: '#102B48',
  gold: '#B69762',
  background: '#F7F8FA',
  white: '#FFFFFF',
  muted: '#758497',
  border: '#E4E9EF',
};

export default function PublicationLibrary({
  type,
}: {
  type: PublicationType;
}) {
  const { width } = useWindowDimensions();
  const tablet = width >= 768;
  const isDocument = type === 'DOCUMENT';
  const Icon = isDocument ? FileText : BookOpen;

  const [items, setItems] = useState<MobilePublication[]>([]);
  const [pagination, setPagination] =
    useState<PublicationsResponse['pagination'] | null>(null);
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError('');

    getPublications(type, page)
      .then((result) => {
        if (!active) return;

        if (!result.success) {
          throw new Error('Réponse API invalide.');
        }

        setItems(result.items);
        setPagination(result.pagination);
      })
      .catch((err: unknown) => {
        if (!active) return;

        setItems([]);
        setPagination(null);
        setError(
          err instanceof Error
            ? err.message
            : 'Impossible de charger les publications.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
  

     return () => {
      active = false;
    };
  }, [type, page, reloadKey]);

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('fr');

    return items.filter(
      (item) =>
        !term ||
        item.title.toLocaleLowerCase('fr').includes(term) ||
        (item.description ?? '')
          .toLocaleLowerCase('fr')
          .includes(term),
    );
  }, [items, search]);

  const title = isDocument ? 'Documents' : 'Doctrines';


const openPublication = async (id: string) => {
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
  
    const url = `${baseUrl}/publications/${encodeURIComponent(id)}/file`;
  
    try {
      router.push({
        pathname: '/lecteur-pdf',
        params: {
          id,
          title: 'Lecture du document',
        },
      });
    } catch {
      Alert.alert(
        'Document indisponible',
        "Impossible d'ouvrir le PDF. Vérifiez votre connexion au serveur.",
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
        keyboardShouldPersistTaps="handled"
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
              <Icon size={23} color={C.navy} />
            </View>

            <View style={s.headingCopy}>
              <Text style={s.overline}>
                BIBLIOTHÈQUE CCPD BLOC EST
              </Text>
              <Text style={s.title}>{title}</Text>
            </View>
          </View>

          <Text style={s.subtitle}>
            {isDocument
              ? 'Consultez les documents publiés dans l’application.'
              : 'Retrouvez les doctrines publiées dans l’application.'}
          </Text>

          <View style={s.searchBox}>
            <Search size={18} color={C.muted} />

            <TextInput
              style={s.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Rechercher sur cette page"
              placeholderTextColor="#99A5B1"
              accessibilityLabel="Rechercher une publication"
            />
          </View>

          <View style={s.listHeading}>
            <Text style={s.listTitle}>Publications</Text>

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
              <ActivityIndicator size="small" color={C.navy} />
              <Text style={s.stateText}>
                Chargement des publications...
              </Text>
            </View>
          ) : error ? (
            <View style={s.state}>
              <Text style={s.stateTitle}>
                Connexion indisponible
              </Text>
              <Text style={s.stateText}>{error}</Text>

              <Pressable
                accessibilityRole="button"
                onPress={() => setReloadKey((v) => v + 1)}
                style={s.retry}
              >
                <Text style={s.retryText}>Réessayer</Text>
              </Pressable>
            </View>
          ) : filtered.length === 0 ? (
            <View style={s.state}>
              <Icon size={27} color={C.muted} />

              <Text style={s.stateTitle}>
                {search.trim()
                  ? 'Aucun résultat sur cette page'
                  : 'Aucune publication disponible'}
              </Text>

              <Text style={s.stateText}>
                {search.trim()
                  ? 'Modifiez votre recherche.'
                  : 'Les contenus apparaîtront ici après leur publication par le CCPD.'}
              </Text>
            </View>
          ) : (
            <View style={s.list}>
              
{filtered.map((item, index) => (
  <Pressable
    key={item.id}
    onPress={() => openPublication(item.id)}
    accessibilityRole="button"
    accessibilityLabel={`Ouvrir le document ${item.title}`}
    style={({ pressed }) => [
      s.row,
      index < filtered.length - 1 && s.divider,
      pressed && { opacity: 0.6 },
    ]}
  >
    <View style={s.rowIcon}>
      <Icon size={19} color={C.navy} />
    </View>

    <View style={s.rowCopy}>
      <Text style={s.rowTitle}>
        {item.title}
      </Text>

      {!!item.description && (
        <Text
          style={s.rowDescription}
          numberOfLines={2}
        >
          {item.description}
        </Text>
      )}

      <Text style={s.rowMeta}>
        {item.type === 'DOCUMENT'
          ? 'Document PDF'
          : 'Doctrine PDF'}
      </Text>
    </View>

    <ChevronRight size={19} color={C.navy} />
  </Pressable>
))}

            </View>
          )}

          {!loading && !error && pagination && pagination.totalPages > 1 && (
            <View style={s.pagination}>
              <Pressable
                accessibilityRole="button"
                disabled={page <= 1}
                style={s.pageButton}
                onPress={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft
                  size={20}
                  color={page <= 1 ? '#B6C0C9' : C.navy}
                />
              </Pressable>

              <Text style={s.pageLabel}>
                Page {page} / {pagination.totalPages}
              </Text>

              <Pressable
                accessibilityRole="button"
                disabled={page >= pagination.totalPages}
                style={s.pageButton}
                onPress={() => setPage((p) => p + 1)}
              >
                <ChevronRight
                  size={20}
                  color={
                    page >= pagination.totalPages
                      ? '#B6C0C9'
                      : C.navy
                  }
                />
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  page: {
    paddingTop: 14,
    paddingBottom: 45,
    alignItems: 'center',
  },
  container: { width: '100%', maxWidth: 760 },
  back: {
    minHeight: 44,
    flexDirection: 'row',
    gap: 9,
    alignItems: 'center',
    alignSelf: 'flex-start',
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
    minWidth: 0,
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
  retry: {
    backgroundColor: C.navy,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 9,
    marginTop: 4,
    minHeight: 44,
    justifyContent: 'center',
  },
  retryText: {
    color: C.white,
    fontSize: 13,
    fontWeight: '700',
  },
  list: {
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 13,
    paddingHorizontal: 16,
  },
  row: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    gap: 12,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F4',
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#F0F3F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowCopy: { flex: 1 },
  rowTitle: {
    color: C.navy,
    fontSize: 14,
    fontWeight: '700',
  },
  rowDescription: {
    color: C.muted,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 5,
  },
  rowMeta: {
    color: C.gold,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 8,
  },
  pagination: {
    marginTop: 19,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  pageButton: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageLabel: {
    color: C.navy,
    fontSize: 12,
    fontWeight: '700',
  },
});
