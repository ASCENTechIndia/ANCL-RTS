const repo = require("./FrmPropTransAppEntryMst.repo");
const { AppError } = require("../../../libs/errors");

exports.getServicesService = async (ulbId) => {
  const res = await repo.getServices(ulbId);
  return { success: true, data: res.rows };
};

exports.getSubServicesService = async (ulbId, serviceId) => {
  const res = await repo.getSubServices(ulbId, serviceId);
  return { success: true, data: res.rows };
};

exports.searchPropertyService = async (ulbId, propNo) => {
  const res = await repo.getReadableData(ulbId, propNo);
  if (!res.rows || res.rows.length === 0) {
    throw new AppError("Property Not Found For This Prop No", 404);
  }
  return { success: true, data: res.rows[0] };
};

exports.getDocumentsAndChargesService = async (ulbId, subServiceId, propNo) => {
  const usageRes = await repo.getPropUsage(ulbId, propNo);
  let usageTypeId = "0",
    usageSubTypeId = "0",
    area = 0;

  if (usageRes.rows && usageRes.rows.length > 0) {
    usageTypeId = usageRes.rows[0].NUM_PROP_USAGETYPEID || "0";
    usageSubTypeId = usageRes.rows[0].NUM_PROP_USAGESUBTYPEID || "0";
    area =
      ulbId === "1690"
        ? Number(usageRes.rows[0].NUM_PROP_AREA) * 10.76
        : Number(usageRes.rows[0].NUM_PROP_AREA);
  }

  const [docsRes, chargesRes] = await Promise.all([
    repo.getDocuments(ulbId, subServiceId),
    repo.getChargesDtls(ulbId, subServiceId, usageTypeId, usageSubTypeId, area),
  ]);

  return {
    success: true,
    documents: docsRes.rows,
    charges: chargesRes.rows,
  };
};

exports.submitApplicationService = async (payload) => {
  const taxRes = await repo.getPendingTax(payload.ulbId, payload.propertyNo);
  if (taxRes.rows.length > 0 && Number(taxRes.rows[0].TOTALAMT) !== 0) {
    throw new AppError(`Please pay the first Receipt amount of Rs.${taxRes.rows[0].TOTALAMT}, then proceed.`, 400);
  }

  if (!payload.selectedDocs || payload.selectedDocs.length === 0) {
    throw new AppError("Select Atleast One Document for upload", 400);
  }

  let DocumentStr = payload.selectedDocs
    .map((d) => `${d.docId}$$$${d.docNumber || ""}$${d.remark || ""}`)
    .join("#");

  let ChargesDtlsStr = "0$0"; 

  const procResult = await repo.insertApplication({
    ...payload,
    chargesString: ChargesDtlsStr,
    docString: DocumentStr,
  });

  if (Number(procResult.Out_errorCode) !== 9999) {
    throw new AppError(procResult.Out_ErrorMsg || "Submission Failed", 400);
  }

  return {
    success: true,
    message: procResult.Out_ErrorMsg,
    appNo: procResult.Out_appno,
    outDocStr: procResult.Out_DocStr,
  };
};

const KARJAT_ULB_IDS = ["1890", "1150"];
const KARJAT_SERVICE_IDS = ["5", "44", "45", "46", "48", "49", "51", "52", "58", "61", "133"];

exports.insertKarjatModuleService = async (payload) => {
  const ulbID = String(payload.ulbID || payload.ulbId);
  const serviceId = String(payload.serviceId);

  if (!KARJAT_ULB_IDS.includes(ulbID) || !KARJAT_SERVICE_IDS.includes(serviceId)) {
    throw new AppError("Karjat module is not applicable for this ULB or service", 400);
  }

  const values = [
    payload.corpId,                 // 1
    payload.serviceId,              // 2
    payload.appNo,                  // 3
    payload.userId,                 // 4
    payload.firstName || "",        // 5
    payload.firstNameM || "",       // 6
    payload.middleName || "",       // 7
    payload.middleNameM || "",      // 8
    payload.lastName || "",         // 9
    payload.lastNameM || "",        // 10
    payload.mobileNo || "",         // 11
    payload.aadharNo || "",         // 12
    payload.email || "",            // 13
    payload.address || "",          // 14
    payload.addressM || "",         // 15
    payload.purpose || "",          // 16
    payload.purposeM || "",         // 17
    payload.zoneId || "",           // 18
    payload.wardNo || "",           // 19
    payload.propertyNo || "",       // 20
    payload.propertyUsage || "",    // 21
    payload.sellerName || "",       // 22
    payload.transferToWhom || "",   // 23
    "",                             // 24 Agreement Date
    payload.appNo,                  // 25 AppNo
    payload.wtsewrgtypeid || "",    // 26
    payload.nocpurposeid || "",     // 27
    payload.regiNo || "",           // 28 BND Registration No
    payload.uniqueNo || "",         // 29 BND Unique No
    payload.ulbID || payload.ulbId, // 30
    payload.appSource || "WEB",     // 31
    "N",                            // 32 Delivery Status
  ];

  const requeststr = values.map((value) => (value === null || value === undefined ? "" : String(value))).join("~");
  const requestdtlsstr = "";

  const result = await repo.insertKarjatModule({
    userId: payload.userId,
    flag: "AppliEntry",
    requeststr,
    requestdtlsstr,
  });

  const errorCode = Number(result.out_ErrorCode);

  if (errorCode !== 9999) {
    throw new AppError(result.out_ErrorMsg || "Karjat module application insertion failed", 400);
  }

  return {
    errorCode,
    errorMsg: result.out_ErrorMsg,
    outStr: result.out_str,
  };
};

exports.uploadServAppliDocService = async (params, fileBuffer) => {
  if (!fileBuffer) throw new AppError("File is required", 400);
  if (fileBuffer.length > 5 * 1024 * 1024) throw new AppError("File exceeds 5MB", 400);

  const res = await repo.updateServAppliDocBlob({ ...params, fileBuffer });
  if (!res.success) throw new AppError("Failed to update document BLOB", 500);
  return { success: true };
};

exports.uploadAppDocDetService = async (params, fileBuffer) => {
  if (!fileBuffer) throw new AppError("File is required", 400);
  if (fileBuffer.length > 5 * 1024 * 1024) throw new AppError("File exceeds 5MB", 400);

  const res = await repo.insertAppDocDetBlob({ ...params, fileBuffer });
  if (!res.success) throw new AppError("Failed to insert document BLOB", 500);
  return { success: true };
};