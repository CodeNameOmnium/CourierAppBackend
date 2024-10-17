import admin from "firebase-admin";
import { DeliverySchema, UserSchema } from "../constants/Schemas";
import { Collections } from "../constants/Collections";
import { DeliveryStatusEnum } from "../constants/StatusConstants";
import UserService from "./UserService";

const db = admin.firestore();

const CourierService = {
  discardDelivery: async (
    courierId: string,
    deliveryId: string
  ): Promise<DeliverySchema | null> => {
    try {
      const deliveryRef = db.collection(Collections.DELIVERIES).doc(deliveryId);
      const deliveryDoc = await deliveryRef.get();

      if (!deliveryDoc.exists) {
        throw new Error("Delivery not found.");
      }

      const existingDelivery = deliveryDoc.data() as DeliverySchema;

      if (existingDelivery.courier?.uid !== courierId) {
        throw new Error("You are not authorized to discard this delivery.");
      }

      // Remove the courier field and set the updated timestamp
      const updatedDelivery = {
        courier: admin.firestore.FieldValue.delete(), // Remove the courier field
        status: DeliveryStatusEnum.CREATED,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(), // Set updated timestamp
      };

      await deliveryRef.update(updatedDelivery);

      const updatedDoc = await deliveryRef.get();
      return updatedDoc.data() as DeliverySchema;
    } catch (error) {
      console.error("Error updating delivery:", error);
      throw error;
    }
  },

  updateDeliveryStatus: async (
    courierId: string,
    deliveryId: string,
    status: DeliveryStatusEnum
  ): Promise<DeliverySchema | null> => {
    try {
      const deliveryRef = db.collection(Collections.DELIVERIES).doc(deliveryId);
      const deliveryDoc = await deliveryRef.get();
      const existingDelivery = deliveryDoc.data() as DeliverySchema;

      if (!deliveryDoc.exists) {
        throw new Error("Delivery not found.");
      } else if (existingDelivery.status === status) {
        throw new Error("Delivery status is already " + status);
      } else if (existingDelivery.courier?.uid !== courierId) {
        throw new Error("You are not authorized to update this delivery.");
      }

      switch (status) {
        case DeliveryStatusEnum.CREATED: {
          throw new Error("Invalid delivery status.");
          break;
        }
        case DeliveryStatusEnum.CANCELED: {
          throw new Error("Invalid delivery status.");
          break;
        }
        case DeliveryStatusEnum.ASSIGNED: {
          break;
        }
        // case DeliveryStatusEnum.CARRIED: {
        //   break;
        // }
        case DeliveryStatusEnum.DELIVERED: {
          break;
        }
      }

      const updatedDelivery = {
        status: status,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      };

      await deliveryRef.update(updatedDelivery);

      const updatedDoc = await deliveryRef.get();
      return updatedDoc.data() as DeliverySchema;
    } catch (error) {
      console.error("Error updating delivery:", error);
      throw error;
    }
  },

  getAssignedDeliveries: async (
    courierId: string
  ): Promise<DeliverySchema[] | null> => {
    try {
      const query = db
        .collection(Collections.DELIVERIES)
        .where("courier.uid", "==", courierId)
        .where("status", "==", DeliveryStatusEnum.ASSIGNED);
      const querySnapshot = await query.get();
      const deliveries: DeliverySchema[] = [];
      querySnapshot.forEach((doc) => {
        const delivery = doc.data() as DeliverySchema;
        deliveries.push(delivery);
      });
      return deliveries;
    } catch (error) {
      console.error("Error fetching deliveries:", error);
      throw error;
    }
  },

  updateLocation: async (
    courierId: string,
    location: {
      latitude: number;
      longitude: number;
    }
  ): Promise<UserSchema | null> => {
    try {
      const courier = UserService.updateUser(courierId, {
        location: {
          lastUpdated: admin.firestore.FieldValue.serverTimestamp(),
          ...location,
        },
      });
      return courier;
    } catch (error) {
      console.error("Error updating courier:", error);
      throw error;
    }
  },

  updateAssignability: async (
    courierId: string,
    assignability: boolean
  ): Promise<UserSchema | null> => {
    try {
      const updatedUser = UserService.updateUser(courierId, {
        assignability: assignability,
      });
      if (updatedUser) {
        return updatedUser;
      } else {
        return null;
      }
    } catch (error) {
      console.error("Error updating courier:", error);
      return null;
    }
  },
};

export default CourierService;
