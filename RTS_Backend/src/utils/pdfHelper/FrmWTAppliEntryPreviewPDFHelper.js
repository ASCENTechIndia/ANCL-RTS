const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer");
const Handlebars = require("handlebars");

// =========================================================
// SERVICE NAMES
// =========================================================
const SERVICE_NAMES = {
  72: "नवीन नळ जोडणी अर्ज / New Water Connection ",
};

// =========================================================
// FORMAT DATE
// =========================================================
const formatDate = (value) => {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
};

// =========================================================
// IMAGE TO BASE64
// =========================================================
const toDataUrl = (filePath) => {
  try {
    if (!filePath || !fs.existsSync(filePath)) {
      return "";
    }

    const extension = path.extname(filePath).toLowerCase();

    const mimeType =
      extension === ".jpg" || extension === ".jpeg"
        ? "image/jpeg"
        : extension === ".png"
        ? "image/png"
        : "image/png";

    const buffer = fs.readFileSync(filePath);

    return `data:${mimeType};base64,${buffer.toString("base64")}`;
  } catch (error) {
    console.error("WT AppliEntry logo conversion error:", error);
    return "";
  }
};

// =========================================================
// FORMAT NUMBER
// =========================================================
const formatNumber = (value) => {
  if (value === null || value === undefined || value === "") return "-";
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return num.toLocaleString("en-IN");
};

// =========================================================
// SAFE STRING
// =========================================================
const safe = (value) => {
  if (value === null || value === undefined) return "-";
  const str = String(value).trim();
  return str === "" ? "-" : str;
};

