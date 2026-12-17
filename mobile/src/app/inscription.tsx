import { KeyboardAwareScreen } from '../ui/KeyboardAwareScreen';
import { translateError } from '../ui/auth-errors';
import { useLanguage } from '../ui/language';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, ChevronDown } from 'lucide-react-native';
import { apiRequest, ApiError } from '../lib/api';

const NAVY = '#0A2545';

type Province = {
  id: string;
  name: string;
};

type ProvinceResponse =
  | Province[]
  | { data: Province[] }
  | { value: Province[] };

export default function InscriptionScreen() {
  const { t } = useLanguage();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [provinceId, setProvinceId] = useState('');
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [showProvinces, setShowProvinces] = useState(false);
  const [loadingProvinces, setLoadingProvinces] = useState(true);
  const [provinceError, setProvinceError] = useState('');
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [registered, setRegistered] = useState(false);

  useEffect(() => {
    let active = true;

    setLoadingProvinces(true);
    setProvinceError('');
    async function loadProvinces() {
      try {
        const response = await apiRequest<ProvinceResponse>(
          '/api/v1/provinces',
        );

        const items = Array.isArray(response)
          ? response
          : 'data' in response ? response.data : response.value;

        if (!Array.isArray(items)) {
          throw new Error('Format des provinces invalide');
        }

        const valid = items.filter((item) => item && typeof item.id === 'string' && typeof item.name === 'string');
        if (!valid.length) throw new Error('Liste vide');
        if (active) setProvinces(valid);
      } catch {
        if (active) {
          setProvinces([]);
          setProvinceId('');
          setProvinceError('Impossible de charger les provinces. Vérifiez votre connexion.');
        }
      } finally {
        if (active) setLoadingProvinces(false);
      }
    }

    void loadProvinces();

    return () => {
      active = false;
    };
  }, [reload]);

  const selectedProvince = provinces.find(
    (province) => province.id === provinceId,
  );

  const register = async () => {
    setError('');

    if (fullName.trim().length < 2) {
      setError('Veuillez saisir votre nom complet.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Adresse e-mail invalide.');
      return;
    }

    if (
      Array.from(password).length < 12 ||
      Array.from(password).length > 128
    ) {
      setError('Le mot de passe doit contenir 12 à 128 caractères.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    if (!selectedProvince || loadingProvinces) {
      setError('Veuillez sélectionner votre province.');
      return;
    }

    setBusy(true);

    try {
      await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
          provinceId,
        }),
      });

      setPassword('');
      setConfirmPassword('');
      setRegistered(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 503) {
        setError(
          'Les inscriptions sont temporairement indisponibles.',
        );
      } else if (err instanceof ApiError && err.status === 409) {
        setError('Cette adresse e-mail est déjà utilisée.');
      } else {
        setError(
          'Inscription impossible. Vérifiez les informations et réessayez.',
        );
      }
    } finally {
      setBusy(false);
    }
  };

  if (registered) {
    return (
      <SafeAreaView style={styles.safe}>
      <View style={{alignItems:"flex-end",paddingHorizontal:16}}><LanguageSwitcher /></View>
        <View style={styles.success}>
          <Text style={styles.title}>{t("Inscription enregistrée !","Usajili umepokelewa!")}</Text>
          <Text style={styles.description}>{t("Consultez votre messagerie pour vérifier votre adresse e-mail. Votre compte sera activé après vérification de votre adresse e-mail.","Angalia barua pepe yako. Akaunti yako itaamilishwa baada ya kuthibitisha barua pepe.")}</Text>


          <Pressable
  style={styles.button}
  onPress={() =>
    router.push({
      pathname: '/verification-email' as any,
      params: { email: email.trim().toLowerCase() },
    })
  }
>
  <Text style={styles.buttonText}>{t("Vérifier mon adresse e-mail","Thibitisha barua pepe yangu")}</Text>
</Pressable>
          <Pressable
            style={styles.button}
            onPress={() => router.replace('/connexion')}
          >
            <Text style={styles.buttonText}>{t("Retour à la connexion","Rudi kwenye kuingia")}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={{alignItems:"flex-end",paddingHorizontal:16}}><LanguageSwitcher /></View>
      <KeyboardAwareScreen
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          style={styles.back}
          onPress={() => router.back()}
        >
          <ArrowLeft color={NAVY} size={21} />
          <Text style={styles.backText}>{t("Retour","Rudi")}</Text>
        </Pressable>

        <Text style={styles.title}>{t("Créer un compte CCPD","Fungua akaunti ya CCPD")}</Text>
        <Text style={styles.description}>{t("Rejoignez l'espace numérique CCPD Bloc Est.","Jiunge na CCPD Bloc Est.")}</Text>

        <Text style={styles.label}>{t("Nom complet","Jina kamili")}</Text>
        <TextInput
          style={styles.input}
          value={fullName}
          onChangeText={setFullName}
          placeholder={t("Votre nom complet","Jina lako kamili")}
          autoCapitalize="words"
          editable={!busy}
        />

        <Text style={styles.label}>{t("Adresse e-mail","Barua pepe")}</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="nom@exemple.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          editable={!busy}
        />

        <Text style={styles.label}>{t("Province","Mkoa")}</Text>
        <Pressable
          style={styles.provinceButton}
          onPress={() => { Keyboard.dismiss(); setShowProvinces(true); }}
          disabled={busy || loadingProvinces || !provinces.length}
        >
          <Text style={styles.provinceText}>
            {loadingProvinces
              ? t("Chargement des provinces...","Inapakia mikoa...")
              : selectedProvince?.name ?? t("Choisir une province","Chagua mkoa")}
          </Text>
          <ChevronDown color={NAVY} size={20} />
        </Pressable>

        {!!provinceError && (
          <View>
            <Text style={styles.error}>{translateError(provinceError, t)}</Text>
            <Pressable style={styles.loginLink} onPress={() => setReload(n => n + 1)} disabled={loadingProvinces || busy}>
              <Text style={styles.linkText}>{t("Réessayer le chargement","Jaribu kupakia tena")}</Text>
            </Pressable>
          </View>
        )}
        <Modal visible={showProvinces} transparent animationType="fade" onRequestClose={() => setShowProvinces(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalPanel}>
              <Text style={styles.title}>{t("Choisir une province","Chagua mkoa")}</Text>
              <ScrollView keyboardShouldPersistTaps="always" style={{ maxHeight: 360 }}>
                {provinces.map(province => (
                  <Pressable key={province.id} style={styles.provinceItem} accessibilityRole="button" accessibilityState={{ selected: provinceId === province.id }} onPress={() => {
                    setProvinceId(province.id);
                    setShowProvinces(false);
                    setError('');
                  }}>
                    <Text style={styles.provinceText}>{province.name}{provinceId === province.id ? ' ✓' : ''}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              <Pressable style={styles.loginLink} onPress={() => setShowProvinces(false)}>
                <Text style={styles.linkText}>{t("Annuler","Ghairi")}</Text>
              </Pressable>
            </View>
          </View>
        </Modal>

        <Text style={styles.label}>{t("Mot de passe","Nenosiri")}</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder={t("12 caractères minimum","Angalau herufi 12")}
          secureTextEntry
          autoComplete="new-password"
          editable={!busy}
        />

        <Text style={styles.label}>{t("Confirmer le mot de passe","Thibitisha nenosiri")}</Text>
        <TextInput
          style={styles.input}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder={t("Confirmer le mot de passe","Thibitisha nenosiri")}
          secureTextEntry
          editable={!busy}
        />

        {!!error && <Text style={styles.error}>{translateError(error, t)}</Text>}

        <Pressable
          style={[styles.button, busy && styles.disabled]}
          onPress={register}
          disabled={busy || loadingProvinces || !provinces.length}
        >
          {busy ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>{t("Créer mon compte","Fungua akaunti yangu")}</Text>
          )}
        </Pressable>

        <Pressable
          style={styles.loginLink}
          onPress={() => router.replace('/connexion')}
        >
          <Text style={styles.linkText}>{t("Déjà membre ? Se connecter","Tayari mwanachama? Ingia")}</Text>
        </Pressable>
      </KeyboardAwareScreen>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  content: {
    padding: 24,
    paddingBottom: 50,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 28,
  },
  backText: {
    color: NAVY,
    fontWeight: '700',
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    color: NAVY,
    textAlign: 'center',
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    lineHeight: 23,
    color: '#657487',
    textAlign: 'center',
    marginBottom: 28,
  },
  label: {
    color: NAVY,
    fontWeight: '700',
    marginBottom: 8,
  },
  input: {
    height: 52,
    backgroundColor: '#FFFFFF',
    borderColor: '#D7E0E9',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 15,
    marginBottom: 18,
    color: NAVY,
    fontSize: 15,
  },
  provinceButton: {
    minHeight: 52,
    backgroundColor: '#FFFFFF',
    borderColor: '#D7E0E9',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 15,
    marginBottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 },
  modalPanel: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 20, width: '100%', maxWidth: 480, alignSelf: 'center', maxHeight: '85%' },
  provinceList: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D7E0E9',
    borderRadius: 12,
    marginBottom: 18,
    maxHeight: 230,
    overflow: 'hidden',
  },
  provinceItem: {
    paddingHorizontal: 15,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#EDF0F4',
  },
  provinceText: {
    color: NAVY,
    fontSize: 14,
  },
  button: {
    minHeight: 55,
    backgroundColor: NAVY,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 16,
  },
  disabled: {
    opacity: 0.6,
  },
  error: {
    color: '#B42318',
    textAlign: 'center',
    marginVertical: 10,
  },
  loginLink: {
    padding: 20,
    alignItems: 'center',
  },
  linkText: {
    color: NAVY,
    fontWeight: '700',
  },
  success: {
    flex: 1,
    justifyContent: 'center',
    padding: 30,
  },
});
