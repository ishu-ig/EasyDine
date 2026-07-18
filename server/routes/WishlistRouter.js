const WishlistRouter = require("express").Router()
const { verifyThree, verifyBuyer } = require("../middleware/authorization")

const { createRecord,
    getRecord,
    updateRecord,
    getSingleRecord,
    deleteRecord,
} = require("../controllers/WishlistController")



WishlistRouter.post("",verifyBuyer, createRecord)
WishlistRouter.get("/:userid",verifyBuyer, getRecord)
WishlistRouter.get("/:_id",verifyBuyer, getSingleRecord)
WishlistRouter.delete("/:_id",verifyBuyer, deleteRecord)

module.exports = WishlistRouter