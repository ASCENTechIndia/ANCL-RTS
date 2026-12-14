const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer");
const Handlebars = require("handlebars");

// =========================================================
// SERVICE NAMES
// =========================================================
const SERVICE_NAMES = {
  474: "भुमिगत दुरसंचार वाहिनी (ऑप्टिकेबल फायबर केबल) टाकण्याकरीता परवानगी देणे - Permission for establishment of Underground Cable Infrastructure (Optical Fiber Cable)",
  475: "रस्ता खोदाई परवाना देणे - Road cutting permission",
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
    console.error("Road Cutting logo conversion error:", error);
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
const FrmRoadCuttingPreviewPDFHelper = async ({
  rows,
  serviceId,
  appNo,
  ulbId,
  corporationName,
  ulbLogo,
}) => {
  try {
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new Error("No Road Cutting application data available.");
    }

    const row = rows[0];
    const serviceKey = Number(serviceId);

    if (![474, 475].includes(serviceKey)) {
      throw new Error(
        `Road Cutting PDF configuration not found for Service ID ${serviceId}`
      );
    }

    // -----------------------------------------------------
    // SERVICE-WISE CONFIGURATION
    // -----------------------------------------------------
    const isOFC = serviceKey === 474;
    const isRoadCut = serviceKey === 475;

    // -----------------------------------------------------
    // APPLICATION NO
    // -----------------------------------------------------
    const applicationNo =
      row.APPLICATION_NO ||
      row.VAR_APPL_APPNO ||
      row.VAR_APPL_APPNOTEMP ||
      appNo;

    if (!applicationNo) {
      throw new Error("Application Number not found.");
    }

    // -----------------------------------------------------
    // APPLICANT DETAILS (AORTS_APPLICANT_INFODET)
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
    // APPLICATION / ZONE / PRABHAG
    // -----------------------------------------------------
    const zoneId = safe(
      row.NUM_APPLICATION_ZONEID ||
        row.NUM_APPLICATION_ZONEID_AD ||
        row.NUM_APPL_ZONEID
    );

    // const prabhagId = safe(row.NUM_ROADC_PRABHAG);

    const prabhagId = safe(row.PRABHAG_NAME || row.VAR_WARD_NAME);

    const wardNo = safe(row.NUM_APPLICATION_WARDNO);

    // -----------------------------------------------------
    // ROAD CUTTING GEOMETRY (AORTS_ROADCUTTING_MAS)
    // -----------------------------------------------------
    const roadTypeId = safe(row.NUM_ROADC_ROADTYPE);

    const roadLength = formatNumber(row.NUM_ROADC_ROADLENGTH);
    const roadWidth = formatNumber(row.NUM_ROADC_ROADWIDTH);
    const roadArea = formatNumber(row.NUM_ROADC_ROADLENWID);
    const excavationSize = formatNumber(row.NUM_ROADC_EXCA_SIZE);
    const excavationStart = formatNumber(row.NUM_ROADC_EXCA_START);
    const excavationEnd = formatNumber(row.NUM_ROADC_EXCA_END);

    const vcStartPoint = safe(row.ROAD_VCEXACSTART);
    const vcEndPoint = safe(row.ROAD_VCEXACEND);

    const latitude = safe(row.NUM_ROADC_LATITUDE);
    const longitude = safe(row.NUM_ROADC_LONGITUDE);

    const roadCutTypeId = safe(row.NUM_ROADC_ROADCUTTYPE);
    const roadCutReason = safe(row.VAR_ROADC_REASONROADCUT);

    // -----------------------------------------------------
    // PROPERTY / RESIDENTIAL
    // -----------------------------------------------------
    const propertyNo = safe(
      row.VAR_ROADC_PROPNO || row.VAR_APPLICATION_PROPERTYNO
    );

    const residentialNo = safe(row.VAR_ROADC_RESNO);

    // -----------------------------------------------------
    // STATUS / RECEIPT
    // -----------------------------------------------------
    const applicationStatus = safe(row.VAR_APPLICATION_STATUS);
    const receiptNo = safe(row.VAR_APPLIACTION_RECIEPTNO);
    const applicationDate = formatDate(row.DAT_APPLICATION_INSDATE);

    // -----------------------------------------------------
    // BUILD FIELD ARRAYS (for template iteration)
    // -----------------------------------------------------
    const applicantFields = [
      { label: "Applicant Name", value: fullName || "-" },
      { label: "अर्जदाराचे नाव", value: fullNameMarathi || "-" },
      { label: "Mobile Number", value: safe(row.VAR_APPL_MOBNO) },
      { label: "Email", value: safe(row.VAR_APPL_EMAIL) },
      { label: "Aadhaar Number", value: safe(row.VAR_APPL_AADHARNO) },
      { label: "Property Number", value: propertyNo },
      { label: "Residential Number", value: residentialNo },
    ];

    const applicationFields = [
      { label: "Zone Id", value: zoneId },
      { label: "प्रभाग / Prabhag", value: prabhagId },
      { label: "Ward No", value: wardNo },
      { label: "Application Number / अर्ज क्रमांक", value: applicationNo },
      { label: "Application Date / अर्ज दिनांक", value: applicationDate },
    ];

    const roadCutFields = [
      {
        label: "रस्त्याचे प्रकार / Road Type",
        value: roadTypeId,
      },
      {
        label: "रस्त्याची लांबी (मीटर) / Road Length (m)",
        value: roadLength,
      },
      {
        label: "रस्त्याची रुंदी (मीटर) / Road Width (m)",
        value: roadWidth,
      },
      {
        label: "रस्त्याची लांबीरुंदी (चो.मीटर) / Road Length × Width (sq.m)",
        value: roadArea,
      },
      {
        label: "खोदण्याचे आकार (मीटर) / Excavation Size (m)",
        value: excavationSize,
      },
      {
        label: "खोदाईचा प्रारंभिक बिंदू / Excavation Start Point",
        value: excavationStart,
      },
      {
        label: "खोदाईचा अंतिम बिंदू / Excavation End Point",
        value: excavationEnd,
      },
    ];

    // Only include VC start/end if present (SMKC-type ULBs)
    // if (vcStartPoint !== "-" || vcEndPoint !== "-") {
    //   roadCutFields.push(
    //     {
    //       label: "VC खोदाईचा प्रारंभिक बिंदू / VC Start Point",
    //       value: vcStartPoint,
    //     },
    //     {
    //       label: "VC खोदाईचा अंतिम बिंदू / VC End Point",
    //       value: vcEndPoint,
    //     }
    //   );
    // }

    roadCutFields.push(
      {
        label: "अक्षांश / Latitude",
        value: latitude,
      },
      {
        label: "रेखांश / Longitude",
        value: longitude,
      }
    );

    // Road cut type & reason (only for specific ULBs)
    if (roadCutTypeId !== "-") {
      roadCutFields.push({
        label: "रस्ता खोदाई प्रकार / Road Cutting Type",
        value: roadCutTypeId,
      });
    }

    if (roadCutReason !== "-") {
      roadCutFields.push({
        label: "रस्ता खोदाई चे कारण / Reason of Road Cutting",
        value: roadCutReason,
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

      isOFC,
      isRoadCut,

      documentTitle: isOFC
        ? "PERMISSION FOR UNDERGROUND CABLE INFRASTRUCTURE (OFC)"
        : "ROAD CUTTING PERMISSION",

      serviceName: SERVICE_NAMES[serviceKey],

      serviceId: serviceKey,
      appNo: applicationNo,
      ulbId: ulbId || row.NUM_APPL_ULBID || "",

      applicationDate,

      applicantName: fullName || "-",
      applicantNameMarathi: fullNameMarathi || "-",

      mobileNo: safe(row.VAR_APPL_MOBNO),
      email: safe(row.VAR_APPL_EMAIL),
      aadhaarNo: safe(row.VAR_APPL_AADHARNO),

      propertyNo,
      residentialNo,

      zoneId,
      prabhagId,
      wardNo,

      roadTypeId,
      roadTypeName: "",
      roadLength,
      roadWidth,
      roadArea,
      excavationSize,
      excavationStart,
      excavationEnd,
      vcStartPoint,
      vcEndPoint,
      latitude,
      longitude,
      roadCutTypeId,
      roadCutTypeName: "",
      roadCutReason,

      applicantFields,
      applicationFields,
      roadCutFields,

      applicationStatus,
      receiptNo,
    };

    // -----------------------------------------------------
    // READ HTML TEMPLATE
    // -----------------------------------------------------
    const templatePath = path.resolve(
      __dirname,
      "../../templates/FrmRoadCuttingApplication.html"
    );

    if (!fs.existsSync(templatePath)) {
      throw new Error(
        `Road Cutting HTML template not found: ${templatePath}`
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
      `${isOFC ? "OFC" : "RoadCutting"}_Application_` +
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
    console.error("FrmRoadCuttingPreview PDF Error:", error);

    throw error;
  }
};

module.exports = FrmRoadCuttingPreviewPDFHelper;