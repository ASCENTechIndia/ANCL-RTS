
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer");
const Handlebars = require("handlebars");

const FrmApplicantDetailsPDFHelper = async ({
  rows,
  serviceId,
  appNo,
  ulbId,
  corporationName,
  ulbLogo,
}) => {
  let browser;

  try {
    // 1. Validate application data
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new Error("Applicant details not found.");
    }

    const row = rows[0];

    if (
      Number(row.NUM_APPL_SERVICEID) !== Number(serviceId) ||
      Number(row.NUM_APPL_ULBID) !== Number(ulbId)
    ) {
      throw new Error("Application details do not match.");
    }

    // 2. Format date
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

    // 3. Prepare report data
 const reportData = {
  documentTitle: "Application Preview",
  corporationName: corporationName || "नगर परिषद",
  ulbLogo: ulbLogo || null,

  appNo: row.VAR_APPL_APPNO || row.VAR_APPL_APPNOTEMP || appNo,
  serviceId: row.NUM_APPL_SERVICEID,
  serviceName: row.VAR_SERVICE_ENG_NAME || "Service Name Not Available",
  ulbId: row.NUM_APPL_ULBID,

  applicationDate: formatDate(row.DAT_APPLICATION_INSDATE),

  firstName: row.VAR_APPL_FIRSTNAME || "",
  marathiFirstName: row.VAR_APPL_MFIRSTNAME || "",
  middleName: row.VAR_APPL_MIDDLENAME || "",
  marathiMiddleName: row.VAR_APPL_MMIDDLENAME || "",
  lastName: row.VAR_APPL_LASTNAME || "",
  marathiLastName: row.VAR_APPL_MLASTNAME || "",

  mobileNo: row.VAR_APPL_MOBNO || "",
  email: row.VAR_APPL_EMAIL || "",
  aadhaarNo: row.VAR_APPL_AADHARNO || "",

  address: row.VAR_APPL_ADDRESS || "",
  marathiAddress: row.VAR_APPL_MADDRESS || "",

  purpose: row.VAR_APPL_PURPOSE || "",
  marathiPurpose: row.VAR_APPL_MPURPOSE || "",

  zoneId: row.NUM_APPLICATION_ZONEID || "",
  wardNo: row.NUM_APPLICATION_WARDNO || "",
  propertyNo: row.VAR_APPLICATION_PROPERTYNO || "",
  propertyUsage: row.NUM_APPLICATION_PROPERTYUSAGE || "",

  applicationSource: row.VAR_APPL_APPSOURCE || "",
  applicationStatus: row.VAR_APPL_APPLISTATUS || "Pending",
    purposeName: row.PURPOSE_NAME || "",
  
};

    // 4. Read HTML template
    const templatePath = path.resolve(
      __dirname,
      "../../templates/FrmApplicantDetails.html"
    );

    if (!fs.existsSync(templatePath)) {
      throw new Error(`PDF template not found: ${templatePath}`);
    }

    const templateHtml = fs.readFileSync(templatePath, "utf8");
    const template = Handlebars.compile(templateHtml);
    const html = template(reportData);

    // 5. Create PDF directory
    const pdfDir = path.resolve(
      __dirname,
      "../../../public/pdf"
    );

    if (!fs.existsSync(pdfDir)) {
      fs.mkdirSync(pdfDir, { recursive: true });
    }

    // 6. Chrome configuration - NOC pattern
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

    // 7. Generate PDF
    browser = await puppeteer.launch(launchOptions);

    const page = await browser.newPage();

    await page.setContent(html, {
      waitUntil: "networkidle0",
      timeout: 0,
    });

    const fileName = `Applicant_Application_${appNo}_${Date.now()}.pdf`;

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
    console.error("FrmApplicantDetailsPDFHelper Error:", error);
    throw error;
  } finally {
    if (browser) {
      await browser.close();
    }
  }
};

module.exports = FrmApplicantDetailsPDFHelper;
