
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer");
const Handlebars = require("handlebars");

// =========================================================
// SERVICE NAME
// =========================================================
const SERVICE_NAMES = {
  14: "जन्म प्रमाणपत्र देणे - To issue birth certificate",
  15: "मृत्यु प्रमाणपत्र देणे - To issue death certificate",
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
    console.error("Birth/Death logo conversion error:", error);
    return "";
  }
};

// =========================================================
// PDF HELPER
// =========================================================
const FrmBirthDeathPreviewPDFHelper = async ({
  rows,
  serviceId,
  appNo,
  ulbId,
  corporationName,
  ulbLogo,
}) => {
  try {
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new Error("No Birth/Death application data available.");
    }

    const row = rows[0];
    const serviceKey = Number(serviceId);

    if (![14, 15].includes(serviceKey)) {
      throw new Error(
        `Birth/Death PDF configuration not found for Service ID ${serviceId}`
      );
    }

    if (Number(row.NUM_APPL_SERVICEID) !== serviceKey) {
      throw new Error("Application Service ID does not match.");
    }

    // -----------------------------------------------------
    // SERVICE-WISE CONFIGURATION
    // -----------------------------------------------------
    const isBirth = serviceKey === 14;
    const isDeath = serviceKey === 15;

    const applicationNo =
      row.APPLICATION_NO ||
      row.VAR_APPL_APPNO ||
      row.VAR_APPL_APPNOTEMP ||
      appNo;

    if (!applicationNo) {
      throw new Error("Application Number not found.");
    }

    // -----------------------------------------------------
    // APPLICANT DETAILS
    // -----------------------------------------------------
    const fullName = [
      row.VAR_APPL_FIRSTNAME,
      row.VAR_APPL_MIDDLENAME,
      row.VAR_APPL_LASTNAME,
    ]
      .filter(Boolean)
      .join(" ");

    const fullNameMarathi = [
      row.VAR_APPL_MFIRSTNAME,
      row.VAR_APPL_MMIDDLENAME,
      row.VAR_APPL_MLASTNAME,
    ]
      .filter(Boolean)
      .join(" ");

    // -----------------------------------------------------
    // BIRTH / DEATH DETAILS
    // -----------------------------------------------------
    const certificateFields = [
      {
        label: "Registration Number",
        value:
          row.VAR_BDOTHER_REGNO ||
          row.VAR_APPLICANT_REGNO ||
          "-",
      },
      {
        label: isBirth ? "Child Name" : "Deceased Person Name",
        value: row.VAR_BDOTHER_NAME || "-",
      },
      {
        label: isBirth ? "Birth Date" : "Death Date",
        value: formatDate(row.DATE_BDOTHER_DATE),
      },
      {
        label: "Gender",
        value: row.VAR_BDOTHER_GENDER || "-",
      },
      {
        label: "Father Name",
        value: row.VAR_BDOTHER_FNAME || "-",
      },
      {
        label: "Mother Name",
        value: row.VAR_BDOTHER_MNAME || "-",
      },
    ];

    // -----------------------------------------------------
    // APPLICANT FIELDS
    // -----------------------------------------------------
    const applicantFields = [
      { label: "Applicant Name", value: fullName || "-" },
      {
        label: "अर्जदाराचे नाव",
        value: fullNameMarathi || "-",
      },
      {
        label: "Mobile Number",
        value: row.VAR_APPL_MOBNO || "-",
      },
      {
        label: "Email",
        value: row.VAR_APPL_EMAIL || "-",
      },
      {
        label: "Aadhaar Number",
        value: row.VAR_APPL_AADHARNO || "-",
      },
      {
        label: "Address",
        value: row.VAR_APPL_ADDRESS || "-",
      },
      {
        label: "पत्ता",
        value: row.VAR_APPL_MADDRESS || "-",
      },
      {
        label: "Purpose",
        value: row.VAR_APPL_PURPOSE || "-",
      },
      {
        label: "उद्देश",
        value: row.VAR_APPL_MPURPOSE || "-",
      },
    ];

    // -----------------------------------------------------
    // LOGO
    // -----------------------------------------------------
    const logoPath =
      ulbLogo ||
      path.resolve(__dirname, "../../../public/tmclogo.jpeg");

    const logo = toDataUrl(logoPath);

    // -----------------------------------------------------
    // HTML DATA
    // -----------------------------------------------------
    const reportData = {
      corporationName: corporationName || "नगर परिषद",
      ulbLogo: logo,

      isBirth,
      isDeath,

      documentTitle: isBirth
        ? "BIRTH CERTIFICATE APPLICATION"
        : "DEATH CERTIFICATE APPLICATION",

      serviceName: SERVICE_NAMES[serviceKey],

      serviceId: serviceKey,
      appNo: applicationNo,
      ulbId: ulbId || row.NUM_APPL_ULBID || "",

      applicationDate: formatDate(
        row.DAT_APPLICATION_INSDATE
      ),

      applicantName: fullName || "-",
      applicantNameMarathi: fullNameMarathi || "-",

      mobileNo: row.VAR_APPL_MOBNO || "-",
      email: row.VAR_APPL_EMAIL || "-",
      aadhaarNo: row.VAR_APPL_AADHARNO || "-",

      address: row.VAR_APPL_ADDRESS || "-",
      addressMarathi: row.VAR_APPL_MADDRESS || "-",

      purpose: row.VAR_APPL_PURPOSE || "-",
      purposeMarathi: row.VAR_APPL_MPURPOSE || "-",

      registrationNo:
        row.VAR_BDOTHER_REGNO ||
        row.VAR_APPLICANT_REGNO ||
        "-",

      certificatePersonName: row.VAR_BDOTHER_NAME || "-",
      gender: row.VAR_BDOTHER_GENDER || "-",

      certificateDate: formatDate(
        row.DATE_BDOTHER_DATE
      ),

      fatherName: row.VAR_BDOTHER_FNAME || "-",
      motherName: row.VAR_BDOTHER_MNAME || "-",

      applicantFields,
      certificateFields,

      zoneId: row.NUM_APPLICATION_ZONEID || "-",
      receiptNo: row.VAR_APPLIACTION_RECIEPTNO || "-",
      applicationStatus: row.VAR_APPLICATION_STATUS || "-",
    };

    // -----------------------------------------------------
    // READ HTML TEMPLATE
    // -----------------------------------------------------
    const templatePath = path.resolve(
      __dirname,
      "../../templates/FrmBirthDeathApplication.html"
    );

    if (!fs.existsSync(templatePath)) {
      throw new Error(
        `Birth/Death HTML template not found: ${templatePath}`
      );
    }

    const htmlTemplate = fs.readFileSync(
      templatePath,
      "utf8"
    );

    const template = Handlebars.compile(htmlTemplate);
    const html = template(reportData);

    // -----------------------------------------------------
    // PDF DIRECTORY
    // -----------------------------------------------------
    const pdfDirectory = path.resolve(
      __dirname,
      "../../../public/pdf"
    );

    if (!fs.existsSync(pdfDirectory)) {
      fs.mkdirSync(pdfDirectory, { recursive: true });
    }

    const safeAppNo = String(applicationNo).replace(
      /[^a-zA-Z0-9_-]/g,
      "_"
    );

    const fileName =
      `${isBirth ? "Birth" : "Death"}_Application_` +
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
    console.error(
      "FrmBirthDeathPreview PDF Error:",
      error
    );

    throw error;
  }
};

module.exports = FrmBirthDeathPreviewPDFHelper;
