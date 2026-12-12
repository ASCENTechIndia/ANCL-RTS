const asyncHandler = require("../../../libs/asyncHandler");
const { ok, fail } = require("../../../libs/response");
const service = require("./FrmPropTransAppEntryMst.service");

exports.getServices = asyncHandler(async (req, res) => {
  const result = await service.getServicesService(req.body.ulbId);
  return ok(res, result, "Services fetched");
});

exports.getSubServices = asyncHandler(async (req, res) => {
  const result = await service.getSubServicesService(
    req.body.ulbId,
    req.body.serviceId,
  );
  return ok(res, result, "SubServices fetched");
});

exports.searchProperty = asyncHandler(async (req, res) => {
  const result = await service.searchPropertyService(
    req.body.ulbId,
    req.body.propNo,
  );
  return ok(res, result, "Property details fetched");
});

exports.getDocsAndCharges = asyncHandler(async (req, res) => {
  const result = await service.getDocumentsAndChargesService(
    req.body.ulbId,
    req.body.subServiceId,
    req.body.propNo,
  );
  return ok(res, result, "Charges and docs fetched");
});

exports.submitApplication = asyncHandler(async (req, res) => {
  const {
    ulbId, corpId, userId, rtsServiceId, serviceId, subServiceId,
    propId, propertyNo, address, applicantName,
    newOwnerFname, newOwnerMname, newOwnerLname,
    newOccpFname, newOccpMname, newOccpLname,
    purchaseVal, orderNumber, remark, zoneId,
    selectedDocs,
  } = req.body;

  if (!ulbId) return fail(res, "ULB ID is required");
  if (!corpId) return fail(res, "Corporation ID is required");
  if (!serviceId) return fail(res, "Service ID is required");
  if (!userId) return fail(res, "User ID is required");
  if (!propId) return fail(res, "Prop ID is required");
  if (!zoneId) return fail(res, "Select valid Zone from the list");
  if (!selectedDocs || selectedDocs.length === 0) {
    return fail(res, "Select Atleast One Document for upload");
  }

  const result = await service.submitApplicationService({
    ulbId, corpId, userId, rtsServiceId, serviceId, subServiceId,
    propId, propertyNo, address, applicantName,
    newOwnerFname, newOwnerMname, newOwnerLname,
    newOccpFname, newOccpMname, newOccpLname,
    purchaseVal, orderNumber, remark, zoneId,
    selectedDocs,
  });

  if (!result.success) {
    return fail(res, result.message || "Application submission failed");
  }

  return ok(res, result, result.message || "Application submitted successfully");
});

exports.insertKarjatModule = asyncHandler(async (req, res) => {
  try {
    const result = await service.insertKarjatModuleService(req.body);
    return ok(res, result, "Karjat module application inserted successfully");
  } catch (error) {
    return fail(res, error.message || "Karjat module insertion failed");
  }
});

exports.uploadServAppliDoc = asyncHandler(async (req, res) => {
  const { appliId, detailId, docId } = req.body;
  const fileBuffer = req.file?.buffer;
  
  if (!appliId || !detailId || !docId) return fail(res, "Missing BLOB update parameters");
  
  const result = await service.uploadServAppliDocService({ appliId, detailId, docId }, fileBuffer);
  return ok(res, result, "Document (ServAppliDoc) uploaded successfully");
});

exports.uploadAppDocDet = asyncHandler(async (req, res) => {
  const { corpId, serviceId, appNo, docType, documentId } = req.body;
  const fileBuffer = req.file?.buffer;
  
  if (!appNo || !documentId) return fail(res, "Missing BLOB insert parameters");

  const result = await service.uploadAppDocDetService({ corpId, serviceId, appNo, docType, documentId }, fileBuffer);
  return ok(res, result, "Document (AppDocDet) uploaded successfully");
});