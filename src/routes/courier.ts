import express from "express";
import verifyToken from "../middleware/verifyToken";
import verifyCourier from "../middleware/verifyCourier";
import CourierService from "../services/CourierService";
import { DeliveryStatusEnum } from "../constants/StatusConstants";

const router = express.Router();

router.use(verifyToken, verifyCourier);

// /**
//  * @swagger
//  * /courier/discard/{id}:
//  *   put:
//  *     summary: Discard a delivery
//  *     tags: [Courier]
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         schema:
//  *           type: string
//  *         required: true
//  *         description: Delivery ID
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       201:
//  *         description: Delivery discarded successfully
//  *         content:
//  *           application/json:
//  *             schema:
//  *               type: object
//  *               properties:
//  *                 delivery:
//  *                   type: object
//  *                   description: Discarded delivery details
//  *       500:
//  *         description: Internal server error
//  */
// router.put("/discard/:id", async (req: any, res: any) => {
//   try {
//     const deliveryId = req.params.id;
//     const courierId = req.user.user_id;
//     const delivery = await CourierService.discardDelivery(
//       courierId,
//       deliveryId
//     );

//     res.status(201).json(delivery);
//   } catch (error: any) {
//     res.status(500).json({ error: "Internal server error" });
//   }
// });

/**
 * @swagger
 * /courier/update-delivery-status/{id}:
 *   patch:
 *     summary: Update delivery status
 *     tags: [Courier]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: Delivery ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [PENDING, IN_TRANSIT, DELIVERED, CANCELED]
 *                 description: New delivery status
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Delivery status updated successfully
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
 */
router.patch("/update-delivery-status/:id", async (req: any, res: any) => {
  try {
    const status: DeliveryStatusEnum = req.body.status;
    const courierId = req.user.user_id;
    const deliveryId = req.params.id;

    const updatedDelivery = await CourierService.updateDeliveryStatus(
      courierId,
      deliveryId,
      status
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
 * /courier/all-deliveries:
 *   get:
 *     summary: Get assigned deliveries for the courier
 *     tags: [Courier]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: A list of assigned deliveries
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 deliveries:
 *                   type: array
 *                   items:
 *                     type: object
 *                     description: Delivery details
 *       500:
 *         description: Internal server error
 */
router.get("/all-deliveries", async (req: any, res: any) => {
  try {
    const courierId = req.user.user_id;
    const deliveries = await CourierService.getAssignedDeliveries(courierId);

    res.status(200).json(deliveries);
  } catch (error: any) {
    console.error("Error fetching deliveries:", error);
    res.status(500).json({ error: "Error fetching deliveries:" });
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
      res.status(201).json("Delivery updated");
    } else {
      res.status(400).json({ error: "Delivery not updated" });
    }
  } catch (error: any) {
    console.error("Error updating delivery:", error);
    res.status(500).json({ error: "Error updating delivery:" });
  }
});
export default router;