// =========================================================
// PDF HELPER
// =========================================================
const FrmWTAppliEntryPreviewPDFHelper = async ({
  rows,
  serviceId,
  appNo,
  ulbId,
  corporationName,
  ulbLogo,
}) => {
  try {
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new Error("No Water Connection application data available.");
    }

    const row = rows[0];
    const serviceKey = Number(serviceId);

    if (serviceKey !== 72) {
      throw new Error(
        `WT AppliEntry PDF configuration not found for Service ID ${serviceId}`
      );
    }

    // -----------------------------------------------------
    // APPLICATION NO
    // -----------------------------------------------------
    const applicationNo =
      row.APPLICATION_NO ||
      row.VAR_APPLIENTRY_RTSNO ||
      row.VAR_APPL_APPNO ||
      row.VAR_APPL_APPNOTEMP ||
      appNo;

    if (!applicationNo) {
      throw new Error("Application Number not found.");
    }

    // -----------------------------------------------------
    // APPLICANT DETAILS (AORTS_WTAPPLIENTRY_MAS)
    // -----------------------------------------------------
    const applicantName = [
      row.VAR_APPLIENTRY_FNAME,
      row.VAR_APPLIENTRY_MNAME,
      row.VAR_APPLIENTRY_LNAME,
    ]
      .filter(Boolean)
      .join(" ");

    const applicantNameMarathi = [
      row.VAR_APPLIENTRY_FNAMEMR,
      row.VAR_APPLIENTRY_MNAMEMR,
      row.VAR_APPLIENTRY_LNAMEMR,
    ]
      .filter(Boolean)
      .join(" ");

    // New Owner / Constructor name
    const newOwnerName = [
      row.VAR_APPLIENTRY_CONFNAME,
      row.VAR_APPLIENTRY_CONMNAME,
      row.VAR_APPLIENTRY_CONLNAME,
    ]
      .filter(Boolean)
      .join(" ");

    const newOwnerNameMarathi = [
      row.VAR_APPLIENTRY_CONFNAMEMR,
      row.VAR_APPLIENTRY_CONMNAMEMR,
      row.VAR_APPLIENTRY_CONLNAMEMR,
    ]
      .filter(Boolean)
      .join(" ");

    // -----------------------------------------------------
    // PROPERTY / ADDRESS
    // -----------------------------------------------------
    const propertyNo = safe(
      row.VAR_APPLIENTRY_PROPNO || row.VAR_APPLICATION_PROPERTYNO
    );

    const residentialNo = safe(row.VAR_APPLIENTRY_RESNO);

    const address = safe(
      row.VAR_APPLIENTRY_ADDRESS || row.VAR_APPL_ADDRESS
    );

    const addressMarathi = safe(
      row.VAR_APPLIENTRY_ADDRESSMR || row.VAR_APPL_MADDRESS
    );

    // -----------------------------------------------------
    // ZONE / WARD
    // -----------------------------------------------------
    const zoneId = safe(
      row.NUM_APPLICATION_ZONEID || row.NUM_APPL_ZONEID
    );

    // const wardNo = safe(row.NUM_APPLICATION_WARDNO);

    // const prabhagId = safe(row.PRABHAG_NAME || row.VAR_WARD_NAME);

    const wardNo = safe(row.NUM_APPLICATION_WARDNO);

    // -----------------------------------------------------
    // CONNECTION / USAGE DETAILS
    // -----------------------------------------------------
    const connectionTypeId = safe(row.NUM_APPLIENTRY_CONTYPEID);
    const connectionSizeId = safe(row.NUM_APPLIENTRY_CONSIZEID);
    const usageTypeId = safe(row.NUM_APPLIENTRY_USAGETYPEID);
    const usageSubTypeId = safe(row.NUM_APPLIENTRY_USAGESUBTYPID);

    const noOfPerson = formatNumber(row.NUM_APPLIENTRY_NOOFPERSON);
    const noOfFamily = formatNumber(row.NUM_APPLIENTRY_NOOFFAMILY);
    const noOfConnection = formatNumber(row.NUM_APPLIENTRY_NOOFCONN);

    const connectionStatusId = safe(row.NUM_APPLIENTRY_CONSTATUSID);
    const busiCertId = safe(row.NUM_APPLIENTRY_BUSICERTID);

    const billingType = safe(row.VAR_APPLIENTRY_BILLTYPE);
    const govPropFlag = safe(row.VAR_APPLIENTRY_GOVPROPFLAG);

    // -----------------------------------------------------
    // CO-OWNER DETAILS
    // -----------------------------------------------------
    const coOwnerFlag = safe(row.VAR_APPLIENTRY_COOFLAG);

    const coOwner1Name = [
      row.VAR_APPLIENTRY_COOFNAME1,
      row.VAR_APPLIENTRY_COOMNAME1,
      row.VAR_APPLIENTRY_COOLNAME1,
    ]
      .filter(Boolean)
      .join(" ");

    const coOwner2Name = [
      row.VAR_APPLIENTRY_COOFNAME2,
      row.VAR_APPLIENTRY_COOMNAME2,
      row.VAR_APPLIENTRY_COOLNAME2,
    ]
      .filter(Boolean)
      .join(" ");

    const coOwnerAddress = safe(row.VAR_APPLIENTRY_COOWNADDRESS);
    const coOwnerAddressMarathi = safe(
      row.VAR_APPLIENTRY_COOWNADDRESSMR
    );

    // -----------------------------------------------------
    // REMARK / REASON
    // -----------------------------------------------------
    const remark = safe(row.VAR_APPLIENTRY_NWREMARK);
    const reason = safe(row.VAR_APPLIENTRY_NWRESON);

    // -----------------------------------------------------
    // STATUS / RECEIPT
    // -----------------------------------------------------
    const applicationStatus = safe(row.VAR_APPLICATION_STATUS);
    const receiptNo = safe(row.VAR_APPLIACTION_RECIEPTNO);
    const applicationDate = formatDate(
      row.DAT_APPLICATION_INSDATE || row.DAT_APPLIENTRY_INSDT
    );

    // -----------------------------------------------------
    // BUILD FIELD ARRAYS (for template iteration)
    // -----------------------------------------------------
    const applicantFields = [
      { label: "Applicant Name", value: applicantName || "-" },
      { label: "अर्जदाराचे नाव", value: applicantNameMarathi || "-" },
      { label: "Mobile Number", value: safe(row.NUM_APPLIENTRY_MOBNO) },
      { label: "Email", value: safe(row.VAR_APPLIENTRY_EMAIL) },
      { label: "Aadhaar Number", value: safe(row.VAR_APPLIENTRY_ADHARNO) },
      { label: "Property Number", value: propertyNo },
      { label: "Residential Number", value: residentialNo },
      { label: "Address", value: address },
      { label: "पत्ता / Address (Marathi)", value: addressMarathi },
    ];

    const applicationFields = [
      { label: "Zone Id", value: zoneId },
      { label: "Ward No", value: wardNo },
      { label: "Application Number / अर्ज क्रमांक", value: applicationNo },
      { label: "Application Date / अर्ज दिनांक", value: applicationDate },
      { label: "Application Status", value: applicationStatus },
      { label: "Receipt No", value: receiptNo },
    ];

    const connectionFields = [
      {
        label: "जोडणी प्रकार / Connection Type",
        value: connectionTypeId,
      },
      {
        label: "जोडणी आकार / Connection Size",
        value: connectionSizeId,
      },
      {
        label: "वापर प्रकार / Usage Type",
        value: usageTypeId,
      },
      {
        label: "वापर उपप्रकार / Usage Sub Type",
        value: usageSubTypeId,
      },
      {
        label: "एकूण व्यक्ती / No. of Persons",
        value: noOfPerson,
      },
      {
        label: "एकूण कुटुंब / No. of Family",
        value: noOfFamily,
      },
      {
        label: "एकूण जोडणी / No. of Connections",
        value: noOfConnection,
      },
      {
        label: "जोडणी स्थिती / Connection Status",
        value: connectionStatusId,
      },
      {
        label: "व्यवसाय प्रमाणपत्र / Business Certificate",
        value: busiCertId,
      },
      {
        label: "बिलिंग प्रकार / Billing Type",
        value: billingType,
      },
      {
        label: "शासकीय मालमत्ता / Govt. Property",
        value: govPropFlag,
      },
    ];

    const coOwnerFields = [];

    if (coOwnerFlag !== "-") {
      coOwnerFields.push({
        label: "सह-मालक / Co-Owner Flag",
        value: coOwnerFlag,
      });
    }

    if (coOwner1Name) {
      coOwnerFields.push({
        label: "सह-मालक 1 / Co-Owner 1",
        value: coOwner1Name,
      });
    }

    if (coOwner2Name) {
      coOwnerFields.push({
        label: "सह-मालक 2 / Co-Owner 2",
        value: coOwner2Name,
      });
    }

    if (coOwnerAddress !== "-") {
      coOwnerFields.push({
        label: "सह-मालक पत्ता / Co-Owner Address",
        value: coOwnerAddress,
      });
    }

    if (coOwnerAddressMarathi !== "-") {
      coOwnerFields.push({
        label: "सह-मालक पत्ता (मराठी) / Co-Owner Address (Marathi)",
        value: coOwnerAddressMarathi,
      });
    }

    // -----------------------------------------------------
    // LOGO
    // -----------------------------------------------------
    const logoPath =
      ulbLogo || path.resolve(__dirname, "../../../public/tmclogo.jpeg");

    const logo = toDataUrl(logoPath);

    // -----------------------------------------------------
    // HTML DATA
    // -----------------------------------------------------
    const reportData = {
      corporationName: corporationName || "नगर परिषद",
      ulbLogo: logo,

      documentTitle: "नवीन नळ जोडणी अर्ज / NEW WATER CONNECTION APPLICATION",

      serviceName: SERVICE_NAMES[serviceKey],

      serviceId: serviceKey,
      appNo: applicationNo,
      ulbId: ulbId || row.NUM_APPLIENTRY_ULBID || "",

      applicationDate,

      applicantName: applicantName || "-",
      applicantNameMarathi: applicantNameMarathi || "-",

      newOwnerName: newOwnerName || "-",
      newOwnerNameMarathi: newOwnerNameMarathi || "-",

      mobileNo: safe(row.NUM_APPLIENTRY_MOBNO),
      email: safe(row.VAR_APPLIENTRY_EMAIL),
      aadhaarNo: safe(row.VAR_APPLIENTRY_ADHARNO),

      propertyNo,
      residentialNo,
      address,
      addressMarathi,

      zoneId,
      wardNo,

      connectionTypeId,
      connectionSizeId,
      usageTypeId,
      usageSubTypeId,
      noOfPerson,
      noOfFamily,
      noOfConnection,
      connectionStatusId,
      busiCertId,
      billingType,
      govPropFlag,

      coOwnerFlag,
      coOwner1Name,
      coOwner2Name,
      coOwnerAddress,
      coOwnerAddressMarathi,

      remark,
      reason,

      applicantFields,
      applicationFields,
      connectionFields,
      coOwnerFields,

      applicationStatus,
      receiptNo,
    };

    // -----------------------------------------------------
    // READ HTML TEMPLATE
    // -----------------------------------------------------
    const templatePath = path.resolve(
      __dirname,
      "../../templates/FrmWTAppliEntryApplication.html"
    );

    if (!fs.existsSync(templatePath)) {
      throw new Error(
        `WT AppliEntry HTML template not found: ${templatePath}`
      );
    }

    const htmlTemplate = fs.readFileSync(templatePath, "utf8");

    const template = Handlebars.compile(htmlTemplate);
    const html = template(reportData);

    // -----------------------------------------------------
    // PDF DIRECTORY
    // -----------------------------------------------------
    const pdfDirectory = path.resolve(__dirname, "../../../public/pdf");

    if (!fs.existsSync(pdfDirectory)) {
      fs.mkdirSync(pdfDirectory, { recursive: true });
    }

    const safeAppNo = String(applicationNo).replace(/[^a-zA-Z0-9_-]/g, "_");

    const fileName =
      `WTAppliEntry_Application_` +
      `${safeAppNo}_${Date.now()}.pdf`;

    const filePath = path.join(pdfDirectory, fileName);

    // -----------------------------------------------------
    // PUPPETEER CHROME CONFIGURATION
    // -----------------------------------------------------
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

    const browser = await puppeteer.launch(launchOptions);

    try {
      const page = await browser.newPage();

      await page.setContent(html, {
        waitUntil: "networkidle0",
        timeout: 0,
      });

      const pdfBuffer = await page.pdf({
        format: "A4",
        printBackground: true,
        preferCSSPageSize: true,
        margin: {
          top: "10mm",
          bottom: "10mm",
          left: "10mm",
          right: "10mm",
        },
      });

      // ---------------------------------------------------
      // SAVE PDF
      // ---------------------------------------------------
      fs.writeFileSync(filePath, pdfBuffer);
    } finally {
      await browser.close();
    }

    return {
      fileName,
      filePath,
      serviceId,
      appNo: applicationNo,
    };
  } catch (error) {
    console.error("FrmWTAppliEntryPreview PDF Error:", error);

    throw error;
  }
};

module.exports = FrmWTAppliEntryPreviewPDFHelper;