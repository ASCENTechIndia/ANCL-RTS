const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer");
const Handlebars = require("handlebars");

const toDataUrl = (filePath) => {
  if (!filePath) return "";
  if (filePath.startsWith("data:image")) return filePath;
  if (filePath.startsWith("http://") || filePath.startsWith("https://")) return filePath;

  let finalPath = filePath;
  if (!path.isAbsolute(finalPath)) {
    finalPath = path.resolve(__dirname, "../../../public", finalPath.replace(/^[/\\]+/, ""));
  }
  if (!fs.existsSync(finalPath)) return "";

  const ext = path.extname(finalPath).toLowerCase();
  let mime = "image/png";
  if (ext === ".jpg" || ext === ".jpeg") mime = "image/jpeg";
  if (ext === ".webp") mime = "image/webp";

  const buffer = fs.readFileSync(finalPath);
  return `data:${mime};base64,${buffer.toString("base64")}`;
};

const formatDate = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (isNaN(d.getTime())) return String(value);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
};

const formatNumber = (value) => {
  if (value === null || value === undefined || value === "") return "0";
  const num = Number(value);
  return isNaN(num) ? String(value) : num.toLocaleString("en-IN");
};

const money = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const injectWatermark = (html, watermarkText = "NOT VERIFIED") => {
  if (!watermarkText) return html;

  const style = `
    <style>
      .preview-watermark {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%) rotate(-42deg);
        font-family: Helvetica, Arial, sans-serif;
        font-size: 76px;
        font-weight: bold;
        color: rgba(220, 38, 38, 0.22);
        letter-spacing: 5px;
        white-space: nowrap;
        pointer-events: none;
        z-index: 9999;
        user-select: none;
      }
    </style>
  `;
  const tag = `<div class="preview-watermark">${watermarkText}</div>`;

  return html
    .replace("</head>", `${style}</head>`)
    .replace("<body>", `<body>${tag}`);
};

const PreviewAssessmentCertificateHelper = async ({
  rows,
  corporationName = "",
  ulbLogo = "",
  serviceId,
  watermark = "NOT VERIFIED",
}) => {
  let browser;
  try {
    if (!rows || rows.length === 0) {
      throw new Error("No Record Found For Print");
    }

    const row = rows[0];
    const aplesevaLogoPath = path.resolve(__dirname, "../../../public/Apleseva.png");
    const leftLogo = toDataUrl(ulbLogo);
    const rightLogo = toDataUrl(aplesevaLogoPath);

    const currentYear = new Date().getFullYear();
    const financialYear =
      row.TRANSCERTINUM && String(row.TRANSCERTINUM).includes("/")
        ? String(row.TRANSCERTINUM).split("/")[1]
        : `${currentYear}-${currentYear + 1}`;

    const totalTax =
      Number(row.NUM_ASSESS_CPTAX || 0) +
      Number(row.NUM_ASSESS_EDUTAX || 0) +
      Number(row.NUM_ASSESS_EMPTAX || 0) +
      Number(row.NUM_ASSESS_TREETAX || 0) +
      Number(row.NUM_ASSESS_NOTFEE || 0) +
      Number(row.NUM_ASSESS_WARFEE || 0) +
      Number(row.NUM_ASSESS_INTFEE || 0) +
      Number(row.NUM_ASSESS_ELECTRIC || 0) +
      Number(row.NUM_ASSESS_CLEANING || 0) +
      Number(row.NUM_ASSESS_FINE || 0) +
      Number(row.NUM_ASSESS_ILLEGALFINE || 0);

    const reportData = {
      corporationName: corporationName || "कर्जत नगर परिषद",
      leftLogo,
      rightLogo,
      PRINTEDDATE: formatDate(new Date()),
      FINANCIALYEAR: financialYear,
      ZONE: row.ZONEID ?? "",
      WARD: row.WARDNAME ?? "",
      PROPERTYNO: row.PROP_NO ?? "",
      PARTNO: row.PROP ?? "",
      OLDPROPERTYNO: row.OLDPROPNO ?? "",
      CITYSURVEYNO: row.SURVENO ?? "",
      PROPERTYDESCRIPTION: row.PROPERTY_TYPE ?? "",
      TOTALPLOTAREA: formatNumber(row.AREA),
      PRIMARYHOLDERNAME: row.FULLNAME ?? "",
      OCCUPANTNAME: [row.OCP_FNM, row.OCP_MNM, row.OCP_LNM].filter(Boolean).join(" "),
      BUILDINGNAME: row.BUILD_NM ?? "",
      ADDRESS: row.BUILD_NM ?? "",
      FLOOR: row.UNIT,
      CONSTRUCTIONTYPE: row.CONST_TYPE ?? "",
      CONSTRUCTIONYEAR: row.CONST_YEAR ?? "",
      TAXABLEAREA: formatNumber(row.AREA),
      BUILDINGANNUALVALUE: formatNumber(row.RATE),
      EXPECTEDANNUALRENT: formatNumber(row.ANNUALRENT),
      ANNUALRENTUNLET: row.ANNUALRENT,
      ANNUALRENTLAND: row.ANNUALRENT,
      REPAIRDEDUCTION: row.ANNUALRENT,
      TAXABLEVALUE: formatNumber(row.RATE),
      TOTALTAX: formatNumber(totalTax),
      CURRENTDEMAND: formatNumber(row.CURRENTDEMAND),
      ARREARSDEMAND: formatNumber(row.ARREARSDEMAND),
      TOTALDEMAND: formatNumber(Number(row.CURRENTDEMAND || 0) + Number(row.ARREARSDEMAND || 0)),
      CURRENTCOLLECTION: formatNumber(row.CURRENTCOLL),
      ARREARSCOLLECTION: formatNumber(row.ARREARSCOLL),
      TOTALCOLLECTION: formatNumber(Number(row.CURRENTCOLL || 0) + Number(row.ARREARSCOLL || 0)),
      TOTALREBATE: formatNumber(row.DISCOUNT),
      BOOKNO: row.BOOKNO ?? "",
      RECEIPTNO: row.RECNO ?? "",
      RECEIPTDATE: formatDate(row.RECEIPTDT),
      AUTHDATE: formatDate(row.RECEIPTDT),
      propertyPhoto: "",
    };

    const templatePath = path.resolve(__dirname, "../../templates/AssessmentCertificateKarjat.html");
    if (!fs.existsSync(templatePath)) {
      throw new Error(`Template not found: ${templatePath}`);
    }

    const compiledHtml = Handlebars.compile(fs.readFileSync(templatePath, "utf8"))(reportData);
    const html = injectWatermark(compiledHtml, watermark);

    const chromePath = path.resolve(
      __dirname,
      "../../../node_modules/puppeteer/.cache/puppeteer/chrome/win64-135.0.7049.84/chrome-win64/chrome.exe"
    );
    const launchOptions = {
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    };
    if (fs.existsSync(chromePath)) launchOptions.executablePath = chromePath;

    browser = await puppeteer.launch(launchOptions);
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0", timeout: 0 });

    const pdfBuffer = await page.pdf({
      format: "A4",
      landscape: true,
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: "0mm", right: "0mm", bottom: "0mm", left: "0mm" },
    });

    const outputDir = path.resolve(__dirname, "../../../public/pdf");
    fs.mkdirSync(outputDir, { recursive: true });

    const fileName = `AssessmentCertificate_${serviceId}_${Date.now()}_WM.pdf`;
    const filePath = path.join(outputDir, fileName);
    fs.writeFileSync(filePath, pdfBuffer);

    return { fileName, filePath };
  } finally {
    if (browser) await browser.close();
  }
};

