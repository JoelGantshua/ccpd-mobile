import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardAwareScreen } from '../ui/KeyboardAwareScreen';
import { OtpInput } from '../ui/OtpInput';
import { translateError } from '../ui/auth-errors';
import { useLanguage } from '../ui/language';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { apiRequest } from '../lib/api';

export default function VerificationEmailScreen() {
  const { t } = useLanguage();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');

  const verify = async () => {
    if (busy) return;

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Adresse e-mail invalide.');
      return;
    }

    if (!/^\d{6}$/.test(code)) {
      setError('Saisissez le code a 6 chiffres.');
      return;
    }

    setBusy(true);
    setError('');

    try {
      const result = await apiRequest<{ verified: boolean }>(
        '/auth/verify-email',
        {
          method: 'POST',
          body: JSON.stringify({
            email: normalizedEmail,
            code,
          }),
        },
      );

      if (result.verified === true) {
        setVerified(true);
        setCode('');
      } else {
        setError('Verification non confirmee.');
      }
    } catch {
      setError('Code incorrect, expire ou verification indisponible.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{flex:1,backgroundColor:"#F5F7FA"}}>
      <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center",paddingHorizontal:16}}><Pressable onPress={()=>router.canGoBack()?router.back():router.replace("/connexion")} style={{minHeight:48,justifyContent:"center"}}><Text>{t("Retour","Rudi")}</Text></Pressable><LanguageSwitcher /></View>
      <KeyboardAwareScreen contentContainerStyle={styles.container}>
      <Text style={styles.title}>{t("Verification de l'e-mail","Thibitisha barua pepe")}</Text>

      {verified ? (
        <>
          <Text style={styles.message}>{t("Adresse e-mail vérifiée avec succès. Votre compte est activé. Vous pouvez maintenant vous connecter.","Barua pepe imethibitishwa. Akaunti yako imeamilishwa. Unaweza kuingia sasa.")}</Text>
          <Pressable
            style={styles.button}
            onPress={() => router.replace('/connexion')}
          >
            <Text style={styles.buttonText}>{t("Retour a la connexion","Rudi kwenye kuingia")}</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Text style={styles.message}>{t("Saisissez le code a 6 chiffres recu par e-mail.","Ingiza msimbo wa tarakimu sita uliotumwa kwa barua pepe.")}</Text>

          <TextInput
            style={styles.input}
            placeholder={t("Adresse e-mail","Barua pepe")}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            editable={!busy}
          />

          <OtpInput value={code} onChange={setCode} disabled={busy} />

          {!!error && (
            <Text style={styles.error}>{translateError(error, t)}</Text>
          )}

          <Pressable
            style={styles.button}
            onPress={verify}
            disabled={busy}
          >
            {busy ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>{t("Verifier mon adresse","Thibitisha barua pepe yangu")}</Text>
            )}
          </Pressable>
        </>
      )}
    </KeyboardAwareScreen>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F5F7FA',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 20,
    color: '#0A2545',
  },
  message: {
    fontSize: 15,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: 24,
    color: '#344054',
  },
  input: {
    height: 54,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D7E0E9',
    borderRadius: 12,
    paddingHorizontal: 15,
    marginBottom: 15,
  },
  button: {
    backgroundColor: '#0A2545',
    padding: 17,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  error: {
    color: '#B42318',
    textAlign: 'center',
    marginBottom: 15,
  },
});
