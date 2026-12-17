import { View } from 'react-native';
import { OtpInput } from '../ui/OtpInput';
import { translateError } from '../ui/auth-errors';
import { useLanguage } from '../ui/language';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ApiError, apiRequest } from '../lib/api';

const NAVY = '#0A2545';
export default function PasswordResetScreen() {
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [stage, setStage] = useState<'email' | 'code' | 'done'>('email');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [deadline, setDeadline] = useState(0);
  const [now, setNow] = useState(Date.now());
  const lock = useRef(false);
  const remaining = Math.max(0, Math.ceil((deadline - now) / 1000));
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const request = async () => {
    if (lock.current || Date.now() < deadline) return;
    const address = email.trim().toLowerCase();
    if (address.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError('Adresse e-mail invalide.'); return;
    }
    lock.current = true; setBusy(true); setError('');
    try {
      await apiRequest('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email: address }) });
      setEmail(address); setCode(''); setStage('code');
      setNow(Date.now()); setDeadline(Date.now() + 300000);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Demande indisponible. Réessayez.');
    } finally { lock.current = false; setBusy(false); }
  };
  const reset = async () => {
    if (lock.current) return;
    if (!/^\d{6}$/.test(code)) { setError('Saisissez les six chiffres du code.'); return; }
    if (Array.from(password).length < 12 || Array.from(password).length > 128 || password.includes('\0')) {
      setError('Utilisez un mot de passe de 12 à 128 caractères.'); return;
    }
    if (password !== confirmation) { setError('Les mots de passe ne correspondent pas.'); return; }
    lock.current = true; setBusy(true); setError('');
    try {
      await apiRequest('/auth/reset-password', { method: 'POST', body: JSON.stringify({ email, code, password }) });
      setCode(''); setPassword(''); setConfirmation(''); setStage('done');
    } catch (e) {
      setError(e instanceof ApiError && e.status === 401 ? 'Code incorrect, expiré ou inutilisable. Demandez un nouveau code si nécessaire.' : e instanceof ApiError ? e.message : 'Réinitialisation indisponible.');
    } finally { lock.current = false; setBusy(false); }
  };
  return <SafeAreaView style={styles.safe}>
    <View style={{alignItems:"flex-end",paddingHorizontal:16}}><LanguageSwitcher /></View>
    <KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Pressable disabled={busy} accessibilityRole="button" onPress={() => router.replace('/connexion')}><Text style={styles.link}>{t("Retour à la connexion","Rudi kwenye kuingia")}</Text></Pressable>
        <Text style={styles.title}>{stage === 'done' ? t("Mot de passe modifié","Nenosiri limebadilishwa") : t("Mot de passe oublié ?","Umesahau nenosiri?")}</Text>
        {stage === 'done' ? <>
          <Text style={styles.info}>{t("Votre mot de passe a été modifié. Connectez-vous avec votre nouveau mot de passe.","Nenosiri lako limebadilishwa. Ingia kwa nenosiri jipya.")}</Text>
          <Pressable style={styles.button} onPress={() => router.replace('/connexion')}><Text style={styles.white}>{t("Se connecter","Ingia")}</Text></Pressable>
        </> : <>
          <Text style={styles.info}>{stage === 'email' ? t("Saisissez l’adresse e-mail de votre compte.","Ingiza barua pepe ya akaunti yako.") : t("Si votre compte est éligible, un code pourra être envoyé. Vérifiez aussi les courriers indésirables. Le code est valable 10 minutes après son émission.","Ikiwa akaunti yako inastahili, msimbo unaweza kutumwa. Angalia pia barua taka. Msimbo unatumika kwa dakika 10.")}</Text>
          <Text style={styles.label}>{t("Adresse e-mail","Barua pepe")}</Text>
          <TextInput style={styles.input} accessibilityLabel={t("Adresse e-mail","Barua pepe")} value={email} onChangeText={setEmail} editable={!busy && stage === 'email'} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" maxLength={254} />
          {stage === 'code' && <>
            <Text style={styles.label}>{t("Code à six chiffres","Msimbo wa tarakimu sita")}</Text>
            <OtpInput value={code} onChange={setCode} disabled={busy} />
            <Text style={styles.label}>{t("Nouveau mot de passe (12 à 128 caractères)","Nenosiri jipya (herufi 12 hadi 128)")}</Text>
            <TextInput style={styles.input} accessibilityLabel={t("Nouveau mot de passe","Nenosiri jipya")} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="new-password" editable={!busy} />
            <Text style={styles.label}>{t("Confirmer le mot de passe","Thibitisha nenosiri")}</Text>
            <TextInput style={styles.input} accessibilityLabel={t("Confirmer le mot de passe","Thibitisha nenosiri")} value={confirmation} onChangeText={setConfirmation} secureTextEntry autoCapitalize="none" autoCorrect={false} editable={!busy} />
          </>}
          {!!error && <Text accessibilityLiveRegion="polite" style={styles.error}>{translateError(error, t)}</Text>}
          <Pressable accessibilityRole="button" disabled={busy || (stage === 'email' && remaining > 0)} style={[styles.button, busy && styles.disabled]} onPress={stage === 'email' ? request : reset}>
            {busy ? <ActivityIndicator color="white" /> : <Text style={styles.white}>{stage === 'email' ? t("Demander un code","Omba msimbo") : t("Modifier mon mot de passe","Badilisha nenosiri langu")}</Text>}
          </Pressable>
          {stage === 'code' && <Pressable accessibilityRole="button" disabled={busy || remaining > 0} onPress={request}><Text style={[styles.link, remaining > 0 && styles.disabled]}>{remaining > 0 ? `${t("Renvoyer dans","Tuma tena baada ya")} ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}` : t("Renvoyer le code","Tuma msimbo tena")}</Text></Pressable>}
        </>}
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F5F7FA' }, content: { flexGrow: 1, padding: 24, paddingTop: 32 },
  title: { color: NAVY, fontSize: 25, fontWeight: '800', marginVertical: 24 }, info: { color: '#344054', lineHeight: 23, marginBottom: 24 },
  label: { color: NAVY, fontWeight: '700', marginBottom: 8 }, input: { minHeight: 52, backgroundColor: '#FFFFFF', borderColor: '#D7E0E9', borderWidth: 1, borderRadius: 12, paddingHorizontal: 15, marginBottom: 18, color: NAVY },
  button: { backgroundColor: NAVY, minHeight: 54, borderRadius: 12, alignItems: 'center', justifyContent: 'center', padding: 12 }, white: { color: '#FFFFFF', fontWeight: '800', textAlign: 'center' },
  link: { color: NAVY, fontWeight: '700', paddingVertical: 16 }, disabled: { opacity: 0.55 }, error: { color: '#B42318', marginBottom: 14 },
});
