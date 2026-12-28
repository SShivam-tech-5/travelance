const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync");
const userController = require("../controllers/users.js");

router.get("/me", userController.getCurrentUser);
router.post("/signup", wrapAsync(userController.signup));
router.post("/login", userController.login);
router.post("/logout", userController.logout);

module.exports = router;
