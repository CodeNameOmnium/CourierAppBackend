import admin from "firebase-admin";
import {
  CourierSchema,
  CustomerSchema,
  DeliverySchema,
} from "../constants/Schemas";
import { Collections } from "../constants/Collections";
import { DeliveryStatusEnum } from "../constants/StatusConstants";
import UserService from "./UserService";
import DeliveryAssign from "../managers/DeliveryAssign";
import NotificationManager, {
  NotificationTypes,
} from "../managers/Notification";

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
      const updatedDeliveryData = updatedDoc.data() as DeliverySchema;
      DeliveryAssign.addUnassignedDelivery(updatedDeliveryData);
      return updatedDeliveryData;
    } catch (error) {
      console.error("Error updating delivery:", error);
      throw error;
    }
  },

  deliver: async (
    courierId: string,
    deliveryId: string,
    location: any
  ): Promise<DeliverySchema | null> => {
    try {
      const deliveryRef = db.collection(Collections.DELIVERIES).doc(deliveryId);
      const deliveryDoc = await deliveryRef.get();
      const existingDelivery = deliveryDoc.data() as DeliverySchema;

      if (!deliveryDoc.exists) {
        throw new Error("Delivery not found.");
      } else if (existingDelivery.status === DeliveryStatusEnum.DELIVERED) {
        throw new Error(
          "Delivery status is already " + DeliveryStatusEnum.DELIVERED
        );
      }
      const courierDoc = await existingDelivery.courier?.get();
      const courier = courierDoc?.data() as CourierSchema;

      if (courier?.uid !== courierId) {
        throw new Error("You are not authorized to update this delivery.");
      }

      if (!location) {
        throw new Error("Location is required.");
      } else if (!location.latitude || !location.longitude) {
        throw new Error("Invalid location format.");
      }

      const status = DeliveryStatusEnum.DELIVERED;

      const updatedDelivery = {
        status: status,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        history: admin.firestore.FieldValue.arrayUnion({
          status: status,
          createdAt: new Date(),
          courier: {
            uid: courier?.uid,
            fullname: courier?.fullname,
            location: location,
          },
        }),
      };

      const updatedDoc = await deliveryRef.get();
      const updatedDeliveryData = updatedDoc.data() as DeliverySchema;

      var customer: CustomerSchema | null = null;
      if (updatedDeliveryData?.customer) {
        const customerDoc = await updatedDeliveryData?.customer?.get();
        customer = customerDoc?.data() as CustomerSchema;
      }

      //@ts-ignore
      updatedDelivery.deliveredAt =
        admin.firestore.FieldValue.serverTimestamp();
      await existingDelivery.courier?.update({
        deliveries: admin.firestore.FieldValue.arrayRemove(deliveryRef),
        assignability:
          courier.deliveries.length === DeliveryAssign.MAX_DELIVERY
            ? true
            : courier.assignability,
      });
      if (customer?.uid) {
        NotificationManager.sendNotification(
          customer?.uid,
          "Teslimat iletildi",
          updatedDeliveryData.title,
          {
            updatedDeliveryData,
            type: NotificationTypes.DELIVERED,
          }
        );
      }
      DeliveryAssign.assignFirstUnassignedDelivery();

      await deliveryRef.update(updatedDelivery);

      return updatedDeliveryData;
    } catch (error) {
      console.error("Error updating delivery");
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
      }
      const courierDoc = await existingDelivery.courier?.get();
      const courier = courierDoc?.data() as CourierSchema;

      if (courier?.uid !== courierId) {
        throw new Error("You are not authorized to update this delivery.");
      }

      switch (status) {
        case DeliveryStatusEnum.CREATED: {
          throw new Error("Invalid delivery status.");
          break;
        }
        case DeliveryStatusEnum.ASSIGNED: {
          throw new Error("Invalid delivery status.");
          break;
        }
      }

      const updatedDelivery = {
        status: status,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        history: admin.firestore.FieldValue.arrayUnion({
          status: status,
          createdAt: new Date(),
          courier: {
            uid: courier?.uid,
            fullname: courier?.fullname,
            location: {
              latitude: courier?.location?.latitude,
              longitude: courier?.location?.longitude,
            },
          },
        }),
      };
      var customer: CustomerSchema | null = null;
      const updatedDoc = await deliveryRef.get();
      const updatedDeliveryData = updatedDoc.data() as DeliverySchema;
      if (updatedDeliveryData?.customer) {
        const customerDoc = await updatedDeliveryData?.customer?.get();
        customer = customerDoc?.data() as CustomerSchema;
      }
      if (status === DeliveryStatusEnum.DELIVERED) {
        //@ts-ignore
        updatedDelivery.deliveredAt =
          admin.firestore.FieldValue.serverTimestamp();
        await existingDelivery.courier?.update({
          deliveries: admin.firestore.FieldValue.arrayRemove(deliveryRef),
          assignability:
            courier.deliveries.length === DeliveryAssign.MAX_DELIVERY
              ? true
              : courier.assignability,
        });

        if (customer?.uid) {
          NotificationManager.sendNotification(
            customer?.uid,
            "Teslimat iletildi",
            updatedDeliveryData.title,
            {
              updatedDeliveryData,
              type: NotificationTypes.DELIVERED,
            }
          );
        }

        DeliveryAssign.assignFirstUnassignedDelivery();
      }

      await deliveryRef.update(updatedDelivery);

      return updatedDeliveryData;
    } catch (error) {
      console.error("Error updating delivery");
      throw error;
    }
  },

  getAssignedDeliveries: async (
    courierId: string
  ): Promise<DeliverySchema[] | null> => {
    try {
      const courierRef = db.collection(Collections.USERS).doc(courierId);

      const query = db
        .collection(Collections.DELIVERIES)
        .where("courier", "==", courierRef)
        .where("status", "==", DeliveryStatusEnum.ASSIGNED)
        .orderBy("createdAt", "desc");
      const querySnapshot = await query.get();
      const deliveries: DeliverySchema[] = [];
      for (const doc of querySnapshot.docs) {
        const delivery = doc.data() as DeliverySchema;
        if (delivery.customer) {
          const customerDoc = await delivery.customer.get();
          if (customerDoc.exists) {
            delivery.customer = customerDoc.data() as CustomerSchema;
          }
        }
        deliveries.push(delivery);
      }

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
  ): Promise<CourierSchema | null> => {
    try {
      const courier = UserService.updateUser(courierId, {
        location: {
          lastUpdated: admin.firestore.FieldValue.serverTimestamp(),
          ...location,
        },
      });

      const db = admin.database(); // Get reference to the Realtime Database using the Admin SDK
      const courierLocationRef = db.ref("locations/" + courierId);

      // Update location in Realtime Database
      await courierLocationRef.set({
        latitude: location.latitude,
        longitude: location.longitude,
        lastUpdated: new Date().toISOString(), // Or use admin.database.ServerValue.TIMESTAMP if preferred
      });

      // @ts-ignore
      return courier;
    } catch (error) {
      console.error("Error updating courier:", error);
      throw error;
    }
  },

  updateAssignability: async (
    courierId: string,
    assignability: boolean
  ): Promise<CourierSchema | null> => {
    try {
      if (assignability) {
        const courier = (await UserService.getUser(courierId)) as CourierSchema;
        if (courier.deliveries.length >= DeliveryAssign.MAX_DELIVERY) {
          throw new Error(
            "You cannot assign more than " +
              DeliveryAssign.MAX_DELIVERY +
              " deliveries."
          );
          return null;
        }
      }
      const updatedUser = await UserService.updateUser(courierId, {
        assignability: assignability,
      });

      if (assignability) {
        DeliveryAssign.checkAllUnassignedDeliveries();
      }
      if (updatedUser) {
        // @ts-ignore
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
