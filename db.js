// Connects the site to Cloud Firestore (our online database)
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getFirestore, collection, addDoc, onSnapshot, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const db = getFirestore(initializeApp({
  apiKey: "AIzaSyB4neNBiaJZGC4dUEpHCk1aglR_lLaqIi4",
  authDomain: "myntra-outfit-builder.firebaseapp.com",
  projectId: "myntra-outfit-builder",
  storageBucket: "myntra-outfit-builder.firebasestorage.app",
  messagingSenderId: "1058030470744",
  appId: "1:1058030470744:web:b12797932355898378ac2d"
}));

// Save one record; app.js calls this
window.cloudSave = (name, data) =>
  addDoc(collection(db, name), { ...data, at: serverTimestamp() })
    .catch(err => { console.error(err); toast("Could not save online"); });

// Keep Insights updated with everyone's data
window.cloud = {};
["outfits", "feedback"].forEach(name =>
  onSnapshot(collection(db, name), snap => {
    window.cloud[name] = snap.docs.map(d => d.data());
    renderStats();
  }, err => console.error(err)));
