import admin from "firebase-admin";
import { Collections } from "../constants/Collections";
import { DeliverySchema } from "../constants/Schemas";
import { DeliveryStatusEnum } from "../constants/StatusConstants";
import { UserRoles } from "../constants/UserRoles";
import CustomerService from "../services/CustomerService";
import UserService from "../services/UserService";

const db = admin.firestore();

class DeliveryAssign {
  static unassignedDeliveries: DeliverySchema[] = [];

  static async syncAllUnassignedDeliveries() {
    try {
      DeliveryAssign.unassignedDeliveries = [];
      const query = db
        .collection(Collections.DELIVERIES)
        .where("status", "==", DeliveryStatusEnum.CREATED);
      const querySnapshot = await query.get();
      querySnapshot.forEach((doc) => {
        const delivery = doc.data() as DeliverySchema;
        DeliveryAssign.unassignedDeliveries.push(delivery);
      });
    } catch (error) {
      console.error("Error fetching deliveries:", error);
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
  static async findBestCourier(deliveryId: string): Promise<boolean> {
    try {
      const usersRef = db.collection(Collections.USERS);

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
        courier = availableCouriersSnapshot.docs[0].data();
        courier.id = availableCouriersSnapshot.docs[0].id;
      }

      if (courier) {
        // If a courier is found, assign the delivery to this courier
        const newDeliveryData = await DeliveryAssign.assignDelivery(
          deliveryId,
          courier.id
        );
        console.log(
          `Courier assigned: ${courier.id} to delivery: ${deliveryId}`
        );
        DeliveryAssign.removeUnassignedDelivery(deliveryId);
        return newDeliveryData;
      } else {
        console.warn("No courier found to assign.");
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
  ): Promise<boolean> {
    try {
      const deliveryRef = db.collection(Collections.DELIVERIES).doc(deliveryId);
      const courierRef = db.collection(Collections.USERS).doc(courierId);

      await courierRef.update({
        deliveries: admin.firestore.FieldValue.arrayUnion(deliveryRef),
      });

      await deliveryRef.update({
        courier: courierRef,
        status: DeliveryStatusEnum.ASSIGNED,
        assignedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      return true;
    } catch (error) {
      console.error("Error assigning courier to delivery:", error);
      return false;
    }
    return false;
  }

  static async checkAllUnassignedDeliveries(): Promise<any> {
    try {
      DeliveryAssign.unassignedDeliveries.forEach(async (delivery) => {
        await DeliveryAssign.findBestCourier(delivery.id);
      });
    } catch (error) {
      console.error("Error fetching deliveries:", error);
    }
  }
}

export default DeliveryAssign;
