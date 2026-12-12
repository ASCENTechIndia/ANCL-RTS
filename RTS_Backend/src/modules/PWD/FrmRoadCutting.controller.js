const asyncHandler = require("../../libs/asyncHandler");
const { ok } = require("../../libs/response");
const { AppError } = require("../../libs/errors");
const path = require("path");
const { getCorporationDetailsService} = require("../Dashboard/Dashboard.service");
const service = require("./FrmRoadCutting.service");

const FrmRoadCuttingPreviewPDFHelper = require("../../utils/pdfHelper/FrmRoadCuttingPreviewPDFHelper");

const getRoadTypeList = asyncHandler(async (req, res) => {


  const result = await service.getRoadTypeListService();

  return ok(res, {
    message: result.message,
    data: result.data,
  });
});


const getWardList = asyncHandler(async (req, res) => {
  console.log("Request: Get Ward List");
  console.log("Request Query:", req.query);

  const { ulbid } = req.query;

  if (!ulbid) {
    throw new AppError("ULB ID is required.", 400);
  }

  const result = await service.getWardListService(ulbid);

  return ok(res, {
    message: result.message,
    data: result.data,
  });
});

const getRoadCuttingTypeList = asyncHandler(async (req, res) => {
  console.log("Request: Get Road Cutting Type List");
  console.log("Request Query:", req.query);

  const { ulbid } = req.query;

  if (!ulbid) {
    throw new AppError("ULB ID is required.", 400);
  }

  const result = await service.getRoadCuttingTypeListService(ulbid);

  return ok(res, {
    message: result.message,
    data: result.data,
  });
});


const getPrabhagSamitiList = asyncHandler(async (req, res) => {
  console.log("Request: Get Prabhag Samiti List");
  console.log("Request Query:", req.query);

  const { ulbid } = req.query;

  if (!ulbid) {
    throw new AppError("ULB ID is required.", 400);
  }

  const result = await service.getPrabhagSamitiListService(ulbid);

  return ok(res, {
    message: result.message,
    data: result.data,
  });
});

const saveRoadCutting = asyncHandler(async (req, res) => {

  const {
    userId,
    serviceId,
    roadCuttingId,
    ulbId,
    appliFName,
    appliMName,
    appliLName,
    mobile,
    email,
    aadharNo,
    propNo,
    resNo,
    roadType,
    roadLength,
    roadWidth,
    roadLengthWidth,
    excavationSize,
    excavationStart,
    excavationEnd,
    latitude,
    longitude,
    zoneId,
    source,
    prabhagId,
    roadCutTypeId,
    roadCutReason,
    vcStartPoint,
    vcEndPoint,
  } = req.body;

  if (!userId) {
    throw new AppError("User ID is required.", 400);
  }

  if (!ulbId) {
    throw new AppError("ULB ID is required.", 400);
  }

  if (!serviceId) {
    throw new AppError("Service ID is required.", 400);
  }

  if (!appliFName || !String(appliFName).trim()) {
    throw new AppError("First Name is required.", 400);
  }

  if (!appliMName || !String(appliMName).trim()) {
    throw new AppError("Middle Name is required.", 400);
  }

  if (!appliLName || !String(appliLName).trim()) {
    throw new AppError("Last Name is required.", 400);
  }

  if (!mobile) {
    throw new AppError("Mobile Number is required.", 400);
  }

  if (!/^\d{10}$/.test(String(mobile))) {
    throw new AppError("Invalid Mobile Number.", 400);
  }

  if (!aadharNo) {
    throw new AppError("Aadhar Number is required.", 400);
  }

  if (!/^\d{12}$/.test(String(aadharNo))) {
    throw new AppError("Invalid Aadhar Number.", 400);
  }

  if (!roadType || Number(roadType) <= 0) {
    throw new AppError("Road Type is required.", 400);
  }

  if (!roadLength || Number(roadLength) <= 0) {
    throw new AppError("Valid Road Length is required.", 400);
  }

  if (!roadWidth || Number(roadWidth) <= 0) {
    throw new AppError("Valid Road Width is required.", 400);
  }

  if (!excavationSize || Number(excavationSize) <= 0) {
    throw new AppError("Valid Excavation Size is required.", 400);
  }

  if (latitude === undefined || latitude === null || latitude === "") {
    throw new AppError("Latitude is required.", 400);
  }

  if (longitude === undefined || longitude === null || longitude === "") {
    throw new AppError("Longitude is required.", 400);
  }

  const calculatedRoadLengthWidth =
    roadLengthWidth !== undefined &&
    roadLengthWidth !== null &&
    roadLengthWidth !== ""
      ? Number(roadLengthWidth)
      : Number(roadLength) * Number(roadWidth);

  const result = await service.saveRoadCuttingService({
    userId: String(userId),
    serviceId: Number(serviceId),
    roadCuttingId: Number(roadCuttingId || 0),
    ulbId: Number(ulbId),

    appliFName: String(appliFName).trim(),
    appliMName: String(appliMName).trim(),
    appliLName: String(appliLName).trim(),

    mobile: String(mobile),
    email: email ? String(email).trim() : "",
    aadharNo: String(aadharNo),

    propNo: propNo ? String(propNo).trim() : "",
    resNo: resNo ? String(resNo).trim() : "",

    roadType: Number(roadType),
    roadLength: Number(roadLength),
    roadWidth: Number(roadWidth),
    roadLengthWidth: calculatedRoadLengthWidth,

    excavationSize: Number(excavationSize),
    excavationStart: Number(excavationStart || 0),
    excavationEnd: Number(excavationEnd || 0),

    latitude: Number(latitude),
    longitude: Number(longitude),

    zoneId: Number(zoneId || 0),
    source: source || "WEB",
        prabhagId:
    prabhagId !== undefined && prabhagId !== null && prabhagId !== ""
        ? Number(prabhagId)
        : null,
    roadCutTypeId:
      roadCutTypeId !== undefined && roadCutTypeId !== null && roadCutTypeId !== ""
        ? Number(roadCutTypeId)
        : null,
    roadCutReason:
      roadCutReason && String(roadCutReason).trim() !== ""
        ? String(roadCutReason).trim()
        : null,
    vcStartPoint:
      vcStartPoint !== undefined && vcStartPoint !== null && vcStartPoint !== ""
        ? String(vcStartPoint)
        : null,
    vcEndPoint:
      vcEndPoint !== undefined && vcEndPoint !== null && vcEndPoint !== ""
        ? String(vcEndPoint)
        : null,
  });

  console.log("Road Cutting Save Service Result:", result);

  if (!result.success) {
    throw new AppError(
      result.message || "Road Cutting application insertion failed.",
      400,
    );
  }

  return ok(res, {
    message: result.message,
    applicationNo: result.applicationNo,
    errCode: result.errCode,
  });
});


