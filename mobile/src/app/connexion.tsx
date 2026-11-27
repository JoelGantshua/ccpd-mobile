import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, LogIn, LogOut, UserRound } from 'lucide-react-native';

import {
  CCPDUser,
  getCurrentUser,
  loginCCPD,
  logoutCCPD,
} from '../lib/auth-session';

const NAVY = '#102B48';

export default function ConnexionScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [user, setUser] = useState<CCPDUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch(() => {
        if (active) setMessage('Impossible de vérifier la session.');
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = async () => {
    if (!email.trim() || !password) {
      setMessage('Veuillez saisir votre e-mail et votre mot de passe.');
      return;
    }

    setBusy(true);
    setMessage('');

    try {
      const currentUser = await loginCCPD(email, password);
      setUser(currentUser);
      setPassword('');
      router.replace('/(tabs)');
    } catch {
      setMessage(
        'Connexion impossible. Vérifiez vos identifiants ou l’activation de votre compte.',
      );
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    setBusy(true);
    setMessage('');

    try {
      await logoutCCPD();
      setUser(null);
    } catch {
      Alert.alert(
        'Information',
        'La déconnexion locale a été effectuée.',
      );
      setUser(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable
          onPress={() =>
            router.canGoBack()
              ? router.back()
              : router.replace('/explorer')
          }
          style={styles.back}
          accessibilityRole="button"
        >
          <ArrowLeft size={21} color={NAVY} />
          <Text style={styles.backText}>Retour</Text>
        </Pressable>

        <Text style={styles.headerTitle}>Mon compte CCPD</Text>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.iconBox}>
            <UserRound size={34} color={NAVY} />
          </View>

          {checking ? (
            <ActivityIndicator size="large" color={NAVY} />
          ) : user ? (
            <>
              <Text style={styles.title}>Bienvenue !</Text>
              <Text style={styles.subtitle}>
                Vous êtes connecté à votre compte CCPD.
              </Text>

              <View style={styles.profile}>
                <Text style={styles.profileLabel}>Nom du membre</Text>
                <Text style={styles.profileValue}>
                  {user.fullName}
                </Text>

                <Text style={styles.profileLabel}>Rôle</Text>
                <Text style={styles.profileValue}>
                  {user.role}
                </Text>
              </View>

              <Pressable
                style={[styles.button, busy && styles.disabled]}
                onPress={logout}
                disabled={busy}
                accessibilityRole="button"
              >
                <LogOut size={19} color="#FFFFFF" />
                <Text style={styles.buttonText}>
                  {busy ? 'Déconnexion...' : 'Se déconnecter'}
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.title}>Connexion CCPD</Text>
              <Text style={styles.subtitle}>
                Connectez-vous pour participer aux activités
                et donner votre avis.
              </Text>

              <Text style={styles.label}>Adresse e-mail</Text>
              <TextInput
                style={styles.input}
                placeholder="nom@exemple.com"
                placeholderTextColor="#8793A0"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                value={email}
                onChangeText={setEmail}
                editable={!busy}
              />

              <Text style={styles.label}>Mot de passe</Text>
              <TextInput
                style={styles.input}
                placeholder="Votre mot de passe"
                placeholderTextColor="#8793A0"
                secureTextEntry
                autoComplete="password"
                value={password}
                onChangeText={setPassword}
                editable={!busy}
              />

              <Pressable disabled={busy} accessibilityRole="button" onPress={() => router.push('/mot-de-passe-oublie')} style={{ paddingVertical: 12 }}>
                <Text style={{ color: NAVY, fontWeight: '700' }}>Mot de passe oublié ?</Text>
              </Pressable>

              {!!message && (
                <Text style={styles.error}>{message}</Text>
              )}

              <Pressable
                style={[styles.button, busy && styles.disabled]}
                onPress={login}
                disabled={busy}
                accessibilityRole="button"
              >
                {busy ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <LogIn size={19} color="#FFFFFF" />
                )}
                <Text style={styles.buttonText}>
                  {busy ? 'Connexion...' : 'Se connecter'}
                </Text>
              </Pressable>

              <Pressable
  onPress={() => router.push('/inscription')}
  style={{ paddingVertical: 18, alignItems: 'center' }}
>
  <Text style={{ color: NAVY, fontWeight: '800', fontSize: 15 }}>
    Pas encore de compte ? S'inscrire
  </Text>
</Pressable>

<Text style={styles.hint}>
  Connexion Google disponible prochainement.
</Text>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F7F8FA',
  },
  flex: {
    flex: 1,
  },
  header: {
    minHeight: 62,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E4E9EF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 12,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 44,
  },
  backText: {
    color: NAVY,
    fontWeight: '700',
  },
  headerTitle: {
    color: NAVY,
    fontSize: 16,
    fontWeight: '800',
  },
  content: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 44,
  },
  iconBox: {
    width: 70,
    height: 70,
    borderRadius: 22,
    backgroundColor: '#E8EFF6',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 24,
  },
  title: {
    color: NAVY,
    fontSize: 25,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    color: '#718093',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  label: {
    color: NAVY,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: '#D7E0E9',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 15,
    marginBottom: 18,
    color: NAVY,
    fontSize: 15,
  },
  button: {
    backgroundColor: NAVY,
    minHeight: 54,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 12,
  },
  disabled: {
    opacity: 0.65,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  error: {
    color: '#B42318',
    fontSize: 13,
    marginBottom: 12,
    textAlign: 'center',
  },
  hint: {
    color: '#8793A0',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 26,
  },
  profile: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 20,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: '#E4E9EF',
  },
  profileLabel: {
    color: '#718093',
    fontSize: 12,
    marginBottom: 5,
  },
  profileValue: {
    color: NAVY,
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 18,
  },
});

