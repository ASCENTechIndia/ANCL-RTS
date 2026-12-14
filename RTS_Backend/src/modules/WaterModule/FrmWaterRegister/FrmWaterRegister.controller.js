// const asyncHandler = require("../../../libs/asyncHandler");
// const { fail, ok } = require("../../../libs/response");
// const service = require("./FrmWaterRegister.service");

// exports.getWardDropdownController = asyncHandler(
//     async (req, res) => {
//         console.log("Ward Dropdown Request:", req.query);
//         const { ulbid } = req.query;

//         if (!ulbid) {
//             return fail(res, "ulbid is required");
//         }

//         const data = await service.getWardDropdownService({ulbid});
//         return ok( res, data, data.message || "Ward dropdown fetched successfully" );
//     }
// );

// exports.getServiceDropdownController = asyncHandler(
//     async (req, res) => {
//         console.log("Service Dropdown Request:", req.query);
//         const { rptMode } = req.query;

//         if (rptMode === undefined || rptMode === null ) { return fail(res, "rptMode is required");}

//         const data = await service.getServiceDropdownService({ rptMode});
//         return ok( res, data, data.message || "Service dropdown fetched successfully");
//     }
// );

// exports.getDisconnectionDropdownController = asyncHandler(
//     async (req, res) => {
//         console.log("Disconnection Dropdown Request");

//         const data = await service.getDisconnectionDropdownService();

//         return ok(res, data, data.message || "Disconnection dropdown fetched successfully");
//     }
// );

// exports.getUsageTypeDropdownController = asyncHandler(
//     async (req, res) => {
//         console.log("Usage Type Dropdown Request");
//         const data = await service.getUsageTypeDropdownService();
//         return ok( res, data, data.message || "Usage type dropdown fetched successfully");
//     }
// );

// exports.getConnectionSizeDropdownController = asyncHandler(
//     async (req, res) => {
//         console.log("Connection Size Dropdown Request");
//         const data = await service.getConnectionSizeDropdownService();
//         return ok( res, data, data.message || "Connection size dropdown fetched successfully");
//     }
// );

// exports.getWaterServiceNameController = asyncHandler(
//     async (req, res) => {
//         console.log("Water Service Name Request", req.query);
//         const { serviceId } = req.query;
//         if (!serviceId) { return fail(res, "serviceId is required"); }
//         const data = await service.getWaterServiceNameService({serviceId});
//         return ok(res, data, data.message || "Water service name fetched successfully");
//     }
// );

// exports.getWaterDocumentsController = asyncHandler(
//     async (req, res) => {
//         console.log("Water Documents Request:", req.query);
//         const { ulbid, serviceId } = req.query;

//         if (!ulbid) { return fail(res, "ulbid is required"); }
//         if (!serviceId) { return fail(res, "serviceId is required"); }

//         const data = await service.getWaterDocumentsService({ ulbid, serviceId });
//         return ok( res, data, data.message || "Water documents fetched successfully" );
//     }
// );

// exports.getWaterRegisterDetailsController = asyncHandler(
//     async (req, res) => {
//         console.log( "Water Register Details Request:", req.query );
//         const { rtsno } = req.query;

//         if (!rtsno) { return fail(res, "rtsno is required"); }

//         const data = await service.getWaterRegisterDetailsService({ rtsno });
//         return ok( res, data, data.message || "Water register details fetched successfully" );
//     }
// );

// exports.getServicePayFlagController = asyncHandler(
//     async (req, res) => {
//         console.log("Service Pay Flag Request", req.query);
//         const { serviceId } = req.query;
//         if (!serviceId) { return fail(res, "serviceId is required"); }

//         const data = await service.getServicePayFlagService({serviceId});
//         return ok(res, data, data.message || "Service pay flag fetched successfully");
//     }
// );

// exports.saveWaterRegisterController = asyncHandler(
//     async (req, res) => {
//         console.log("Save Water Register Request:", req.body);

//         const {userId, wtregId, servId, consNo, disConId, reason, usageTypeId, tarifRate, connSize, remark, ulbid, zoneId, source, ownerName, usageType, detAppliName, detMobile, detAadhaar, detEmail, detAddress, conAddressSrch, ownerNameSrch, curConSizeSrch, usageTypeNewSrch, erlDate} = req.body;

//         if (!userId) {
//             return fail(res, "userId is required");
//         }
//         if (!servId) {
//             return fail(res, "servId is required");
//         }
//         if (!consNo) {
//             return fail(res, "consNo is required");
//         }
//         if (!ulbid) {
//             return fail(res, "ulbid is required");
//         }
//         if (!zoneId) {
//             return fail(res, "zoneId is required");
//         }
//         if (!detAppliName) {
//             return fail(res, "detAppliName is required");
//         }
//         if (!detMobile) {
//             return fail(res, "detMobile is required");
//         }
//         if (!detAadhaar) {
//             return fail(res, "detAadhaar is required");
//         }
//         if (!detAddress) {
//             return fail(res, "detAddress is required");
//         }

