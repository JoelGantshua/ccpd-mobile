import React, { useState, useRef, useCallback } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  LockKeyhole,
  MessageSquareText,
} from 'lucide-react-native';
import { ApiError, apiRequest } from '../../lib/api';
import { router, useFocusEffect } from 'expo-router';
import { getCurrentUser, getAccessToken } from '../../lib/auth-session';
import type { CCPDUser } from '../../lib/auth-session';

import {
  getPublications,
  getPublishedDoctrines,
} from '../../lib/publications-api';

type AvisPublication = {
  id: string;
  title: string;
  type: 'DOCUMENT' | 'DOCTRINE';
};

async function loadAvisPublications(): Promise<AvisPublication[]> {
  const [first, doctrines] = await Promise.all([
    getPublications('DOCUMENT', 1),
    getPublishedDoctrines(),
  ]);

  if (!first.success || !doctrines.success) {
    throw new Error('Catalogue indisponible.');
  }

  const documents = [...first.items];

  for (let page = 2; page <= first.pagination.totalPages; page++) {
    const result = await getPublications('DOCUMENT', page);

    if (!result.success) {
      throw new Error('Catalogue incomplet.');
    }

    documents.push(...result.items);
  }

  const items: AvisPublication[] = documents.map(item => ({
    id: item.id,
    title: item.title,
    type: 'DOCUMENT',
  }));

  for (const doctrine of doctrines.items) {
    for (const version of [doctrine.courte, doctrine.integrale]) {
      if (version) {
        items.push({
          id: version.id,
          title: version.title,
          type: 'DOCTRINE',
        });
      }
    }
  }

  return Array.from(
    new Map(items.map(item => [item.id, item])).values()
  );
}

const C = {
  navy: '#102B48',
  gold: '#B69762',
  background: '#F7F8FA',
  white: '#FFFFFF',
  muted: '#77869A',
  border: '#E4E9EF',
  error: '#B42318',
};

