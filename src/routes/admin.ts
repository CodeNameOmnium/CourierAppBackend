import express, { Request, response, Response } from "express";
import admin from "firebase-admin";
import verifyToken from "../middleware/verifyToken";
import verifyAdmin from "../middleware/verifyAdmin";
import AdminService from "../services/AdminService";
import { DeliveryRequestSchema } from "../constants/Schemas";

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
  const assignableCur = await AdminService.assignableCourier();
  const approvedCur = await AdminService.approvedCourier();
  const workingCur = await AdminService.workingCourier();
  const ACus = await AdminService.ActiveCustomers();
  const AllCur = await AdminService.AllCourier();
  const compDeliveries = await AdminService.DeliveriesCompleteToday();
  const AllCompDeliveries = await AdminService.AllCompDeliveries();
  const pendDeliveries = await AdminService.PendingDelivery();
  const responseData = {
    ActiveCouriers: ACur.activeCouriersCount,
    AssignableCourier: assignableCur.assignableCourier,
    ApprovedCourier: approvedCur.count,
    WorkingCourier: workingCur.count,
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

/**
 * @swagger
 * /admin/customer/approve/{id}:
 *   patch:
 *     summary: Approve a customer by ID
 *     security:
 *       - bearerAuth: []  # Bearer token authentication kullanıyorsanız
 *     tags:
 *       - Admin
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: ID of the customer to approve
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Customer approved successfully
 *       404:
 *         description: Customer not found
 *       500:
 *         description: Internal server error
 */
router.patch("/customer/approve/:id", async (req: any, res: any) => {
  try {
    const result = await AdminService.ApproveCustomer(req.params.id, true);
    if (result) {
      res.status(201);
    } else {
      res.status(500).json({ error: "Error approving customer" });
    }
  } catch (error) {
    res.status(500).json({ error: "Error approving customer" });
  }
});

/**
 * @swagger
 * /admin/customer/unapprove/{id}:
 *   patch:
 *     summary: UnApprove a customer by ID
 *     security:
 *       - bearerAuth: []  # Bearer token authentication kullanıyorsanız
 *     tags:
 *       - Admin
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: ID of the customer to unapprove
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Customer approved successfully
 *       404:
 *         description: Customer not found
 *       500:
 *         description: Internal server error
 */
router.patch("/customer/unapprove/:id", async (req: any, res: any) => {
  try {
    const result = await AdminService.ApproveCustomer(req.params.id, false);
    if (result) {
      res.status(201);
    } else {
      res.status(500).json({ error: "Error unapproving customer" });
    }
  } catch (error) {
    res.status(500).json({ error: "Error unapproving customer" });
  }
});

/**
 * @swagger
 * /admin/customer/dashboard/{id}:
 *   get:
 *     summary: Get customer dashboard information
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: The ID of the customer
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Successful response with customer package data
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 CustomerCreatedPackage:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       packageId:
 *                         type: string
 *                       createdAt:
 *                         type: string
 *                         format: date-time
 *                       status:
 *                         type: string
 *                 CustomerPendingPackage:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       packageId:
 *                         type: string
 *                       expectedDelivery:
 *                         type: string
 *                         format: date-time
 *                       status:
 *                         type: string
 *                 CustomerDeliveriedPackage:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       packageId:
 *                         type: string
 *                       deliveredAt:
 *                         type: string
 *                         format: date-time
 *                       status:
 *                         type: string
 *       404:
 *         description: Customer not found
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
router.get("/customer/dashboard/:id", async (req: any, res: any) => {
  const customerCreatedPackage = await AdminService.customerCreatedPackages(
    req.params.id
  );
  const customerPendingPackage = await AdminService.customerPendingPackages(
    req.params.id
  );
  const customerDeliveriedPackages =
    await AdminService.customerDeliveriedPackages(req.params.id);
  const respData = {
    CustomerCreatedPackage: customerCreatedPackage,
    CustomerPendingPackage: customerPendingPackage,
    CustomerDeliveriedPackage: customerDeliveriedPackages,
  };
  res.json(respData);
});

/**
 * @swagger
 * /admin/courier/dashboard/{id}:
 *   get:
 *     summary: Get courier dashboard information  
 *     tags: [Admin]  
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     parameters:
 *       - name: id  
 *         in: path  
 *         required: true  
 *         description: The ID of the courier  
 *         schema:
 *           type: string  
 *     responses:
 *       200:
 *         description: Successful response with courier statistics  
 *         content:
 *           application/json:  
 *             schema:
 *               type: object  
 *               properties:
 *                 CourierAssignCount:  
 *                   type: integer  
 *                   example: 5  
 *                 CourierDailyDeliveriedPackages:  
 *                   type: integer  
 *                   example: 3  
 *                 CourierAllTimeDeliveriedPackage:  
 *                   type: integer  
 *                   example: 100  
 *                 CourierCarryCount:  
 *                   type: integer  
 *                   example: 20  
 *       404:
 *         description: Courier not found 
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
router.get("/courier/dashboard/:id",async (req:any,res:any) => {
  const courierAssignCount = await AdminService.courierAssignCount(req.params.id);
  const courierDailyDeliveriedPackage = await AdminService.courierDailyDeliveriedPackage(req.params.id);
  const courierAllTimeDeliveriedPackage = await AdminService.courierAllTimeDeliveried(req.params.id);
  const courierCarryCount = await AdminService.courierCarryCount(req.params.id);
  const respData = {
    courierAssignCount,
    courierDailyDeliveriedPackage,
    courierAllTimeDeliveriedPackage,
    courierCarryCount
  };
  res.json(respData);
});

/**
 * @swagger
 * /admin/customer/delivery/create:
 *   post:
 *     summary: Create a new delivery
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *                 description: The title of the delivery.
 *               detail:
 *                 type: string
 *                 description: The details of the delivery.
 *               address:
 *                 type: string
 *                 description: The delivery address.
 *             required:
 *               - title
 *               - detail
 *               - address
 *             example:
 *               title: "Book"
 *               detail: "Book to deliver"
 *               address: "123 Delivery St, City, Country"
 *     responses:
 *       201:
 *         description: Delivery created successfully
 *       500:
 *         description: Internal server error
 */
router.post("/customer/delivery/create", async (req: any, res: any) => {
  try {
    console.log("/customer/delivery/create");

    const deliveryData: DeliveryRequestSchema = req.body;

    // Validate incoming data
    if (!deliveryData) {
      console.log("Customer Delivery Create Error: Invalid data");
      return res.status(400).json({ error: "Invalid data" });
    }

    const delivery = await AdminService.createDelivery(deliveryData);
    res.status(201).json(delivery);
  } catch (error: any) {
    console.error("Error creating delivery:", error);
    res.status(500).json({ error: "Error creating delivery:" });
  }
});
export default router;
