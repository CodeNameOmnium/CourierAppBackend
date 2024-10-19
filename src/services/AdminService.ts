import express, { Request, Response } from "express";
import admin, { auth } from "firebase-admin";
import verifyToken from "../middleware/verifyToken";
import verifyAdmin from "../middleware/verifyAdmin";
import { UserRoles } from "../constants/UserRoles";
import { DeliveryStatusEnum } from "../constants/StatusConstants";
import { CourierSchema } from "../constants/Schemas";
import { Collections } from "../constants/Collections";

const router = express.Router();
router.use(verifyToken, verifyAdmin);
const db = admin.firestore();

const AdminService = {
  ActiveCourier: async () => {
    try {
      const couriersRef = db.collection("users");
      const couriersQuery = couriersRef
        .where("role", "==", UserRoles.COURIER)
        .where("assignable", "==", true);
      const snapshot = await couriersQuery.get();
      const activeCouriersCount = snapshot.size; // Aktif kurye sayısını al

      return { activeCouriersCount };
    } catch (error) {
      console.error("Error fetching active couriers:", error);
      return { error: "Error fetching active couriers" };
    }
  },

  AllCourier: async () => {
    try {
      const couriersRef = db.collection("users");
      const couriersQuery = couriersRef.where("role", "==", UserRoles.COURIER);
      const snapshot = await couriersQuery.get();
      const allCouriersCount = snapshot.size; // All kurye sayısını al

      return { allCouriersCount };
    } catch (error) {
      console.error("Error fetching active couriers:", error);
      return { error: "Error fetching all couriers" };
    }
  },

  ActiveCustomers: async () => {
    try {
      const customerRef = db.collection("users");
      const activeCustomersQuery = customerRef.where(
        "role",
        "==",
        UserRoles.CUSTOMER
      );

      const snapshot = await activeCustomersQuery.get();
      const count = snapshot.size; // Aktif müşteri sayısını al

      return { count };
    } catch (error) {
      console.error("Error fetching active customers:", error);
      return { error: "Internal server error" };
    }
  },

  DeliveriesCompleteToday: async () => {
    try {
      const start = new Date();
      start.setHours(0, 0, 0, 0); // Günün başlangıcı

      const end = new Date();
      end.setHours(23, 59, 59, 999); // Günün sonu

      const deliveriesRef = db.collection("deliveries");
      const compDeliveriesQuery = deliveriesRef
        .where("status", "==", DeliveryStatusEnum.DELIVERED) // Teslimat durumu
        .where("createdAt", ">=", start)
        .where("completedAt", "<=", end);

      const snapshot = await compDeliveriesQuery.get();
      const count = snapshot.size; // Bugün tamamlanan teslimat sayısını al

      return { count };
    } catch (error) {
      console.error("Error fetching today's completed deliveries:", error);
      return { error: "Internal server error" };
    }
  },

  AllCompDeliveries: async () => {
    try {
      const deliveriesRef = db.collection("deliveries");
      const compDeliveriesQuery = deliveriesRef.where(
        "status",
        "==",
        DeliveryStatusEnum.DELIVERED
      );
      const snapshot = await compDeliveriesQuery.get();
      const count = snapshot.size;

      return { count };
    } catch (error) {
      console.error("Error fetching today's completed deliveries:", error);
      return { error: "Internal server error" };
    }
  },

  PendingDelivery: async () => {
    try {
      const deliveriesRef = db.collection("deliveries");
      const pendDeliveriesQuery = deliveriesRef.where(
        "status",
        "==",
        DeliveryStatusEnum.CREATED
      );

      const snapshot = await pendDeliveriesQuery.get();
      const count = snapshot.size;
      return { count }; // Return the count of pending delivery requests
    } catch (error) {
      console.error("Error fetching pending deliveries:", error);
      return { error: "Internal server error" };
    }
  },

  DeleteCourier: async (uid: string): Promise<CourierSchema | null> => {
    try {
      const CourierRef = db.collection(Collections.USERS).doc(uid);

      const CourierAccount = await CourierRef.get();
      const Courier = CourierAccount.data() as CourierSchema;
      await admin.auth().deleteUser(uid);
      await CourierRef.delete();
      return Courier;
    } catch (error) {
      console.error("Error deleting Courier:", error);
      return null;
    }
  },

  ApproveCourier: async (uid: string): Promise<CourierSchema | null> => {
    try {
      const CourierRef = db.collection(Collections.USERS).doc(uid);
      const CourierAccount = await CourierRef.get();

      if (!CourierAccount.exists) {
        console.log("Courier is not found.");
        return null;
      }

      const Courier = CourierAccount.data() as CourierSchema;
      Courier.approved = true;
      await CourierRef.update({ approved: true });
      return Courier;
    } catch (error) {
      console.log(error);
      return null;
    }
  },

  unApproveCourier: async (uid: string): Promise<CourierSchema | null> => {
    try {
      const CourierRef = db.collection(Collections.USERS).doc(uid);
      const CourierAccount = await CourierRef.get();

      if (!CourierAccount.exists) {
        console.log("Courier is not found.");
        return null;
      }

      const Courier = CourierAccount.data() as CourierSchema;
      Courier.approved = false;
      await CourierRef.update({ approved: false });
      return Courier;
    } catch (error) {
      console.log(error);
      return null;
    }
  },
};

export default AdminService;
