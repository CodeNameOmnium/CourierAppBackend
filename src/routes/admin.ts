import express, { Request, response, Response } from "express";
import admin from 'firebase-admin';
import verifyToken from "../middleware/verifyToken";
import verifyAdmin from "../middleware/verifyAdmin";
import { UserRoles } from "../constants/UserRoles";
import AdminService from "../services/AdminService";

const router = express.Router();
router.use(verifyToken, verifyAdmin);
const db = admin.firestore();

/**
 * @swagger
 * /admin/dashboard:
 *   get:
 *     summary: Get active couriers
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     responses:
 *       200:
 *         description: Successful response with the number of active couriers
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 activeCourier:
 *                   type: integer
 *                   description: Number of active couriers
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   description: Error message
 */

router.get("/dashboard", async(req:any,res:any) => {
       //? active drivers, customers
       //?all time drivers
       //deliveries today, pending request
       const ACur = await AdminService.ActiveCourier();
       const ACus = await AdminService.ActiveCustomers();
       const AllCur = await AdminService.AllCourier();
       const compDeliveries = await AdminService.DeliveriesCompleteToday();
       const AllCompDeliveries = await AdminService.AllCompDeliveries();
       const pendDeliveries = await AdminService.PendingDelivery();
       const responsData = {ACur,ACus,AllCur,compDeliveries,AllCompDeliveries,pendDeliveries};
       res.json({"Dashboard Json": responsData});
})

router.delete("/admin/courier/:id", async(req:any,res:any) => {
       
})

export default router;