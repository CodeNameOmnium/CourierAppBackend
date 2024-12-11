import express, { Request, response, Response } from "express";
import admin from "firebase-admin";
import verifyToken from "../middleware/verifyToken";
import verifyAdmin from "../middleware/verifyAdmin";
import AdminService from "../services/AdminService";
import { CustomerSchema, DeliveryRequestSchema } from "../constants/Schemas";
import CustomerService from "../services/CustomerService";
import UserService from "../services/UserService";
import DeliveryAssign from "../managers/DeliveryAssign";
import NotificationManager, {
  NotificationTypes,
} from "../managers/Notification";
import { UserRoles } from "../constants/UserRoles";
import Search from "../services/SearchService";
import { DeliveryStatusEnum } from "../constants/StatusConstants";

const router = express.Router();
router.use(verifyToken, verifyAdmin);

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
  const ACur = await AdminService.ApprovedCouriers();
  const assignableCur = await AdminService.assignableCourier();
  const approvedCur = await AdminService.ApprovedCouriers();
  const workingCur = await AdminService.workingCourier();
  const ACus = await AdminService.ActiveCustomers();
  const AllCur = await AdminService.AllCourier();
  const compDeliveries = await AdminService.DeliveriesCompleteToday();
  const AllCompDeliveries = await AdminService.AllCompDeliveries();
  const pendDeliveries = await AdminService.PendingDelivery();
  const responseData = {
    ApprovedCouriers: ACur.activeCouriersCount,
    AssignableCourier: assignableCur.assignableCourier,
    ApprovedCourier: approvedCur.activeCouriersCount,
    WorkingCourier: workingCur.count,
    AllCouriers: AllCur.allCouriersCount,
    ApprovedCustomers: ACus.count,
    TodayCompletedDeliveries: compDeliveries.count,
    AllCompletedDeliveries: AllCompDeliveries.count,
    PendingDeliveries: pendDeliveries.count,
  };

  res.json(responseData);
});

////// COURIER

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
 * /admin/courier/{id}:
 *   delete:
 *     summary: Delete a courier by ID
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: The ID of the courier to delete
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
  try {
    const courierId = req.params.id;

    const courier = await AdminService.DeleteCourier(courierId);
    if (courier) {
      res.status(201).json(courier);
    } else {
      res.status(400).json({ error: "Courier not deleted" });
    }
  } catch (error: any) {
    console.error("Error deleting courier:", error);
    res.status(500).json({ error: "Error deleting Courier:" });
  }
});

/**
 * @swagger
 * /admin/courier/update/{id}:
 *   put:
 *     summary: Update a courier by ID
 *     description: Update a courier by ID
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: The ID of the courier
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               fullname:
 *                 type: string
 *                 description: Updated name of the courier
 *     responses:
 *       200:
 *         description: Courier updated successfully
 *       400:
 *         description: Invalid data
 *       500:
 *         description: Internal server error
 */