//       const data = await service.saveWaterRegisterService({
//             userId,
//             wtregId: wtregId ?? 0,
//             servId,
//             consNo,
//             disConId,
//             reason,
//             usageTypeId,
//             tarifRate,
//             connSize,
//             remark,
//             ulbid,
//             zoneId,
//             source,
//             ownerName,
//             usageType,
//             detAppliName,
//             detAddress,
//             inStr: null,
//         });

//         if (!data.success) {
//             return fail(res, data.message || "Unable to save water register");
//         }

//         return ok(res, data, data.message || "Water register saved successfully");
//     }
// );

// exports.uploadWaterDocumentController = asyncHandler(
//     async (req, res) => {
//         console.log("Upload Water Document Request:", req.body);
//         const {corpid, serviceid, appno, doctype, documentid} = req.body;

//         if (!corpid) {
//             return fail(res, "corpid is required");
//         }
//         if (!serviceid) {
//             return fail(res, "serviceid is required");
//         }
//         if (!appno) {
//             return fail(res, "appno is required");
//         }
//         if (!doctype) {
//             return fail(res, "doctype is required");
//         }
//         if (!documentid) {
//             return fail(res, "documentid is required");
//         }
//         if (!req.file) {
//             return fail(res, "Document file is required");
//         }

//         const data = await service.uploadWaterDocumentService({corpid, serviceid, appno, doctype, documentid, fileBuffer: req.file.buffer});

//         if (!data.success) {
//             return fail(res, data.message || "Failed to upload document");
//         }

//         return ok(res, data, data.message || "Document uploaded successfully");
//     }
// );

// exports.getConnectionDetailsController = asyncHandler(
//     async (req, res) => {
//         const {consumerNo, userId, ulbId} = req.query;

//         if (!consumerNo) {
//             throw new AppError("Consumer No is required", 400);
//         }
//         if (!userId) {
//             throw new AppError("User ID is required", 400);
//         }

//         const result = await service.getConnectionDetailsService({userId, consumerNo, ulbId});
//         return res.status(200).json({ok: true, message: "Connection details fetched successfully", data: result});
//     }
// );

const asyncHandler = require("../../../libs/asyncHandler");
const { ok } = require("../../../libs/response");
const service = require("./FrmWaterRegister.service");
const generateWaterRegistrationPDF = require(
  "../../../utils/pdfHelper/FrmWaterRegistrationPDFHelper"
);
const path = require("path");
const { AppError } = require("../../../libs/errors");

// 1. Ward List
const getWardList = asyncHandler(async (req, res) => {
  const result = await service.getWardListService(req.body);
  return ok(res, result, "Ward list fetched successfully");
});

const getWardDropdownController = asyncHandler(
    async (req, res) => {
        console.log("Ward Dropdown Request:", req.query);
        const { ulbid } = req.query;

        if (!ulbid) {
            return fail(res, "ulbid is required");
        }

        const data = await service.getWardDropdownService({ulbid});
        return ok( res, data, data.message || "Ward dropdown fetched successfully" );
    }
);

// 2. Service List
const getServiceList = asyncHandler(async (req, res) => {
  const result = await service.getServiceListService(req.body);
  return ok(res, result, "Service list fetched successfully");
});

// 3. Disconnection Types
const getDisconnectionTypes = asyncHandler(async (req, res) => {
  const result = await service.getDisconnectionTypesService();
  return ok(res, result, "Disconnection types fetched successfully");
});

// 4. Usage Types
const getUsageTypes = asyncHandler(async (req, res) => {
  const result = await service.getUsageTypesService(req.body);
  return ok(res, result, "Usage types fetched successfully");
});

// 5. Connection Sizes
const getConnectionSizes = asyncHandler(async (req, res) => {
  const result = await service.getConnectionSizesService(req.body);
  return ok(res, result, "Connection sizes fetched successfully");
});

// Get Water Register Prefill Details
const getWaterRegisterPrefill = asyncHandler(async (req, res) => {
  const result = await service.getWaterRegisterPrefillService(req.body);

  return ok(res, result, "Water Register prefill details fetched successfully");
});

// Save Water Register Application
const saveWaterRegister = asyncHandler(async (req, res) => {
  const result = await service.saveWaterRegisterService(req.body);

  return ok(res, result, "Water Register application submitted successfully");
});

// Karjat Water Register Module Insert
const moduleInsertKarjatWater = asyncHandler(async (req, res) => {
  const result = await service.moduleInsertKarjatWaterService(req.body);

  return ok(res, result, "Karjat Water Register application inserted successfully");
});

