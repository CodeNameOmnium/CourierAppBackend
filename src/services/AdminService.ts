import express, { Request, Response } from "express";
import admin, { auth } from "firebase-admin";
import verifyToken from "../middleware/verifyToken";
import verifyAdmin from "../middleware/verifyAdmin";
import { UserRoles } from "../constants/UserRoles";
import { DeliveryStatusEnum } from "../constants/StatusConstants";
import {
  CourierSchema,
  CustomerSchema,
  DeliverySchema,
  UserSchema,
} from "../constants/Schemas";
import { Collections } from "../constants/Collections";
import NotificationManager, {
  NotificationTypes,
} from "../managers/Notification";
import DeliveryAssign from "../managers/DeliveryAssign";

const router = express.Router();
router.use(verifyToken, verifyAdmin);
const db = admin.firestore();

const AdminService = {
  ApprovedCouriers: async () => {
    try {
      const couriersRef = db.collection("users");
      const couriersQuery = couriersRef
        .where("role", "==", UserRoles.COURIER)
        .where("approved", "==", true);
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
      const activeCustomersQuery = customerRef
        .where("role", "==", UserRoles.CUSTOMER)
        .where("approved", "==", true);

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
        .where("deliveredAt", ">=", start)
        .where("deliveredAt", "<=", end);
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
      const pendDeliveriesQuery = deliveriesRef.where("status", "in", [
        DeliveryStatusEnum.CREATED,
        DeliveryStatusEnum.ASSIGNED,
      ]);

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
      NotificationManager.deleteTokenData(uid);
      return Courier;
    } catch (error) {
      console.error("Error deleting Courier:", error);
      return null;
    }
  },

  DeleteUser: async (uid: string): Promise<UserSchema | null> => {
    try {
      const userRef = db.collection(Collections.USERS).doc(uid);
      const UserAccount = await userRef.get();
      const User = UserAccount.data() as UserSchema;
      await admin.auth().deleteUser(uid);
      await userRef.delete();

      //delete courier data from realtime database
      const realtimedb = admin.database();
      const courierLocationRef = realtimedb.ref("locations/" + uid);
      courierLocationRef.remove();

      return User;
    } catch (error) {
      console.error("Error deleting User:", error);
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
      NotificationManager.sendNotification(
        uid,
        "Onaylandı",
        "Kullanıcı hesabınız onaylandı. Kullanmaya başlayabilirisiniz.",
        {
          type: NotificationTypes.APPROVED,
        }
      );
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
      NotificationManager.sendNotification(
        uid,
        "Hesap onayı iptal edildi",
        "Kullanıcı hesabınız onaylanmadı. Kullanmaya başlayamazsınız.",
        {
          type: NotificationTypes.UNAPPROVED,
        }
      );
      return Courier;
    } catch (error) {
      console.log(error);
      return null;
    }
  },

  ApproveCustomer: async (uid: string, approved: boolean): Promise<boolean> => {
    try {
      const customerRef = db.collection(Collections.USERS).doc(uid);
      const customerDoc = await customerRef.get();

      if (!customerDoc.exists) {
        console.log("Customer is not found.");
        return false;
      }

      await customerRef.update({ approved: approved });
      return true;
    } catch (error) {
      return false;
    }
  },
  // GET: /admin/customer/dashboard/{id}
  customerDeliveriedPackages: async (uid: string) => {
    try {
      const deliveriesSnapshot = await db.collection("deliveries").get();
      let count = 0;

      for (const doc of deliveriesSnapshot.docs) {
        const deliveryData = doc.data();
        const customerRef = deliveryData.customer;

        // customer alanının tanımlı olduğunu kontrol et
        if (customerRef) {
          const userDoc = await customerRef.get();

          // Eğer döküman varsa ve uid eşleşiyorsa sayacı artır
          if (
            userDoc.exists &&
            userDoc.id === uid &&
            deliveryData.status == DeliveryStatusEnum.DELIVERED
          ) {
            count++;
          }
        }
      }

      return count;
    } catch (error) {
      console.error("Error fetching deliveries: ", error);
      return "Internal Server Error";
    }
  },

  customerPendingPackages: async (uid: string) => {
    try {
      const deliveriesSnapshot = await db.collection("deliveries").get();
      let count = 0;

      for (const doc of deliveriesSnapshot.docs) {
        const deliveryData = doc.data();
        const customerRef = deliveryData.customer;

        // customer alanının tanımlı olduğunu kontrol et
        if (customerRef) {
          const userDoc = await customerRef.get();

          // Eğer döküman varsa ve uid eşleşiyorsa sayacı artır
          if (
            userDoc.exists &&
            userDoc.id === uid &&
            deliveryData.status == DeliveryStatusEnum.ASSIGNED
          ) {
            count++;
          }
        }
      }

      return count;
    } catch (error) {
      console.error("Error fetching deliveries: ", error);
      return "Internal Server Error";
    }
  },

  customerCreatedPackages: async (uid: string) => {
    try {
      const deliveriesSnapshot = await db.collection("deliveries").get();
      let count = 0;

      for (const doc of deliveriesSnapshot.docs) {
        const deliveryData = doc.data();
        const customerRef = deliveryData.customer;

        // customer alanının tanımlı olduğunu kontrol et
        if (customerRef) {
          const userDoc = await customerRef.get();

          // Eğer döküman varsa ve uid eşleşiyorsa sayacı artır
          if (
            userDoc.exists &&
            userDoc.id === uid &&
            deliveryData.status == DeliveryStatusEnum.CREATED
          ) {
            count++;
          }
        }
      }

      return count;
    } catch (error) {
      console.error("Error fetching deliveries: ", error);
      return "Internal Server Error";
    }
  },

  // GET: /admin/courier/dashboard/{id}
  courierAssignCount: async (uid: string) => {
    try {
      const courierRef = db.collection("users").doc(uid);
      const deliveriesRef = db.collection("deliveries");

      const completeDeliveriesQuery = deliveriesRef
        .where("status", "==", DeliveryStatusEnum.ASSIGNED)
        .where("courier", "==", courierRef);

      const snapshot = await completeDeliveriesQuery.get();
      const count = snapshot.size;
      return count;
    } catch (error) {
      return error;
    }
  },

  courierDailyDeliveriedPackage: async (uid: string) => {
    try {
      // Günün başlangıcı ve sonu
      const start = new Date();
      start.setHours(0, 0, 0, 0);

      const end = new Date();
      end.setHours(23, 59, 59, 999);

      // Kurye referansını oluştur
      const courierRef = db.collection("users").doc(uid);
      const deliveriesRef = db.collection("deliveries");

      // Teslimat sorgusunu oluştur
      const completeDeliveriesQuery = deliveriesRef
        .where("status", "==", DeliveryStatusEnum.DELIVERED)
        .where("createdAt", ">=", start)
        .where("completedAt", "<=", end)
        .where("courier", "==", courierRef);

      // Sorguyu çalıştır
      const snapshot = await completeDeliveriesQuery.get();

      // Teslimat sayısını al
      const count = snapshot.size;

      return count;
    } catch (error) {
      return error; // Hata döndür
    }
  },

  courierAllTimeDeliveried: async (uid: string) => {
    try {
      // Kurye referansını oluştur
      const courierRef = db.collection("users").doc(uid);
      const deliveriesRef = db.collection("deliveries");

      // Teslimat sorgusunu oluştur
      const completeDeliveriesQuery = deliveriesRef
        .where("status", "==", DeliveryStatusEnum.DELIVERED)
        .where("courier", "==", courierRef);

      // Sorguyu çalıştır
      const snapshot = await completeDeliveriesQuery.get();

      // Teslimat sayısını al
      const count = snapshot.size;

      return count;
    } catch (error) {
      return error;
    }
  },

  courierCarryCount: async (uid: string) => {
    try {
      const courierRef = db.collection("users").doc(uid);
      const deliveriesRef = db.collection("deliveries");

      const completeDeliveriesQuery = deliveriesRef
        .where("status", "==", DeliveryStatusEnum.CARRIED)
        .where("courier", "==", courierRef);

      const snapshot = await completeDeliveriesQuery.get();
      const count = snapshot.size;
      return count;
    } catch (error) {
      return error;
    }
  },

  assignableCourier: async () => {
    try {
      const courierRef = db.collection("users");
      const completeDeliveriesQuery = courierRef
        .where("role", "==", UserRoles.COURIER)
        .where("assignability", "==", true);

      const snapshot = await completeDeliveriesQuery.get();
      const assignableCourier = snapshot.size;
      return { assignableCourier };
    } catch (error) {
      console.log(error);
      return { error: "fetching assignable courier." };
    }
  },

  approvedCourier: async () => {
    try {
      const courierRef = db.collection("users");
      const approvedCourierQuery = courierRef
        .where("role", "==", UserRoles.COURIER)
        .where("approved", "==", true);
      const snapshot = await approvedCourierQuery.get();
      const count = snapshot.size;
      return { count };
    } catch (error) {
      console.log(error);
      return { error: "approved cour fetching fail." };
    }
  },

  workingCourier: async () => {
    try {
      const couriersRef = await db
        .collection("users")
        .where("role", "==", UserRoles.COURIER)
        .where("status", "==", DeliveryStatusEnum.CARRIED)
        .get();

      const count = couriersRef.size;
      return { count };
    } catch (error) {
      console.log(error);
      return { error: error };
    }
  },

  getDelivery: async (id: string) => {
    try {
      const deliveryRef = db.collection(Collections.DELIVERIES).doc(id);
      const deliveryDoc = await deliveryRef.get();

      if (!deliveryDoc.exists) {
        console.error(`User with ID ${id} not found.`);
        return null;
      }

      const delivery = deliveryDoc.data() as DeliverySchema;

      return delivery;
    } catch (error) {
      console.log(error);
      return null;
    }
  },
  createDelivery: async (delivery: Partial<DeliverySchema>) => {
    try {
      const deliveryRef = db.collection("deliveries").doc();
      await deliveryRef.set({
        ...delivery,
        id: deliveryRef.id,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        history: [],
        status: DeliveryStatusEnum.CREATED,
        searchParam: (delivery.title || "").toString().toLowerCase(),
      });
      const deliveryDoc = await deliveryRef.get();

      if (!deliveryDoc.exists) {
        return null;
      }

      const data = deliveryDoc.data() as DeliverySchema;
      DeliveryAssign.addUnassignedDelivery(data);
      DeliveryAssign.checkAllUnassignedDeliveries();
      return data;
    } catch (error) {
      console.log(error);
      return null;
    }
  },
  PendingDeliveriesList: async (
    limit: number,
    lastDocId?: string
  ): Promise<{
    deliveries: DeliverySchema[];
    lastVisible: FirebaseFirestore.QueryDocumentSnapshot | null;
  }> => {
    try {
      let query = db
        .collection(Collections.DELIVERIES)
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

  DeliveredDeliveriesList: async (
    limit: number,
    lastDocId?: string
  ): Promise<{
    deliveries: DeliverySchema[];
    lastVisible: FirebaseFirestore.QueryDocumentSnapshot | null;
  }> => {
    try {
      let query = db
        .collection(Collections.DELIVERIES)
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

  UserListQuery: async (
    userRole: UserRoles,
    approved: boolean,
    limit: number,
    lastDocId?: string
  ): Promise<{
    list: any[];
    lastVisible: FirebaseFirestore.QueryDocumentSnapshot | null;
  }> => {
    try {
      let query = db
        .collection(Collections.USERS)
        .where("approved", "==", approved)
        .where("role", "==", userRole)
        .orderBy("createdAt", "desc")
        .limit(limit);

      // If lastDocId is provided, convert it to a document reference and use for pagination
      if (lastDocId) {
        const lastDoc = await db
          .collection(Collections.USERS)
          .doc(lastDocId)
          .get();
        if (lastDoc.exists) {
          query = query.startAfter(lastDoc);
        }
      }

      const querySnapshot = await query.get();
      const list: any[] = [];

      querySnapshot.forEach((doc) => {
        const user = doc.data();
        list.push(user);
      });

      const lastVisible =
        querySnapshot.docs[querySnapshot.docs.length - 1] || null;

      return { list, lastVisible };
    } catch (error) {
      console.error("Error fetching deliveries:", error);
      throw error;
    }
  },
};

export default AdminService;
