import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { FIREBASE } from './firebaseConfig';

const KEY = FIREBASE.apiKey;
const ROOT = `projects/${FIREBASE.projectId}/databases/(default)/documents`;
const API = `https://firestore.googleapis.com/v1/${ROOT}`;
const PROFILE_KEY = 'sixoeil_profile';
const AUTH_KEY = 'sixoeil_auth';

let auth = null;
let profile = null;
let pending = { b: 0, i: 0 }; // b = bannières, i = pubs plein écran
let timer = null;

const S = (v) => ({ stringValue: String(v) });
const today = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export async function loadProfile() {
  const raw = await AsyncStorage.getItem(PROFILE_KEY);
  profile = raw ? JSON.parse(raw) : null;
  return profile;
}

// Connexion anonyme Firebase : donne un identifiant unique à cette installation.
async function getAuth() {
  if (!auth) {
    const raw = await AsyncStorage.getItem(AUTH_KEY);
    if (raw) auth = JSON.parse(raw);
  }
  if (auth && auth.expiresAt > Date.now() + 60000) return auth;
  let data = null;
  if (auth && auth.refreshToken) {
    const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(auth.refreshToken)}`,
    });
    const j = await r.json();
    if (r.ok) data = { idToken: j.id_token, refreshToken: j.refresh_token, localId: j.user_id, expiresIn: j.expires_in };
  }
  if (!data) {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ returnSecureToken: true }),
    });
    data = await r.json();
    if (!r.ok) throw new Error('auth');
  }
  auth = {
    idToken: data.idToken,
    refreshToken: data.refreshToken,
    uid: data.localId,
    expiresAt: Date.now() + Number(data.expiresIn) * 1000,
  };
  await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(auth));
  return auth;
}

async function commit(writes) {
  const a = await getAuth();
  const r = await fetch(`${API}:commit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${a.idToken}` },
    body: JSON.stringify({ writes }),
  });
  if (!r.ok) throw new Error('commit');
}

export async function saveProfile(nom, prenom) {
  profile = { nom: nom.trim(), prenom: prenom.trim() };
  await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  try {
    const a = await getAuth();
    await commit([{
      update: { name: `${ROOT}/users/${a.uid}`, fields: { nom: S(profile.nom), prenom: S(profile.prenom) } },
      updateMask: { fieldPaths: ['nom', 'prenom'] },
    }]);
  } catch (e) {}
  return profile;
}

async function flush() {
  if (!profile || (pending.b === 0 && pending.i === 0)) return;
  const sent = pending;
  pending = { b: 0, i: 0 };
  try {
    const a = await getAuth();
    const date = today();
    const inc = (f, n) => ({ fieldPath: f, increment: { integerValue: String(n) } });
    await commit([{
      update: {
        name: `${ROOT}/daily/${a.uid}_${date}`,
        fields: { uid: S(a.uid), nom: S(profile.nom), prenom: S(profile.prenom), date: S(date) },
      },
      updateMask: { fieldPaths: ['uid', 'nom', 'prenom', 'date'] },
      updateTransforms: [inc('banniere', sent.b), inc('plein_ecran', sent.i)],
    }]);
  } catch (e) {
    pending = { b: pending.b + sent.b, i: pending.i + sent.i }; // on réessaiera
  }
}

// type : 'b' (bannière) ou 'i' (pub plein écran). Envoi groupé toutes les 60 s.
export function trackAd(type) {
  pending[type] += 1;
  if (!timer) {
    timer = setTimeout(() => { timer = null; flush(); }, 60000);
  }
}

export function initTracker() {
  AppState.addEventListener('change', (s) => { if (s !== 'active') flush(); });
}
