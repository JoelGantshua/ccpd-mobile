import { QueryProvider } from '../ui/QueryProvider';
import React from 'react';
import { LanguageProvider } from '../ui/language';
import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <QueryProvider>
    <LanguageProvider>
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: '#F5F7FA',
        },
      }}
    >
      <Stack.Screen name="index" />

      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="inscription" />
      <Stack.Screen name="mot-de-passe-oublie" options={{ animation: 'slide_from_right' }} />

      <Stack.Screen
        name="connexion"
        options={{
          animation: 'slide_from_right',
        }}
      />
    <Stack.Screen
  name="verification-email"
  options={{
    animation: 'slide_from_right',
  }}
/>
      <Stack.Screen
        name="rubrique/[slug]"
        options={{
          animation: 'slide_from_right',
        }}
      />

      <Stack.Screen
        name="lecteur-pdf"
        options={{
          animation: 'slide_from_right',
        }}
      />
    </Stack>
    </LanguageProvider>
    </QueryProvider>
  );
}

