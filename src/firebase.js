import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBVu_sbQyEcnS8JSywzpJ56AzcY9kRo5aM",
  authDomain: "ml-project-716c3.firebaseapp.com",
  projectId: "ml-project-716c3",
  storageBucket: "ml-project-716c3.firebasestorage.app",
  messagingSenderId: "63800892519",
  appId: "1:63800892519:web:f2ed1119338fb0ebd448c2",
  measurementId: "G-GD67ECX7HS"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);