router.put("/courier/update/:id", async (req: any, res: any) => {
  try {
    const courierId = req.params.id;

    const courierData = req.body;
    const updatedCourier = await UserService.updateUser(courierId, courierData);

    if (updatedCourier) {
      res.status(201).json(updatedCourier);
    } else {
      res.status(400).json({ error: "Courier not updated" });
    }
  } catch (error: any) {
    console.error("Error updating Courier:", error);
    res.status(500).json({ error: "Error updating Courier:" });
  }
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
router.get("/courier/dashboard/:id", async (req: any, res: any) => {
  const courierAssignCount = await AdminService.courierAssignCount(
    req.params.id
  );
  const courierDailyDeliveriedPackage =
    await AdminService.courierDailyDeliveriedPackage(req.params.id);
  const courierAllTimeDeliveriedPackage =
    await AdminService.courierAllTimeDeliveried(req.params.id);
  const courierCarryCount = await AdminService.courierCarryCount(req.params.id);
  const respData = {
    courierAssignCount,
    courierDailyDeliveriedPackage,
    courierAllTimeDeliveriedPackage,
    courierCarryCount,
  };

  res.status(200).json(respData);
});

/**
 * @swagger
 * /admin/courier/list/{listName}:
 *   get:
 *     summary: Get list of couriers
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     parameters:
 *       - name: listName
 *         in: path
 *         required: true
 *         description: The name of the list
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Successful response
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 list:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/UserSchema'
 *                 lastDocId:
 *                   type: string
 *                   description: The ID of the last document in the list
 *       400:
 *         description: Invalid list name
 *       500:
 *         description: Internal server error
 */
router.get("/courier/list/:listName", async (req: any, res: any) => {
  try {
    const user_id = req.user.user_id;
    const limit = parseInt(req.query.limit) || 10; // Default to 10 if limit is not provided
    const lastDocId = req.query.lastDocId || null;

    if (!user_id) {
      return res.status(400).json({ error: "customerId is required" });
    }

    if (req.params.listName === "approved") {
      const { list, lastVisible } = await AdminService.UserListQuery(
        UserRoles.COURIER,
        true,
        limit,
        lastDocId
      );
      res.status(200).json({
        list,
        lastDocId: lastVisible ? lastVisible.id : null,
      });
    } else if (req.params.listName === "unapproved") {
      const { list, lastVisible } = await AdminService.UserListQuery(
        UserRoles.COURIER,
        false,
        limit,
        lastDocId
      );
      res.status(200).json({
        list,
        lastDocId: lastVisible ? lastVisible.id : null,
      });
    } else {
      res.status(400).json({ error: "Unknown list name" });
    }
  } catch (error: any) {
    console.error("Error retrieving  couriers:", error);
    res.status(500).json({ error: "Error retrievig couriers" });
  }
});

/**
 * @swagger
 * /admin/courier/{id}:
 *   get:
 *     summary: Get courier by ID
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
 *         description: Successful response
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserSchema'
 *       400:
 *         description: Invalid ID
 *       500:
 *         description: Internal server error
 */
router.get("/courier/:id", async (req: any, res: any) => {
  try {
    const courierId = req.params.id;

    const courier = await UserService.getUser(courierId);
    if (courier) {
      res.status(200).json(courier);
    } else {
      res.status(400).json({ error: "Courier not found" });
    }
  } catch (error) {
    console.error("Error retrieving Courier:", error);
    res.status(500).json({ error: "Error retrieving Courier:" });
  }
});

////// CUSTOMER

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
      res.status(201).json(result);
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
      res.status(201).json(result);
    } else {
      res.status(500).json({ error: "Error unapproving customer" });
    }
  } catch (error) {
    res.status(500).json({ error: "Error unapproving customer" });
  }
});

/**
 * @swagger
 * /admin/customer/{id}:
 *   delete:
 *     summary: Delete a Customer
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: The ID of the customer to delete
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Customer deleted successfully
 *       404:
 *         description: Customer not found
 *       500:
 *         description: Internal server error
 */
router.delete("/customer/:id", async (req: any, res: any) => {
  try {
    const customerId = req.params.id;

    const customer = await AdminService.DeleteUser(customerId);
    if (customer) {
      res.status(201).json(customer);
    } else {
      res.status(400).json({ error: "Delivery not deleted" });
    }
  } catch (error: any) {
    console.error("Error creating delivery:", error);
    res.status(500).json({ error: "Error creating delivery:" });
  }
});

/**
 * @swagger
 * /admin/customer/update/{id}:
 *   put:
 *     summary: Update a customer
 *     description: Update a customer by ID
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: The ID of the customer to update
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               companyName:
 *                 type: string
 *                 description: Updated name of the courier
 *     responses:
 *       200:
 *         description: Customer updated successfully
 *       400:
 *         description: Invalid data
 *       500:
 *         description: Internal server error
 */
