// services/CustomerService.ts
import admin from "firebase-admin";
import { DeliveryStatusEnum } from "../constants/StatusConstants";
import { DeliverySchema, UserSchema } from "../constants/Schemas";
import UserService from "./UserService";
import { UserRoles } from "../constants/UserRoles";
import { Collections } from "../constants/Collections";

const db = admin.firestore();

const CustomerService = {
  getDeliveryById: async (
    deliveryId: string
  ): Promise<DeliverySchema | null> => {
    try {
      const deliveryRef = db.collection(Collections.DELIVERIES).doc(deliveryId);
      const deliveryDoc = await deliveryRef.get();

      if (!deliveryDoc.exists) {
        return null; // Delivery not found
      }

      const delivery = deliveryDoc.data() as DeliverySchema;
      return delivery;
    } catch (error) {
      console.error("Error fetching delivery:", error);
      throw error;
    }
  },
  // Create a new delivery request
  createDeliveryRequest: async (
    customerId: string,
    deliveryData: DeliverySchema
  ): Promise<DeliverySchema> => {
    var deliveryId: string | undefined = undefined;
    try {
      const customer = await UserService.getUser(customerId);

      if (!customer) {
        throw new Error("Customer not found.");
      } else if (customer.role !== UserRoles.CUSTOMER) {
        throw new Error("User is not a Customer");
      }

      // Convert Firestore Timestamps or complex data to plain JS objects
      const customerData = {
        ...customer,
        createdDate: customer?.createdDate?.toDate(), // Convert Firestore Timestamp to JavaScript Date
      };

      const deliveriesRef = db.collection(Collections.DELIVERIES);
      const newDeliveryRef = deliveriesRef.doc();

      deliveryData.id = newDeliveryRef.id;
      deliveryData.customer = customerData; // Use plain JavaScript object
      deliveryData.status = DeliveryStatusEnum.CREATED;
      deliveryData.createdAt = admin.firestore.FieldValue.serverTimestamp();

      await newDeliveryRef.set(deliveryData);
      deliveryId = newDeliveryRef.id;
      const deliveryDoc = await newDeliveryRef.get();
      const delivery = deliveryDoc.data() as DeliverySchema;

      return delivery;
    } catch (error) {
      console.error("Error creating delivery request:", error);
      throw error;
    } finally {
      if (deliveryId) {
        CustomerService.findBestCourier(deliveryId);
      }
    }
  },

  // Delete Delivery
  deleteDelivery: async (
    deliveryId: string
  ): Promise<DeliverySchema | null> => {
    try {
      const deliveryRef = db.collection(Collections.DELIVERIES).doc(deliveryId);

      const deliveryDoc = await deliveryRef.get();
      const delivery = deliveryDoc.data() as DeliverySchema;
      await deliveryRef.delete();
      return delivery;
    } catch (error) {
      console.error("Error deleting delivery:", error);
      return null;
    }
  },

  // Update an existing delivery
  updateDelivery: async (
    deliveryId: string,
    updatedData: Partial<DeliverySchema>
  ): Promise<DeliverySchema | null> => {
    try {
      const deliveryRef = db.collection(Collections.DELIVERIES).doc(deliveryId);
      const deliveryDoc = await deliveryRef.get();

      if (!deliveryDoc.exists) {
        throw new Error("Delivery not found.");
      }

      const existingDelivery = deliveryDoc.data() as DeliverySchema;

      // Only update if valid fields are provided in the updatedData
      const updatedDelivery = {
        ...existingDelivery,
        ...updatedData, // Merge existing data with new data
        updatedAt: admin.firestore.FieldValue.serverTimestamp(), // Set updated timestamp
      };

      // Save the updated delivery data back to Firestore
      await deliveryRef.update(updatedDelivery);

      const updatedDoc = await deliveryRef.get();
      return updatedDoc.data() as DeliverySchema;
    } catch (error) {
      console.error("Error updating delivery:", error);
      throw error;
    }
  },

  updateDeliveryStatus: async (
    deliveryId: string,
    status: DeliveryStatusEnum,
    courier: UserSchema
  ): Promise<DeliverySchema | null> => {
    try {
      const deliveryRef = db.collection(Collections.DELIVERIES).doc(deliveryId);
      const deliveryDoc = await deliveryRef.get();

      if (!deliveryDoc.exists) {
        throw new Error("Delivery not found.");
      }

      const existingDelivery = deliveryDoc.data() as DeliverySchema;
      if (existingDelivery?.courier?.uid !== courier.uid) {
        throw new Error("You are not authorized to update this delivery.");
      }

      const updatedDelivery = {
        ...existingDelivery,
        status,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        courier,
      };

      deliveryRef.update(updatedDelivery);

      return updatedDelivery;
    } catch (error) {
      console.error("Error updating delivery:", error);
      throw error;
    }
  },

  // Assign a delivery request to a courier
  assignDelivery: async (
    deliveryId: string,
    courierId: string
  ): Promise<any> => {
    try {
      const deliveryRef = db.collection(Collections.DELIVERIES).doc(deliveryId);
      const courier = await UserService.getUser(courierId);

      await deliveryRef.update({
        courier: {
          ...courier,
          createdDate: courier?.createdDate?.toDate(),
          location: {
            ...courier?.location,
            lastUpdated: courier?.location?.lastUpdated?.toDate(),
          },
        },
        status: DeliveryStatusEnum.ASSIGNED,
        assignedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      // UserService.updateUserById(courierId, {
      //   lastStatusUpdated: admin.firestore.FieldValue.serverTimestamp(),
      //   deliveryAssignable: true,
      // });

      const deliveryDoc = await deliveryRef.get();
      const delivery = deliveryDoc.data() as DeliverySchema;

      return delivery;
    } catch (error) {
      console.error("Error assigning courier to delivery:", error);
      return false;
    }
  },

  //finde last updated courier
  findBestCourier: async (deliveryId: string): Promise<any> => {
    try {
      const usersRef = db.collection(Collections.USERS);

      // Query to find couriers with status NONASSIGNED (status code 2), ordered by lastStatusUpdated (oldest first)
      const availableCouriersSnapshot = await usersRef
        .where("role", "==", UserRoles.COURIER)
        .where("deliveryAssignable", "==", true)
        .orderBy("lastStatusUpdated", "asc") // Order by lastStatusUpdated (oldest first)
        .limit(1)
        .get();

      let courier = null;

      if (!availableCouriersSnapshot.empty) {
        // If there is a courier with NONASSIGNED status, get the first one
        courier = availableCouriersSnapshot.docs[0].data();
        courier.id = availableCouriersSnapshot.docs[0].id;
      }

      if (courier) {
        // If a courier is found, assign the delivery to this courier
        const newDeliveryData = await CustomerService.assignDelivery(
          deliveryId,
          courier.id
        );
        console.log(
          `Courier assigned: ${courier.id} to delivery: ${deliveryId}`
        );

        return newDeliveryData;
      } else {
        console.warn("No courier found to assign.");
      }
    } catch (error) {
      console.error("Error finding the best courier:", error);
      throw error;
    }
  },
};

export default CustomerService;
