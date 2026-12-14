const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer");
const Handlebars = require("handlebars");

const FrmWaterRegistrationPDFHelper = async ({
  rows,
  serviceId,
  appNo,
  ulbId,
  corporationName,
  ulbLogo,
}) => {
  let browser;

  try {
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new Error("Water registration details not found.");
    }

    const row = rows[0];

    if (
      Number(row.NUM_WTREG_SERVID) !== Number(serviceId) ||
      Number(row.NUM_WTREG_ULBID) !== Number(ulbId)
    ) {
      throw new Error("Water registration details do not match.");
    }

    const formatDate = (dateValue) => {
      if (!dateValue) return "";

      const date = new Date(dateValue);

      if (Number.isNaN(date.getTime())) return "";

      return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      });
    };
    const waterServiceNames = {
  19: "नळजोडणी आकारामध्ये बदल करणे - To change size of water connection",
  21: "पुनजोडणी करणे - Reconnect the connection",
  22: "वापरामधे बदल करणे - Change in use",
  196: "तात्पुरते - कायमस्वरुपी नळजोडणी खंडीत करणे - To disconnect temporary - permanent water connection",
  354: "To complain about faulty meter",
};

    const reportData = {
   documentTitle:
  waterServiceNames[Number(serviceId)] || "Water Supply Application Preview",

      corporationName: corporationName || "नगर परिषद",
      ulbLogo: ulbLogo || null,

      appNo: row.VAR_WTREG_RTSNO || appNo,
      serviceId: row.NUM_WTREG_SERVID,
      ulbId: row.NUM_WTREG_ULBID,

      applicationStatus: row.VAR_WTREG_APPLSTATUS || "Pending",
      applicationDate: formatDate(row.DET_WTREG_INSDT),

      consumerNo: row.VAR_WTREG_CONSNO || "",
      consumerName: row.VAR_WTREG_CONSNAME || "",
      consumerAddress: row.VAR_WTREG_CONSADDRESS || "",

      firstName: row.VAR_WTREG_APLIFIRSTNAME || "",
      firstNameMr: row.VAR_WTREG_APLIFIRSTNAMEMR || "",

      middleName: row.VAR_WTREG_APLIMIDLENAME || "",
      middleNameMr: row.VAR_WTREG_APLIMIDLENAMEMR || "",

      lastName: row.VAR_WTREG_APLILASTNAME || "",
      lastNameMr: row.VAR_WTREG_APLILASTNAMEMR || "",

      applicantAddress: row.VAR_WTREG_APLIADRESSNAME || "",
      applicantAddressMr: row.VAR_WTREG_APLIADRESSNAMEMR || "",

      usageId: row.NUM_WTREG_USAGEID || "",
      usageName: row.VAR_USAGETYPE_NAME || "",

      disconnectionId: row.NUM_WTREG_DISCONNID || "",
      disconnectionName: row.VAR_DISCONN_NAME || "",

      reason: row.VAR_WTREG_REASON || "",
      reasonMr: row.VAR_WTREG_REASONMAR || "",

      tariffRate: row.NUM_WTREG_TARIFRATE ?? "",
      connectionSizeId: row.NUM_WTREG_CONNSIZEID || "",

      wardId: row.WARDID || "",
      wardName: row.WARDNAME || "",

      remark: row.VAR_WTREG_REMARK || "",
      approvalRemark: row.VAR_WTREG_APPLIAPPRREMARK || "",
      approvalRemarkMr: row.VAR_WTREG_APPLIAPPRREMARKMAR || "",
      approvalStatus: row.VAR_WTREG_APPLIAPPRSTATUS || "",

      applicantName: row.VAR_WTREGISTER_APPLINAME || "",
      applicantMobile: row.VAR_WTREGISTER_APPLIMOBILE || "",
      applicantEmail: row.VAR_WTREGISTER_APPLIEMAIL || "",
      applicantAadhaar: row.VAR_WTREGISTER_APPLIADDHAR || "",
      applicantFullAddress: row.VAR_WTREGISTER_APPLIADDRESS || "",

      appliedDate: formatDate(row.DAT_WTREGISTER_APPLIEDDATE),
      acceptedDate: formatDate(row.DAT_WTREGISTER_ACCEPTDATE),
      connectionDate: formatDate(row.DAT_WTREGISTER_CONNRECONNDT),
      meterDate: formatDate(row.DAT_WTREGISTER_METERDT),

      waterUsage: row.VAR_WTREGISTER_WATERUSAGE || "",
      connectionPlace: row.VAR_WTREGISTER_CONNECTIONPLACE || "",
      houseNo: row.VAR_WTREGISTER_HOUSENO || "",
      familyMemberCount: row.NUM_WTREGISTER_FMLYMEMCOUNT || "",
      waterTiming: row.VAR_WTREGISTER_WATERTIMING || "",

      additionalRemark: row.VAR_WTREGISTER_REMARK || "",
    };

    const templatePath = path.resolve(
      __dirname,
      "../../templates/FrmWaterRegistration.html"
    );

    if (!fs.existsSync(templatePath)) {
      throw new Error(`PDF template not found: ${templatePath}`);
    }

    const templateHtml = fs.readFileSync(templatePath, "utf8");

    const template = Handlebars.compile(templateHtml);
    const html = template(reportData);

    const pdfDir = path.resolve(
      __dirname,
      "../../../public/pdf"
    );

    if (!fs.existsSync(pdfDir)) {
      fs.mkdirSync(pdfDir, { recursive: true });
    }

    const chromePath = path.resolve(
      __dirname,
      "../../../node_modules/puppeteer/.cache/puppeteer/chrome/win64-135.0.7049.84/chrome-win64/chrome.exe"
    );

    const launchOptions = {
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    };

    if (fs.existsSync(chromePath)) {
      launchOptions.executablePath = chromePath;
    }

    browser = await puppeteer.launch(launchOptions);

    const page = await browser.newPage();

    await page.setContent(html, {
      waitUntil: "networkidle0",
      timeout: 0,
    });

    const fileName = `Water_Registration_${appNo}_${Date.now()}.pdf`;

    const filePath = path.join(pdfDir, fileName);

    await page.pdf({
      path: filePath,
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: {
        top: "10mm",
        right: "10mm",
        bottom: "10mm",
        left: "10mm",
      },
    });

    return {
      fileName,
      filePath,
      serviceId,
      appNo,
      ulbId,
    };
  } catch (error) {
    console.error("FrmWaterRegistrationPDFHelper Error:", error);
    throw error;
  } finally {
    if (browser) {
      await browser.close();
    }
  }
};

module.exports = FrmWaterRegistrationPDFHelper;