router.put("/customer/update/:id", async (req: any, res: any) => {
  try {
    const customerId = req.params.id;

    const customerData = req.body;
    const updatedCustomer = await UserService.updateUser(
      customerId,
      customerData
    );

    if (updatedCustomer) {
      res.status(201).json(updatedCustomer);
    } else {
      res.status(400).json({ error: "Customer not updated" });
    }
  } catch (error: any) {
    console.error("Error updating customer:", error);
    res.status(500).json({ error: "Error updating customer:" });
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
  try {
    const customerId = req.params.id; // Assuming user is authenticated and customer ID is available in `req.user`

    // Get current date for daily and monthly filters
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0); // Start of today
    const endOfDay = new Date(now);

    // Firestore queries
    const dailyDeliveredQuery = await CustomerService.DeliveriesQuery({
      customerId: customerId,
      status: DeliveryStatusEnum.DELIVERED,
      startDate: startOfDay,
      endDate: endOfDay,
    });

    const allTimeDeliveredQuery = await CustomerService.DeliveriesQuery({
      customerId: customerId,
      status: DeliveryStatusEnum.DELIVERED,
    });

    const pendingQuery = await CustomerService.DeliveriesQuery({
      customerId: customerId,
      notStatus: DeliveryStatusEnum.DELIVERED,
    });

    // Construct response data
    const responseData = {
      dailyDeliveredCount: dailyDeliveredQuery.size || 0,
      allTimeDeliveredCount: allTimeDeliveredQuery.size || 0,
      pendingCount: pendingQuery.size || 0,
    };

    // Send response
    res.status(200).json(responseData);
  } catch (error) {
    res.status(500).json({ error: "Error in /dashboard route" });
  }
});

/**
 * @swagger
 * /admin/customer/list/{listName}:
 *   get:
 *     summary: Get list of customers
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     parameters:
 *       - name: listName
 *         in: path
 *         required: true
 *         description: The name of the list
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Successful response
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 list:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/UserSchema'
 *                 lastDocId:
 *                   type: string
 *                   description: The ID of the last document in the list
 *       400:
 *         description: Invalid list name
 *       500:
 *         description: Internal server error
 */
router.get("/customer/list/:listName", async (req: any, res: any) => {
  try {
    const user_id = req.user.user_id;
    const limit = parseInt(req.query.limit) || 10; // Default to 10 if limit is not provided
    const lastDocId = req.query.lastDocId || null;

    if (!user_id) {
      return res.status(400).json({ error: "customerId is required" });
    }

    if (req.params.listName === "approved") {
      const { list, lastVisible } = await AdminService.UserListQuery(
        UserRoles.CUSTOMER,
        true,
        limit,
        lastDocId
      );
      res.status(200).json({
        list,
        lastDocId: lastVisible ? lastVisible.id : null,
      });
    } else if (req.params.listName === "unapproved") {
      const { list, lastVisible } = await AdminService.UserListQuery(
        UserRoles.CUSTOMER,
        false,
        limit,
        lastDocId
      );
      res.status(200).json({
        list,
        lastDocId: lastVisible ? lastVisible.id : null,
      });
    } else {
      res.status(400).json({ error: "Unknown list name" });
    }
  } catch (error: any) {
    console.error("Error retrieving customer list:", error);
    res.status(500).json({ error: "Error retrieving customer list" });
  }
});

/**
 * @swagger
 * /admin/customer/{id}:
 *   get:
 *     summary: Get customer by ID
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
 *         description: Successful response
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserSchema'
 *       400:
 *         description: Invalid ID
 *       500:
 *         description: Internal server error
 */
router.get("/customer/:id", async (req: any, res: any) => {
  try {
    const customerId = req.params.id;

    const customer = await UserService.getUser(customerId);
    if (customer) {
      res.status(200).json(customer);
    } else {
      res.status(400).json({ error: "Customer not found" });
    }
  } catch (error) {
    console.error("Error retrieving Customer:", error);
    res.status(500).json({ error: "Error retrieving Customer:" });
  }
});

/////// DELIVERY

/**
 * @swagger
 * /admin/delivery/create:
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
router.post("/delivery/create", async (req: any, res: any) => {
  try {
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

/**
 * @swagger
 * /admin/delivery/{id}:
 *   delete:
 *     summary: Delete a delivery
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: The ID of the delivery
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Delivery deleted successfully
 *       404:
 *         description: Delivery not found
 *       500:
 *         description: Internal server error
 */
