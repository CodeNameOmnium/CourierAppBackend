import { DeliveryStatusEnum } from "./StatusConstants";
import { UserRoles } from "./UserRoles";

export interface DeliverySchema extends Request {
  id: string;
  address: string;
  customer?: any;
  courier?: any;
  detail?: string;
  status: DeliveryStatusEnum;
  title: string;
  receiverName: string;
  receiverPhone: string;
  createdAt?: any;
  history: {
    status: DeliveryStatusEnum;
    createdAt: any;
    courier?: {
      uid: string;
      fullname: string;
      location: {
        latitude: number;
        longitude: number;
      };
    };
    customer?: CustomerSchema;
  }[];
}

export interface UserSchema extends Request {
  uid: string;
  email: string;
  password?: string;
  phone: string;
  role: UserRoles;
  createdAt?: any;
}

export interface CourierSchema extends UserSchema {
  fullname: string;
  role: UserRoles.COURIER;
  approved: boolean;
  assignability?: boolean;
  lastStatusUpdated?: any;
  deliveries: DeliverySchema[];
  location?: {
    latitude: number;
    longitude: number;
    lastUpdated: any;
  };
}

export interface CustomerSchema extends UserSchema {
  brand: string;
  role: UserRoles.CUSTOMER;
  address: string;
}

export interface AdminSchema extends UserSchema {
  role: UserRoles.ADMIN;
}
