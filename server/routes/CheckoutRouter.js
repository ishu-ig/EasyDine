const CheckoutRouter = require("express").Router()
const { verifyAdmin, verifyBuyer, verifyThree, verifyFour, verifyTwoDelivery, verifyBoth } = require("../middleware/authorization")

const { createRecord,
    getRecord,
    updateRecord,
    getSingleRecord,
    deleteRecord,
    getUserRecord,
    order,
    verifyOrder,
    getTrackingRecord
} = require("../controllers/CheckoutController")



CheckoutRouter.post("", verifyBuyer, createRecord)
CheckoutRouter.get("", verifyFour, getRecord)
CheckoutRouter.get("/user/:userid",verifyFour, getUserRecord)
CheckoutRouter.get("/single/:_id", getSingleRecord)

// REST fallback for live tracking — used for the first paint before the
// socket connects (see LiveOrderTracking.jsx), or as a backup if a client
// can't hold a websocket open at all. Placed above "/:_id" so Express
// doesn't mistake ":orderid/tracking" for a checkout id + trailing path.
CheckoutRouter.get("/:orderid/tracking", verifyFour, getTrackingRecord)

CheckoutRouter.put("/:_id", verifyTwoDelivery,updateRecord)
CheckoutRouter.delete("/:_id",verifyBoth, deleteRecord)
CheckoutRouter.post("/order", verifyFour,order);
CheckoutRouter.post("/verfiy",verifyFour, verifyOrder);;

module.exports = CheckoutRouter