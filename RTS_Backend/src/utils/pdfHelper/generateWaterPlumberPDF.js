const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer");
const Handlebars = require("handlebars");

Handlebars.registerHelper("eq", (a, b) => String(a) === String(b));

const formatDate = (v) => {
  if (!v) return "-";
  const d = new Date(v);
  return isNaN(d.getTime())
    ? String(v)
    : d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
};

const safeStr = (v) =>
  v === null || v === undefined || v === "" ? "-" : String(v);
const toDataUrl = (filePath) => {
  if (!filePath) return "";
  if (filePath.startsWith("data:image") || filePath.startsWith("http"))
    return filePath;
  const finalPath = path.isAbsolute(filePath)
    ? filePath
    : path.resolve(__dirname, "../../../public", filePath);
  if (!fs.existsSync(finalPath)) return "";
  const ext = path.extname(finalPath).toLowerCase();
  let mime = "image/png";
  if (ext === ".jpg" || ext === ".jpeg") mime = "image/jpeg";
  return `data:${mime};base64,${fs.readFileSync(finalPath).toString("base64")}`;
};

const generateWaterPlumberPDFHelper = async ({
  data,
  serviceId,
  appNo,
  ulbId,
  corporationName,
  ulbLogo,
}) => {
  const A = data;
  const sid = Number(serviceId);

  const isWater = sid === 18;
  const isNewPlumber = sid === 24;
  const isRenewPlumber = sid === 25;

  const documentTitle = isWater
    ? "WATER CONNECTION APPLICATION"
    : isNewPlumber
      ? "NEW PLUMBER LICENSE APPLICATION"
      : "PLUMBER LICENSE RENEWAL APPLICATION";

  const reportData = {
    corporationName: corporationName || "नगर परिषद",
    ulbLogo: toDataUrl(ulbLogo),
    documentTitle,
    appNo: safeStr(A.APPLICATION_NO || appNo),
    applicationDate: formatDate(A.DAT_APPLICATION_INSDATE),
    serviceName: safeStr(A.VAR_SERVICE_ENG_NAME),
    applicationStatus: safeStr(A.VAR_APPLICATION_STATUS),
    zoneName: safeStr(A.ZONE_NAME),

    isWater,
    isNewPlumber,
    isRenewPlumber,

    applicantName:
      [A.VAR_APPL_FIRSTNAME, A.VAR_APPL_MIDDLENAME, A.VAR_APPL_LASTNAME]
        .filter(Boolean)
        .join(" ") || "-",
    applicantNameMr:
      [A.VAR_APPL_MFIRSTNAME, A.VAR_APPL_MMIDDLENAME, A.VAR_APPL_MLASTNAME]
        .filter(Boolean)
        .join(" ") || "-",
    mobileNo: safeStr(A.VAR_APPL_MOBNO),
    email: safeStr(A.VAR_APPL_EMAIL),
    aadhaarNo: safeStr(A.VAR_APPL_AADHARNO),

    connNo: safeStr(A.CONN_NO),
    propNo: safeStr(A.PROP_NO),
    resiNo: safeStr(A.RESI_NO),

    currOwner:
      [A.CURR_O_FNAME, A.CURR_O_MNAME, A.CURR_O_LNAME]
        .filter(Boolean)
        .join(" ") || "-",
    currOwnerMr:
      [A.CURR_O_FNAME_MR, A.CURR_O_MNAME_MR, A.CURR_O_LNAME_MR]
        .filter(Boolean)
        .join(" ") || "-",
    currCoOwner:
      [A.CURR_CO_FNAME, A.CURR_CO_MNAME, A.CURR_CO_LNAME]
        .filter(Boolean)
        .join(" ") || "-",
    currCoOwnerMr:
      [A.CURR_CO_FNAME_MR, A.CURR_CO_MNAME_MR, A.CURR_CO_LNAME_MR]
        .filter(Boolean)
        .join(" ") || "-",

    newOwner:
      [A.NEW_O_FNAME, A.NEW_O_MNAME, A.NEW_O_LNAME].filter(Boolean).join(" ") ||
      "-",
    newOwnerMr:
      [A.NEW_O_FNAME_MR, A.NEW_O_MNAME_MR, A.NEW_O_LNAME_MR]
        .filter(Boolean)
        .join(" ") || "-",
    newCoOwner:
      [A.NEW_CO_FNAME, A.NEW_CO_MNAME, A.NEW_CO_LNAME]
        .filter(Boolean)
        .join(" ") || "-",
    newCoOwnerMr:
      [A.NEW_CO_FNAME_MR, A.NEW_CO_MNAME_MR, A.NEW_CO_LNAME_MR]
        .filter(Boolean)
        .join(" ") || "-",

    address: safeStr(A.ADDRESS),
    addressMr: safeStr(A.ADDRESS_MR),

    panNo: safeStr(A.PAN_NO),
    education: safeStr(A.EDUCATION_NAME),
    techQuali: safeStr(A.TECH_QUALI),
    businessName: safeStr(A.BUSINESS_NAME),

    licenseNo:    safeStr(A.LICENSE_NO),
    renewDate:    formatDate(A.RENEW_DATE),
    fromDate:     formatDate(A.FROM_DATE),
    toDate:       formatDate(A.TO_DATE),
    education:    safeStr(A.EDUCATION_NAME),
    oldLicenseDate: formatDate(A.OLD_LICENSE_DATE),
    dob:          formatDate(A.DOB),
    secondMobile: safeStr(A.SECOND_MOBILE),
    applicantNameRenew:
      [A.APPLI_FNAME, A.APPLI_MNAME, A.APPLI_LNAME]
        .filter(Boolean).join(" ") || "-",
    mobileNoRenew:  safeStr(A.APPLI_MOBILE || A.VAR_APPL_MOBNO),
    emailRenew:     safeStr(A.APPLI_EMAIL  || A.VAR_APPL_EMAIL),
    addressRenew:   safeStr(A.ADDRESS      || A.VAR_APPL_ADDRESS),
  };

  const templatePath = path.resolve(
    __dirname,
    "../../templates/WaterPlumberApplicationPreview.html",
  );
  if (!fs.existsSync(templatePath)) throw new Error("Template not found");

  const html = Handlebars.compile(fs.readFileSync(templatePath, "utf8"))(
    reportData,
  );

  const pdfDir = path.resolve(__dirname, "../../../public/pdf");
  if (!fs.existsSync(pdfDir)) fs.mkdirSync(pdfDir, { recursive: true });

  const slug = documentTitle.replace(/[^a-zA-Z0-9]+/g, "_");
  const fileName = `${slug}_${safeStr(appNo)}_${Date.now()}.pdf`;
  const filePath = path.join(pdfDir, fileName);

  const chromePath = path.resolve(
    __dirname,
    "../../../node_modules/puppeteer/.cache/puppeteer/chrome/win64-135.0.7049.84/chrome-win64/chrome.exe",
  );
  const launchOptions = {
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  };
  if (fs.existsSync(chromePath)) launchOptions.executablePath = chromePath;

  const browser = await puppeteer.launch(launchOptions);
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0", timeout: 0 });
    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: "10mm", bottom: "10mm", left: "10mm", right: "10mm" },
    });
    fs.writeFileSync(filePath, pdfBuffer);
  } finally {
    await browser.close();
  }

  return { fileName, filePath, serviceId: sid, appNo };
};

module.exports = generateWaterPlumberPDFHelper;
