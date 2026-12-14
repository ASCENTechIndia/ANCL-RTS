const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer");
const Handlebars = require("handlebars");

Handlebars.registerHelper("eq", (a, b) => String(a) === String(b));

const formatDate = (value) => {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit", month: "2-digit", year: "numeric",
    timeZone: "Asia/Kolkata",
  });
};

const safeStr = (v) =>
  v === null || v === undefined || v === "" ? "-" : String(v);

const joinName = (a, b, c) => [a, b, c].filter(Boolean).join(" ") || "-";

const toDataUrl = (filePath) => {
  try {
    if (!filePath) return "";
    if (filePath.startsWith("data:image")) return filePath;
    if (filePath.startsWith("http://") || filePath.startsWith("https://")) return filePath;

    let finalPath = filePath;
    if (!path.isAbsolute(finalPath)) {
      finalPath = path.resolve(
        __dirname, "../../../public",
        finalPath.replace(/^[/\\]+/, "")
      );
    }
    if (!fs.existsSync(finalPath)) return "";

    const ext = path.extname(finalPath).toLowerCase();
    let mime = "image/png";
    if (ext === ".jpg" || ext === ".jpeg") mime = "image/jpeg";
    if (ext === ".webp") mime = "image/webp";

    return `data:${mime};base64,${fs.readFileSync(finalPath).toString("base64")}`;
  } catch {
    return "";
  }
};

