import admin from "firebase-admin";
import { Collections } from "../constants/Collections";
const db = admin.firestore();
import Expo, { ExpoPushMessage } from "expo-server-sdk";
import { response } from "express";
const expo = new Expo();

export enum NotificationTypes {
  DELETED = "deleted",
  ASSIGNED = "assigned",
  UPDATED = "updated",
  DELIVERED = "delivered",
  APPROVED = "approved",
  UNAPPROVED = "unapproved",
}

class NotificationManager {
  static Tokens: { uid: string; token: string }[] = [];

  static async syncTokens() {
    NotificationManager.Tokens = [];
    try {
      await db
        .collection(Collections.NOTIFICATION_TOKENS)
        .get()
        .then((querySnapshot) => {
          querySnapshot.forEach((doc) => {
            const token = doc.data().token;
            const uid = doc.data().uid;
            NotificationManager.Tokens.push({ uid, token });
          });
        });
    } catch (error) {
      console.error(error);
    }
  }

  static async addTokenData(uid: string, token: string): Promise<boolean> {
    try {
      console.log(NotificationManager.Tokens);
      console.log(uid, token);

      if (token.includes("Error")) {
        return false;
      }

      // Reference to the notification tokens collection
      const dataRef = db.collection(Collections.NOTIFICATION_TOKENS).doc(uid);

      // Check if any other document exists with the same token but different UID
      const tokenQuerySnapshot = await db
        .collection(Collections.NOTIFICATION_TOKENS)
        .where("token", "==", token)
        .get();

      if (!tokenQuerySnapshot.empty) {
        // Iterate over the documents and delete those that have a different uid
        tokenQuerySnapshot.forEach(async (doc) => {
          if (doc.id !== uid) {
            await doc.ref.delete(); // Remove the other document with the same token
            console.log(
              `Deleted document with uid ${doc.id} due to duplicate token`
            );
          }
        });
      }

      // Now proceed with the normal logic: check if the current user's token already exists
      const dataDoc = await dataRef.get();

      if (dataDoc.exists) {
        // If the document exists, update the token data
        const response = await NotificationManager.updateTokenData(uid, token);
        return response ? true : false;
      } else {
        // If the document doesn't exist, create a new one
        await dataRef.set({
          uid,
          token,
          user: db.collection(Collections.USERS).doc(uid),
        });
        NotificationManager.Tokens.push({ uid, token });
        return true;
      }
    } catch (error) {
      console.log(error);
      return false;
    }
  }

  static async updateTokenData(uid: string, token: string): Promise<boolean> {
    try {
      const dataRef = db.collection(Collections.NOTIFICATION_TOKENS).doc(uid);
      await dataRef.update({ token });
      NotificationManager.Tokens.forEach((t) => {
        if (t.uid === uid) {
          t.token = token;
        }
      });
      return true;
    } catch (error) {
      return false;
    }
  }
  static async deleteTokenData(uid: string): Promise<boolean> {
    try {
      NotificationManager.Tokens = NotificationManager.Tokens.filter(
        (t) => t.uid !== uid
      );

      const dataRef = db.collection(Collections.NOTIFICATION_TOKENS).doc(uid);
      await dataRef.delete();
      return true;
    } catch (error) {
      return false;
    }
  }

  static async getToken(
    uid: string
  ): Promise<{ uid: string; token: string } | null> {
    try {
      const tokenData = NotificationManager.Tokens.find((t) => t.uid === uid);
      if (tokenData) {
        return tokenData;
      }
      const dataRef = db.collection(Collections.NOTIFICATION_TOKENS).doc(uid);
      const dataDoc = await dataRef.get();
      if (dataDoc.exists) {
        const data = dataDoc.data();
        return {
          uid: data?.uid,
          token: data?.token,
        };
      } else {
        return null;
      }
    } catch (error) {
      return null;
    }
  }

  static async sendNotification(
    uid: string,
    title: string,
    message: string,
    data: any
  ) {
    try {
      const messages = [];

      const response = await NotificationManager.getToken(uid);
      if (!response) {
        return;
      }

      const pushToken = response.token;
      // Push token geçerli mi kontrol edin
      if (!Expo.isExpoPushToken(pushToken)) {
        console.error(`Push token ${pushToken} geçerli değil.`);
        return;
      }

      // Mesajı oluşturun
      messages.push({
        to: pushToken,
        sound: { name: "default" },
        title: title,
        body: message,
        data: data,
      });

      // Mesajları Expo sunucusuna gönderin
      const chunks = expo.chunkPushNotifications(messages as ExpoPushMessage[]);
      const tickets = [];
      for (let chunk of chunks) {
        try {
          const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
          tickets.push(...ticketChunk);
        } catch (error) {
          console.error("Error sending notification", error);
        }
      }
    } catch (error) {
      console.error("Error sending notification", error);
    }
  }
}

export default NotificationManager;