// =========================================================
// GENERATE ROAD CUTTING APPLICATION PDF
// =========================================================
const generateRoadCuttingApplicationPDF = asyncHandler(
    async (req, res) => {
        const { serviceId, appNo, ulbId } = req.body;

        // -------------------------------------------------
        // 1. VALIDATE INPUT
        // -------------------------------------------------
        if (!serviceId) {
            throw new AppError("serviceId is required", 400);
        }

        if (!appNo) {
            throw new AppError("appNo is required", 400);
        }

        // Only 474 (OFC) and 475 (Road Cutting) are supported
        if (![474, 475].includes(Number(serviceId))) {
            throw new AppError(
                `Road Cutting PDF is not supported for serviceId ${serviceId}`,
                400
            );
        }

        // -------------------------------------------------
        // 2. FETCH APPLICATION DATA (using the big JOIN query)
        // -------------------------------------------------
        const applicationResult =
            await service.getRoadCuttingApplicationByApplNoService(
                appNo
            );

        if (!applicationResult || applicationResult.success === false) {
            throw new AppError(
                applicationResult?.message ||
                    "Road Cutting application not found",
                404
            );
        }

        const rows = applicationResult.data || [];

        if (!Array.isArray(rows) || rows.length === 0) {
            throw new AppError(
                "No Road Cutting application data found",
                404
            );
        }

        const application = rows[0];

        // -------------------------------------------------
        // 3. VALIDATE SERVICE ID AGAINST DB ROW
        // -------------------------------------------------
        if (
            application.NUM_APPL_SERVICEID &&
            Number(application.NUM_APPL_SERVICEID) !==
                Number(serviceId)
        ) {
            throw new AppError(
                "Service ID does not match the application",
                400
            );
        }

        // -------------------------------------------------
        // 4. RESOLVE ULB / CORPORATION
        // -------------------------------------------------
        const corporationId =
            ulbId ||
            application.NUM_APPL_ULBID ||
            application.NUM_APPLICATION_ULBID;

        let corporationName = "नगर परिषद";

        if (corporationId) {
            try {
                const corporationResponse =
                    await getCorporationDetailsService({
                        corporationId,
                    });

                const corporation =
                    corporationResponse?.data?.corporation || {};

                corporationName =
                    corporation.VAR_CORPORATION_NAME ||
                    corporationName;
            } catch (err) {
                console.error(
                    "Road Cutting: corporation lookup failed:",
                    err
                );
                // Non-fatal — fall back to default name
            }
        }

        // -------------------------------------------------
        // 5. LOGO PATH
        // -------------------------------------------------
        const ulbLogoPath = path.resolve(
            __dirname,
            "../../../public/tmclogo.jpeg"
        );

        // -------------------------------------------------
        // 6. GENERATE PDF
        // -------------------------------------------------
        const pdf = await FrmRoadCuttingPreviewPDFHelper({
            rows,
            serviceId,
            appNo,
            ulbId: corporationId,
            corporationName,
            ulbLogo: ulbLogoPath,
        });

        if (!pdf || !pdf.filePath) {
            throw new AppError(
                "Road Cutting PDF generation failed",
                500
            );
        }

        // -------------------------------------------------
        // 7. BUILD PDF URL
        // -------------------------------------------------
        const baseUrl = `${req.protocol}://${req.get("host")}`;

        const pdfUrl = `${baseUrl}/pdf/${path.basename(
            pdf.filePath
        )}`;

        // -------------------------------------------------
        // 8. RESPONSE
        // -------------------------------------------------
        return ok(res, {
            success: true,
            message:
                "Road Cutting Application PDF generated successfully",
            fileName: pdf.fileName,
            pdfUrl,
            serviceId,
            appNo,
        });
    }
);

module.exports = {
  getRoadTypeList,
  getWardList,
  getRoadCuttingTypeList,
  getPrabhagSamitiList,
  saveRoadCutting,
  generateRoadCuttingApplicationPDF,
};
