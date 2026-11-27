import React, { useRef, useState } from 'react';
import { apiRequest } from '../../lib/api';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  FileText,
  MapPin,
  X,
} from 'lucide-react-native';

const C = {
  navy: '#102B48',
  gold: '#B69762',
  bg: '#F7F8FA',
  white: '#FFFFFF',
  muted: '#758497',
  border: '#E4E9EF',
  error: '#B42318',
};

const PROVINCES = [
  'Bas-Uele',
  'Haut-Uele',
  'Ituri',
  'Maniema',
  'Nord-Kivu',
  'Sud-Kivu',
  'Tanganyika',
  'Tshopo',
] as const;

export default function ParticiperScreen() {
  const { width } = useWindowDimensions();
  const tablet = width >= 768;

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [province, setProvince] = useState('');
  const [motivation, setMotivation] = useState('');

  const [provinceModal, setProvinceModal] = useState(false);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
const [submitted, setSubmitted] = useState(false);
const [receiptId, setReceiptId] = useState('');
const submittingRef = useRef(false);

  const validate = () => {
    const normalizedEmail = email.trim();

    if (fullName.trim().length < 2) {
      setError('Veuillez renseigner votre nom complet.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Veuillez saisir une adresse e-mail valide.');
      return;
    }

    if (!PROVINCES.some((item) => item === province)) {
      setError('Veuillez sélectionner votre province.');
      return;
    }

    if (motivation.trim().length < 20) {
      setError(
        'Votre motivation doit contenir au moins 20 caractères.',
      );
      return;
    }

    setError('');
    setPreview(true);
  };

  const fieldChanged = (setter: (value: string) => void) => {
    return (value: string) => {
      setter(value);
      setError('');
    };
  };


  const submitParticipation = async () => {
    if (submittingRef.current || submitted) return;
  
    submittingRef.current = true;
    setSending(true);
    setError('');
  
    try {
      const result = await apiRequest<{
        success: boolean;
        message: string;
        participation: {
          id: string;
          status: string;
          createdAt: string;
        };
      }>('/participations', {
        method: 'POST',
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim() || undefined,
          province,
          motivation: motivation.trim(),
        }),
      });
  
      if (
        !result.success ||
        !result.participation?.id ||
        result.participation.status !== 'PENDING'
      ) {
        throw new Error(
          'La confirmation de votre demande est indisponible.',
        );
      }
  
      setReceiptId(result.participation.id);
      setSubmitted(true);
      setFullName('');
      setEmail('');
      setPhone('');
      setProvince('');
      setMotivation('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de transmettre votre demande.',
      );
    } finally {
      submittingRef.current = false;
      setSending(false);
    }
  };
  

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[
            s.scroll,
            { paddingHorizontal: tablet ? 32 : 20 },
          ]}
        >
          <View style={s.container}>
            <Text style={s.overline}>ESPACE CITOYEN</Text>

            <Text style={s.title}>Participer</Text>

            <Text style={s.subtitle}>
              Exprimez votre volonté de participer aux
              initiatives du CCPD Bloc Est RDC.
            </Text>

            {submitted ? (
  <View style={s.preview}>
    <View style={{ alignItems: 'center', marginBottom: 20 }}>
      <View
        style={{
          width: 76,
          height: 76,
          borderRadius: 38,
          backgroundColor: '#E8F3EC',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 18,
        }}
      >
        <Check size={38} color="#237A45" />
      </View>

      <Text style={s.previewTitle}>
        Demande transmise
      </Text>

      <Text
        style={[
          s.previewSubtitle,
          { textAlign: 'center', marginTop: 10 },
        ]}
      >
        Merci pour votre engagement. Votre demande
        a bien été enregistrée et sera examinée
        par l'équipe du CCPD.
      </Text>
    </View>

    <View style={s.previewRow}>
      <Text style={s.previewLabel}>
        Référence de votre demande
      </Text>

      <Text selectable style={s.previewValue}>
        {receiptId}
      </Text>
    </View>

    <View style={s.infoNotice}>
      <Text style={s.infoNoticeText}>
        Statut : En attente de traitement.
        Conservez votre référence.
      </Text>
    </View>

    <Pressable
      accessibilityRole="button"
      style={s.primaryButton}
      onPress={() => {
        setPreview(false);
        setReceiptId('');
        setError('');
        setSubmitted(false);
      }}
    >
      <Text style={s.primaryButtonText}>
        Terminer
      </Text>
      <Check size={19} color={C.white} />
    </Pressable>
  </View>
) : !preview ? (

              <>
                <Text style={s.sectionTitle}>
                  Vos coordonnées
                </Text>

                <View style={s.field}>
                  <Text style={s.label}>Nom complet *</Text>
                  <TextInput
                    style={s.input}
                    placeholder="Nom et prénom"
                    placeholderTextColor="#9BA7B5"
                    value={fullName}
                    onChangeText={fieldChanged(setFullName)}
                    autoCapitalize="words"
                    autoComplete="name"
                    returnKeyType="next"
                    maxLength={120}
                    accessibilityLabel="Nom complet"
                  />
                </View>

                <View style={s.field}>
                  <Text style={s.label}>Adresse e-mail *</Text>
                  <TextInput
                    style={s.input}
                    placeholder="nom@exemple.com"
                    placeholderTextColor="#9BA7B5"
                    value={email}
                    onChangeText={fieldChanged(setEmail)}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    maxLength={254}
                    accessibilityLabel="Adresse e-mail"
                  />
                </View>

                <View style={s.field}>
                  <Text style={s.label}>
                    Téléphone
                    <Text style={s.optional}>  (facultatif)</Text>
                  </Text>
                  <TextInput
                    style={s.input}
                    placeholder="+243 ..."
                    placeholderTextColor="#9BA7B5"
                    value={phone}
                    onChangeText={fieldChanged(setPhone)}
                    keyboardType="phone-pad"
                    autoComplete="tel"
                    maxLength={25}
                    accessibilityLabel="Numéro de téléphone"
                  />
                </View>

                <Text style={s.sectionTitle}>
                  Votre participation
                </Text>

                <View style={s.field}>
                  <Text style={s.label}>Province *</Text>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Choisir une province"
                    onPress={() => setProvinceModal(true)}
                    style={({ pressed }) => [
                      s.provinceSelector,
                      pressed && s.pressed,
                    ]}
                  >
                    <MapPin
                      size={19}
                      color={C.navy}
                      strokeWidth={1.7}
                    />

                    <Text
                      style={[
                        s.selectorText,
                        !province && s.placeholder,
                      ]}
                    >
                      {province || 'Sélectionner une province'}
                    </Text>

                    <ChevronDown size={19} color={C.muted} />
                  </Pressable>
                </View>

                <View style={s.field}>
                  <View style={s.fieldHeading}>
                    <Text style={s.label}>
                      Votre motivation *
                    </Text>

                    <Text style={s.counter}>
                      {motivation.length}/1500
                    </Text>
                  </View>

                  <TextInput
                    style={[s.input, s.textarea]}
                    placeholder="Expliquez votre motivation et la manière dont vous souhaitez contribuer..."
                    placeholderTextColor="#9BA7B5"
                    value={motivation}
                    onChangeText={fieldChanged(setMotivation)}
                    multiline
                    textAlignVertical="top"
                    maxLength={1500}
                    accessibilityLabel="Motivation"
                  />
                </View>

                <View style={s.attachmentNotice}>
                  <FileText
                    size={19}
                    color={C.muted}
                    strokeWidth={1.7}
                  />

                  <View style={s.attachmentCopy}>
                    <Text style={s.attachmentTitle}>
                      Pièces jointes
                    </Text>
                    <Text style={s.attachmentDescription}>
                      L'ajout sécurisé des documents sera
                      disponible lors de l'intégration du service.
                    </Text>
                  </View>
                </View>

                {!!error && (
                  <Text
                    style={s.error}
                    accessibilityRole="alert"
                  >
                    {error}
                  </Text>
                )}

                <Pressable
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    s.primaryButton,
                    pressed && s.pressed,
                  ]}
                  onPress={validate}
                >
                  <Text style={s.primaryButtonText}>
                    Vérifier ma demande
                  </Text>

                  <ArrowRight size={19} color={C.white} />
                </Pressable>

                <Text style={s.footnote}>
                  Les champs marqués d'un * sont obligatoires.
                  Aucune donnée n'est envoyée pendant cette
                  phase de développement.
                </Text>
              </>
            ) : (
              <View style={s.preview}>
                <Text style={s.previewTitle}>
                  Récapitulatif
                </Text>

                <Text style={s.previewSubtitle}>
                  Vérifiez les informations de votre demande.
                </Text>

                {[
                  ['Nom complet', fullName.trim()],
                  ['E-mail', email.trim()],
                  ['Téléphone', phone.trim() || 'Non renseigné'],
                  ['Province', province],
                  ['Motivation', motivation.trim()],
                ].map(([label, value]) => (
                  <View key={label} style={s.previewRow}>
                    <Text style={s.previewLabel}>{label}</Text>
                    <Text style={s.previewValue}>{value}</Text>
                  </View>
                ))}

                
<View style={s.infoNotice}>
  <Text style={s.infoNoticeText}>
    Vérifiez vos informations avant de transmettre
    votre demande au CCPD.
  </Text>
</View>

{!!error && (
  <Text style={s.error} accessibilityRole="alert">
    {error}
  </Text>
)}

<Pressable
  accessibilityRole="button"
  accessibilityState={{
    disabled: sending,
    busy: sending,
  }}
  disabled={sending}
  onPress={submitParticipation}
  style={({ pressed }) => [
    s.primaryButton,
    pressed && s.pressed,
    sending && { opacity: 0.6 },
  ]}
>
  <Text style={s.primaryButtonText}>
    {sending
      ? 'Transmission en cours...'
      : 'Envoyer ma demande'}
  </Text>

  <ArrowRight size={19} color={C.white} />
</Pressable>

<Pressable
  accessibilityRole="button"
  disabled={sending}
  style={[
    s.backButton,
    sending && { opacity: 0.5 },
  ]}
  onPress={() => {
    setError('');
    setPreview(false);
  }}
>
  <ArrowLeft size={18} color={C.navy} />

  <Text style={s.backText}>
    Modifier ma demande
  </Text>
</Pressable>

              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={provinceModal}
        transparent
        animationType="slide"
        onRequestClose={() => setProvinceModal(false)}
      >
        <View style={s.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setProvinceModal(false)}
            accessibilityLabel="Fermer la sélection"
          />

          <View
            style={[
              s.modalSheet,
              {
                maxWidth: tablet ? 540 : undefined,
              },
            ]}
          >
            <View style={s.modalHeader}>
              <View style={s.modalHandle} />

              <View style={s.modalHeading}>
                <Text style={s.modalTitle}>
                  Choisir une province
                </Text>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Fermer"
                  onPress={() => setProvinceModal(false)}
                  style={s.closeButton}
                >
                  <X size={21} color={C.navy} />
                </Pressable>
              </View>

              <Text style={s.modalSubtitle}>
                Les huit provinces du Bloc Est
              </Text>
            </View>

            <ScrollView
              style={s.modalList}
              contentContainerStyle={s.modalListContent}
            >
              {PROVINCES.map((item) => (
                <Pressable
                  key={item}
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: province === item,
                  }}
                  onPress={() => {
                    setProvince(item);
                    setError('');
                    setProvinceModal(false);
                  }}
                  style={s.provinceRow}
                >
                  <Text
                    style={[
                      s.provinceRowText,
                      province === item && s.selectedRowText,
                    ]}
                  >
                    {item}
                  </Text>

                  {province === item && (
                    <Check
                      size={20}
                      color={C.navy}
                      strokeWidth={2}
                    />
                  )}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safe: {
    flex: 1,
    backgroundColor: C.bg,
  },
  scroll: {
    paddingTop: 25,
    paddingBottom: 50,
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
    fontSize: 30,
    fontWeight: '800',
    color: C.navy,
    marginBottom: 10,
  },
  subtitle: {
    color: C.muted,
    fontSize: 14,
    lineHeight: 23,
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 17,
    color: C.navy,
    fontWeight: '800',
    marginBottom: 20,
    marginTop: 8,
  },
  field: {
    marginBottom: 20,
  },
  label: {
    color: C.navy,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 10,
  },
  optional: {
    color: C.muted,
    fontWeight: '400',
  },
  input: {
    minHeight: 52,
    paddingHorizontal: 15,
    paddingVertical: 13,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 11,
    color: C.navy,
    fontSize: 15,
  },
  textarea: {
    minHeight: 150,
    paddingTop: 16,
    lineHeight: 23,
  },
  fieldHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  counter: {
    color: C.muted,
    fontSize: 11,
    marginBottom: 10,
  },
  provinceSelector: {
    backgroundColor: C.white,
    minHeight: 53,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    gap: 12,
  },
  selectorText: {
    flex: 1,
    fontSize: 15,
    color: C.navy,
  },
  placeholder: {
    color: '#9BA7B5',
  },
  attachmentNotice: {
    backgroundColor: '#EEF2F6',
    borderRadius: 12,
    padding: 15,
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  attachmentCopy: {
    flex: 1,
  },
  attachmentTitle: {
    color: C.navy,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 5,
  },
  attachmentDescription: {
    color: C.muted,
    fontSize: 12,
    lineHeight: 19,
  },
  error: {
    color: C.error,
    fontSize: 13,
    marginBottom: 15,
  },
  primaryButton: {
    backgroundColor: C.navy,
    minHeight: 54,
    borderRadius: 12,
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
  footnote: {
    color: C.muted,
    fontSize: 11,
    lineHeight: 19,
    marginTop: 18,
  },
  preview: {
    backgroundColor: C.white,
    padding: 22,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 15,
  },
  previewTitle: {
    color: C.navy,
    fontSize: 21,
    fontWeight: '800',
    marginBottom: 7,
  },
  previewSubtitle: {
    color: C.muted,
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 25,
  },
  previewRow: {
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    paddingVertical: 15,
  },
  previewLabel: {
    color: '#9A7B4D',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  previewValue: {
    color: C.navy,
    fontSize: 14,
    lineHeight: 22,
  },
  infoNotice: {
    backgroundColor: '#EEF2F6',
    padding: 15,
    borderRadius: 10,
    marginTop: 24,
  },
  infoNoticeText: {
    color: '#607389',
    fontSize: 12,
    lineHeight: 20,
  },
  backButton: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 15,
    gap: 10,
  },
  backText: {
    color: C.navy,
    fontSize: 14,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10,25,45,0.45)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  modalSheet: {
    backgroundColor: C.white,
    width: '100%',
    maxHeight: '80%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: 'hidden',
  },
  modalHeader: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  modalHandle: {
    width: 39,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D7DEE6',
    alignSelf: 'center',
    marginBottom: 22,
  },
  modalHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    color: C.navy,
    fontSize: 19,
    fontWeight: '800',
  },
  modalSubtitle: {
    color: C.muted,
    fontSize: 12,
    marginTop: 6,
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalList: {
    flexGrow: 0,
  },
  modalListContent: {
    paddingHorizontal: 22,
    paddingBottom: 30,
  },
  provinceRow: {
    minHeight: 55,
    borderBottomWidth: 1,
    borderBottomColor: '#EFF2F5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  provinceRowText: {
    color: '#43566A',
    fontSize: 15,
  },
  selectedRowText: {
    color: C.navy,
    fontWeight: '800',
  },
});
