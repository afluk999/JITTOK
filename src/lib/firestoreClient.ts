import { getFirestore } from "firebase/firestore";
import { app } from "@/lib/firebaseApp";

export {
  addDoc, collection, deleteDoc, deleteField, doc, getDoc, getDocs, getDocsFromServer,
  orderBy, query, serverTimestamp, setDoc, updateDoc, where, writeBatch,
} from "firebase/firestore";

// Your Firestore database ID is "default"
export const db = getFirestore(app, "default");
