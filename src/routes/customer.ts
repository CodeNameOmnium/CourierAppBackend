import express, { Request, Response } from "express";
import CustomerService from "../services/CustomerService";
import verifyToken from "../middleware/verifyToken";
import { DeliverySchema } from "../constants/Schemas";
import UserService from "../services/UserService";
import { UserRoles } from "../constants/UserRoles";
import DeliveryAssign from "../managers/DeliveryAssign";

const router = express.Router();

router.use(verifyToken);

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
    const role = await UserService.getUserRole(req.user.user_id);
    if (!role || role !== UserRoles.CUSTOMER) {
      return res.status(401).json({ error: "User is not a Customer" });
    }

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

// /**
//  * @swagger
//  * /customer/delivery/{id}:
//  *   delete:
//  *     summary: Delete a delivery
//  *     description: Deletes a specific delivery by ID. Only accessible by users with the 'CUSTOMER' role.
//  *     tags:
//  *       - Customer
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         description: The ID of the delivery to delete
//  *         schema:
//  *           type: string
//  *     security:
//  *       - bearerAuth: []  # Assumes you're using bearer token authentication
//  *     responses:
//  *       201:
//  *         description: Delivery deleted successfully
//  *         content:
//  *           application/json:
//  *             schema:
//  *               type: object
//  *               properties:
//  *                 delivery:
//  *                   type: object
//  *                   description: The details of the deleted delivery
//  *       400:
//  *         description: Delivery not deleted (invalid request or failure)
//  *         content:
//  *           application/json:
//  *             schema:
//  *               type: object
//  *               properties:
//  *                 error:
//  *                   type: string
//  *                   example: "Delivery not deleted"
//  *       401:
//  *         description: Unauthorized (if the user is not a customer or token is invalid)
//  *         content:
//  *           application/json:
//  *             schema:
//  *               type: object
//  *               properties:
//  *                 error:
//  *                   type: string
//  *                   example: "User is not a Customer"
//  *       500:
//  *         description: Internal server error
//  *         content:
//  *           application/json:
//  *             schema:
//  *               type: object
//  *               properties:
//  *                 error:
//  *                   type: string
//  *                   example: "Error message"
//  */
// router.delete("/delivery/:id", async (req: any, res: any) => {
//   try {
//     const deliveryId = req.params.id;
//     const role = await UserService.getUserRole(req.user.user_id);
//     if (!role || role !== UserRoles.CUSTOMER) {
//       throw new Error("User is not a Customer");
//     }
//     const delivery = await CustomerService.deleteDelivery(deliveryId);
//     if (delivery) {
//       res.status(201).json(delivery);
//     } else {
//       res.status(400).json({ error: "Delivery not deleted" });
//     }
//   } catch (error: any) {
//     console.error("Error creating delivery:", error);
//     res.status(500).json({ error: "Error creating delivery:" });
//   }
// });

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
    const role = await UserService.getUserRole(req.user.user_id);

    if (!role || role !== UserRoles.CUSTOMER) {
      return res.status(401).json({ error: "User is not a Customer" });
    }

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
    const role = await UserService.getUserRole(req.user.user_id);
    if (!role || role !== UserRoles.CUSTOMER) {
      throw new Error("User is not a Customer");
    }
    const courierId: string = req.params.id;
    const newDeliveryData = await DeliveryAssign.findBestCourier(courierId);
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

export default router;