router.delete("/delivery/:id", async (req: any, res: any) => {
  try {
    const deliveryId = req.params.id;

    const delivery = await CustomerService.deleteDelivery(deliveryId);
    if (delivery && delivery.customer) {
      const customerDoc = await delivery.customer.get();
      const customer = customerDoc.data() as CustomerSchema;
      NotificationManager.sendNotification(
        customer.uid,
        "Teslimat iptal edildi",
        delivery.title + " başlıklı teslimat iptal edildi",
        { delivery, type: NotificationTypes.DELETED }
      );
    }
    if (delivery) {
      res.status(201).json(delivery);
    } else {
      res.status(400).json({ error: "Delivery not deleted" });
    }
  } catch (error: any) {
    console.error("Error creating delivery:", error);
    res.status(500).json({ error: "Error creating delivery:" });
  }
});

/**
 * @swagger
 * /admin/delivery/update/{id}:
 *   put:
 *     summary: Update a delivery
 *     description: Updates a specific delivery by ID. Only accessible by users with the 'CUSTOMER' role.
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: The ID of the delivery
 *         schema:
 *           type: string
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
 *               recieverName:
 *                 type: string
 *                 description: The name of the reciever
 *               recieverPhone:
 *                 type: string
 *                 description: The phone number of the reciever
 *             example:
 *               title: "Book"
 *               detail: "Book to deliver"
 *               address: "123 Delivery St, City, Country"
 *     responses:
 *       200:
 *         description: Delivery updated successfully
 *       400:
 *         description: Invalid data
 *       500:
 *         description: Internal server error
 */
router.put("/delivery/update/:id", async (req: any, res: any) => {
  try {
    const deliveryId = req.params.id;

    const updatedData = req.body;
    const updatedDelivery = await CustomerService.updateDelivery(
      deliveryId,
      updatedData
    );

    if (updatedDelivery) {
      res.status(200).json(updatedDelivery);
    } else {
      res.status(400).json({ error: "Delivery not updated" });
    }
  } catch (error: any) {
    console.error("Error updating delivery:", error);
    res.status(500).json({ error: "Error updating delivery:" });
  }
});

/**
 * @swagger
 * /admin/delivery/auto-assign/{id}:
 *   get:
 *     summary: Auto-assign the best courier for a delivery
 *     description: Automatically assigns the best courier to a delivery by ID.
 *     tags:
 *       - Admin
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The courier ID to auto-assign for the delivery
 *         schema:
 *           type: string
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     responses:
 *       201:
 *         description: Courier assigned successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 newDeliveryData:
 *                   type: object
 *                   description: The new delivery assignment data
 *       404:
 *         description: Delivery assignment failed (courier not found or assignment not possible)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Delivery not assigned"
 *       401:
 *         description: Unauthorized (if the user is not a Admin or token is invalid)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "User is not a Admin"
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Error message"
 */
router.get("/delivery/auto-assign/:id", async (req: any, res: any) => {
  try {
    const newDeliveryId: string = req.params.id;
    const newDeliveryData = await DeliveryAssign.findBestCourier(newDeliveryId);
    if (newDeliveryData) {
      res.status(201).json(newDeliveryData);
    } else {
      res.status(100).json(false);
    }
  } catch (error: any) {
    console.error("Error assigning courier:", error);
    res.status(500).json({ error: "Error assigning courier" });
  }
});

/**
 * @swagger
 * /admin/delivery/list/{listName}:
 *   get:
 *     summary: Get list of deliveries
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     parameters:
 *       - name: listName
 *         in: path
 *         required: true
 *         description: The name of the list
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Successful response
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 list:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/UserSchema'
 *                 lastDocId:
 *                   type: string
 *                   description: The ID of the last document in the list
 *       400:
 *         description: Invalid list name
 *       500:
 *         description: Internal server error
 */
router.get("/delivery/list/:listName", async (req: any, res: any) => {
  try {
    const user_id = req.user.user_id;
    const limit = parseInt(req.query.limit) || 10; // Default to 10 if limit is not provided
    const lastDocId = req.query.lastDocId || null;

    if (!user_id) {
      return res.status(400).json({ error: "customerId is required" });
    }

    if (req.params.listName === "pending") {
      const { deliveries, lastVisible } =
        await AdminService.PendingDeliveriesList(limit, lastDocId);
      res.status(200).json({
        deliveries,
        lastDocId: lastVisible ? lastVisible.id : null,
      });
    } else if (req.params.listName === "delivered") {
      const { deliveries, lastVisible } =
        await AdminService.DeliveredDeliveriesList(limit, lastDocId);
      res.status(200).json({
        deliveries,
        lastDocId: lastVisible ? lastVisible.id : null,
      });
    } else {
      res.status(400).json({ error: "Unknown list name" });
    }
  } catch (error: any) {
    console.error("Error retrieving pending deliveries:", error);
    res.status(500).json({ error: "Error retrieving pending deliveries" });
  }
});

