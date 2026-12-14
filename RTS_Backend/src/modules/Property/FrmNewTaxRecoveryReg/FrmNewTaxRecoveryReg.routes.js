const express = require("express");
const router = express.Router();
const auth = require("../../../middlewares/auth.middleware");
const controller = require("./FrmNewTaxRecoveryReg.controller");

// 1. Ward / Zone List
router.post("/ward-list", auth(), controller.getWardList);

// 2. Usage Type
router.post("/usage-type-list", auth(), controller.getUsageTypeList);

// 3. Construction Type
router.post("/construction-type-list", auth(), controller.getConstructionTypeList);

// 4. User Mobile Number
router.post("/user-mobile-number", auth(), controller.getUserMobileNumber);

// 5. Water Sewerage Type
router.post("/water-sewerage-type-list", auth(), controller.getWaterSewerageTypeList);

// 6. NOC Purpose
router.post("/noc-purpose-list", auth(), controller.getNOCPurposeList);

router.post("/prefilled-applicant-details", auth(), controller.getPrefilledApplicantDetails);

router.post("/insert-new-tax-application", auth(), controller.insertNewTaxApplication);

router.post("/insert-karjat-module", auth(), controller.insertKarjatModule);

router.post("/get-corporation-code", auth(), controller.getCorporationCode);

router.post("/get-amc-no-dues-details", auth(), controller.getAMCNoDuesDetails);

router.post("/search-bnd-records", auth(), controller.searchBNDRecords);

router.post("/preview-certificate", auth(), controller.previewCertificate);

router.post("/generate-application-preview-pdf", auth(), controller.generateApplicationPreviewPDFController);

module.exports = router;
