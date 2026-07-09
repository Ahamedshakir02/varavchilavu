import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBtIcBP0b9ljW1mq1ms2tVqECZfKF093x8",
  authDomain: "varavuchilavu-ee125.firebaseapp.com",
  projectId: "varavuchilavu-ee125",
  storageBucket: "varavuchilavu-ee125.firebasestorage.app",
  messagingSenderId: "382269215941",
  appId: "1:382269215941:web:fe3ab096b3d0490d4bccac",
  measurementId: "G-R2J9PHXJ52"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
