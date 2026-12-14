const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");
const path = require("path");
const { AppError } = require("../../../libs/errors");

const service = require("./frmTownPlanningSectorMapping.service");
const generateApplicantDetailsPDF = require(
  "../../../utils/pdfHelper/FrmApplicantDetailsPDFHelper"
);

// ============================================================
// GET USER LIST
// GET /api/FrmTownPlanningSectorMapping/user-list
// ============================================================
const getUserList = asyncHandler(async (req, res) => {
  console.log("================================================");
  console.log("Request: Get User List for Town Planning Sector Mapping");
  console.log("================================================");

  const result = await service.getUserListService();

  if (!result.success) {
    throw new AppError(result.error || "Failed to fetch user list.", 500);
  }

  return ok(res, {
    message: "User list fetched successfully.",
    rowCount: result.rowCount,
    data: result.rows,
  });
});

// ============================================================
// GET SECTOR LIST WITH MAPPING FLAG
// GET /api/FrmTownPlanningSectorMapping/sector-list?userId=xxx
// ============================================================
const getSectorListWithMapping = asyncHandler(async (req, res) => {
  console.log("================================================");
  console.log("Request: Get Sector List with Mapping");
  console.log("Query Params:", req.query);
  console.log("================================================");

  const { userId } = req.query;

  if (!userId) {
    throw new AppError("userId is required.", 400);
  }

  const result = await service.getSectorListWithMappingService({ userId });

  if (!result.success) {
    throw new AppError(result.error || "Failed to fetch sector list.", 500);
  }

  return ok(res, {
    message: "Sector list fetched successfully.",
    userId,
    rowCount: result.rowCount,
    data: result.rows,
  });
});

// ============================================================
// SAVE SECTOR MAPPING
// POST /api/FrmTownPlanningSectorMapping/save-mapping
// Body: { userId, sectorIds: [1, 2, 3] }
// ============================================================
const saveSectorMapping = asyncHandler(async (req, res) => {
  console.log("================================================");
  console.log("Request: Save Sector Mapping");
  console.log("Request Body:", req.body);
  console.log("================================================");

  const { userId, sectorIds } = req.body;

  if (!userId) {
    throw new AppError("userId is required.", 400);
  }

  const result = await service.saveSectorMappingService({ userId, sectorIds });

  if (!result.success) {
    throw new AppError(result.error || "Failed to save sector mapping.", 500);
  }

  return ok(res, {
    message: "Sector mapping saved successfully.",
    userId,
    deletedRows: result.deletedRows,
    insertedRows: result.insertedRows,
  });
});
const getApplicantDetails = asyncHandler(async (req, res) => {
  console.log("================================================");
  console.log("Request: Get Applicant Details");
  console.log("Request Body:", req.body);
  console.log("================================================");

  const { appNo } = req.body;

  if (!appNo) {
    throw new AppError("Application number is required.", 400);
  }

  const result = await service.getApplicantDetailsService(appNo);

  if (!result.success) {
    throw new AppError(
      result.message || "Failed to fetch applicant details.",
      500
    );
  }

  return ok(res, {
    message: "Applicant details fetched successfully.",
    data: result.data,
  });
});
const generateApplicantDetailsPDFController = asyncHandler(
  async (req, res) => {
    console.log("================================================");
    console.log("Request: Generate Applicant Details PDF");
    console.log("Request Body:", req.body);
    console.log("================================================");

    const { appNo, serviceId, ulbId } = req.body;

    // 1. Validate required fields
    if (!appNo || !serviceId || !ulbId) {
      throw new AppError(
        "Application Number, Service ID and ULB ID are required.",
        400
      );
    }

    // 2. Fetch applicant details
    const result = await service.getApplicantDetailsService(appNo);

    if (!result.success || !result.data || result.data.length === 0) {
      throw new AppError(
        result.message || "No applicant details found.",
        404
      );
    }

    const rows = result.data;

    // 3. Validate service ID and ULB ID
    const application = rows[0];

    if (
      Number(application.NUM_APPL_SERVICEID) !== Number(serviceId) ||
      Number(application.NUM_APPL_ULBID) !== Number(ulbId)
    ) {
      throw new AppError(
        "Application details do not match the provided Service ID or ULB ID.",
        400
      );
    }

    // 4. Generate PDF
    const pdfResult = await generateApplicantDetailsPDF({
      rows,
      serviceId: Number(serviceId),
      appNo,
      ulbId: Number(ulbId),
      corporationName: "नगर परिषद",
      ulbLogo: null,
    });

    // 5. Prepare PDF response
    const baseUrl = (
      process.env.BASE_URL 
    ).replace(/\/$/, "");

    const responseData = {
      success: true,
      message: "Applicant Details PDF generated successfully.",
      fileName: pdfResult.fileName,
      pdfUrl: `${baseUrl}/pdf/${pdfResult.fileName}`,
      serviceId: pdfResult.serviceId,
      appNo: pdfResult.appNo,
      ulbId: Number(ulbId),
    };

    return ok(res, responseData, responseData.message);
  }
);
module.exports = {
  getUserList,
  getSectorListWithMapping,
  saveSectorMapping,
  getApplicantDetails,
  generateApplicantDetailsPDFController,
};
