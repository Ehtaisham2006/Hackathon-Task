import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAZ-1lPJSrJJonyW4kj-QbcQC4uruTWr4M",
  authDomain: "prac-hackathon.firebaseapp.com",
  databaseURL: "https://prac-hackathon-default-rtdb.firebaseio.com",
  projectId: "prac-hackathon",
  storageBucket: "prac-hackathon.firebasestorage.app",
  messagingSenderId: "871783408501",
  appId: "1:871783408501:web:af219228b07a941001693c",
  measurementId: "G-Q6KEYQJNFC",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const db = getFirestore(app);

// Secondary auth instance so Admin/HR can create logins without signing themselves out
export function getSecondaryAuth() {
  const secondaryApp =
    getApps().find((a) => a.name === "SecondaryAuth") ||
    initializeApp(firebaseConfig, "SecondaryAuth");
  return getAuth(secondaryApp);
}
