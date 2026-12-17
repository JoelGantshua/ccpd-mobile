import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';
import { useLanguage } from '../ui/language';

import {
  ArrowLeft,
  ChevronRight,
  Image as ImageIcon,
  Search,
  UserRound,
  X,
} from 'lucide-react-native';

import {
  getCommittee,
  getCommitteeMember,
  getArticles,
  getArticle,
  getEditorialImageUrl,
} from '../lib/editorial-api';

import type {
  CommitteeMember,
  EditorialArticle,
  EditorialMode,
} from '../lib/editorial-api';

type Item = CommitteeMember | EditorialArticle;

const NAVY = '#0A2545';
const GOLD = '#D7BC8C';
const BG = '#F5F7FA';

const sections = {
  COMMITTEE: {
    title: 'Le Comité',
    description:
      'Découvrez les membres et les responsables du CCPD Bloc Est RDC.',
  },
  POLITIQUE: {
    title: 'Politique',
    description:
      'Travaux, réflexions et publications politiques.',
  },
  ECONOMIE: {
    title: 'Économie',
    description:
      'Initiatives et publications consacrées au développement économique.',
  },
};

function isMember(item: Item): item is CommitteeMember {
  return 'fullName' in item;
}

function titleOf(item: Item) {
  return isMember(item) ? item.fullName : item.title;
}

function descriptionOf(item: Item) {
  return isMember(item) ? item.position : item.summary;
}

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function formatDate(value: string | null) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'Une erreur est survenue.';
}

function EditorialImage({
  item,
  large = false,
}: {
  item: Item;
  large?: boolean;
}) {
  const member = isMember(item);

  const uri = getEditorialImageUrl(
    member ? 'committee' : 'articles',
    item.id,
    member ? item.photoKey : item.coverImageKey,
  );

  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [uri]);

  return (
    <View
      style={[
        styles.imageBox,
        member
          ? styles.memberImage
          : styles.articleImage,
        large && member && styles.largeMemberImage,
      ]}
    >
      {uri && !failed ? (
        <Image
          source={{ uri }}
          style={styles.image}
          contentFit="cover"
          cachePolicy="none"
          transition={150}
          onError={() => setFailed(true)}
          accessibilityLabel={titleOf(item)}
        />
      ) : member ? (
        <UserRound size={42} color="#8294A8" />
      ) : (
        <ImageIcon size={42} color="#8294A8" />
      )}
    </View>
  );
}

