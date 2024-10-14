import express, { Request, Response } from "express";
import admin from "firebase-admin";
import verifyToken from "../middleware/verifyToken";
import verifyAdmin from "../middleware/verifyAdmin";
import { UserRoles } from "../constants/UserRoles";
import { DeliveryStatusEnum } from "../constants/StatusConstants";
import { count } from "console";

const router = express.Router();
router.use(verifyToken, verifyAdmin);
const db = admin.firestore();

const AdminService = {

  ActiveCourier: async () => {
    try {
      const couriersRef = db.collection("users");
      const couriersQuery = couriersRef
        .where("role", "==", UserRoles.COURIER)
        .where("deliveryAssignable", "==", true);
      const snapshot = await couriersQuery.get();
      const activeCouriersCount = snapshot.size; // Aktif kurye sayısını al

      return { "Active Courier": activeCouriersCount };
    } catch (error) {
      console.error("Error fetching active couriers:", error);
      return { error: "Error fetching active couriers" };
    }
  },

  AllCourier: async () => {
    try {
      const couriersRef = db.collection("users");
      const couriersQuery = couriersRef
        .where("role", "==", UserRoles.COURIER);
      const snapshot = await couriersQuery.get();
      const activeCouriersCount = snapshot.size; // All kurye sayısını al

      return { "All Courier": activeCouriersCount };
    } catch (error) {
      console.error("Error fetching active couriers:", error);
      return { error: "Error fetching all couriers" };
    }
  },

  ActiveCustomers: async () => {
    try {
        const customerRef = db.collection("users");
        const activeCustomersQuery = customerRef
            .where('role', '==', UserRoles.CUSTOMER);

        const snapshot = await activeCustomersQuery.get();
        const count = snapshot.size; // Aktif müşteri sayısını al

        return ({ "Active Customers": count });
    } catch (error) {
        console.error('Error fetching active customers:', error);
        return ({ error: 'Internal server error' });
    }
  },

  DeliveriesCompleteToday: async () => {
    try {
        const start = new Date();
        start.setHours(0, 0, 0, 0); // Günün başlangıcı

        const end = new Date();
        end.setHours(23, 59, 59, 999); // Günün sonu

        const deliveriesRef = db.collection('deliveries');
        const compDeliveriesQuery = deliveriesRef
            .where('status', '==', DeliveryStatusEnum.DELIVERED) // Teslimat durumu
            .where('createdAt', '>=', start)
            .where('completedAt', '<=', end);

        const snapshot = await compDeliveriesQuery.get();
        const count = snapshot.size; // Bugün tamamlanan teslimat sayısını al

        return({ completedDeliveriesCount: count });
    } catch (error) {
        console.error('Error fetching today\'s completed deliveries:', error);
        return({ error: 'Internal server error' });
    }
  },

  AllCompDeliveries: async () => {
    try {
        const deliveriesRef = db.collection('deliveries');
        const compDeliveriesQuery = deliveriesRef
            .where('status', '==', DeliveryStatusEnum.DELIVERED);
        const snapshot = await compDeliveriesQuery.get();
        const count = snapshot.size;

        return ({allCompletedDeliveries: count});
    } catch (error) {
        console.error('Error fetching today\'s completed deliveries:', error);
        return({ error: 'Internal server error' });
    }
  },

  PendingDelivery: async () => {
    try {
        const deliveriesRef = db.collection('deliveries');
        const pendDeliveriesQuery = deliveriesRef
            .where('status', '==', DeliveryStatusEnum.ASSIGNED);

        const snapshot = await pendDeliveriesQuery.get();
        const count = snapshot.size;
        return ({pendDeliveriesQuery:count}); // Return the count of pending delivery requests
    } catch (error) {
        console.error('Error fetching pending deliveries:', error);
        return(error);
    }
  }
};

export default AdminService;
