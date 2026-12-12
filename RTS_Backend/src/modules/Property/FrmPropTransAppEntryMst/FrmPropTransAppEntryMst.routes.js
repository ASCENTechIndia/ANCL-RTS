const express = require("express");
const router = express.Router();
const multer = require("multer");
const controller = require("./FrmPropTransAppEntryMst.controller");
const auth = require("../../../middlewares/auth.middleware");

const upload = multer({ storage: multer.memoryStorage() });

router.post("/services", auth(), controller.getServices);
router.post("/sub-services", auth(),  controller.getSubServices);
router.post("/search-property", auth(),  controller.searchProperty);
router.post("/docs-and-charges", auth(),  controller.getDocsAndCharges);

router.post("/submit", auth(), controller.submitApplication);
router.post("/insert-karjat-module", auth(), controller.insertKarjatModule);

router.post("/upload-servapplidoc", auth(), upload.single("document"), controller.uploadServAppliDoc);
router.post("/upload-appdocdet", auth(), upload.single("document"), controller.uploadAppDocDet);

module.exports = router;