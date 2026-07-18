const TestimonialRouter = require("express").Router()
const { testimonialUploader } = require("../middleware/fileuploader")
const {  verifyAdmin, verifyThree } = require("../middleware/authorization")

const { createRecord,
    getRecord,
    updateRecord,
    getSingleRecord,
    deleteRecord,
} = require("../controllers/TestimonialController")



TestimonialRouter.post("",verifyAdmin, testimonialUploader.single("pic"), createRecord)
TestimonialRouter.get("",verifyThree, getRecord)
TestimonialRouter.get("/:_id",verifyThree, getSingleRecord)
TestimonialRouter.put("/:_id",verifyAdmin, testimonialUploader.single("pic"), updateRecord)
TestimonialRouter.delete("/:_id",verifyAdmin, verifyAdmin, deleteRecord)

module.exports = TestimonialRouter