export default function AvisScreen() {
  const { width } = useWindowDimensions();
  const tablet = width >= 768;

  const [publicationType, setPublicationType] =
    useState<'DOCUMENT' | 'DOCTRINE'>('DOCUMENT');

  const [publications, setPublications] =
    useState<AvisPublication[]>([]);

  const [selectedPublication, setSelectedPublication] =
    useState<AvisPublication | null>(null);

  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [pickerVisible, setPickerVisible] = useState(false);

  const [anonymous, setAnonymous] = useState(false);
  const [user, setUser] = useState<CCPDUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [sessionError, setSessionError] = useState('');
  const [reload, setReload] = useState(0);
  const lock = useRef(false);
  const name = user?.fullName ?? '';
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(false);
  const [sending, setSending] = useState(false);
const [submitted, setSubmitted] = useState(false);
const [receiptId, setReceiptId] = useState('');

  useFocusEffect(useCallback(() => {
    let active = true;
    setChecking(true);
    setCatalogLoading(true);
    setCatalogError('');
    setSelectedPublication(null);
    setPublications([]);
    setPickerVisible(false);

    loadAvisPublications()
      .then(items => {
        if (active) setPublications(items);
      })
      .catch(() => {
        if (active) setCatalogError(
          'Impossible de charger les publications.'
        );
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });
    setSessionError('');
    getCurrentUser().then(current => {
      if (!active) return;
      setUser(current);
      setMessage('');
      setAnonymous(false);
      setPreview(false);
      setSubmitted(false);
      setReceiptId('');
      setError('');
    }).catch(err => {
      if (active) setSessionError(err instanceof Error ? err.message : 'Session inaccessible.');
    }).finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [reload]));

  const validate = () => {
    if (!user?.provinceId) return;
    if (!selectedPublication) {
      setError('Veuillez sélectionner une publication.');
      return;
    }

    if (message.trim().length < 20) {
      setError('Votre avis doit contenir au moins 20 caractères.');
      return;
    }
    setError('');
    setPreview(true);
  };

  const submitAvis = async () => {
    if (lock.current || submitted || !user?.provinceId || !selectedPublication) return;
    lock.current = true;
    setSending(true);
    setError('');
    try {
      const current = await getCurrentUser();
      if (!current || current.id !== user.id || current.provinceId !== user.provinceId || current.fullName !== user.fullName) {
        throw new Error('Votre compte a changé. Revenez sur cet onglet pour actualiser votre session.');
      }
      const token = await getAccessToken();
      if (!token) throw new Error('Veuillez vous reconnecter.');
      const result = await apiRequest<{success: boolean; opinion: {id: string; status: string}}>('/avis', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          publicationId: selectedPublication.id,
          isAnonymous: anonymous,
          content: message.trim(),
        }),
      });
      if (!result.success || result.opinion?.status !== 'PENDING') throw new Error('Confirmation inattendue.');
      setReceiptId(result.opinion.id);
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof ApiError && err.status === 0
        ? 'Confirmation non reçue. Votre avis a peut-être été enregistré. Ne renvoyez pas immédiatement.'
        : err instanceof Error ? err.message : 'Impossible d’envoyer votre avis.');
    } finally {
      lock.current = false;
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            s.scroll,
            { paddingHorizontal: tablet ? 32 : 20 },
          ]}
        >
          <View style={s.container}>
            <Text style={s.overline}>ESPACE CITOYEN</Text>
            <Text style={s.title}>Donner mon avis</Text>
            <Text style={s.subtitle}>
              Vos idées et propositions contribuent au dialogue
              et à la réflexion au sein du Bloc Est.
            </Text>

            {checking ? (
              <ActivityIndicator color={C.navy} />
            ) : sessionError ? (
              <View style={s.notice}>
                <Text style={s.error}>{sessionError}</Text>
                <Pressable style={s.primaryButton} onPress={() => setReload(v => v + 1)}>
                  <Text style={s.primaryButtonText}>Réessayer</Text>
                </Pressable>
              </View>
            ) : !user ? (
              <Pressable style={s.primaryButton} onPress={() => router.push('/connexion')}>
                <Text style={s.primaryButtonText}>Se connecter pour donner mon avis</Text>
              </Pressable>
            ) : !user.provinceId ? (
              <Text style={s.error}>Votre compte doit être rattaché à une province. Contactez un administrateur.</Text>
            ) : !preview ? (
              <>
                <View style={s.field}>
                  <Text style={s.label}>
                    Type de publication *
                  </Text>

                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    {(['DOCUMENT', 'DOCTRINE'] as const).map(type => (
                      <Pressable
                        key={type}
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: publicationType === type,
                        }}
                        onPress={() => {
                          setPublicationType(type);
                          setSelectedPublication(null);
                          setError('');
                        }}
                        style={[
                          s.input,
                          {
                            flex: 1,
                            alignItems: 'center',
                            backgroundColor:
                              publicationType === type
                                ? C.navy
                                : C.white,
                          },
                        ]}
                      >
                        <Text style={{
                          fontWeight: '700',
                          color: publicationType === type
                            ? C.white : C.navy,
                        }}>
                          {type === 'DOCUMENT'
                            ? 'Document' : 'Doctrine'}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                <View style={s.field}>
                  <Text style={s.label}>
                    Publication concernée *
                  </Text>

                  {catalogLoading ? (
                    <ActivityIndicator color={C.navy} />
                  ) : catalogError ? (
                    <>
                      <Text style={s.error}>{catalogError}</Text>
                      <Pressable
                        style={s.input}
                        onPress={() => setReload(v => v + 1)}
                      >
                        <Text style={s.label}>Réessayer</Text>
                      </Pressable>
                    </>
                  ) : (
                    <Pressable
                      style={s.input}
                      accessibilityRole="button"
                      onPress={() => setPickerVisible(true)}
                    >
                      <Text style={{ color: C.navy }}>
                        {selectedPublication?.title ??
                          'Sélectionner une publication'}
                      </Text>
                    </Pressable>
                  )}
                </View>

                <Modal
                  visible={pickerVisible}
                  animationType="slide"
                  onRequestClose={() => setPickerVisible(false)}
                >
                  <SafeAreaView style={s.safe}>
                    <View style={{ padding: 20 }}>
                      <Pressable
                        onPress={() => setPickerVisible(false)}
                        style={s.editButton}
                      >
                        <ArrowLeft size={20} color={C.navy} />
                        <Text style={s.editText}>Fermer</Text>
                      </Pressable>
                      <Text style={s.title}>
                        {publicationType === 'DOCUMENT'
                          ? 'Documents' : 'Doctrines'}
                      </Text>
                    </View>

                    <ScrollView
                      contentContainerStyle={{
                        paddingHorizontal: 20,
                        paddingBottom: 30,
                        gap: 10,
                      }}
                    >
                      {!publications.some(
                        item => item.type === publicationType
                      ) && (
                        <Text style={s.noticeText}>
                          Aucune publication disponible.
                        </Text>
                      )}

                      {publications
                        .filter(item => item.type === publicationType)
                        .map(item => (
                          <Pressable
                            key={item.id}
                            accessibilityRole="button"
                            style={s.input}
                            onPress={() => {
                              setSelectedPublication(item);
                              setPickerVisible(false);
                              setError('');
                            }}
                          >
                            <Text style={{
                              color: C.navy,
                              lineHeight: 22,
                            }}>
                              {item.title}
                            </Text>
                          </Pressable>
                        ))}
                    </ScrollView>
                  </SafeAreaView>
                </Modal>

                <View style={s.option}>
                  <View style={s.optionIcon}>
                    <LockKeyhole
                      size={19}
                      color={C.navy}
                      strokeWidth={1.8}
                    />
                  </View>

                  <View style={s.optionText}>
                    <Text style={s.optionTitle}>
                      Publier anonymement
                    </Text>
                    <Text style={s.optionDescription}>
                      Ne pas enregistrer mon nom ni mon identifiant dans cet avis
                    </Text>
                  </View>

                  <Switch
                    value={anonymous}
                    onValueChange={(value) => {
                      setAnonymous(value);
                      setError('');
                    }}
                    trackColor={{
                      false: '#DDE4EB',
                      true: '#7898B4',
                    }}
                    thumbColor={anonymous ? C.navy : '#FFFFFF'}
                    accessibilityLabel="Publier anonymement"
                  />
                </View>

                {!anonymous && (
                  <View style={s.field}>
                    <Text style={s.label}>Nom complet</Text>
                    <Text style={s.input}>{name}</Text>
                  </View>
                )}

                <View style={s.field}>
                  <View style={s.fieldHeading}>
                    <Text style={s.label}>
                      Votre contribution
                    </Text>
                    <Text style={s.counter}>
                      {message.length}/2000
                    </Text>
                  </View>

                  <TextInput
                    style={[s.input, s.textarea]}
                    placeholder="Exprimez votre avis, votre idée ou votre proposition..."
                    placeholderTextColor="#9AA6B4"
                    value={message}
                    onChangeText={(value) => {
                      setMessage(value);
                      setError('');
                    }}
                    multiline
                    maxLength={2000}
                    textAlignVertical="top"
                    accessibilityLabel="Votre contribution"
                  />
                </View>

                {!!error && (
                  <Text style={s.error} accessibilityRole="alert">
                    {error}
                  </Text>
                )}

                <Pressable
                  style={({ pressed }) => [
                    s.primaryButton,
                    pressed && s.pressed,
                  ]}
                  onPress={validate}
                  accessibilityRole="button"
                >
                  <Text style={s.primaryButtonText}>
                    Prévisualiser mon avis
                  </Text>
                  <ArrowRight size={19} color={C.white} />
                </Pressable>

                <View style={s.privacy}>
                  <MessageSquareText
                    size={18}
                    color={C.muted}
                    strokeWidth={1.7}
                  />
                  <Text style={s.privacyText}>
                    Votre province est associée à votre avis. Les contributions devront être examinées
                    et validées avant leur publication.
                  </Text>
                </View>
              </>
            ) : (
              <View style={s.preview}>
                <View style={s.previewHeader}>
                  <CheckCircle2
                    color={C.navy}
                    size={22}
                  />
                  <Text style={s.previewTitle}>
                    Aperçu de votre avis
                  </Text>
                </View>

                <Text style={s.previewLabel}>
                  PUBLICATION
                </Text>
                <Text style={s.previewValue}>
                  {selectedPublication?.title}
                </Text>

                <View style={s.separator} />

                <Text style={s.previewLabel}>
                  AUTEUR
                </Text>
                <Text style={s.previewValue}>
                  {anonymous ? 'Anonyme' : name.trim()}
                </Text>

                <View style={s.separator} />

                <Text style={s.previewLabel}>
                  CONTRIBUTION
                </Text>
                <Text style={s.previewMessage}>
                  {message.trim()}
                </Text>


{submitted ? (
  <View style={s.notice}>
    <Text style={s.previewTitle}>
      Avis reçu avec succès
    </Text>

    <Text style={s.noticeText}>
      Votre contribution a été enregistrée.
      Elle sera examinée avant toute publication.
    </Text>

    <Text selectable style={s.receipt}>
      Référence : {receiptId}
    </Text>
    <Pressable style={s.editButton} onPress={() => {
      setSelectedPublication(null);
      setMessage(''); setAnonymous(false); setPreview(false); setSubmitted(false); setReceiptId(''); setError('');
    }}>
      <Text style={s.editText}>Donner un nouvel avis</Text>
    </Pressable>
  </View>
) : (
  <>
    <View style={s.notice}>
      <Text style={s.noticeText}>
        Vérifiez votre contribution avant
        de confirmer son envoi.
        Elle sera soumise à modération.
      </Text>
    </View>

    {!!error && (
      <Text style={s.error} accessibilityRole="alert">
        {error}
      </Text>
    )}

    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: sending }}
      disabled={sending}
      onPress={submitAvis}
      style={[
        s.primaryButton,
        { marginTop: 20 },
        sending && { opacity: 0.65 },
      ]}
    >
      {sending ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <Text style={s.primaryButtonText}>
          Envoyer mon avis
        </Text>
      )}
    </Pressable>
  </>
)}


