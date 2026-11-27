
import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  ChevronRight,
  FileText,
  Landmark,
  MessageSquareText,
  TrendingUp,
  UsersRound,
  type LucideIcon,
} from 'lucide-react-native';

const C = {
  navy: '#102B48',
  gold: '#B69762',
  bg: '#F7F8FA',
  white: '#FFFFFF',
  text: '#20364D',
  muted: '#758497',
  border: '#E7EBF0',
};

const categories: {
  slug: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
}[] = [
  {
    slug: 'comite',
    title: 'Le Comité',
    subtitle: 'Présentation et organisation',
    icon: Building2,
  },
  {
    slug: 'politique',
    title: 'Politique',
    subtitle: 'Dialogue et gouvernance',
    icon: Landmark,
  },
  {
    slug: 'economie',
    title: 'Économie',
    subtitle: 'Développement économique',
    icon: TrendingUp,
  },
  {
    slug: 'documents',
    title: 'Documents',
    subtitle: 'Bibliothèque documentaire',
    icon: FileText,
  },
  {
    slug: 'doctrines',
    title: 'Doctrines',
    subtitle: 'Textes et orientations',
    icon: BookOpen,
  },
];

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const tablet = width >= 768;

  const openSection = (slug: string) => {
    router.push({
      pathname: '/rubrique/[slug]',
      params: { slug },
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingHorizontal: tablet ? 32 : 20 },
        ]}
      >
        <View style={styles.container}>
          {/* En-tête mobile compact */}
          <View style={styles.header}>
            <View style={styles.monogram}>
              <Text style={styles.monogramText}>CCPD</Text>
            </View>

            <View style={styles.headerCopy}>
              <Text style={styles.brand}>CCPD Bloc Est</Text>
              <Text style={styles.brandSub}>
                République démocratique du Congo
              </Text>
            </View>

            <View style={styles.identityMark} />
          </View>

          <View style={styles.intro}>
            <Text style={styles.eyebrow}>
              ESPACE CITOYEN
            </Text>
            <Text style={styles.welcome}>
              Bienvenue sur CCPD Mobile
            </Text>
            <Text style={styles.welcomeSub}>
              Informez-vous, exprimez-vous et participez.
            </Text>
          </View>

          {/* Deux actions mobiles prioritaires */}
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/avis')}
              style={({ pressed }) => [
                styles.mainAction,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.mainActionIcon}>
                <MessageSquareText
                  size={20}
                  color={C.white}
                  strokeWidth={1.8}
                />
              </View>

              <View style={styles.actionCopy}>
                <Text style={styles.mainActionTitle}>
                  Donner mon avis
                </Text>
                <Text style={styles.mainActionSubtitle}>
                  Faire entendre votre voix
                </Text>
              </View>

              <ArrowUpRight
                size={21}
                color="#D6C09B"
              />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/participer')}
              style={({ pressed }) => [
                styles.secondaryAction,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.secondaryActionIcon}>
                <UsersRound
                  size={20}
                  color={C.navy}
                  strokeWidth={1.8}
                />
              </View>

              <View style={styles.actionCopy}>
                <Text style={styles.secondaryActionTitle}>
                  Participer
                </Text>
                <Text style={styles.secondaryActionSubtitle}>
                  Rejoindre une initiative
                </Text>
              </View>

              <ChevronRight size={20} color={C.muted} />
            </Pressable>
          </View>

          <View
            style={[
              styles.content,
              tablet && styles.tabletContent,
            ]}
          >
            {/* Navigation de type liste native */}
            <View style={styles.mainColumn}>
              <View style={styles.sectionHeading}>
                <Text style={styles.sectionTitle}>
                  Découvrir
                </Text>

                <Pressable
                  onPress={() => router.push('/explorer')}
                  accessibilityRole="button"
                  style={styles.seeAll}
                >
                  <Text style={styles.seeAllText}>
                    Tout voir
                  </Text>
                  <ArrowRight size={15} color={C.navy} />
                </Pressable>
              </View>

              <View style={styles.list}>
                {categories.map((item, index) => {
                  const Icon = item.icon;

                  return (
                    <Pressable
                      key={item.slug}
                      accessibilityRole="button"
                      onPress={() => openSection(item.slug)}
                      style={({ pressed }) => [
                        styles.listRow,
                        index < categories.length - 1 &&
                          styles.rowBorder,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={styles.rowIcon}>
                        <Icon
                          size={20}
                          color={C.navy}
                          strokeWidth={1.7}
                        />
                      </View>

                      <View style={styles.rowContent}>
                        <Text style={styles.rowTitle}>
                          {item.title}
                        </Text>
                        <Text style={styles.rowSubtitle}>
                          {item.subtitle}
                        </Text>
                      </View>

                      <ChevronRight
                        size={19}
                        color="#9AA6B4"
                      />
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Information institutionnelle compacte */}
            <View
              style={[
                styles.infoColumn,
                tablet && styles.tabletInfo,
              ]}
            >
              <Text style={styles.infoLabel}>
                COUVERTURE TERRITORIALE
              </Text>

              <View style={styles.provinceNumberRow}>
                <Text style={styles.provinceNumber}>08</Text>
                <View style={styles.provinceTextBlock}>
                  <Text style={styles.provinceTitle}>
                    Provinces
                  </Text>
                  <Text style={styles.provinceSubtitle}>
                    Bloc Est de la RDC
                  </Text>
                </View>
              </View>

              <Text style={styles.provinceDescription}>
                Bas-Uele, Haut-Uele, Ituri, Maniema,
                Nord-Kivu, Sud-Kivu, Tanganyika et Tshopo.
              </Text>
            </View>
          </View>

          <Text style={styles.footer}>
            CCPD Bloc Est RDC · Application mobile
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: C.bg,
  },
  scroll: {
    paddingTop: 14,
    paddingBottom: 36,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 960,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 35,
  },
  monogram: {
    width: 43,
    height: 43,
    backgroundColor: C.navy,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  monogramText: {
    fontSize: 12,
    color: C.white,
    fontWeight: '800',
  },
  headerCopy: {
    flex: 1,
    marginLeft: 12,
  },
  brand: {
    color: C.navy,
    fontSize: 16,
    fontWeight: '800',
  },
  brandSub: {
    fontSize: 11,
    color: C.muted,
    marginTop: 3,
  },
  identityMark: {
    width: 8,
    height: 8,
    backgroundColor: C.gold,
    borderRadius: 4,
  },
  intro: {
    marginBottom: 26,
  },
  eyebrow: {
    fontSize: 10,
    color: '#9C7B4B',
    letterSpacing: 1.5,
    fontWeight: '800',
    marginBottom: 10,
  },
  welcome: {
    color: C.navy,
    fontSize: 26,
    lineHeight: 33,
    fontWeight: '800',
    marginBottom: 8,
  },
  welcomeSub: {
    color: C.muted,
    fontSize: 14,
    lineHeight: 21,
  },
  actions: {
    gap: 10,
    marginBottom: 33,
  },
  mainAction: {
    backgroundColor: C.navy,
    minHeight: 78,
    padding: 15,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  mainActionIcon: {
    width: 42,
    height: 42,
    borderRadius: 11,
    backgroundColor: '#294663',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionCopy: {
    flex: 1,
  },
  mainActionTitle: {
    color: C.white,
    fontSize: 16,
    fontWeight: '800',
  },
  mainActionSubtitle: {
    color: '#CED9E5',
    fontSize: 12,
    marginTop: 5,
  },
  secondaryAction: {
    backgroundColor: C.white,
    minHeight: 68,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: C.border,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  secondaryActionIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#EDF2F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryActionTitle: {
    color: C.navy,
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryActionSubtitle: {
    color: C.muted,
    fontSize: 12,
    marginTop: 4,
  },
  pressed: {
    opacity: 0.75,
  },
  content: {
    gap: 24,
  },
  tabletContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  mainColumn: {
    flex: 1,
    minWidth: 0,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: C.navy,
  },
  seeAll: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: C.navy,
  },
  list: {
    backgroundColor: C.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 15,
  },
  listRow: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#EDF0F3',
  },
  rowIcon: {
    width: 40,
    height: 40,
    backgroundColor: '#F1F4F7',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowContent: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: C.text,
  },
  rowSubtitle: {
    fontSize: 11,
    color: C.muted,
    marginTop: 4,
  },
  infoColumn: {
    borderRadius: 14,
    padding: 21,
    backgroundColor: '#EAF0F5',
  },
  tabletInfo: {
    width: 270,
    marginTop: 39,
  },
  infoLabel: {
    color: '#8E734B',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  provinceNumberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 17,
    gap: 14,
  },
  provinceNumber: {
    color: C.navy,
    fontSize: 46,
    fontWeight: '300',
  },
  provinceTextBlock: {
    flex: 1,
  },
  provinceTitle: {
    color: C.navy,
    fontSize: 18,
    fontWeight: '800',
  },
  provinceSubtitle: {
    color: C.muted,
    fontSize: 12,
    marginTop: 3,
  },
  provinceDescription: {
    fontSize: 12,
    color: '#5B6D80',
    lineHeight: 20,
  },
  footer: {
    marginTop: 34,
    color: '#98A3AF',
    fontSize: 11,
    textAlign: 'center',
  },
});
