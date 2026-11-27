
import React from 'react';
import { Tabs } from 'expo-router';
import { useWindowDimensions } from 'react-native';
import {
  House,
  LayoutGrid,
  MessageSquareText,
  Handshake,
} from 'lucide-react-native';

const NAVY = '#0A2545';
const MUTED = '#8090A2';

export default function PublicTabsLayout() {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: NAVY,
        tabBarInactiveTintColor: MUTED,
        tabBarLabelStyle: {
          fontSize: isTablet ? 13 : 11,
          fontWeight: '600',
        },
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E3E9EF',
          borderTopWidth: 1,
          height: isTablet ? 72 : 64,
          paddingTop: 7,
          paddingBottom: isTablet ? 10 : 5,
        },
      }}
    >
      <Tabs.Screen
        name="avis"
        options={{
          title: 'Donner mon avis',
          tabBarIcon: ({ color }) => (
            <MessageSquareText
              size={21}
              color={color}
              strokeWidth={1.8}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="participer"
        options={{
          title: 'Participer',
          tabBarIcon: ({ color }) => (
            <Handshake
              size={21}
              color={color}
              strokeWidth={1.8}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="index"
        options={{
          title: 'Accueil',
          tabBarIcon: ({ color }) => (
            <House
              size={21}
              color={color}
              strokeWidth={1.8}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="explorer"
        options={{
          title: 'Explorer',
          tabBarIcon: ({ color }) => (
            <LayoutGrid
              size={21}
              color={color}
              strokeWidth={1.8}
            />
          ),
        }}
      />
    </Tabs>
  );
}
