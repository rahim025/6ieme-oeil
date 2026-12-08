import React, { useState } from 'react';
import { View, Text, TextInput, Image, TouchableOpacity, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { COLORS } from '../theme';
import { saveProfile } from '../ads/adTracker';

export default function LoginScreen({ onDone }) {
  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const ok = nom.trim().length > 0 && prenom.trim().length > 0;

  const go = async (n, p) => onDone(await saveProfile(n, p));

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Image source={require('../../assets/eye.png')} style={styles.eye} />
      <Text style={styles.title}>Bienvenue</Text>
      <Text style={styles.sub}>Dis-nous qui tu es pour commencer.</Text>

      <TextInput style={styles.input} placeholder="Nom" placeholderTextColor={COLORS.textMuted} value={nom} onChangeText={setNom} />
      <TextInput style={styles.input} placeholder="Prénom" placeholderTextColor={COLORS.textMuted} value={prenom} onChangeText={setPrenom} />

      <TouchableOpacity style={[styles.btn, !ok && { opacity: 0.4 }]} disabled={!ok} onPress={() => go(nom, prenom)}>
        <Text style={styles.btnText}>Continuer</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => go('Anonyme', '')}>
        <Text style={styles.skip}>Continuer sans nom</Text>
      </TouchableOpacity>

      <Text style={styles.legal}>
        Ton nom, ton prénom et le nombre de publicités affichées dans l'app sont enregistrés pour suivre l'activité du navigateur. Ils ne sont pas partagés avec les annonceurs.
      </Text>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center', padding: 24 },
  eye: { width: 96, height: 96, borderRadius: 48, borderWidth: 2, borderColor: COLORS.emerald, marginBottom: 14 },
  title: { fontSize: 28, fontWeight: '800', color: COLORS.textDark },
  sub: { color: COLORS.textMuted, marginTop: 4, marginBottom: 22 },
  input: {
    alignSelf: 'stretch', height: 50, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border,
    backgroundColor: COLORS.card, color: COLORS.textDark, paddingHorizontal: 16, marginBottom: 12, fontSize: 15,
  },
  btn: { alignSelf: 'stretch', height: 50, borderRadius: 14, backgroundColor: COLORS.emerald, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  btnText: { color: '#04111F', fontWeight: '800', fontSize: 16 },
  skip: { color: COLORS.textMuted, marginTop: 16, textDecorationLine: 'underline' },
  legal: { color: COLORS.textMuted, fontSize: 11, textAlign: 'center', marginTop: 28, lineHeight: 16 },
});