{!submitted && (
  <Pressable
    accessibilityRole="button"
    style={s.editButton}
    disabled={sending}
    onPress={() => {
      setError('');
      setPreview(false);
    }}
  >
    <ArrowLeft size={18} color={C.navy} />
    <Text style={s.editText}>
      Modifier mon avis
    </Text>
  </Pressable>
)}
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  safe: {
    flex: 1,
    backgroundColor: C.background,
  },
  scroll: {
    paddingTop: 26,
    paddingBottom: 45,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 640,
  },
  overline: {
    color: C.gold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.3,
    marginBottom: 10,
  },
  title: {
    color: C.navy,
    fontSize: 30,
    fontWeight: '800',
    marginBottom: 10,
  },
  subtitle: {
    color: C.muted,
    fontSize: 14,
    lineHeight: 23,
    marginBottom: 28,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.white,
    padding: 15,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 25,
    gap: 12,
  },
  optionIcon: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#EDF2F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: {
    flex: 1,
  },
  optionTitle: {
    color: C.navy,
    fontSize: 14,
    fontWeight: '700',
  },
  optionDescription: {
    color: C.muted,
    fontSize: 12,
    marginTop: 5,
  },
  field: {
    marginBottom: 21,
  },
  fieldHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    color: C.navy,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 10,
  },
  counter: {
    color: C.muted,
    fontSize: 11,
    marginBottom: 10,
  },
  input: {
    color: C.navy,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 11,
    minHeight: 52,
    paddingHorizontal: 15,
    paddingVertical: 13,
    fontSize: 15,
  },
  textarea: {
    minHeight: 190,
    lineHeight: 23,
    paddingTop: 16,
  },
  error: {
    color: C.error,
    fontSize: 13,
    marginBottom: 15,
  },
  primaryButton: {
    minHeight: 54,
    borderRadius: 12,
    backgroundColor: C.navy,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 16,
  },
  primaryButtonText: {
    color: C.white,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
  privacy: {
    marginTop: 22,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  privacyText: {
    flex: 1,
    color: C.muted,
    fontSize: 12,
    lineHeight: 20,
  },
  preview: {
    backgroundColor: C.white,
    padding: 22,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 15,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 28,
  },
  previewTitle: {
    color: C.navy,
    fontSize: 18,
    fontWeight: '800',
  },
  previewLabel: {
    color: C.gold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  previewValue: {
    color: C.navy,
    fontSize: 15,
    fontWeight: '600',
  },
  separator: {
    height: 1,
    backgroundColor: C.border,
    marginVertical: 23,
  },
  previewMessage: {
    color: C.navy,
    fontSize: 15,
    lineHeight: 25,
  },
  notice: {
    backgroundColor: '#EDF2F6',
    padding: 15,
    borderRadius: 10,
    marginTop: 25,
  },
  noticeText: {
    color: '#61738A',
    fontSize: 12,
    lineHeight: 20,
  },
  editButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    gap: 10,
  },
  editText: {
    color: C.navy,
    fontSize: 14,
    fontWeight: '700',
  },
  receipt: {
    marginTop: 14,
    color: C.navy,
    fontSize: 11,
    lineHeight: 19,
  },
});

