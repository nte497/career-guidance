// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAtZNNHEMRAyjD0F25Ith5PoWcGVYcCHak",
  authDomain: "platform-1895a.firebaseapp.com",
  projectId: "platform-1895a",
  storageBucket: "platform-1895a.firebasestorage.app",
  messagingSenderId: "978323468829",
  appId: "1:978323468829:web:edd678e5d76eda18d14cf4",
  measurementId: "G-01475X5DX5"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);  