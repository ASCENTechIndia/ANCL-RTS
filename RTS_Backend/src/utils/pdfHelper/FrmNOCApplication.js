const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer");
const Handlebars = require("handlebars");


Handlebars.registerHelper("isEven", function (value) {
    return Number(value) % 2 === 0;
});

Handlebars.registerHelper("isOdd", function (value) {
    return Number(value) % 2 !== 0;
});
const SERVICE_FIELD_CONFIG = {
    840: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13, 14, 15, 16, 18, 19],
    841:[1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    842: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13, 14],
    843: [
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
        11, 12, 13, 14, 20, 21, 22, 23, 24,
        25, 26, 27, 28
    ],
    844: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13, 14, 15, 16, 18, 19],
    845: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13, 14, 15, 16, 18, 19, 29],
    846: [
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
        11, 12, 13, 14, 15, 18, 19
    ],
    847:[1, 2, 3, 4, 5, 6, 7, 8, 9, 10 ],
    848: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13, 14, 31]
};

// =========================================================
// SERVICE NAME
// =========================================================
const SERVICE_NAMES = {
    840: "क्लिनिक / मेडिकल (परवाना)",
    841: "अन्न नागरी पुरवठा (हॉटेल परवाना)",
    842: "टूर आणि ट्रॅव्हल्स",
    843: "विद्युत मीटर / केबल उभारणी व खोदाई",
    844: "मांस दुकान",
    845: "हॉस्पिटल परवाना",
    846: "फास्ट फूड परवाना",
    847: "घरगुती व्यवसाय (परवाना)",
    848: "मंडप / स्टॉल परवाना"
};

