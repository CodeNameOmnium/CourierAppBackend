import express, { Request, Response } from "express";
import CustomerService from "../services/CustomerService";
import verifyToken from "../middleware/verifyToken";
import { DeliverySchema } from "../constants/Schemas";
import DeliveryAssign from "../managers/DeliveryAssign";
import { DeliveryStatusEnum } from "../constants/StatusConstants";
import verifyCustomer from "../middleware/verifyCustomer";
import { Collections } from "../constants/Collections";
import Search from "../services/SearchService";

const router = express.Router();

router.use(verifyToken, verifyCustomer);

/**
 * @swagger
 * /customer/dashboard:
 *   get:
 *     summary: Get dashboard metrics for deliveries
 *     description: Retrieves daily delivered count, monthly delivered count, all-time delivered count, and pending count for a customer.
 *     tags:
 *       - Customer
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     responses:
 *       200:
 *         description: Dashboard data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 dailyDeliveredCount:
 *                   type: integer
 *                   example: 5
 *                   description: Number of deliveries completed today
 *                 monthlyDeliveredCount:
 *                   type: integer
 *                   example: 30
 *                   description: Number of deliveries completed this month
 *                 allTimeDeliveredCount:
 *                   type: integer
 *                   example: 120
 *                   description: Total number of deliveries completed by the customer
 *                 pendingCount:
 *                   type: integer
 *                   example: 7
 *                   description: Number of pending deliveries for the customer
 *       401:
 *         description: Unauthorized (if the user token is invalid or missing)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Unauthorized"
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Internal server error"
 */
