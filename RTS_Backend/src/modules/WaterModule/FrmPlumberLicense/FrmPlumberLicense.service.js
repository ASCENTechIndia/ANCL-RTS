const repo = require("./FrmPlumberLicense.repo");

const getEducationDropdownService = async () => {
    console.log("Service: Fetch Plumber Education Dropdown");
    const data = await repo.getEducationDropdownRepo();

    if (!data || data.length === 0) {
        return {success: false, message: "No data Found", data: []};
    }
    return { success: true, count: data.length, data };
};

const savePlumberLicenseService = async (payload) => {
    console.log("Service: Save Plumber License", payload);
    const result = await repo.savePlumberLicenseRepo(payload);

    const errorCode = Number(result?.out_Errcode);
    if (errorCode !== 9999) {
        return {
            success: false,
            errorCode: result?.out_Errcode,
            message: result?.out_ErrMsg || "Unable to save plumber license",
            appNo: result?.out_appno || null,
        };
    }

    return {
        success: true,
        errorCode: result.out_Errcode,
        message: result.out_ErrMsg || "Plumber license details inserted successfully",
        appNo: result.out_appno || null,
    };
};

const renewPlumberLicenseService = async (payload) => {
    console.log("Service: Renew Plumber License", payload);
    const result = await repo.renewPlumberLicenseRepo(payload);

    const errorCode = Number(result?.out_Errcode);
    if (errorCode !== 9999) {
        return {
            success: false,
            errorCode: result?.out_Errcode,
            message: result?.out_ErrMsg || "Unable to renew plumber license",
            appNo: result?.out_appno || null,
        };
    }

    return {
        success: true,
        errorCode: result.out_Errcode,
        message: result.out_ErrMsg || "Plumber license renewed successfully",
        appNo: result.out_appno || null,
    };
};

async function getUnifiedPdfDataService({ appNo, serviceId, ulbId }) {
  try {
    const sid = String(serviceId);
    let data = null;

    if (sid === "18") {
      data = await repo.getWaterAppliDetailsRepo(appNo);
    } else if (sid === "24") {
      data = await repo.getNewPlumberDetailsRepo(appNo);
    } else if (sid === "25") {
      data = await repo.getRenewPlumberDetailsRepo(appNo);
    } else {
      return { success: false, message: "Unsupported Service ID for PDF" };
    }

    if (!data) {
      return { success: false, message: "Application data not found" };
    }

    if (Number(data.NUM_APPL_ULBID) !== Number(ulbId)) {
       return { success: false, message: "ULB mismatch" };
    }

    return { success: true, data };
  } catch (error) {
    console.error("Service error in getUnifiedPdfDataService:", error);
    throw error;
  }
}

module.exports = {
    getEducationDropdownService,
    savePlumberLicenseService,
    renewPlumberLicenseService,
    getUnifiedPdfDataService
};