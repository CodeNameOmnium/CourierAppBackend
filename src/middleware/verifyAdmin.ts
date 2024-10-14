import { Request, Response, NextFunction } from "express";
import admin from "firebase-admin";
import UserService from "../services/UserService";
import { UserRoles } from "../constants/UserRoles";

const verifyAdmin = async (
  req: any,
  res: Response,
  next: NextFunction
): Promise<any> => {
  const role = await UserService.getUserRole(req.user.user_id);
  if (role !== UserRoles.ADMIN) {
    return res.status(401).json({ error: "User is not a Admin" });
  } else {
    next();
  }
};
export default verifyAdmin;