router.get("/dashboard", async (req: any, res: any) => {
  try {
    const customerId = req.user.user_id; // Assuming user is authenticated and customer ID is available in `req.user`

    // Get current date for daily and monthly filters
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0); // Start of today
    const endOfDay = new Date(now);

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1); // Start of the month
    const endOfMonth = new Date(); // End of the month

    // Firestore queries
    const dailyDeliveredQuery = CustomerService.DeliveriesQuery({
      customerId: customerId,
      status: DeliveryStatusEnum.DELIVERED,
      startDate: startOfDay,
      endDate: endOfDay,
    });

    const monthlyDeliveredQuery = CustomerService.DeliveriesQuery({
      customerId: customerId,
      status: DeliveryStatusEnum.DELIVERED,
      startDate: startOfMonth,
      endDate: endOfMonth,
    });

    const allTimeDeliveredQuery = CustomerService.DeliveriesQuery({
      customerId: customerId,
      status: DeliveryStatusEnum.DELIVERED,
    });

    const pendingQuery = CustomerService.DeliveriesQuery({
      customerId: customerId,
      notStatus: DeliveryStatusEnum.DELIVERED,
    });

    // Execute all queries in parallel
    const [dailyDelivered, monthlyDelivered, allTimeDelivered, pending] =
      await Promise.all([
        dailyDeliveredQuery,
        monthlyDeliveredQuery,
        allTimeDeliveredQuery,
        pendingQuery,
      ]);
    // Construct response data
    const responseData = {
      dailyDeliveredCount: dailyDelivered.size || 0,
      monthlyDeliveredCount: monthlyDelivered.size || 0,
      allTimeDeliveredCount: allTimeDelivered.size || 0,
      pendingCount: pending.size || 0,
    };

    // Send response
    res.status(200).json(responseData);
  } catch (error) {
    console.error("Error in /dashboard route:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * @swagger
 * /customer/delivery/{id}:
 *   get:
 *     summary: Get a delivery by ID
 *     description: Retrieves a specific delivery by its ID. Only accessible by users with the 'CUSTOMER' role.
 *     tags:
 *       - Customer
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The ID of the delivery to retrieve
 *         schema:
 *           type: string
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     responses:
 *       200:
 *         description: Delivery retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 delivery:
 *                   type: object
 *                   description: The details of the requested delivery.
 *       404:
 *         description: Delivery not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Delivery not found"
 *       401:
 *         description: Unauthorized (if the user is not a customer or token is invalid)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "User is not a Customer"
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
router.get("/delivery/:id", async (req: any, res: any) => {
  try {
    const deliveryId = req.params.id;
    const delivery = await CustomerService.getDeliveryById(deliveryId);

    if (!delivery) {
      return res.status(404).json({ error: "Delivery not found" });
    }

    res.status(200).json(delivery);
  } catch (error: any) {
    console.error("Error retrieving delivery:", error);
    res.status(500).json({ error: "Error retrieving delivery:" });
  }
});

/**
 * @swagger
 * /customer/delivery/create:
 *   post:
 *     summary: Create a delivery
 *     tags:
 *       - Customer
 *     security:
 *       - bearerAuth: []  # Specify that Bearer authentication is required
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
router.post("/delivery/create", async (req: any, res: any) => {
  try {
    console.log("/customer/delivery/create");

    const deliveryData: DeliverySchema = req.body;
    const customerId = req.user.user_id;

    // Validate incoming data
    if (!customerId || !deliveryData) {
      console.log("Customer Delivery Create Error: Invalid data");
      return res.status(400).json({ error: "Invalid data" });
    }

    const delivery = await CustomerService.createDeliveryRequest(
      customerId,
      deliveryData
    );
    res.status(201).json(delivery);
  } catch (error: any) {
    console.error("Error creating delivery:", error);
    res.status(500).json({ error: "Error creating delivery:" });
  }
});

/**
 * @swagger
 * /customer/delivery/{id}:
 *   delete:
 *     summary: Delete a delivery
 *     description: Deletes a specific delivery by ID. Only accessible by users with the 'CUSTOMER' role.
 *     tags:
 *       - Customer
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The ID of the delivery to delete
 *         schema:
 *           type: string
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     responses:
 *       201:
 *         description: Delivery deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 delivery:
 *                   type: object
 *                   description: The details of the deleted delivery
 *       400:
 *         description: Delivery not deleted (invalid request or failure)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Delivery not deleted"
 *       401:
 *         description: Unauthorized (if the user is not a customer or token is invalid)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "User is not a Customer"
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
router.delete("/delivery/:id", async (req: any, res: any) => {
  try {
    const deliveryId = req.params.id;

    const delivery = await CustomerService.deleteDelivery(deliveryId);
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
 * /customer/delivery/update/{id}:
 *   put:
 *     summary: Update a delivery
 *     description: Updates a specific delivery by ID. Only accessible by users with the 'CUSTOMER' role.
 *     tags:
 *       - Customer
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: The ID of the delivery to update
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
 *                 description: Updated title of the delivery.
 *               detail:
 *                 type: string
 *                 description: Updated detail of the delivery.
 *               address:
 *                 type: string
 *                 description: Updated delivery address.
 *             example:
 *               title: "Updated Book Title"
 *               detail: "Updated delivery details"
 *               address: "456 New Delivery St, City, Country"
 *     security:
 *       - bearerAuth: []  # Assumes you're using bearer token authentication
 *     responses:
 *       200:
 *         description: Delivery updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 delivery:
 *                   type: object
 *                   description: The updated delivery object.
 *       400:
 *         description: Delivery not updated (invalid request or failure)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Delivery not updated"
 *       401:
 *         description: Unauthorized (if the user is not a customer or token is invalid)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "User is not a Customer"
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
 * /customer/delivery/auto-assign/{id}:
 *   get:
 *     summary: Auto-assign the best courier for a delivery
 *     description: Automatically assigns the best courier to a delivery by ID. Only accessible by users with the 'CUSTOMER' role.
 *     tags:
 *       - Customer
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
 *         description: Unauthorized (if the user is not a customer or token is invalid)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "User is not a Customer"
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
    const deliveryId: string = req.params.id;
    const newDeliveryData = await DeliveryAssign.findBestCourier(deliveryId);
    if (newDeliveryData) {
      res.status(201).json(newDeliveryData);
    } else {
      res.status(404).json({ error: "Delivery not assigned" });
    }
  } catch (error: any) {
    console.error("Error assigning courier:", error);
    res.status(500).json({ error: "Error assigning courier" });
  }
});

/**
 * @swagger
 * /pending-deliveries:
 *   get:
 *     summary: Retrieve paginated list of pending deliveries for a specific customer.
 *     description: Fetches a paginated list of deliveries with any status except "DELIVERED" for a specific customer.
 *     tags:
 *       - Customer
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         required: false
 *         description: The maximum number of deliveries to retrieve per page.
 *       - in: query
 *         name: lastDocId
 *         schema:
 *           type: string
 *         required: false
 *         description: The ID of the last document from the previous page, used for pagination.
 *     responses:
 *       200:
 *         description: Successfully retrieved list of pending deliveries.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 deliveries:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/DeliverySchema'
 *                 lastDocId:
 *                   type: string
 *                   nullable: true
 *                   description: ID of the last document in the retrieved page, for pagination.
 *       400:
 *         description: Missing or invalid customerId.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *       500:
 *         description: Error retrieving pending deliveries.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 */

router.get("/pending-deliveries", async (req: any, res: any) => {
  try {
    const customerId = req.user.user_id;
    const limit = parseInt(req.query.limit) || 10; // Default to 10 if limit is not provided
    const lastDocId = req.query.lastDocId || null;

    if (!customerId) {
      return res.status(400).json({ error: "customerId is required" });
    }

    const { deliveries, lastVisible } =
      await CustomerService.getPendingDeliveries(customerId, limit, lastDocId);

    // Respond with deliveries and the ID of the last document for the next page
    res.status(200).json({
      deliveries,
      lastDocId: lastVisible ? lastVisible.id : null,
    });
  } catch (error: any) {
    console.error("Error retrieving pending deliveries:", error);
    res.status(500).json({ error: "Error retrieving pending deliveries" });
  }
});

/**
 * @swagger
 * /delivered-deliveries:
 *   get:
 *     summary: Retrieve paginated list of delivered deliveries for a specific customer.
 *     description: Fetches a paginated list of deliveries with status "DELIVERED" for a specific customer.
 *     tags:
 *       - Customer
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         required: false
 *         description: The maximum number of deliveries to retrieve per page.
 *       - in: query
 *         name: lastDocId
 *         schema:
 *           type: string
 *         required: false
 *         description: The ID of the last document from the previous page, used for pagination.
 *     responses:
 *       200:
 *         description: Successfully retrieved list of delivered deliveries.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 deliveries:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/DeliverySchema'
 *                 lastDocId:
 *                   type: string
 *                   nullable: true
 *                   description: ID of the last document in the retrieved page, for pagination.
 *       400:
 *         description: Missing or invalid customerId.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *       500:
 *         description: Error retrieving delivered deliveries.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 */

router.get("/delivered-deliveries", async (req: any, res: any) => {
  try {
    const customerId = req.user.user_id;
    const limit = parseInt(req.query.limit) || 10; // Default to 10 if limit is not provided
    const lastDocId = req.query.lastDocId || null;

    if (!customerId) {
      return res.status(400).json({ error: "customerId is required" });
    }

    const { deliveries, lastVisible } =
      await CustomerService.getDeliveredDeliveries(
        customerId,
        limit,
        lastDocId
      );

    // Respond with deliveries and the ID of the last document for the next page
    res.status(200).json({
      deliveries,
      lastDocId: lastVisible ? lastVisible.id : null,
    });
  } catch (error: any) {
    console.error("Error retrieving deliveries:", error);
    res.status(500).json({ error: "Error retrieving deliveries" });
  }
});

router.get("/search/delivery/:search", async (req: any, res: any) => {
  try {
    const searchString = req.params.search;
    const user_id = req.user.user_id;
    const search = await CustomerService.getSearch(
      searchString,
      "deliveries",
      "searchParam",
      user_id
    );

    res.status(200).json(search);
  } catch (error) {
    console.log(error);
    res.status(400).json({ "Error message ": error });
  }
});

export default router;
