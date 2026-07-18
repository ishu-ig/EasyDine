const ResturentRouter = require("express").Router();

const { resturentUploader } = require("../middleware/fileuploader");

const {
    
    verifyFour,
    verifyThree,
    verifyBoth
} = require("../middleware/authorization");

const {
    createRecord,
    getRecord,
    updateRecord,
    getSingleRecord,
    deleteRecord,
    updateSingleRecord,
    addReview,
    getReviews,
    deleteReview,
    login,
    forgetPassword1,
    forgetPassword2,
    forgetPassword3,
    checkEmail
} = require("../controllers/ResturentController");


// ── Authentication / Static Routes ────────────────────────────────────────────

ResturentRouter.post("/login", login);

ResturentRouter.post("/forgetPassword-1", forgetPassword1);
ResturentRouter.post("/forgetPassword-2", forgetPassword2);
ResturentRouter.post("/forgetPassword-3", forgetPassword3);

ResturentRouter.get("/check-email", checkEmail);


// ── Restaurant CRUD ───────────────────────────────────────────────────────────

ResturentRouter.post(
    "/",
    resturentUploader.single("pic"),
    createRecord
);

ResturentRouter.get("/", verifyFour, getRecord);

ResturentRouter.put(
    "/user/:_id",
    verifyBoth,
    updateSingleRecord
);


// ── Review Routes ─────────────────────────────────────────────────────────────

ResturentRouter.get(
    "/:_id/review",verifyThree,
    getReviews
);

ResturentRouter.post(
    "/:_id/review",
    verifyFour,
    addReview
);

ResturentRouter.delete(
    "/:_id/review/:reviewId",
    verifyFour,
    deleteReview
);


// ── Dynamic ID Routes — KEEP LAST ─────────────────────────────────────────────

ResturentRouter.get(
    "/:_id",
    verifyBoth,
    getSingleRecord
);

ResturentRouter.put(
    "/:_id",
    verifyBoth,
    resturentUploader.single("pic"),
    updateRecord
);

ResturentRouter.delete(
    "/:_id",
    verifyBoth,
    deleteRecord
);

module.exports = ResturentRouter;