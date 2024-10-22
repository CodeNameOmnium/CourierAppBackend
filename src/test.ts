import { title } from "process";
import { DeliveryStatusEnum } from "./constants/StatusConstants";
import CourierService from "./services/CourierService";
import CustomerService from "./services/CustomerService";
import DeliveryAssign from "./managers/DeliveryAssign";
import AdminService from "./services/AdminService";

// CustomerService.createDeliveryRequest("C0ApDZjqp3MZJTiYVrGeL2sU4gM2", {
//   title: "test",
//   detail: "test",
//   address: "test",
//   receiverName: "test",
//   receiverPhone: "test",
// });

// AdminService.courierAssignCount("B2fWo2hqC3P4pTMg3pbFBfwkKBG3").then((response) => {
//        console.log(response);
// })

// const start = new Date();
// start.setHours(0, 0, 0, 0); // Günün başlangıcı

// const end = new Date();
// end.setHours(23, 59, 59, 999); // Günün sonu

// CustomerService.DeliveriesQuery(
//   "C0ApDZjqp3MZJTiYVrGeL2sU4gM2",
//   DeliveryStatusEnum.DELIVERED,
//   start,
//   end
// ).then((response) => {
//   console.log(response?.size);
// });
