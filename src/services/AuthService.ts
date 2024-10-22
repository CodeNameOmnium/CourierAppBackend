import admin from "firebase-admin";
import {
  CourierRequestSchema,
  CourierSchema,
  CustomerRequestSchema,
  CustomerSchema,
  UserSchema,
} from "../constants/Schemas";
import { Collections } from "../constants/Collections";
import { UserRoles } from "../constants/UserRoles";

const db = admin.firestore();
const auth = admin.auth();

const AuthService = {
  // Sign up a new user with email and password
  signUp: async (
    userData: Partial<CourierRequestSchema | CustomerRequestSchema>
  ): Promise<any | null> => {
    try {
      if (userData.role === UserRoles.CUSTOMER) {
        userData = userData as CustomerRequestSchema;
      } else if (userData.role === UserRoles.COURIER) {
        userData = userData as CourierRequestSchema;
      }

      const { email, password, phone, role } = userData;
      // Create a new user with email and password in Firebase Auth
      const userRecord = await auth.createUser({
        email,
        password,
      });

      const customToken = await auth.createCustomToken(userRecord.uid);
      delete userData.password;
      // Add additional user data to Firestore after creating the user
      var newUser;

      switch (userData.role) {
        case UserRoles.COURIER:
          newUser = {
            uid: userRecord.uid,
            email: email,
            phone: phone,
            role: role,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            fullname: userData.fullname,
            approved: false,
            assignability: false,
            lastStatusUpdated: admin.firestore.FieldValue.serverTimestamp(),
            deliveries: [] as any[],
            location: {},
          } as CourierSchema;
          break;
        case UserRoles.CUSTOMER:
          newUser = {
            uid: userRecord.uid,
            email: email,
            phone: phone,
            role: role,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            brand: userData.brand,
            address: userData.address,
            approved: false,
          } as CustomerSchema;
          break;
      }

      // Save the user data in Firestore
      const userRef = db.collection(Collections.USERS).doc(userRecord.uid);
      await userRef.set(newUser as CourierSchema | CustomerSchema);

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
      const userRef = db.collection(Collections.USERS).doc(userId);
      await userRef.delete();

      return true;
    } catch (error) {
      console.error("Error deleting user by ID:", error);
      throw error;
    }
  },
};

export default AuthService;
