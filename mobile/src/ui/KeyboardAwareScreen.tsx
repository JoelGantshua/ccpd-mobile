import React from 'react';
import {ScrollView,Platform, type ScrollViewProps} from 'react-native';
// Use inside a flex:1 screen. Do not combine iOS automatic insets with KeyboardAvoidingView padding.
export function KeyboardAwareScreen(props:ScrollViewProps){return <ScrollView {...props} style={[{flex:1},props.style]} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS==='ios'?'interactive':'on-drag'} automaticallyAdjustKeyboardInsets={Platform.OS==='ios'}/>;}
