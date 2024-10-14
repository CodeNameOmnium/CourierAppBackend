// middleware/verifyToken.ts
import { Response, NextFunction } from "express";
import UserService from "../services/UserService";
import { UserRoles } from "../constants/UserRoles";

const verifyCourier = async (
  req: any,
  res: Response,
  next: NextFunction
): Promise<any> => {
  try {
    const role = await UserService.getUserRole(req.user.user_id);
    if (!role || role !== UserRoles.COURIER) {
      return res.status(401).json({ error: "User is not a courier" });
    } else {
      next();
    }
  } catch (error) {
    console.error("Token verification error:", error);
    return res.status(401).json({ error: "User is not a courier" });
  }
};

export default verifyCourier; // Change module export to ES6 syntax
