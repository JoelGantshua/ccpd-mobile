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
    <View style={styles.container}>
      <Text style={styles.title}>Verification de l'e-mail</Text>

      {verified ? (
        <>
          <Text style={styles.message}>
            Adresse e-mail vérifiée avec succès. Votre compte est activé.
            Vous pouvez maintenant vous connecter.
          </Text>
          <Pressable
            style={styles.button}
            onPress={() => router.replace('/connexion')}
          >
            <Text style={styles.buttonText}>
              Retour a la connexion
            </Text>
          </Pressable>
        </>
      ) : (
        <>
          <Text style={styles.message}>
            Saisissez le code a 6 chiffres recu par e-mail.
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Adresse e-mail"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            editable={!busy}
          />

          <TextInput
            style={styles.input}
            placeholder="Code a 6 chiffres"
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
            maxLength={6}
            editable={!busy}
          />

          {!!error && (
            <Text style={styles.error}>{error}</Text>
          )}

          <Pressable
            style={styles.button}
            onPress={verify}
            disabled={busy}
          >
            {busy ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>
                Verifier mon adresse
              </Text>
            )}
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F5F7FA',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 20,
    color: '#102B48',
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
    backgroundColor: '#102B48',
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
