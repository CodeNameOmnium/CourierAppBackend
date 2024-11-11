import express from "express";
import verifyToken from "../middleware/verifyToken";
import verifyCourier from "../middleware/verifyCourier";
import CourierService from "../services/CourierService";
import { DeliveryStatusEnum } from "../constants/StatusConstants";

const router = express.Router();

router.use(verifyToken, verifyCourier);

/**
 * @swagger
 * /courier/deliver/{id}:
 *   patch:
 *     summary: Update delivery status to "Delivered"
 *     tags: [Courier]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: ID of the delivery to update
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               location:
 *                 type: object
 *                 properties:
 *                   latitude:
 *                     type: number
 *                   longitude:
 *                     type: number
 *                 required:
 *                   - latitude
 *                   - longitude
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Delivery status updated to "Delivered"
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 delivery:
 *                   type: object
 *                   properties:
 *                     status:
 *                       type: string
 *                       example: "Delivered"
 *       400:
 *         description: Delivery not updated
 *       500:
 *         description: Internal server error
 */
router.patch("/deliver/:id", async (req: any, res: any) => {
  try {
    const courierId = req.user.user_id;
    const deliveryId = req.params.id;
    const location = req.body.location;

    const updatedDelivery = await CourierService.deliver(
      courierId,
      deliveryId,
      location
    );
    if (updatedDelivery) {
      res.status(201).json(updatedDelivery);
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
 * /courier/update-location:
 *   put:
 *     summary: Update courier location
 *     tags: [Courier]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               location:
 *                 type: object
 *                 properties:
 *                   latitude:
 *                     type: number
 *                   longitude:
 *                     type: number
 *                 required:
 *                   - latitude
 *                   - longitude
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Courier location updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 delivery:
 *                   type: object
 *                   description: Updated delivery details
 *       400:
 *         description: Delivery not updated
 *       500:
 *         description: Internal server error
 *
 */
router.put("/update-location", async (req: any, res: any) => {
  try {
    const location: { latitude: number; longitude: number } = req.body.location;
    const courierId = req.user.user_id;
    const updatedCourier = await CourierService.updateLocation(
      courierId,
      location
    );

    if (updatedCourier) {
      res.status(201).json(updatedCourier);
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
 * /courier/update-assignability:
 *   patch:
 *     summary: Update courier assignability
 *     tags: [Courier]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               assignability:
 *                 type: boolean
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Courier assignability updated successfully
 *       400:
 *         description: Delivery not updated
 *       500:
 *         description: Internal server error
 */
router.patch("/update-assignability", async (req: any, res: any) => {
  try {
    const assignability: boolean = req.body.assignability;
    const courierId: string = req.user.user_id;
    const updated = await CourierService.updateAssignability(
      courierId,
      assignability
    );
    if (updated) {
      res.status(201).json(true);
    } else {
      res.status(400).json(false);
    }
  } catch (error: any) {
    console.error("Error updating delivery:", error);
    res.status(500).json(false);
  }
});

/**
 * @swagger
 * /courier/deliveries:
 *   get:
 *     summary: Get assigned deliveries
 *     tags: [Courier]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Successfully retrieved assigned deliveries
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Delivery'
 *       500:
 *         description: Internal server error
 */
router.get("/deliveries", async (req: any, res: any) => {
  try {
    const userId = req.user.user_id;
    const deliveries = await CourierService.getAssignedDeliveries(userId);
    res.status(200).json(deliveries);
  } catch (error: any) {
    console.error("Error retrieving deliveries:", error);
    res.status(500).json({ error: "Error retrieving deliveries" });
  }
});

export default router;