const getBlockList = asyncHandler(async (req, res) => {
  const result = await service.getBlockListService(req.body);

  return ok(res, result, "Block list fetched successfully");
});


// const getConnectionDetailsController = asyncHandler(
//     async (req, res) => {
//         const {consumerNo, userId, ulbId} = req.query;

//         if (!consumerNo) {
//             throw new AppError("Consumer No is required", 400);
//         }
//         if (!userId) {
//             throw new AppError("User ID is required", 400);
//         }

//         const result = await service.getConnectionDetailsService({userId, consumerNo, ulbId: Number(ulbId)});
//         return res.status(200).json({ok: true, message: "Connection details fetched successfully", data: result});
//     }
// );

// const getConnectionDetailsController = asyncHandler(async (req, res) => {
//   const { consumerNo, userId, ulbId } = req.query;

//   if (!consumerNo) throw new AppError("Consumer No is required", 400);
//   if (!userId)     throw new AppError("User ID is required", 400);
//   if (!ulbId || Number(ulbId) === 0) throw new AppError("ULB ID is required", 400);

//   try {
//     const result = await service.getConnectionDetailsService({
//       userId,
//       consumerNo,
//       ulbId: Number(ulbId),
//     });

//     return res.status(200).json({
//       ok: true,
//       message: "Connection details fetched successfully",
//       data: result,
//     });
//   } catch (err) {
//     if (err.tmcCode) {
//       return res.status(err.tmcStatus || 400).json({
//         ok: false,
//         message: err.message,
//         tmcCode: err.tmcCode,
//         data: err.tmcPayload,
//       });
//     }
//     throw err;
//   }
// });

const getConnectionDetailsController = asyncHandler(
    async (req, res) => {
        const {consumerNo, userId, ulbId} = req.query;

        if (!consumerNo) {
            throw new AppError("Consumer No is required", 400);
        }
        if (!userId) {
            throw new AppError("User ID is required", 400);
        }

        const result = await service.getConnectionDetailsService({userId, consumerNo, ulbId});
        return res.status(200).json({ok: true, message: "Connection details fetched successfully", data: result});
    }
);

const getWaterRegistrationDetailsController = asyncHandler(
  async (req, res) => {
    const { appNo } = req.query;

    console.log("Controller: Fetch Water Registration Details", { appNo });

    if (!appNo) {
      throw new AppError("Application Number is required", 400);
    }

    const result = await service.getWaterRegistrationDetailsService(appNo);

    return res.status(200).json({
      ok: true,
      message: "Water registration details fetched successfully",
      data: result,
    });
  }
);
const generateWaterRegistrationPDFController = asyncHandler(
  async (req, res) => {
    console.log("================================================");
    console.log("Request: Generate Water Registration PDF");
    console.log("Request Body:", req.body);
    console.log("================================================");

    const { appNo, serviceId, ulbId } = req.body;

    if (!appNo || !serviceId || !ulbId) {
      throw new AppError(
        "Application Number, Service ID and ULB ID are required.",
        400
      );
    }

    const result = await service.getWaterRegistrationDetailsService(appNo);

    if (!result.success || !result.data || result.data.length === 0) {
      throw new AppError(
        result.message || "No water registration details found.",
        404
      );
    }

    const rows = result.data;
    const application = rows[0];

    if (
      Number(application.NUM_WTREG_SERVID) !== Number(serviceId) ||
      Number(application.NUM_WTREG_ULBID) !== Number(ulbId)
    ) {
      throw new AppError(
        "Application details do not match the provided Service ID or ULB ID.",
        400
      );
    }

    const pdfResult = await generateWaterRegistrationPDF({
      rows,
      serviceId: Number(serviceId),
      appNo,
      ulbId: Number(ulbId),
      corporationName: "नगर परिषद",
      ulbLogo: null,
    });

    const baseUrl = (
      process.env.BASE_URL || "http://localhost:5001"
    ).replace(/\/$/, "");

    const responseData = {
      success: true,
      message: "Water Registration PDF generated successfully.",
      fileName: pdfResult.fileName,
      pdfUrl: `${baseUrl}/pdf/${pdfResult.fileName}`,
      serviceId: pdfResult.serviceId,
      appNo: pdfResult.appNo,
      ulbId: Number(ulbId),
    };

    return ok(
      res,
      responseData,
      responseData.message
    );
  }
);
module.exports = {
  getWardList,
  getWardDropdownController,
  getServiceList,
  getDisconnectionTypes,
  getUsageTypes,
  getConnectionSizes,
  getWaterRegisterPrefill,
  saveWaterRegister,
  moduleInsertKarjatWater,
  getBlockList,
  getConnectionDetailsController,
  getWaterRegistrationDetailsController,
  generateWaterRegistrationPDFController,
  
};
