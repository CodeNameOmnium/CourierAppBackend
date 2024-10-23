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

export default router;
