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