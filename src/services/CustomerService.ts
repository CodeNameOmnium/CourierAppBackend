// services/CustomerService.ts
import admin from "firebase-admin";
import { DeliveryStatusEnum } from "../constants/StatusConstants";
import {
  CourierSchema,
  CustomerSchema,
  DeliverySchema,
} from "../constants/Schemas";
import { UserRoles } from "../constants/UserRoles";
import { Collections } from "../constants/Collections";
import DeliveryAssign from "../managers/DeliveryAssign";
import NotificationManager, {
  NotificationTypes,
} from "../managers/Notification";

const db = admin.firestore();

const CustomerService = {
  DeliveriesQuery: async ({
    customerId,
    status,
    startDate,
    endDate,
    notStatus,
  }: {
    customerId: string;
    status?: DeliveryStatusEnum;
    startDate?: Date;
    endDate?: Date;
    notStatus?: DeliveryStatusEnum;
  }): Promise<any> => {
    if (!customerId) return { error: "Internal server error customerId" };
    if (status === undefined && notStatus === undefined)
      return { error: "Internal server error status" };
    console.log(customerId, status, startDate, endDate, notStatus);

    try {
      const customerRef = db.collection(Collections.USERS).doc(customerId);
      const deliveriesRef = db.collection(Collections.DELIVERIES);
      let compDeliveriesQuery;

      // Convert Date to Firestore Timestamp using Admin SDK
      const startTimestamp = startDate
        ? admin.firestore.Timestamp.fromDate(startDate)
        : null;
      const endTimestamp = endDate
        ? admin.firestore.Timestamp.fromDate(endDate)
        : null;

      if (startTimestamp && endTimestamp) {
        compDeliveriesQuery = deliveriesRef
          .where("customer", "==", customerRef)
          .where("status", "==", status)
          .where("deliveredAt", ">=", startTimestamp)
          .where("deliveredAt", "<=", endTimestamp);
      } else if (notStatus) {
        compDeliveriesQuery = deliveriesRef
          .where("customer", "==", customerRef)
          .where("status", "!=", notStatus);
      } else {
        compDeliveriesQuery = deliveriesRef
          .where("customer", "==", customerRef)
          .where("status", "==", status);
      }

      const snapshot = await compDeliveriesQuery.get();
      return snapshot;
    } catch (error) {
      console.log("Query error:", error); // Log error for debugging
      return { error: "Internal server error" };
    }
  },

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
      if (delivery.courier) {
        const courierDoc = await delivery.courier.get();
        const courier = courierDoc.data() as CourierSchema;

        delivery.courier = {
          fullname: courier.fullname,
          phone: courier.phone,
        };
      }
      return delivery;
    } catch (error) {
      console.error("Error fetching delivery:", error);
      throw error;
    }
  },

  // Create a new delivery request
  createDeliveryRequest: async (
    customerId: string,
    deliveryData: any
  ): Promise<DeliverySchema> => {
    var deliveryId: string | undefined = undefined;
    try {
      const customerRef = db.collection(Collections.USERS).doc(customerId);
      const customerDoc = await customerRef.get();
      const customer = customerDoc.data() as CustomerSchema;

      if (!customer) {
        throw new Error("Customer not found.");
      } else if (customer.role !== UserRoles.CUSTOMER) {
        throw new Error("User is not a Customer");
      }

      // Convert Firestore Timestamps or complex data to plain JS objects
      const deliveriesRef = db.collection(Collections.DELIVERIES);
      const newDeliveryRef = deliveriesRef.doc();

      deliveryData.id = newDeliveryRef.id;
      deliveryData.customer = customerRef; // Use plain JavaScript object
      deliveryData.status = DeliveryStatusEnum.CREATED;
      deliveryData.createdAt = admin.firestore.FieldValue.serverTimestamp();
      deliveryData.history = [
        {
          status: DeliveryStatusEnum.CREATED,
          createdAt: new Date(),
          customer: customer,
        },
      ];
      deliveryData.searchParam = deliveryData.title.toString().toLowerCase();

      await newDeliveryRef.set(deliveryData);
      deliveryId = newDeliveryRef.id;
      const deliveryDoc = await newDeliveryRef.get();
      const delivery = deliveryDoc.data() as DeliverySchema;
      DeliveryAssign.addUnassignedDelivery(delivery);
      return delivery;
    } catch (error) {
      console.error("Error creating delivery request:", error);
      throw error;
    } finally {
      if (deliveryId) {
        DeliveryAssign.findBestCourier(deliveryId);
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
      if (delivery.status === DeliveryStatusEnum.CARRIED) {
        return null;
      }
      if (delivery.courier) {
        const courierDoc = await delivery.courier.get();
        if (courierDoc.exists) {
          const courierData = courierDoc.data() as CourierSchema;
          await delivery?.courier?.update({
            assignability:
              courierData.deliveries.length === 5
                ? true
                : courierData.assignability,
            deliveries: admin.firestore.FieldValue.arrayRemove(deliveryRef),
          });
          if (delivery.status !== DeliveryStatusEnum.DELIVERED) {
            NotificationManager.sendNotification(
              courierData.uid,
              "Teslimat iptal edildi",
              delivery.title + " başlıklı teslimat iptal edildi",
              { delivery, type: NotificationTypes.DELETED }
            );
          }
        }
      }

      await deliveryRef.delete();
      DeliveryAssign.removeUnassignedDelivery(deliveryId);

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
        searchParam: (updatedData.title || existingDelivery.title || "")
          .toString()
          .toLowerCase(),
      };

      // Save the updated delivery data back to Firestore
      await deliveryRef.update(updatedDelivery);

      if (existingDelivery?.courier) {
        const courierDoc = await existingDelivery.courier.get();
        const courierData = courierDoc.data() as CourierSchema;
        NotificationManager.sendNotification(
          courierData.uid,
          "Teslimat Güncellendi",
          existingDelivery.title + " başlıklı teslimat güncellendi",
          { existingDelivery, type: NotificationTypes.UPDATED }
        );
      }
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
    courier: CourierSchema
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

  getPendingDeliveries: async (
    customerId: string,
    limit: number,
    lastDocId?: string
  ): Promise<{
    deliveries: DeliverySchema[];
    lastVisible: FirebaseFirestore.QueryDocumentSnapshot | null;
  }> => {
    try {
      const customerRef = db.collection(Collections.USERS).doc(customerId);

      let query = db
        .collection(Collections.DELIVERIES)
        .where("customer", "==", customerRef)
        .where("status", "!=", DeliveryStatusEnum.DELIVERED)
        .orderBy("createdAt", "desc")
        .limit(limit);

      // Convert lastDocId to document reference if provided
      if (lastDocId) {
        const lastDoc = await db
          .collection(Collections.DELIVERIES)
          .doc(lastDocId)
          .get();
        if (lastDoc.exists) {
          query = query.startAfter(lastDoc);
        }
      }

      const querySnapshot = await query.get();
      const deliveries: DeliverySchema[] = [];

      querySnapshot.forEach((doc) => {
        const delivery = doc.data() as DeliverySchema;
        deliveries.push(delivery);
      });

      const lastVisible =
        querySnapshot.docs[querySnapshot.docs.length - 1] || null;

      return { deliveries, lastVisible };
    } catch (error) {
      console.error("Error fetching pending deliveries:", error);
      throw error;
    }
  },

  getDeliveredDeliveries: async (
    customerId: string,
    limit: number,
    lastDocId?: string
  ): Promise<{
    deliveries: DeliverySchema[];
    lastVisible: FirebaseFirestore.QueryDocumentSnapshot | null;
  }> => {
    try {
      const customerRef = db.collection(Collections.USERS).doc(customerId);

      let query = db
        .collection(Collections.DELIVERIES)
        .where("customer", "==", customerRef)
        .where("status", "==", DeliveryStatusEnum.DELIVERED)
        .orderBy("createdAt", "desc")
        .limit(limit);

      // If lastDocId is provided, convert it to a document reference and use for pagination
      if (lastDocId) {
        const lastDoc = await db
          .collection(Collections.DELIVERIES)
          .doc(lastDocId)
          .get();
        if (lastDoc.exists) {
          query = query.startAfter(lastDoc);
        }
      }

      const querySnapshot = await query.get();
      const deliveries: DeliverySchema[] = [];

      querySnapshot.forEach((doc) => {
        const delivery = doc.data() as DeliverySchema;
        deliveries.push(delivery);
      });

      const lastVisible =
        querySnapshot.docs[querySnapshot.docs.length - 1] || null;

      return { deliveries, lastVisible };
    } catch (error) {
      console.error("Error fetching deliveries:", error);
      throw error;
    }
  },

  getSearch: async (
    data: string,
    database: string,
    field: string,
    userId: string
  ) => {
    try {
      const customerRef = db.collection(Collections.USERS).doc(userId);
      //console.log(`Total documents in collection: ${collectionSnapshot.size}`);
      let snapshot;
      snapshot = await db
        .collection(database)
        .where(field, ">=", data)
        .where(field, "<=", data + "\uf8ff")
        .where("customer", "==", customerRef)
        .limit(10)
        .get();

      //console.log(`Found ${snapshot.size} matching documents`);

      const results: any[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        results.push(data);
      });

      return results;
    } catch (error) {
      console.error("Search error:", error);
      return "Bir hata var.";
    }
  },

  checkCollectionStructure: async (database: string) => {
    try {
      const snapshot = await db.collection(database).limit(1).get();

      if (!snapshot.empty) {
        const sampleDoc = snapshot.docs[0];
        console.log("Sample document structure:", {
          id: sampleDoc.id,
          data: sampleDoc.data(),
          fields: Object.keys(sampleDoc.data()),
        });
      } else {
        console.log("Collection is empty");
      }
    } catch (error) {
      console.error("Error checking collection:", error);
    }
  },
};

export default CustomerService;