// =========================================================
// FIELD DEFINITIONS
// ID matches the UI service-fields configuration
// =========================================================
const FIELD_DEFINITIONS = {
    1: {
        label: "अर्जदाराचे नाव",
        value: row =>
            [
                row.VAR_NOCAPPLI_FNAME,
                row.VAR_NOCAPPLI_MNAME,
                row.VAR_NOCAPPLI_LNAME
            ].filter(Boolean).join(" ")
    },
    2: {
        label: "मोबाइल क्रमांक",
        value: row => row.NUM_NOCAPPLI_MOBILENO
    },
    3: {
        label: "ई-मेल आयडी",
        value: row => row.VAR_NOCAPPLI_EMAIL
    },
    4: {
        label: "आधार क्रमांक",
        value: row => row.VAR_NOCAPPLI_ADHAR
    },
    5: {
        label: "अर्जदाराचा निवासी पत्ता",
        value: row => row.VAR_NOCAPPLI_ADDRESS
    },
    6: {
        label: "पॅन कार्ड",
        value: row => row.VAR_NOCAPPLI_PAN
    },
    7: {
        label: "संस्थेचे नाव",
        value: row => row.VAR_NOCAPPLI_ORGNAME
    },
    8: {
        label: "संस्थेचा पत्ता",
        value: row => row.VAR_NOCAPPLI_ORGADDRESS
    },
    9: {
        label: "व्यवसायचा प्रकार",
        value: row => row.NUM_NOCAPPLI_NOCTYPEID
    },
    10: {
        label: "व्यवसायचे वर्णन",
        value: row => row.VAR_NOCAPPLI_NOCDETAILS
    },
    11: {
        label: "परवानगी या दिनांकापासून",
        value: row => row.DATE_NOCAPPLI_VALIDFROM
    },
    12: {
        label: "परवानगी या दिनांकापर्यंत",
        value: row => row.DATE_NOCAPPLI_VALIDTO
    },
    13: {
        label: "मालमत्ता क्रमांक",
        value: row => row.VAR_NOCAPPLI_PROPNO
    },
    14: {
        label: "व्यवसायचा पत्ता",
        value: row => row.VAR_NOCAPPLI_NOCADDRESS
    },
    15: {
        label: "नळ जोडणी क्रमांक",
        value: row => row.VAR_NOCAPPLI_WTCONNNO
    },
    16: {
        label: "व्यवसाय परवाना क्रमांक",
        value: row => row.VAR_NOCAPPLI_NOCPERMINO
    },
    17: {
        label: "परवाना प्रकार",
        value: row => row.VAR_NOCAPPLI_LICENSETYPE
    },
    18: {
        label: "बांधकाम परवानगी प्रस्ताव क्रमांक",
        value: row => row.VAR_NOCAPPLI_BUILD_PERMINO
    },
    19: {
        label: "भोगावटा प्रमाणपत्र क्रमांक",
        value: row => row.VAR_NOCAPPLI_OCCUPC
    },
    20: {
        label: "रस्त्याचे प्रकार",
        value: row => row.NUM_NOCAPPLI_ROADTYPE
    },
    21: {
        label: "रस्त्याची लांबी",
        value: row => row.NUM_NOCAPPLI_ROADLENGTH
    },
    22: {
        label: "रस्त्याची रुंदी",
        value: row => row.NUM_NOCAPPLI_ROADWIDTH
    },
    23: {
        label: "रस्त्याची लांबीरुंदी",
        value: row => row.NUM_NOCAPPLI_LENGTHWIDTH
    },
    24: {
        label: "खोदण्याचे आकार",
        value: row => row.VAR_NOCAPPLI_EXCAVATIONSHAPE
    },
    25: {
        label: "खोदाईचे प्रारंभिक बिंदू",
        value: row => row.VAR_NOCAPPLI_EXCAVATIONSTART
    },
    26: {
        label: "खोदाईचे शेवटी बिंदू",
        value: row => row.VAR_NOCAPPLI_EXCAVATIONEND
    },
    27: {
        label: "अक्षांश",
        value: row => row.NUM_NOCAPPLI_LATITUDE
    },
    28: {
        label: "रेखांश",
        value: row => row.NUM_NOCAPPLI_LONGITUDE
    },
    29: {
        label: "रुग्णालयाचे नाव",
        value: row => row.VAR_NOCAPPLI_CLINICNM
    },
    30: {
        label: "आरोग्य एनओसी क्रमांक",
        value: row => row.VAR_NOCAPPLI_HEALTHNOCNO
    },
    31: {
        label: "मंडपसाठी विनंती केलेले क्षेत्र",
        value: row => row.NUM_NOCAPPLI_MANDPREQ_AREA
    },
    32: {
        label: "नवीन होर्डिंग",
        value: row => row.NUM_NOCAPPLI_NEWHORDINGID
    },
    33: {
        label: "होर्डिंगची संख्या",
        value: row => row.NUM_NOCAPPLI_NUMBERS
    },
    34: {
        label: "जाहिरातीसाठी विनंती केलेले क्षेत्र",
        value: row => row.NUM_NOCAPPLI_ADVREQ_AREA
    },
    35: {
        label: "दिवसांची संख्या",
        value: row => row.NUM_NOCAPPLI_NOOFDAYS
    },
    36: {
        label: "होर्डिंगचे प्रकार",
        value: row => row.NUM_NOCAPPLI_NEWHORDINGTYPE
    },
    37: {
        label: "होर्डिंगचे उप प्रकार",
        value: row => row.NUM_NOCAPPLI_NEWSUBHORDINGTYPE
    }
};

// =========================================================
// FORMAT DATE
// =========================================================
const formatDate = value => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });
};

// =========================================================
// IMAGE TO BASE64
// =========================================================
const toDataUrl = filePath => {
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
        console.error("NOC logo conversion error:", error);
        return "";
    }
};

