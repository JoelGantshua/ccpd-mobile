import React from 'react';
import {View,Text,Pressable,StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router} from 'expo-router';
import {C} from '../../ui/design';
import {useLanguage} from '../../ui/language';
import {LanguageSwitcher} from '../../ui/LanguageSwitcher';
export default function Documents(){const {t}=useLanguage();return <SafeAreaView style={{flex:1,backgroundColor:C.bg}} edges={['top']}><View style={styles.header}><Text style={styles.title}>{t('Documents','Nyaraka')}</Text><LanguageSwitcher/></View>{[{slug:'documents',label:t('Publications','Machapisho')},{slug:'doctrines',label:t('Doctrines','Mafundisho')}].map(item=><Pressable key={item.slug} style={styles.card} onPress={()=>router.push({pathname:'/rubrique/[slug]',params:{slug:item.slug}})}><Text style={{color:C.navy,fontSize:18,fontWeight:'700'}}>{item.label}</Text></Pressable>)}</SafeAreaView>};
const styles=StyleSheet.create({header:{backgroundColor:C.navy,padding:16,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},title:{color:C.white,fontSize:22,fontWeight:'800'},card:{margin:16,padding:20,backgroundColor:C.white,borderRadius:12,borderColor:C.border,borderWidth:1}});
