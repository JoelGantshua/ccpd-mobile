import React, {useRef} from 'react';
import {View, Text, TextInput, StyleSheet} from 'react-native';
import {useLanguage} from './language';
import {C} from './design';
export function OtpInput({value,onChange,disabled}:{value:string;onChange:(v:string)=>void;disabled:boolean}){
 const {t}=useLanguage();
 const input=useRef<React.ComponentRef<typeof TextInput> | null>(null);
 return <View style={styles.wrap}>
  <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.row}>{Array.from({length:6},(_,i)=><View key={i} style={[styles.cell,i===value.length&&{borderColor:C.navy}]}><Text style={styles.digit}>{value[i]??''}</Text></View>)}</View>
  <TextInput ref={input} style={styles.overlay} accessibilityLabel={t('Code à six chiffres','Msimbo wa tarakimu sita')} value={value} onChangeText={v=>onChange(v.replace(/\D/g,'').slice(0,6))} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" editable={!disabled} caretHidden selectionColor="transparent" />
 </View>;
}
const styles=StyleSheet.create({wrap:{position:'relative',marginBottom:20},row:{flexDirection:'row',gap:6},cell:{flex:1,height:54,borderWidth:1,borderColor:C.border,borderRadius:10,backgroundColor:C.white,alignItems:'center',justifyContent:'center'},digit:{fontSize:23,fontWeight:'700',color:C.navy},overlay:{position:'absolute',top:0,right:0,bottom:0,left:0,color:'transparent',backgroundColor:'transparent',fontSize:22}});