const FrmNewTaxRecoveryRegApplicationPDFHelper = async ({
  data,
  serviceId,
  appNo,
  ulbId,
  corporationName,
  ulbLogo,
}) => {
  if (!data || !data.application) {
    throw new Error("No application data available for PDF generation.");
  }

  const A = data.application || {};
  const P = data.property || {};
  const T = data.transfer  || {};
  const AP = data.appeal || {}; 
  const sid = Number(serviceId);

  const isPropCert = sid === 2 || sid === 3;
  const isPropTransfer = sid === 5;
  const isPropertyAppeal = sid === 97;

  const logoPath =
    ulbLogo || path.resolve(__dirname, "../../../public/tmclogo.jpeg");

    const documentTitle =
    (A.VAR_SERVICE_DISPLAYNAME && String(A.VAR_SERVICE_DISPLAYNAME).trim()) ||
    (A.VAR_SERVICE_ENG_NAME && String(A.VAR_SERVICE_ENG_NAME).trim()) ||
    "APPLICATION PREVIEW";

  const reportData = {
    corporationName: corporationName || "नगर परिषद",
    ulbLogo: toDataUrl(logoPath),

    isPropCert,
    isPropTransfer,
    isPropertyAppeal,
    isOther: !isPropCert && !isPropTransfer && !isPropertyAppeal,

    serviceId: sid,
    serviceName: safeStr(A.VAR_SERVICE_ENG_NAME),
    documentTitle,
    appNo: safeStr(A.APPLICATION_NO || appNo),
    ulbId: Number(ulbId) || A.NUM_APPL_ULBID,
    applicationDate: formatDate(A.DAT_APPLICATION_INSDATE),
    applicationStatus: safeStr(A.VAR_APPLICATION_STATUS),
    receiptNo: safeStr(A.VAR_APPLIACTION_RECIEPTNO),

    zoneName: safeStr(A.ZONE_NAME),

    firstName: safeStr(A.VAR_APPL_FIRSTNAME),
    middleName: safeStr(A.VAR_APPL_MIDDLENAME),
    lastName: safeStr(A.VAR_APPL_LASTNAME),
    firstNameM: safeStr(A.VAR_APPL_MFIRSTNAME),
    middleNameM: safeStr(A.VAR_APPL_MMIDDLENAME),
    lastNameM: safeStr(A.VAR_APPL_MLASTNAME),
    mobileNo: safeStr(A.VAR_APPL_MOBNO),
    aadhaarNo: safeStr(A.VAR_APPL_AADHARNO),
    email: safeStr(A.VAR_APPL_EMAIL),
    address: safeStr(A.VAR_APPL_ADDRESS),
    addressM: safeStr(A.VAR_APPL_MADDRESS),
    purpose: safeStr(A.VAR_APPL_PURPOSE),
    purposeM: safeStr(A.VAR_APPL_MPURPOSE),

    propertyNo: safeStr(A.VAR_APPLICATION_PROPERTYNO),
    usageId: safeStr(A.NUM_APPLICATION_PROPERTYUSAGE),
    sellerName: safeStr(A.VAR_APPLICATION_SELLERNAME),
    transferToWhom: safeStr(A.VAR_APPLICATION_TRANSFERTOWHOM),
    agreementDate: formatDate(A.DAT_APPLICATION_AGREEMENTDATE),

    billNo: safeStr(A.VAR_APPLICATION_REMARK),

    propNo:           safeStr(A.VAR_APPLICATION_PROPERTYNO || P.PROPNO),
    existingOwner:    safeStr(P.EXISTING_OWNER),
    existingOccupier: safeStr(P.EXISTING_OCCUPIER),
    propAddress:      safeStr(P.ADDRESS),
    usageType:        safeStr(P.USAGETYPE),
    rateableValue:    safeStr(P.RATABLE_VALUE),
    totalTax:         safeStr(P.TOTAL_TAX),
    wardName:         safeStr(P.WARDNAME),
    constructionType: safeStr(P.CONSTTYPE_NAME),
    propArea:         safeStr(P.PROP_AREA),

    newOwnerFname:    safeStr(T.NEW_OWN_FNAME),
    newOwnerMname:    safeStr(T.NEW_OWN_MNAME),
    newOwnerLname:    safeStr(T.NEW_OWN_LNAME),
    newOccupierFname: safeStr(T.NEW_OCP_FNAME),
    newOccupierMname: safeStr(T.NEW_OCP_MNAME),
    newOccupierLname: safeStr(T.NEW_OCP_LNAME),
    oldOwnerFname:    safeStr(T.OLD_OWN_FNAME),
    oldOwnerMname:    safeStr(T.OLD_OWN_MNAME),
    oldOwnerLname:    safeStr(T.OLD_OWN_LNAME),
    oldOccupierFname: safeStr(T.OLD_OCP_FNAME),
    oldOccupierMname: safeStr(T.OLD_OCP_MNAME),
    oldOccupierLname: safeStr(T.OLD_OCP_LNAME),
    purchaseValue:    safeStr(T.PURCHASE_VALUE),
    subServiceId:     safeStr(T.SUBSERVICE_ID),

    appealTelephNo:      safeStr(AP.TELEPH_NO),
    appealObjectionOn:   safeStr(AP.OBJETOWHAT_NAME),
    appealObjectionDesc: safeStr(AP.OBJ_DESC),
    appealBillTaxNo:     safeStr(AP.BILL_TAX_NO),
    appealPropAddress:   safeStr(AP.PROP_ADDRESS),
    appealOwnerEnglish:
      [AP.OWN_ENG_FNAME, AP.OWN_ENG_MNAME, AP.OWN_ENG_LNAME]
        .filter(Boolean).join(" ") || "-",
    appealOwnerMarathi:
      [AP.OWN_MAR_FNAME, AP.OWN_MAR_MNAME, AP.OWN_MAR_LNAME]
        .filter(Boolean).join(" ") || "-",
  };

  const templatePath = path.resolve(
    __dirname,
    "../../templates/FrmNewTaxRecoveryRegApplicationPreview.html"
  );
  if (!fs.existsSync(templatePath)) {
    throw new Error(`Unified PDF template not found: ${templatePath}`);
  }

  const html = Handlebars.compile(fs.readFileSync(templatePath, "utf8"))(reportData);

  const pdfDirectory = path.resolve(__dirname, "../../../public/pdf");
  if (!fs.existsSync(pdfDirectory)) fs.mkdirSync(pdfDirectory, { recursive: true });

  const safeAppNo = String(reportData.appNo).replace(/[^a-zA-Z0-9_-]/g, "_");
  const safeTitle = String(documentTitle || "Application");
  const slug =
    safeTitle.replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_|_$/g, "") ||
    "Application";
  const fileName = `${slug}_${safeAppNo}_${Date.now()}.pdf`;
  const filePath = path.join(pdfDirectory, fileName);

  const chromePath = path.resolve(
    __dirname,
    "../../../node_modules/puppeteer/.cache/puppeteer/chrome/win64-135.0.7049.84/chrome-win64/chrome.exe"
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
      preferCSSPageSize: true,
      margin: { top: "10mm", bottom: "10mm", left: "10mm", right: "10mm" },
    });
    fs.writeFileSync(filePath, pdfBuffer);
  } finally {
    await browser.close();
  }

  return { fileName, filePath, serviceId: sid, appNo: reportData.appNo };
};

module.exports = FrmNewTaxRecoveryRegApplicationPDFHelper;