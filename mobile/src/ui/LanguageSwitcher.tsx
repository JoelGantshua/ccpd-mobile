import React from 'react';
import {Pressable,Text,StyleSheet} from 'react-native';
import {useLanguage} from './language';
import {C} from './design';
export function LanguageSwitcher(){const {lang,t,toggle}=useLanguage();return <Pressable accessibilityRole="button" accessibilityLabel={t('Passer au kiswahili','Badili lugha kuwa Kifaransa')} onPress={toggle} style={styles.button}><Text style={{color:lang==='fr'?C.gold:C.white,fontWeight:'700'}}>FR</Text><Text style={{color:C.white}}>|</Text><Text style={{color:lang==='sw'?C.gold:C.white,fontWeight:'700'}}>SW</Text></Pressable>;}
const styles=StyleSheet.create({button:{backgroundColor:C.navy,minHeight:48,flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:10,borderWidth:1,borderColor:C.gold,borderRadius:10}});
