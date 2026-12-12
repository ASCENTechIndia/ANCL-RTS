const asyncHandler = require("../../../libs/asyncHandler");
const { ok, fail } = require("../../../libs/response");
const service = require("./FrmToursTravels.service");
const { AppError } = require("../../../libs/errors");
const path = require("path");
const FrmNOCApplicationPDFHelper = require("../../../utils/pdfHelper/FrmNOCApplication");
const { getCorporationDetailsService} = require("../../Dashboard/Dashboard.service");


exports.submitApplication = asyncHandler(async (req, res) => {
  const {
    userId, ulbId, serviceId, deptId, zoneId,
    firstName, middleName, lastName, address,
    mobileNo, aadhaarNo, panCardNo, emailId,
    orgName, orgAddress,
    businessType, businessDescription,
    propertyNo, businessAddress,
    waterConnectionNo, permitFromDate, permitToDate,
    occupancyCertificateNo, roadType,
    roadLength, roadWidth, roadLengthWidth,
    excavationArea, excavationStartPoint, excavationEndPoint,
    latitude, longitude, hospitalName, healthAgencyNo,
    fixedArea, newHoarding, hoardingNumber,
    advertisingArea, numberOfDays,
    hoardingType, hoardingSubType,
    businessLicenseNo,
    buildingPermissionProposalNo,
    licenseType,
  } = req.body;

  if (!userId) return fail(res, "User ID is required");
  if (!ulbId) return fail(res, "ULB ID is required");
  if (!serviceId) return fail(res, "Service ID is required");
  if (!deptId) return fail(res, "Department ID is required");

  const result = await service.submitNOCApplicationService({
    userId, ulbId, serviceId, deptId, zoneId,
    firstName, middleName, lastName, address,
    mobileNo, aadhaarNo, panCardNo, emailId,
    orgName, orgAddress,
    businessType, businessDescription,
    propertyNo, businessAddress,
    waterConnectionNo, permitFromDate, permitToDate,
    occupancyCertificateNo, roadType,
    roadLength, roadWidth, roadLengthWidth,
    excavationArea, excavationStartPoint, excavationEndPoint,
    latitude, longitude, hospitalName, healthAgencyNo,
    fixedArea, newHoarding, hoardingNumber,
    advertisingArea, numberOfDays,
    hoardingType, hoardingSubType,
    businessLicenseNo,
    buildingPermissionProposalNo,
    licenseType,
  });

  if (!result.success) {
    return fail(res, result.message || "Application submission failed");
  }

  return ok(res, result, result.message || "NOC application submitted successfully");
});

exports.getServiceFields = asyncHandler(async (req, res) => {
  const { serviceId, deptId, ulbId } = req.body;

  if (!serviceId) return fail(res, "Service ID is required");
  if (!deptId) return fail(res, "Department ID is required");
  if (!ulbId) return fail(res, "ULB ID is required");

  const result = await service.getServiceFieldsService({
    serviceId,
    deptId,
    ulbId,
  });

  if (!result.success) {
    return fail(res, result.message || "Failed to fetch fields");
  }

  return ok(res, result, "Service fields fetched successfully");
});


exports.getBusinessTypeDropdownController = asyncHandler(
    async (req, res) => {
        console.log("Business Type Dropdown Request:", req.query);

        const { ulbid } = req.query;

        if (!ulbid) {
            return fail(res, "ulbid is required");
        }

        const data = await service.getBusinessTypeDropdownService({ ulbid });

        return ok(
            res,
            data,
            data.message || "Business type dropdown fetched successfully"
        );
    }
);

exports.getRoadTypeDropdownController = asyncHandler(
    async (req, res) => {
        console.log("Road Type Dropdown Request:", req.query);

        const { ulbid } = req.query;

        if (!ulbid) {
            return fail(res, "ulbid is required");
        }

        const data = await service.getRoadTypeDropdownService({ ulbid });

        return ok(
            res,
            data,
            data.message || "Road type dropdown fetched successfully"
        );
    }
);


exports.getNocApplicationByApplNoController = asyncHandler(
    async (req, res) => {
        console.log("Get NOC Application Request:", req.query);

        const { applNo } = req.query;

        if (!applNo) {
            return fail(res, "Application Number is required");
        }

        const data = await service.getNocApplicationByApplNoService(applNo);

        if (!data.success) {
            return fail(res, data.message);
        }

        return ok(
            res,
            data,
            "NOC application details fetched successfully"
        );
    }
);

exports.generateNOCApplicationPDF = asyncHandler(async (req, res) => {
    const { serviceId, appNo, ulbId } = req.body;

    if (!serviceId) {
        throw new AppError("serviceId is required", 400);
    }

    if (!appNo) {
        throw new AppError("appNo is required", 400);
    }

    // -----------------------------------------------------
    // 1. FETCH APPLICATION DATA
    // -----------------------------------------------------
    const applicationResult =
        await service.getNocApplicationByApplNoService(appNo);

    if (!applicationResult || applicationResult.success === false) {
        throw new AppError(
            applicationResult?.message || "NOC application not found",
            404
        );
    }

    const rows = applicationResult.data || [];

    if (!Array.isArray(rows) || rows.length === 0) {
        throw new AppError("No NOC application data found", 404);
    }

    const application = rows[0];

    // -----------------------------------------------------
    // 2. VALIDATE SERVICE ID
    // -----------------------------------------------------
    if (
        application.NUM_NOCCAPPLI_SERVICEID &&
        Number(application.NUM_NOCCAPPLI_SERVICEID) !== Number(serviceId)
    ) {
        throw new AppError(
            "Service ID does not match the application",
            400
        );
    }

    // -----------------------------------------------------
    // 3. GET ULB ID
    // -----------------------------------------------------
    const corporationId =
        ulbId || application.NUM_NOCAPPLI_ULBID;

    let corporationName = "महानगरपालिका";

    if (corporationId) {
        const corporationResponse =
            await getCorporationDetailsService({
                corporationId
            });

        const corporation =
            corporationResponse?.data?.corporation || {};

        corporationName =
            corporation.VAR_CORPORATION_NAME || corporationName;
    }

    // -----------------------------------------------------
    // 4. LOGO
    // -----------------------------------------------------
    const ulbLogoPath = path.resolve(
        __dirname,
        "../../../public/tmclogo.jpeg"
    );

    // -----------------------------------------------------
    // 5. GENERATE PDF
    // -----------------------------------------------------
    const pdf = await FrmNOCApplicationPDFHelper({
        rows,
        serviceId,
        appNo,
        ulbId: corporationId,
        corporationName,
        ulbLogo: ulbLogoPath
    });

    if (!pdf || !pdf.filePath) {
        throw new AppError("NOC PDF generation failed", 500);
    }

    // -----------------------------------------------------
    // 6. PDF URL
    // -----------------------------------------------------
    const baseUrl = `${req.protocol}://${req.get("host")}`;

    const pdfUrl = `${baseUrl}/pdf/${path.basename(pdf.filePath)}`;

    // -----------------------------------------------------
    // 7. RESPONSE
    // -----------------------------------------------------
    return ok(res, {
        success: true,
        message: "NOC Application PDF generated successfully",
        fileName: pdf.fileName,
        pdfUrl,
        serviceId,
        appNo
    });
});