const PreviewNoDueCertificateHelper = async ({
  rows,
  corporationName = "",
  ulbLogo = "",
  watermark = "NOT VERIFIED",
}) => {
  let browser;
  try {
    const row = rows?.[0];
    if (!row) throw new Error("No Due Certificate data not found.");

    const templatePath = path.resolve(__dirname, "../../templates/NoDueCertificateService3.html");
    if (!fs.existsSync(templatePath)) {
      throw new Error(`Template not found: ${templatePath}`);
    }

    const logo = toDataUrl(ulbLogo || path.resolve(__dirname, "../../../public/tmclogo.jpg"));

    const arrearsDemand = Number(row.ARREARSDEMAND || 0);
    const currentDemand = Number(row.CURRENTDEMAND || 0);
    const arrearsColl = Number(row.ARREARSCOLL || 0);
    const currentColl = Number(row.CURRENTCOLL || 0);
    const discount = Number(row.DISCOUNT || 0);

    const data = {
      corporationName: corporationName || "कर्जत नगर परिषद",
      logo,
      certificateNo: row.TRANSCERTINUM || "",
      prabhagName: row.PRABHAG_NAME || "",
      zoneName: row.ZONENAME || "",
      wardNo: row.WARDNO ?? "",
      propNo: row.PROPNO || "",
      propertyType: row.PROPERTYTYPE || "",
      address: row.ADDRESS || "",
      ownerName: row.OWNER3NAME || "",
      mobile: row.MOBILE || "",
      receiptNo: row.RECNO || "",
      bookNo: row.BOOKNO || "",
      receiptDate: formatDate(row.RECEIPTDT),
      arrearsDemand: money(arrearsDemand),
      currentDemand: money(currentDemand),
      totalDemand: money(arrearsDemand + currentDemand),
      arrearsColl: money(arrearsColl),
      currentColl: money(currentColl),
      totalColl: money(arrearsColl + currentColl),
      discount: money(discount),
      balance: money(Math.max(0, arrearsDemand + currentDemand - arrearsColl - currentColl - discount)),
      printDate: formatDate(new Date()),
    };

    const compiledHtml = Handlebars.compile(fs.readFileSync(templatePath, "utf8"))(data);
    const html = injectWatermark(compiledHtml, watermark);

    const chromePath = path.resolve(
      __dirname,
      "../../../node_modules/puppeteer/.cache/puppeteer/chrome/win64-135.0.7049.84/chrome-win64/chrome.exe"
    );
    const options = { headless: true, args: ["--no-sandbox", "--disable-setuid-sandbox"] };
    if (fs.existsSync(chromePath)) options.executablePath = chromePath;

    browser = await puppeteer.launch(options);
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0", timeout: 0 });

    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: "0mm", right: "0mm", bottom: "0mm", left: "0mm" },
    });

    const outputDir = path.resolve(__dirname, "../../../public/pdf");
    fs.mkdirSync(outputDir, { recursive: true });

    const fileName = `NoDueCertificate_${Date.now()}_WM.pdf`;
    const filePath = path.join(outputDir, fileName);
    fs.writeFileSync(filePath, pdfBuffer);

    return { fileName, filePath };
  } finally {
    if (browser) await browser.close();
  }
};

module.exports = {
  PreviewAssessmentCertificateHelper,
  PreviewNoDueCertificateHelper,
};