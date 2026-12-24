import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_APIKEY || "AIzaSyDDh6h8ix0cMsSKkpM0UDVAyN4YzXe3Jyc",
  authDomain: import.meta.env.VITE_FIREBASE_AUTHDOMAIN || "intellix-daf8c.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECTID || "intellix-daf8c",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGEBUCKET || "intellix-daf8c.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGINGSENDERID || "420747865787",
  appId: import.meta.env.VITE_FIREBASE_APPID || "1:420747865787:web:b13a0038270cd3834e839e",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENTID || "G-8FMVESBX1P",
};

// Firebase initialization
const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const provider = new GoogleAuthProvider();

export { auth, provider };
