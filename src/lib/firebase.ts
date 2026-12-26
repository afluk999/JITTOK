import { getAuth } from "firebase/auth";
import { app } from "@/lib/firebaseApp";

// Sign-in is only used by admin. Import the database from "@/lib/firestoreClient".
export const auth = getAuth(app);