export default function EditorialLibrary({
  mode,
}: {
  mode: EditorialMode;
}) {
  const { t } = useLanguage();
  const section = sections[mode];
  const committee = mode === 'COMMITTEE';

  const { width } = useWindowDimensions();
  const tablet = width >= 768;

  const [items, setItems] = useState<Item[]>([]);
  const [query, setQuery] = useState('');
  const [province, setProvince] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const [detail, setDetail] = useState<Item | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  const listRequest = useRef(0);
  const detailRequest = useRef(0);
  const listBusy = useRef(false);

  async function load(
    targetPage = 1,
    append = false,
    refresh = false,
  ) {
    if (append && listBusy.current) return;

    const request = ++listRequest.current;
    listBusy.current = true;

    setError('');

    if (append) {
      setLoadingMore(true);
    } else if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      if (mode === 'COMMITTEE') {
        const result = await getCommittee();

        if (request !== listRequest.current) return;

        setItems(result.items);
        setTotal(result.total);
        setPage(1);
        setTotalPages(1);
      } else {
        const result = await getArticles(
          mode,
          targetPage,
        );

        if (request !== listRequest.current) return;

        setItems(previous => {
          if (!append) return result.items;

          const combined = new Map<string, Item>();

          for (const item of previous) {
            combined.set(item.id, item);
          }

          for (const item of result.items) {
            combined.set(item.id, item);
          }

          return Array.from(combined.values());
        });

        setPage(result.pagination.page);
        setTotalPages(result.pagination.totalPages);
        setTotal(result.pagination.total);
      }
    } catch (err) {
      if (request === listRequest.current) {
        setError(errorMessage(err));
      }
    } finally {
      if (request === listRequest.current) {
        listBusy.current = false;
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    }
  }

  useEffect(() => {
    void load();

    return () => {
      listRequest.current++;
      detailRequest.current++;
      listBusy.current = false;
    };
  // The route remounts this component when mode changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const provinces = useMemo(() => {
    const values = items
      .filter(isMember)
      .map(item => item.province?.name ?? 'Comité central');

    return Array.from(new Set(values))
      .sort((a, b) => a.localeCompare(b, 'fr'));
  }, [items]);

  const filtered = useMemo(() => {
    const search = normalize(query.trim());

    return items.filter(item => {
      const location = isMember(item)
        ? item.province?.name ?? 'Comité central'
        : '';

      if (province && location !== province) {
        return false;
      }

      const text = normalize(
        `${titleOf(item)} ${descriptionOf(item)} ${location}`,
      );

      return text.includes(search);
    });
  }, [items, query, province]);

  async function openDetail(item: Item) {
    const request = ++detailRequest.current;

    setDetail(item);
    setDetailLoading(true);
    setDetailError('');

    try {
      const result = isMember(item)
        ? (await getCommitteeMember(item.id)).member
        : (await getArticle(item.id)).article;

      if (request === detailRequest.current) {
        setDetail(result);
      }
    } catch (err) {
      if (request === detailRequest.current) {
        setDetailError(errorMessage(err));
      }
    } finally {
      if (request === detailRequest.current) {
        setDetailLoading(false);
      }
    }
  }

  function closeDetail() {
    detailRequest.current++;
    setDetail(null);
    setDetailLoading(false);
    setDetailError('');
  }

  function refresh() {
    setProvince('');
    void load(1, false, true);
  }

  function renderItem({ item }: { item: Item }) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={titleOf(item)}
        onPress={() => void openDetail(item)}
        style={({ pressed }) => [
          styles.card,
          tablet && styles.tabletCard,
          pressed && { opacity: 0.8 },
        ]}
      >
        <EditorialImage item={item} />

        <View style={styles.cardBody}>
          {isMember(item) ? (
            <Text style={styles.category}>
              {item.province?.name ?? 'Comité central'}
            </Text>
          ) : (
            <Text style={styles.category}>
              {formatDate(item.publishedAt)}
            </Text>
          )}

          <Text style={styles.cardTitle}>
            {titleOf(item)}
          </Text>

          <Text
            style={styles.description}
            numberOfLines={3}
          >
            {descriptionOf(item)}
          </Text>

          <View style={styles.cardAction}>
            <Text style={styles.link}>
              {isMember(item)
                ? 'Voir le profil'
                : 'Lire la suite'}
            </Text>
            <ChevronRight size={18} color={NAVY} />
          </View>
        </View>
      </Pressable>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.modalHeader}>
        <Pressable accessibilityRole="button" style={styles.back} onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')}>
          <ArrowLeft size={24} color={NAVY} />
          <Text style={styles.link}>{t('Retour', 'Rudi')}</Text>
        </Pressable>
        <LanguageSwitcher />
      </View>
      <FlatList
        key={tablet ? 'tablet' : 'phone'}
        data={filtered}
        keyExtractor={item => item.id}
        numColumns={tablet ? 2 : 1}
        columnWrapperStyle={
          tablet ? styles.columns : undefined
        }
        renderItem={renderItem}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.page}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={NAVY}
            colors={[NAVY]}
          />
        }
        ListHeaderComponent={
          <View>
            <View style={styles.hero}>
              <Text style={styles.overline}>
                CCPD BLOC EST RDC
              </Text>
              <Text style={styles.heroTitle}>
                {section.title}
              </Text>
              <Text style={styles.heroDescription}>
                {section.description}
              </Text>
              <View style={styles.goldLine} />
            </View>

            <View style={styles.searchBox}>
              <Search size={20} color="#64748B" />

              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Rechercher..."
                placeholderTextColor="#8294A8"
                accessibilityLabel="Rechercher un contenu"
                style={styles.searchInput}
              />

              {query !== '' && (
                <Pressable
                  accessibilityLabel="Effacer la recherche"
                  onPress={() => setQuery('')}
                >
                  <X size={20} color="#64748B" />
                </Pressable>
              )}
            </View>

            {committee && provinces.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filters}
              >
                {['', ...provinces].map(value => (
                  <Pressable
                    key={value || 'all'}
                    onPress={() => setProvince(value)}
                    style={[
                      styles.chip,
                      province === value &&
                        styles.chipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        province === value &&
                          styles.chipTextActive,
                      ]}
                    >
                      {value || 'Toutes les provinces'}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}

            <Text style={styles.counter}>
              {filtered.length} affiché(s) sur {total}
            </Text>

            {!committee && page < totalPages && query !== '' && (
              <Text style={styles.hint}>
                Recherche parmi les articles chargés.
                Chargez les suivants pour élargir la recherche.
              </Text>
            )}

            {error !== '' && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>
                  {error}
                </Text>

                <Pressable onPress={() => void load()}>
                  <Text style={styles.link}>
                    Réessayer
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator
              size="large"
              color={NAVY}
              style={styles.loader}
            />
          ) : error ? undefined : (
            <View style={styles.empty}>
              <Text style={styles.cardTitle}>
                {query || province
                  ? 'Aucun résultat'
                  : 'Aucun contenu publié'}
              </Text>

              <Text style={styles.description}>
                {query || province
                  ? 'Essayez une autre recherche.'
                  : 'Les contenus seront disponibles après leur publication.'}
              </Text>
            </View>
          )
        }
        ListFooterComponent={
          !committee && page < totalPages ? (
            <Pressable
              style={styles.primaryButton}
              disabled={loadingMore || loading || refreshing}
              onPress={() => void load(page + 1, true)}
            >
              {loadingMore ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryText}>
                  Charger les articles suivants
                </Text>
              )}
            </Pressable>
          ) : undefined
        }
      />

      <Modal
        visible={detail !== null}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={closeDetail}
      >
        <SafeAreaProvider>
        <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {committee ? 'Profil du membre' : 'Publication'}
            </Text>

            <Pressable
              accessibilityLabel="Fermer"
              style={styles.close}
              onPress={closeDetail}
            >
              <X size={24} color={NAVY} />
              <Text style={styles.link}>{t('Fermer', 'Funga')}</Text>
            </Pressable>
          </View>

          {detail && (
            <ScrollView
              contentContainerStyle={styles.detailPage}
            >
              {detailLoading ? (
                <ActivityIndicator
                  size="large"
                  color={NAVY}
                  style={styles.loader}
                />
              ) : detailError ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>
                    {detailError}
                  </Text>

                  <Pressable
                    onPress={() => void openDetail(detail)}
                  >
                    <Text style={styles.link}>
                      Réessayer
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <>
                  <EditorialImage item={detail} large />

                  <Text style={styles.detailTitle}>
                    {titleOf(detail)}
                  </Text>

                  {isMember(detail) ? (
                    <>
                      <Text style={styles.detailPosition}>
                        {detail.position}
                      </Text>

                      <Text style={styles.category}>
                        {detail.province?.name ??
                          'Comité central'}
                      </Text>

                      <View style={styles.separator} />

                      <Text style={styles.cardTitle}>
                        Biographie
                      </Text>

                      <Text
                        selectable
                        style={styles.detailContent}
                      >
                        {detail.biography ||
                          'Biographie non renseignée.'}
                      </Text>
                    </>
                  ) : (
                    <>
                      <Text style={styles.category}>
                        {formatDate(detail.publishedAt)}
                      </Text>

                      <Text style={styles.summary}>
                        {detail.summary}
                      </Text>

                      <View style={styles.separator} />

                      <Text
                        selectable
                        style={styles.detailContent}
                      >
                        {detail.content || ''}
                      </Text>
                    </>
                  )}
                </>
              )}
            </ScrollView>
          )}
        </SafeAreaView>
        </SafeAreaProvider>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: BG,
  },
  page: {
    padding: 20,
    paddingBottom: 45,
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    minHeight: 52,
    paddingHorizontal: 12,
  },
  link: {
    color: NAVY,
    fontWeight: '700',
    fontSize: 14,
  },
  hero: {
    backgroundColor: NAVY,
    borderRadius: 16,
    padding: 25,
    marginBottom: 20,
  },
  overline: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
  },
  heroDescription: {
    color: '#DCE5EF',
    fontSize: 14,
    lineHeight: 22,
    marginTop: 10,
  },
  goldLine: {
    backgroundColor: GOLD,
    height: 3,
    width: 45,
    marginTop: 20,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderColor: '#DDE5ED',
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 14,
    minHeight: 50,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    color: NAVY,
    fontSize: 15,
    minHeight: 48,
  },
  filters: {
    gap: 8,
    paddingBottom: 15,
  },
  chip: {
    backgroundColor: '#FFFFFF',
    borderColor: '#DDE5ED',
    borderWidth: 1,
    borderRadius: 22,
    paddingHorizontal: 15,
    paddingVertical: 11,
  },
  chipActive: {
    backgroundColor: NAVY,
    borderColor: NAVY,
  },
  chipText: {
    color: NAVY,
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  counter: {
    color: '#64748B',
    fontSize: 12,
    marginBottom: 15,
  },
  hint: {
    color: '#64748B',
    fontSize: 12,
    marginBottom: 12,
  },
  columns: {
    gap: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3E9EF',
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 16,
    padding: 16,
  },
  tabletCard: {
    flex: 1,
    maxWidth: '49%',
  },
  imageBox: {
    backgroundColor: '#EDF2F7',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  memberImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignSelf: 'center',
    borderWidth: 3,
    borderColor: GOLD,
  },
  largeMemberImage: {
    width: 180,
    height: 180,
    borderRadius: 90,
    marginBottom: 12,
  },
  articleImage: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 10,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  cardBody: {
    paddingTop: 15,
  },
  category: {
    color: '#846A3F',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  cardTitle: {
    color: NAVY,
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 8,
  },
  description: {
    color: '#526477',
    fontSize: 14,
    lineHeight: 22,
  },
  cardAction: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E8EDF2',
    paddingTop: 15,
    marginTop: 16,
  },
  loader: {
    marginVertical: 35,
  },
  empty: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 25,
    alignItems: 'center',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    padding: 16,
    marginBottom: 15,
    gap: 12,
  },
  errorText: {
    color: '#B42318',
    fontSize: 14,
    lineHeight: 22,
  },
  primaryButton: {
    backgroundColor: NAVY,
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginVertical: 12,
  },
  primaryText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  modalHeader: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E3E9EF',
  },
  modalTitle: {
    color: NAVY,
    fontSize: 18,
    fontWeight: '800',
    flex: 1,
  },
  close: {
    minWidth: 52,
    minHeight: 52,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 12,
    backgroundColor: '#EDF2F7',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailPage: {
    padding: 24,
    paddingBottom: 50,
    width: '100%',
    maxWidth: 850,
    alignSelf: 'center',
  },
  detailTitle: {
    color: NAVY,
    fontSize: 29,
    fontWeight: '800',
    marginTop: 20,
    marginBottom: 12,
  },
  detailPosition: {
    color: '#526477',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  summary: {
    color: NAVY,
    fontSize: 17,
    lineHeight: 27,
    fontWeight: '600',
    marginTop: 12,
  },
  separator: {
    height: 1,
    backgroundColor: '#DDE5ED',
    marginVertical: 22,
  },
  detailContent: {
    color: '#34465A',
    fontSize: 16,
    lineHeight: 28,
  },
});
