import admin from "firebase-admin";
import { Collections } from "../constants/Collections";
import { CourierSchema, DeliverySchema } from "../constants/Schemas";
import { DeliveryStatusEnum } from "../constants/StatusConstants";
import { UserRoles } from "../constants/UserRoles";
import UserService from "../services/UserService";
import NotificationManager, { NotificationTypes } from "./Notification";

const db = admin.firestore();

class DeliveryAssign {
  static unassignedDeliveries: DeliverySchema[] = [];
  static MAX_DELIVERY = 5;

  static async syncAllUnassignedDeliveries() {
    try {
      DeliveryAssign.unassignedDeliveries = [];
      const query = db
        .collection(Collections.DELIVERIES)
        .where("status", "==", DeliveryStatusEnum.CREATED);
      const querySnapshot = await query.get();
      querySnapshot.forEach((doc) => {
        const delivery = doc.data() as DeliverySchema;
        if (delivery.id) {
          DeliveryAssign.unassignedDeliveries.push(delivery);
        }
      });
    } catch (error) {
      console.error("Error fetching deliveries:", error);
    }
  }

  static async assignFirstUnassignedDelivery(): Promise<void> {
    try {
      if (DeliveryAssign.unassignedDeliveries.length > 0) {
        const delivery = DeliveryAssign.unassignedDeliveries[0];
        DeliveryAssign.findBestCourier(delivery.id);
      } else {
        const query = db
          .collection(Collections.DELIVERIES)
          .where("status", "==", DeliveryStatusEnum.CREATED);
        const querySnapshot = await query.get();
        querySnapshot.forEach((doc) => {
          const delivery = doc.data() as DeliverySchema;
          return delivery;
        });
      }
    } catch (error) {
      console.log("Error assigning first unassigned delivery");
    }
  }

  static async addUnassignedDelivery(delivery: DeliverySchema) {
    DeliveryAssign.unassignedDeliveries.push(delivery);
  }

  static removeUnassignedDelivery(id: string) {
    DeliveryAssign.unassignedDeliveries =
      DeliveryAssign.unassignedDeliveries.filter(
        (delivery) => delivery.id !== id
      );
  }

  //finde last updated courier
  static async findBestCourier(
    deliveryId: string
  ): Promise<DeliverySchema | boolean> {
    try {
      const usersRef = db.collection(Collections.USERS);
      console.log(deliveryId);

      // Query to find couriers with status NONASSIGNED (status code 2), ordered by lastStatusUpdated (oldest first)
      const availableCouriersSnapshot = await usersRef
        .where("role", "==", UserRoles.COURIER)
        .where("assignability", "==", true)
        .where("approved", "==", true)
        .orderBy("lastStatusUpdated", "asc") // Order by lastStatusUpdated (oldest first)
        .limit(1)
        .get();

      let courier = null;

      if (!availableCouriersSnapshot.empty) {
        // If there is a courier with NONASSIGNED status, get the first one

        courier = availableCouriersSnapshot.docs[0].data() as CourierSchema;
      }
      if (courier) {
        if (courier?.deliveries?.length >= DeliveryAssign.MAX_DELIVERY) {
          await UserService.updateUser(courier.uid, {
            assignability: false,
          });
          console.warn(
            "this courier has more than 5 deliveries : ",
            courier.uid
          );
          return false;
        }
        // If a courier is found, assign the delivery to this courier
        const newDeliveryData = await DeliveryAssign.assignDelivery(
          deliveryId,
          courier.uid
        );
        console.log(
          `Courier assigned: ${courier.uid} to delivery: ${deliveryId}`
        );
        DeliveryAssign.removeUnassignedDelivery(deliveryId);
        return newDeliveryData;
      } else {
        console.warn("No courier found to assign for delivery: ", deliveryId);
        return false;
      }
    } catch (error) {
      console.error("Error finding the best courier:", error);
      return false;
    }
    return false;
  }

  // Assign a delivery request to a courier
  static async assignDelivery(
    deliveryId: string,
    courierId: string
  ): Promise<DeliverySchema | boolean> {
    try {
      const deliveryRef = db.collection(Collections.DELIVERIES).doc(deliveryId);
      const courierRef = db.collection(Collections.USERS).doc(courierId);
      const courier = (await courierRef.get()).data() as CourierSchema;
      await courierRef.update({
        lastStatusUpdated: admin.firestore.FieldValue.serverTimestamp(),
        deliveries: admin.firestore.FieldValue.arrayUnion(deliveryRef),
        assignability:
          courier?.deliveries?.length + 1 === DeliveryAssign.MAX_DELIVERY
            ? false
            : courier.assignability,
      });

      await deliveryRef.update({
        courier: courierRef,
        status: DeliveryStatusEnum.ASSIGNED,
        assignedAt: admin.firestore.FieldValue.serverTimestamp(),
        history: admin.firestore.FieldValue.arrayUnion({
          status: DeliveryStatusEnum.ASSIGNED,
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
      });

      const newDeliveryData = (
        await deliveryRef.get()
      ).data() as DeliverySchema;

      NotificationManager.sendNotification(
        courierId,
        "Yeni teslimat",
        "Yeni bir teslimat talebi var",
        {
          newDeliveryData,
          type: NotificationTypes.ASSIGNED,
        }
      );

      return newDeliveryData;
    } catch (error) {
      console.error("Error assigning courier to delivery:", error);
      return false;
    }
    return false;
  }

  static async checkAllUnassignedDeliveries(): Promise<void> {
    try {
      for (let i = 0; i < DeliveryAssign.unassignedDeliveries.length; i++) {
        const delivery = DeliveryAssign.unassignedDeliveries[i];
        await DeliveryAssign.findBestCourier(delivery.id);
      }
    } catch (error) {
      console.error("Error checkAllUnassignedDeliveries deliveries");
    }
  }
}

export default DeliveryAssign;
