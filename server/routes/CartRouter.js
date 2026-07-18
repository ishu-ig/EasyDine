const CartRouter = require("express").Router()
const { verifyBoth, verifyFour } = require("../middleware/authorization")

const { createRecord,
    getRecord,
    updateRecord,
    getSingleRecord,
    deleteRecord,
} = require("../controllers/CartController")



CartRouter.post("", verifyFour, createRecord)
CartRouter.get("/:userid", verifyFour, getRecord)
CartRouter.get("/:_id", verifyFour, getSingleRecord)
CartRouter.put("/:_id", verifyFour, updateRecord)
CartRouter.delete("/:_id", verifyFour, deleteRecord)

module.exports = CartRouter