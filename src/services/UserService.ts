import admin from "firebase-admin";
import {
  AdminSchema,
  CourierSchema,
  CustomerSchema,
} from "../constants/Schemas";
import { UserRoles } from "../constants/UserRoles";
import { Collections } from "../constants/Collections";

const db = admin.firestore();

const UserService = {
  // Get user by their ID
  getUser: async (
    userId: string
  ): Promise<CourierSchema | CustomerSchema | AdminSchema | null> => {
    try {
      const userRef = db.collection(Collections.USERS).doc(userId);
      const userDoc = await userRef.get();

      if (!userDoc.exists) {
        console.error(`User with ID ${userId} not found.`);
        return null;
      }

      const userData = userDoc.data() as CourierSchema | CustomerSchema;
      return userData;
    } catch (error) {
      console.error("Error fetching user by ID:", error);
      throw error;
    }
  },

  updateUser: async (
    userId: string,
    userData: any
  ): Promise<CourierSchema | CustomerSchema | AdminSchema | null> => {
    try {
      const userRef = db.collection(Collections.USERS).doc(userId);
      await userRef.update({
        ...userData,
        searchParam: (
          userData?.fullname ||
          userData?.companyName ||
          ""
        ).toLowerCase(),
      });
      const userDoc = await userRef.get();
      const user = userDoc.data() as CourierSchema | CustomerSchema;
      return user;
    } catch (error) {
      console.error("Error updating user by ID:", error);
      throw error;
      return null;
    }
  },

  getUserRole: async (userId: string): Promise<UserRoles | null> => {
    try {
      const userRef = db.collection(Collections.USERS).doc(userId);
      const userDoc = await userRef.get();
      if (!userDoc.exists) {
        console.error(`User with ID ${userId} not found.`);
        return null;
      } else {
        return userDoc.data()?.role;
      }
    } catch (error) {
      console.error("Error fetching user by ID:", error);
      throw error;
    }
  },
};

export default UserService;
