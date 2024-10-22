import express, { Request, response, Response } from "express";
import admin from "firebase-admin";
import verifyToken from "../middleware/verifyToken";
import verifyAdmin from "../middleware/verifyAdmin";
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

router.get("/dashboard", async (req: any, res: any) => {
  const ACur = await AdminService.ActiveCourier();
  const ACus = await AdminService.ActiveCustomers();
  const AllCur = await AdminService.AllCourier();
  const compDeliveries = await AdminService.DeliveriesCompleteToday();
  const AllCompDeliveries = await AdminService.AllCompDeliveries();
  const pendDeliveries = await AdminService.PendingDelivery();
  const responseData = {
    ActiveCouriers: ACur.activeCouriersCount,
    AllCouriers: AllCur.allCouriersCount,
    ActiveCustomers: ACus.count,
    TodayCompletedDeliveries: compDeliveries.count,
    AllCompletedDeliveries: AllCompDeliveries.count,
    PendingDeliveries: pendDeliveries.count,
  };
  res.json(responseData);
});

/**
 * @swagger
 * /admin/courier/{id}:
 *   delete:
 *     summary: Delete a courier by ID
 *     security:
 *       - bearerAuth: []  # Bearer token authentication kullanıyorsanız
 *     tags:
 *       - Admin
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: ID of the courier to delete
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Courier deleted successfully
 *       404:
 *         description: Courier not found
 *       500:
 *         description: Internal server error
 */
router.delete("/courier/:id", async (req: any, res: any) => {
  const CourierDelete = await AdminService.DeleteCourier(req.params.id);
  res.json(CourierDelete);
});

/**
 * @swagger
 * /admin/courier/approve/{id}:
 *   patch:
 *     summary: Approve a courier by ID
 *     security:
 *       - bearerAuth: []  # Bearer token authentication kullanıyorsanız
 *     tags:
 *       - Admin
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: ID of the courier to approve
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Courier approved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserSchema'
 *       404:
 *         description: Courier not found
 *       500:
 *         description: Internal server error
 * components:
 *   schemas:
 *     UserSchema:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           example: '123'
 *         name:
 *           type: string
 *           example: 'John Doe'
 *         email:
 *           type: string
 *           example: 'john.doe@example.com'
 *         approved:
 *           type: boolean
 *           example: true
 */
router.patch("/courier/approve/:id", async (req: any, res: any) => {
  const CourierApprove = await AdminService.ApproveCourier(req.params.id);
  res.json(CourierApprove);
});

/**
 * @swagger
 * /admin/courier/unapprove/{id}:
 *   patch:
 *     summary: UnApprove a courier by ID
 *     security:
 *       - bearerAuth: []  # Bearer token authentication kullanıyorsanız
 *     tags:
 *       - Admin
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: ID of the courier to approve
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Courier approved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserSchema'
 *       404:
 *         description: Courier not found
 *       500:
 *         description: Internal server error
 * components:
 *   schemas:
 *     UserSchema:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           example: '123'
 *         name:
 *           type: string
 *           example: 'John Doe'
 *         email:
 *           type: string
 *           example: 'john.doe@example.com'
 *         approved:
 *           type: boolean
 *           example: true
 */
router.patch("/courier/unapprove/:id", async (req: any, res: any) => {
  const CourierUnApprove = await AdminService.unApproveCourier(req.params.id);
  res.json(CourierUnApprove);
});

// router.get("customer/dashboard/:id", async (req:any, res:any) => {
//   res.json( await AdminService.customerPendingPackage(req.params.id));
// })

export default router;
