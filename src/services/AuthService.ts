import admin from "firebase-admin";
import { CourierSchema, CustomerSchema } from "../constants/Schemas";
import { Collections } from "../constants/Collections";

const db = admin.firestore();
const auth = admin.auth();

const AuthService = {
  // Sign up a new user with email and password
  signUp: async (
    userData: Partial<CourierSchema | CustomerSchema>
  ): Promise<any | null> => {
    try {
      const { email, password } = userData;
      // Create a new user with email and password in Firebase Auth
      const userRecord = await auth.createUser({
        email,
        password,
      });

      const customToken = await auth.createCustomToken(userRecord.uid);
      delete userData.password;
      // Add additional user data to Firestore after creating the user
      const newUser: any = {
        uid: userRecord.uid,
        email: email || "",
        lastStatusUpdated: admin.firestore.FieldValue.serverTimestamp(),
        ...userData,
      };

      // Save the user data in Firestore
      const userRef = db.collection(Collections.USERS).doc(userRecord.uid);
      await userRef.set(newUser);

      return {
        newUser,
        customToken,
      }; // Just return the user data
    } catch (error) {
      console.error("Error signing up user:", error);
      throw error;
    }
  },

  // Delete user by ID from Firebase Auth and Firestore
  deleteUserById: async (userId: string): Promise<boolean> => {
    try {
      // Delete user from Firebase Auth
      await auth.deleteUser(userId);

      // Delete user document from Firestore
      const userRef = db.collection("users").doc(userId);
      await userRef.delete();

      return true;
    } catch (error) {
      console.error("Error deleting user by ID:", error);
      throw error;
    }
  },
};

export default AuthService;