// =========================================================
// PDF HELPER
// =========================================================
const FrmNOCApplicationPDFHelper = async ({
    rows,
    serviceId,
    appNo,
    ulbId,
    corporationName,
    ulbLogo
}) => {
    try {
        if (!Array.isArray(rows) || rows.length === 0) {
            throw new Error("No NOC application data available.");
        }

        const row = rows[0];
        const serviceKey = Number(serviceId);

        const configuredFieldIds =
            SERVICE_FIELD_CONFIG[serviceKey];

        if (!configuredFieldIds) {
            throw new Error(
                `NOC PDF configuration not found for Service ID ${serviceId}`
            );
        }

        // -------------------------------------------------
        // BUILD SERVICE-WISE FIELDS
        // -------------------------------------------------
        const applicantFields = [];
        const serviceFields = [];

        configuredFieldIds.forEach(fieldId => {
            const definition = FIELD_DEFINITIONS[fieldId];

            if (!definition) return;

            let value = definition.value(row);

            if (
                value === null ||
                value === undefined ||
                String(value).trim() === ""
            ) {
                return;
            }

            if (fieldId === 11 || fieldId === 12) {
                value = formatDate(value);
            }

            const field = {
                label: definition.label,
                value: String(value)
            };

            if (fieldId >= 1 && fieldId <= 8) {
                applicantFields.push(field);
            } else {
                serviceFields.push(field);
            }
        });

        // -------------------------------------------------
        // LOGO
        // -------------------------------------------------
        const logoPath =
            ulbLogo ||
            path.resolve(__dirname, "../../../public/tmclogo.jpeg");

        const logo = toDataUrl(logoPath);

        // -------------------------------------------------
        // HTML DATA
        // -------------------------------------------------
        const reportData = {
            corporationName:
                corporationName || "महानगरपालिका",

            ulbLogo: logo,

            serviceName:
                SERVICE_NAMES[serviceKey] || "NOC Application",

            serviceId: serviceKey,

            appNo:
                row.VAR_NOCAPPLI_APPLNO || appNo || "",

            ulbId: ulbId || row.NUM_NOCAPPLI_ULBID || "",

            applicationDate: formatDate(
                row.DATE_NOCAPPLI_INSDT || row.DATE_NOCAPPLI_INSDT
            ),

            applicantFields,
            serviceFields
        };

        // -------------------------------------------------
        // READ HTML TEMPLATE
        // -------------------------------------------------
        const templatePath = path.resolve(
            __dirname,
            "../../templates/FrmNOCApplication.html"
        );

        if (!fs.existsSync(templatePath)) {
            throw new Error(
                `NOC HTML template not found: ${templatePath}`
            );
        }

        const htmlTemplate = fs.readFileSync(
            templatePath,
            "utf8"
        );

        const template = Handlebars.compile(htmlTemplate);
        const html = template(reportData);

        // -------------------------------------------------
        // PDF DIRECTORY
        // -------------------------------------------------
        const pdfDirectory = path.resolve(
            __dirname,
            "../../../public/pdf"
        );

        if (!fs.existsSync(pdfDirectory)) {
            fs.mkdirSync(pdfDirectory, { recursive: true });
        }

        const safeAppNo = String(appNo).replace(
            /[^a-zA-Z0-9_-]/g,
            "_"
        );

        const fileName =
            `NOC_Application_${safeAppNo}_${Date.now()}.pdf`;

        const filePath = path.join(pdfDirectory, fileName);

const chromePath = path.resolve(
    __dirname,
    "../../../node_modules/puppeteer/.cache/puppeteer/chrome/win64-135.0.7049.84/chrome-win64/chrome.exe"
);

const launchOptions = {
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"]
};

if (fs.existsSync(chromePath)) {
    launchOptions.executablePath = chromePath;
}

const browser = await puppeteer.launch(launchOptions);

try {
    const page = await browser.newPage();

    await page.setContent(html, {
        waitUntil: "networkidle0",
        timeout: 0
    });

    const pdfBuffer = await page.pdf({
        format: "A4",
        printBackground: true,
        preferCSSPageSize: true,
        margin: {
            top: "10mm",
            bottom: "10mm",
            left: "10mm",
            right: "10mm"
        }
    });

    // -------------------------------------------------
    // SAVE PDF
    // -------------------------------------------------
    fs.writeFileSync(filePath, pdfBuffer);

} finally {
    await browser.close();
}

        return {
            fileName,
            filePath,
            serviceId,
            appNo
        };
    } catch (error) {
        console.error("FrmNOCApplication PDF Error:", error);
        throw error;
    }
};

module.exports = FrmNOCApplicationPDFHelper;
