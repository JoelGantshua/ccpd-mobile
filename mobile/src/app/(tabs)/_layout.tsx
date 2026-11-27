import React from 'react';
import {Tabs} from 'expo-router';
import {House,BookOpen,Handshake,UserRound} from 'lucide-react-native';
import {useLanguage} from '../../ui/language';
import {C} from '../../ui/design';
export default function PublicTabsLayout(){const {t}=useLanguage();return <Tabs  screenOptions={{headerShown:false,tabBarHideOnKeyboard:true,tabBarActiveTintColor:C.navy,tabBarInactiveTintColor:C.muted,tabBarActiveBackgroundColor:'#F4EEE3',tabBarLabelStyle:{fontSize:11,fontWeight:'600'},tabBarStyle:{backgroundColor:C.white,borderTopColor:C.border}}}><Tabs.Screen name="index" options={{title:t('Accueil','Mwanzo'),tabBarIcon:({color})=><House color={color} size={22}/>}}/><Tabs.Screen name="documents" options={{title:t('Documents','Nyaraka'),tabBarIcon:({color})=><BookOpen color={color} size={22}/>}}/><Tabs.Screen name="participer" options={{title:t('Participer','Shiriki'),tabBarIcon:({color})=><Handshake color={color} size={22}/>}}/><Tabs.Screen name="profil" options={{title:t('Profil','Wasifu'),tabBarIcon:({color})=><UserRound color={color} size={22}/>}}/><Tabs.Screen name="avis" options={{href:null}}/><Tabs.Screen name="explorer" options={{href:null}}/></Tabs>};
