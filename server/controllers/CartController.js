const Cart = require("../models/Cart")

// Shared populate config so all four read paths (create/get/getSingle/update)
// stay in sync. Centralizing this also fixes the duplicate-key bug that used
// to exist in updateRecord (see below).
const productPopulate = {
    path: "product",
    select: "name maincategory resturent variants discount pic",
    populate: [
        {
            path: "maincategory",
            select: "-_id name"
        },
        {
            // FIX: was "-_id name", which strips the restaurant's _id out
            // of the populated object. The frontend needs that id to save
            // Checkout.resturent at order time (it was falling back to the
            // whole {name} object, which Mongoose can't cast to an
            // ObjectId — "Cast to ObjectId failed for value ... Object").
            path: "resturent",
            select: "name"
        }
    ],
    options: {
        slice: {
            pic: 1
        }
    }
}

async function createRecord(req, res) {
    try {
        let data = new Cart(req.body)
        await data.save()
        let finalData = await Cart.findOne({ _id: data._id })
            .populate("user", ["name", "username"])
            .populate(productPopulate)
        res.send({
            result: "Done",
            data: finalData
        })
    } catch (error) {

        let errorMessage = {}
        error.errors?.user ? errorMessage.user = error.errors.user.message : null
        error.errors?.product ? errorMessage.product = error.errors.product.message : null
        // FIX: `variant` is now a required field on Cart, but its validation
        // error was never surfaced — a missing/invalid variant fell through
        // to the generic 500 "Internal Server Error" instead of a clear 400.
        error.errors?.variant ? errorMessage.variant = error.errors.variant.message : null
        error.errors?.qty ? errorMessage.qty = error.errors.qty.message : null
        error.errors?.total ? errorMessage.total = error.errors.total.message : null

        if (Object.values(errorMessage).length === 0) {
            res.status(500).send({
                result: "Fail",
                reason: "Internal Server Error"
            })
        }
        else {
            res.status(400).send({
                result: "Fail",
                reason: errorMessage
            })
        }
    }
}

async function getRecord(req, res) {
    try {
        let data = await Cart.find().sort({ _id: -1 })
            .populate("user", ["name", "username"])
            .populate(productPopulate)
        res.send({
            result: "Done",
            count: data.length,
            data: data
        })
    } catch (error) {
        console.log(error)
        res.status(500).send({
            result: "Fail",
            reason: "Internal Server Error"
        })
    }
}

async function getSingleRecord(req, res) {
    try {
        let data = await Cart.findOne({ _id: req.params._id })
            .populate("user", ["name", "username"])
            .populate(productPopulate)
        if (data) {
            res.send({
                result: "Done",
                data: data
            })
        }
        else {
            res.status(404).send({
                result: "Fail",
                reason: "Record Not Found"
            })
        }
    } catch (error) {
        res.status(500).send({
            result: "Fail",
            reason: "Internal Server Error"
        })
    }
}

async function updateRecord(req, res) {
    try {
        let data = await Cart.findOne({ _id: req.params._id })
        if (data) {
            data.qty = req.body.qty ?? data.qty
            data.total = req.body.total ?? data.total
            // Allow the variant to be changed too (e.g. switching Half -> Full),
            // in case the frontend ever supports that from the cart page.
            data.variant = req.body.variant ?? data.variant
            await data.save()

            let finalData = await Cart.findOne({ _id: data._id })
                .populate("user", ["name", "username"])
                // FIX: this previously used two `populate:` keys inside the
                // same object literal — JS object literals can't have two
                // keys with the same name, so the second one (resturent)
                // silently overwrote the first (maincategory). maincategory
                // was never actually populated on update, only on create/get.
                // FIX: "-_id,name" (comma) is not valid Mongoose select
                // syntax — it needs a space-separated string ("-_id name"),
                // so `name` was never actually included in the projection.
                .populate(productPopulate)
            res.send({
                result: "Done",
                data: finalData
            })
        }
        else {
            res.status(404).send({
                result: "Fail",
                reason: "Record Not Found"
            })
        }
    } catch (error) {

        res.status(500).send({
            result: "Fail",
            reason: "Internal Server Error"
        })
    }
}

async function deleteRecord(req, res) {
    try {
        let data = await Cart.findOne({ _id: req.params._id })
        if (data) {
            await data.deleteOne()
            res.send({
                result: "Done",
                data: data
            })
        }
        else {
            res.status(404).send({
                result: "Fail",
                reason: "Record Not Found"
            })
        }
    } catch (error) {
        res.status(500).send({
            result: "Fail",
            reason: "Internal Server Error"
        })
    }
}

module.exports = {
    createRecord: createRecord,
    getRecord: getRecord,
    getSingleRecord: getSingleRecord,
    updateRecord: updateRecord,
    deleteRecord: deleteRecord
}