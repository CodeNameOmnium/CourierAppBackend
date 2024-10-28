// routes/Delivery.ts
import express, { Request, Response } from "express";
import CustomerService from "../services/CustomerService";
import verifyToken from "../middleware/verifyToken";
import {
  CourierRequestSchema,
  CourierSchema,
  CustomerRequestSchema,
  CustomerSchema,
} from "../constants/Schemas";
import UserService from "../services/UserService";
import { UserRoles } from "../constants/UserRoles";
import AuthService from "../services/AuthService";
import { response } from "express";
import NotificationManager from "../managers/Notification";

const router = express.Router();

/**
 * @swagger
 * /auth/signup:
 *   post:
 *     summary: Signup
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *                 description: email address.
 *               password:
 *                 type: string
 *                 description: password.
 *               fullname:
 *                 type: string
 *                 description: fullname.
 *               role:
 *                 type: number
 *                 description: User role.
 *             required:
 *               - email
 *               - password
 *               - fullname
 *               - role
 *             example:
 *               email: "example@gmail.com"
 *               password: "password"
 *               fullname: "User Name Surname"
 *               role: 2
 *     responses:
 *       201:
 *         description: Delivery created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 delivery:
 *                   type: object
 *                   description: The object of the newly created delivery.
 *       400:
 *         description: Invalid input
 *       500:
 *         description: Internal server error
 */
router.post("/signup", async (req: any, res: any) => {
  try {
    const userData: CourierRequestSchema | CustomerRequestSchema = req.body;
    const { newUser, customToken } = await AuthService.signUp(userData);
    res.status(201).json({ newUser, customToken });
  } catch (error: any) {
    console.error("Error creating delivery:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Get current user
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     responses:
 *       200:
 *         description: Current user
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   type: object
 *                   description: The object of the current user.
 *       500:
 *         description: Internal server error
 */
router.get("/me", verifyToken, async (req: any, res: any) => {
  try {
    const userId = req.user.user_id;
    const user = await UserService.getUser(userId);
    res.status(200).json(user);
  } catch (error: any) {
    console.error("Error retrieving user:", error);
    res.status(500).json({ error: "Error retrieving user:" });
  }
});

/**
 * @swagger
 * /auth/push-notification-token/:
 *   post:
 *     summary: Add push notification token
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               token:
 *                 type: string
 *                 description: Push notification token.
 *             required:
 *               - token
 *             example:
 *               token: "example"
 *     responses:
 *       200:
 *         description: Token added successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   description: Success message.
 *       500:
 *         description: Internal server error
 */
router.post(
  "/push-notification-token/",
  verifyToken,
  async (req: any, res: any) => {
    try {
      const userId = req.user.user_id;
      const token = req.body.token;
      const response = await NotificationManager.addTokenData(userId, token);
      if (response) {
        res.status(200).json({ message: "Token added successfully" });
      } else {
        res.status(500).json({ error: "Internal server error" });
      }
    } catch (error) {
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

/**
 * @swagger
 * /auth/remove-notification-token/:
 *   delete:
 *     summary: Remove push notification token
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     responses:
 *       200:
 *         description: Token removed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   description: Success message.
 *       404:
 *         description: Token not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   description: Error message when token is not found.
 *       500:
 *         description: Internal server error
 */
router.delete(
  "/remove-notification-token/",
  verifyToken,
  async (req: any, res: any) => {
    try {
      const userId = req.user.user_id;

      // Token'ı silmek için NotificationManager'ı çağır
      const response = await NotificationManager.deleteTokenData(userId);

      if (response) {
        res.status(200).json({ message: "Token removed successfully" });
      } else {
        res.status(404).json({ error: "Token not found" });
      }
    } catch (error) {
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

export default router;