/**
 * @swagger
 * /admin/delivery/{id}:
 *   get:
 *     summary: Get delivery by ID
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: The ID of the delivery
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Successful response
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserSchema'
 *       400:
 *         description: Invalid ID
 *       500:
 *         description: Internal server error
 */
router.get("/delivery/:id", async (req: any, res: any) => {
  try {
    const deliveryId = req.params.id;
    const delivery = await AdminService.getDelivery(deliveryId);
    if (delivery) {
      res.status(200).json(delivery);
    } else {
      res.status(400).json({ error: "Delivery not found" });
    }
  } catch (error) {
    console.error("Error retrieving Delivery:", error);
    res.status(500).json({ error: "Error retrieving Delivery:" });
  }
});

/**
 * @swagger
 * /admin/search/customer/{search}:
 *   get:
 *     summary: Search for customers by search string
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     parameters:
 *       - name: search
 *         in: path
 *         required: true
 *         description: The search string to find matching customers
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: A list of customers matching the search term
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: string
 *                     description: The ID of the customer
 *                   name:
 *                     type: string
 *                     description: The name of the customer
 *                   email:
 *                     type: string
 *                     description: The email of the customer
 *                   role:
 *                     type: string
 *                     description: The role of the customer
 *       400:
 *         description: Invalid search term
 *       401:
 *         description: Unauthorized - Authentication token required
 *       500:
 *         description: Internal server error
 */
router.get("/search/customer/:search", async (req: any, res: any) => {
  try {
    const searchString = req.params.search;
    const search = await Search.getSearch(
      searchString,
      "users",
      "searchParam",
      UserRoles.CUSTOMER
    );
    res.status(200).json(search);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Error retrieving Delivery:" });
  }
});

/**
 * @swagger
 * /admin/search/courier/{search}:
 *   get:
 *     summary: Search for couriers by a given search string
 *     tags: [Admin]
 *     description: This endpoint allows searching for couriers based on the provided search parameter.
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     parameters:
 *       - in: path
 *         name: search
 *         required: true
 *         description: The search string to look for couriers
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: A list of couriers matching the search criteria
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: integer
 *                     description: The ID of the courier
 *                   name:
 *                     type: string
 *                     description: The name of the courier
 *                   email:
 *                     type: string
 *                     description: The email of the courier
 *       500:
 *         description: Internal server error if the search fails
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   description: Error message
 */
router.get("/search/courier/:search", async (req: any, res: any) => {
  try {
    const searchString = req.params.search;
    const search = await Search.getSearch(
      searchString,
      "users",
      "searchParam",
      UserRoles.COURIER
    );
    res.status(200).json(search);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Error retrieving Delivery:" });
  }
});

/**
 * @swagger
 * /admin/search/delivery/{search}:
 *   get:
 *     summary: Search for deliveries by a given search string
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     description: This endpoint allows searching for deliveries based on the provided search parameter.
 *     parameters:
 *       - in: path
 *         name: search
 *         required: true
 *         description: The search string to look for deliveries
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: A list of deliveries matching the search criteria
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: integer
 *                     description: The ID of the delivery
 *                   status:
 *                     type: string
 *                     description: The current status of the delivery (e.g., "in-progress", "completed")
 *                   delivery_date:
 *                     type: string
 *                     format: date-time
 *                     description: The date and time when the delivery was made
 *                   courier:
 *                     type: string
 *                     description: The name of the courier handling the delivery
 *       500:
 *         description: Internal server error if the search fails
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   description: Error message
 */
router.get("/search/delivery/:search", async (req: any, res: any) => {
  try {
    const searchString = req.params.search;
    const search = await Search.getSearch(
      searchString,
      "deliveries",
      "searchParam"
    );
    res.status(200).json(search);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Error retrieving Delivery:" });
  }
});

export default router;
