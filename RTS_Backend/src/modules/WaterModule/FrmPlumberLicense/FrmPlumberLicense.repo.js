const { executeQueryTMC } = require("../../../db/queryExecutor");
const { executeProcedureTMC } = require("../../../db/procedureExecutor");
const oracledb = require("oracledb");

const getEducationDropdownRepo = async () => {
  console.log("Repo: Fetch Plumber Education Dropdown");

  const sql = `
        SELECT
            var_wtreducation_name AS EDUCATIONNAME,
            num_wtreducation_id AS EDUCATIONID
        FROM aorts_wtreducation_mas
        ORDER BY var_wtreducation_name
    `;

  const result = await executeQueryTMC(sql, {});

  if (!result || !result.success) {
    throw new Error(result?.error || "Failed to fetch education dropdown");
  }
  return result.rows;
};

const savePlumberLicenseRepo = async ({ userId, licenseId, appliFName, appliMName, appliLName, mobNo, email, address, panNo, education, tectQuali, businessName, tradeLicenceNo, ulbid, servid, zoneId, source, detAppliName, detMobile, detAadhaar, detEmail, detAddress, appliDob, secondMobNo, appliFNameMar, appliMNameMar, appliLNameMar, addressMar }) => {

  console.log("Repo: Save Plumber License", { userId, ulbid, servid, zoneId });

  const sql = `
    BEGIN
      aorts_plumberlicense_ins(
        :in_UserID,
        :in_LicenseId,
        :in_AppliFName,
        :in_AppliMName,
        :in_AppliLName,
        :in_MobNo,
        :in_Email,
        :in_Address,
        :in_PanNo,
        :in_Education,
        :in_TectQuali,
        :in_BusinessName,
        :in_TradeLicenceNo,
        :in_ulbid,
        :in_servid,
        :IN_ZoneId,
        :in_source,
        :in_applidob,
        :in_applisecndmobno,
        :in_AppliFNameMar,
        :in_AppliMNameMar,
        :in_AppliLNameMar,
        :in_AddressMar,
        :out_Errcode,
        :out_ErrMsg,
        :out_appno
      );
    END;
  `;

  const toOracleDate = (value) => {
    if (!value) return null;

    const date = new Date(`${value}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
      throw new Error(`Invalid applicant DOB: ${value}`);
    }

    return date;
  };

  const binds = {
    in_UserID: userId,
    in_LicenseId: licenseId ?? 0,
    in_AppliFName: appliFName,
    in_AppliMName: appliMName,
    in_AppliLName: appliLName,
    in_MobNo: mobNo,
    in_Email: email || null,
    in_Address: address,
    in_PanNo: panNo,
    in_Education: education,
    in_TectQuali: tectQuali,
    in_BusinessName: businessName,
    in_TradeLicenceNo: tradeLicenceNo,
    in_ulbid: ulbid,
    in_servid: servid,
    IN_ZoneId: zoneId,
    in_source: source,

    // Additional procedure parameters
    in_applidob: {
      val: toOracleDate(appliDob),
      type: oracledb.DATE,
      dir: oracledb.BIND_IN,
    },
    in_applisecndmobno: secondMobNo ?? null,
    in_AppliFNameMar: appliFName || null,
    in_AppliMNameMar: appliMName || null,
    in_AppliLNameMar: appliLName || null,
    in_AddressMar: address || null,

    // Output parameters
    out_Errcode: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },
    out_ErrMsg: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 4000,
    },
    out_appno: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 200,
    },
  };

  const result = await executeProcedureTMC({ sql, binds });

  if (!result.success) {
    throw new Error(result.error);
  }

  return result.outBinds;
};

const renewPlumberLicenseRepo = async ({ userId, licenseId, tradeLicenceNo, ulbid, servid, source, renewdt, fromdt, todt, appliFName, appliMName, appliLName, detMobile, detEmail, detAddress, zoneid, appliDOB, appliScndMobNo, appliEducation, appliLcnDate, appliFNameMar, appliMNameMar, appliLNameMar, detAddressMar }) => {

  const textOrDot = (value) => value == null || String(value).trim() === "." ? "." : String(value).trim() || ".";

  const sql = `
        BEGIN
            aorts_plumberlicrenew_ins(
                :in_UserID,
                :in_LicenseId,
                :in_TradeLicenceNo,
                :in_ulbid,
                :in_servid,
                :in_source,
                :in_renewdt,
                :in_fromdt,
                :in_todt,
                :in_AppliFName,
                :in_AppliMName,
                :in_AppliLName,
                :in_detMobile,
                :in_detEmail,
                :in_detAddress,
                :in_zoneid,
                :in_AppliDOB,
                :in_Appliscndmobno,
                :in_Applieducation,
                :in_applilcndate,
                :in_AppliFNamemar,
                :in_AppliMNamemar,
                :in_AppliLNamemar,
                :in_detAddressmar,
                :out_Errcode,
                :out_ErrMsg,
                :out_appno
            );
        END;
    `;

  const binds = {
    in_UserID: userId,
    in_LicenseId: licenseId ?? 0,
    in_TradeLicenceNo: tradeLicenceNo,
    in_ulbid: ulbid,
    in_servid: servid,
    in_source: source,
    in_renewdt: renewdt,
    in_fromdt: fromdt,
    in_todt: todt,
    in_AppliFName: textOrDot(appliFName),
    in_AppliMName: textOrDot(appliMName),
    in_AppliLName: textOrDot(appliLName),
    in_detMobile: detMobile,
    in_detEmail: textOrDot(detEmail),
    in_detAddress: textOrDot(detAddress),
    in_zoneid: zoneid,
    in_AppliDOB: appliDOB || null,
    in_Appliscndmobno: appliScndMobNo ?? 0,
    in_Applieducation: textOrDot(appliEducation),
    in_applilcndate: appliLcnDate || null,
    in_AppliFNamemar: textOrDot(appliFNameMar),
    in_AppliMNamemar: textOrDot(appliMNameMar),
    in_AppliLNamemar: textOrDot(appliLNameMar),
    in_detAddressmar: textOrDot(detAddressMar),
    out_Errcode: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },
    out_ErrMsg: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 4000,
    },
    out_appno: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 200,
    },
  };

  try {
    console.log("Renew Plumber License Bind Values:", {
      in_UserID: binds.in_UserID,
      in_LicenseId: binds.in_LicenseId,
      in_TradeLicenceNo: binds.in_TradeLicenceNo,
      in_ulbid: binds.in_ulbid,
      in_servid: binds.in_servid,
      in_AppliFNamemar: binds.in_AppliFNamemar,
      in_AppliMNamemar: binds.in_AppliMNamemar,
      in_AppliLNamemar: binds.in_AppliLNamemar,
      in_detAddressmar: binds.in_detAddressmar,
    });

    const result = await executeProcedureTMC({ sql, binds });

    console.log("Renew Plumber License Oracle Result:", {
      success: result?.success,
      error: result?.error,
      outBinds: result?.outBinds,
    });

    if (!result?.success) {
      throw new Error(
        result?.error || "Oracle procedure execution failed"
      );
    }

    const outBinds = result.outBinds || {};

    if (Number(outBinds.out_Errcode) !== 9999) {
      throw new Error(
        outBinds.out_ErrMsg ||
        `Plumber license renewal failed. Error code: ${outBinds.out_Errcode}`
      );
    }

    return outBinds;
  } catch (error) {
    console.error("Renew Plumber License Repository Error:", {
      message: error.message,
      code: error.code,
    });

    throw error;
  }
};

async function getWaterAppliDetailsRepo(appNo) {
  const sql = `
    SELECT
      A.NUM_APPL_ID, A.NUM_APPL_CORPID, A.NUM_APPL_ULBID, A.NUM_APPL_SERVICEID,
      COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP) AS APPLICATION_NO,
      A.VAR_APPL_FIRSTNAME, A.VAR_APPL_MFIRSTNAME,
      A.VAR_APPL_MIDDLENAME, A.VAR_APPL_MMIDDLENAME,
      A.VAR_APPL_LASTNAME, A.VAR_APPL_MLASTNAME,
      A.VAR_APPL_MOBNO, A.VAR_APPL_AADHARNO, A.VAR_APPL_EMAIL,
      A.DAT_APPLICATION_INSDATE,
      S.VAR_SERVICE_ENG_NAME, S.VAR_SERVICE_DISPLAYNAME,
      AD.VAR_APPLICATION_STATUS,
      W.VAR_WARD_NAME AS ZONE_NAME,

      -- Water Specific Details from MST
      M.VAR_WTAPPLIDETAIL_CONNNO       AS CONN_NO,
      M.VAR_WTAPPLIDETAIL_PROPNO       AS PROP_NO,
      M.VAR_WTAPPLIDETAIL_RESINO       AS RESI_NO,
      
      M.VAR_WTAPPLIDETAIL_CURROFNAME   AS CURR_O_FNAME,
      M.VAR_WTAPPLIDETAIL_CURROMNAME   AS CURR_O_MNAME,
      M.VAR_WTAPPLIDETAIL_CURROLNAME   AS CURR_O_LNAME,
      M.VAR_WTAPPLIDETAIL_CURRCOFNAME  AS CURR_CO_FNAME,
      M.VAR_WTAPPLIDETAIL_CURRCOMNAME  AS CURR_CO_MNAME,
      M.VAR_WTAPPLIDETAIL_CURRCOLNAME  AS CURR_CO_LNAME,

      M.VAR_WTAPPLIDETAIL_NEWOFNAME    AS NEW_O_FNAME,
      M.VAR_WTAPPLIDETAIL_NEWOMNAME    AS NEW_O_MNAME,
      M.VAR_WTAPPLIDETAIL_NEWOLNAME    AS NEW_O_LNAME,
      M.VAR_WTAPPLIDETAIL_NEWCOFNAME   AS NEW_CO_FNAME,
      M.VAR_WTAPPLIDETAIL_NEWCOMNAME   AS NEW_CO_MNAME,
      M.VAR_WTAPPLIDETAIL_NEWCOLNAME   AS NEW_CO_LNAME,

      M.VAR_WTAPPLIDETAIL_APPLIFNAMEMR   AS APP_FNAME_MR,
      M.VAR_WTAPPLIDETAIL_APPLIMNAMEMR   AS APP_MNAME_MR,
      M.VAR_WTAPPLIDETAIL_APPLILNAMEMR   AS APP_LNAME_MR,

      M.VAR_WTAPPLIDETAIL_CURROFNAMEMR   AS CURR_O_FNAME_MR,
      M.VAR_WTAPPLIDETAIL_CURROMNAMEMR   AS CURR_O_MNAME_MR,
      M.VAR_WTAPPLIDETAIL_CURROLNAMEMR   AS CURR_O_LNAME_MR,
      M.VAR_WTAPPLI_CURRCOFNAMEMR        AS CURR_CO_FNAME_MR,
      M.VAR_WTAPPLI_CURRCOMNAMEMR        AS CURR_CO_MNAME_MR,
      M.VAR_WTAPPLI_CURRCOLNAMEMR        AS CURR_CO_LNAME_MR,

      M.VAR_WTAPPLIDETAIL_NEWOFNAMEMR    AS NEW_O_FNAME_MR,
      M.VAR_WTAPPLIDETAIL_NEWOMNAMEMR    AS NEW_O_MNAME_MR,
      M.VAR_WTAPPLIDETAIL_NEWOLNAMEMR    AS NEW_O_LNAME_MR,
      M.VAR_WTAPPLIDETAIL_NEWCOFNAMEMR   AS NEW_CO_FNAME_MR,
      M.VAR_WTAPPLIDETAIL_NEWCOMNAMEMR   AS NEW_CO_MNAME_MR,
      M.VAR_WTAPPLIDETAIL_NEWCOLNAMEMR   AS NEW_CO_LNAME_MR

    FROM AORTS_APPLICANT_INFODET A
    INNER JOIN AORTS_SERVICE_DEF S ON S.NUM_SERVICE_SERVICEID = A.NUM_APPL_SERVICEID
    LEFT JOIN AORTS_APPLICATION_DET AD ON AD.VAR_APPLICATION_APPNO = COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP) AND AD.NUM_APPLICATION_ULBID = A.NUM_APPL_ULBID
    LEFT JOIN PROP.AOMS_WARD_MAS W ON W.NUM_WARD_ID = A.NUM_APPLICATION_ZONEID
    LEFT JOIN AORTS_WTAPPLIDETAIL_MST M ON M.VAR_WTAPPLIDETAIL_RTSNO = COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP) AND M.NUM_WTAPPLIDETAIL_ULBID = A.NUM_APPL_ULBID
    WHERE COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP) = :appNo
  `;
  const result = await executeQueryTMC(sql, { appNo });
  return result.rows?.[0] || null;
}

async function getNewPlumberDetailsRepo(appNo) {
  const sql = `
    SELECT
      A.NUM_APPL_ID, A.NUM_APPL_CORPID, A.NUM_APPL_ULBID, A.NUM_APPL_SERVICEID,
      COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP) AS APPLICATION_NO,
      A.VAR_APPL_FIRSTNAME, A.VAR_APPL_MFIRSTNAME,
      A.VAR_APPL_MIDDLENAME, A.VAR_APPL_MMIDDLENAME,
      A.VAR_APPL_LASTNAME, A.VAR_APPL_MLASTNAME,
      A.VAR_APPL_MOBNO, A.VAR_APPL_AADHARNO, A.VAR_APPL_EMAIL,
      A.DAT_APPLICATION_INSDATE,
      S.VAR_SERVICE_ENG_NAME, S.VAR_SERVICE_DISPLAYNAME,
      AD.VAR_APPLICATION_STATUS,
      W.VAR_WARD_NAME AS ZONE_NAME,

      P.VAR_PLUMLICENSE_ADDRESS       AS ADDRESS,
      P.VAR_PLUMLICENSE_PANNO         AS PAN_NO,
      P.VAR_PLUMLICENSE_TECHQUALI     AS TECH_QUALI,
      P.VAR_PLUMLICENSE_BUSINESSNAME  AS BUSINESS_NAME,
      
      E.VAR_WTREDUCATION_NAME         AS EDUCATION_NAME

    FROM AORTS_APPLICANT_INFODET A
    INNER JOIN AORTS_SERVICE_DEF S ON S.NUM_SERVICE_SERVICEID = A.NUM_APPL_SERVICEID
    LEFT JOIN AORTS_APPLICATION_DET AD ON AD.VAR_APPLICATION_APPNO = COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP) AND AD.NUM_APPLICATION_ULBID = A.NUM_APPL_ULBID
    LEFT JOIN PROP.AOMS_WARD_MAS W ON W.NUM_WARD_ID = A.NUM_APPLICATION_ZONEID
    LEFT JOIN AORTS_PLUMBERLICENSE_MAS P ON P.VAR_PLUMLICENSE_RTSNO = COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP) AND P.NUM_PLUMLICENSE_ULBID = A.NUM_APPL_ULBID
    LEFT JOIN AORTS_WTREDUCATION_MAS E ON E.NUM_WTREDUCATION_ID = P.VAR_PLUMLICENSE_EDUCATION
    
    WHERE COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP) = :appNo
  `;
  const result = await executeQueryTMC(sql, { appNo });
  return result.rows?.[0] || null;
}

async function getRenewPlumberDetailsRepo(appNo) {
  const sql = `
    SELECT
      A.NUM_APPL_ID, A.NUM_APPL_CORPID, A.NUM_APPL_ULBID, A.NUM_APPL_SERVICEID,
      COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP) AS APPLICATION_NO,
      A.VAR_APPL_FIRSTNAME, A.VAR_APPL_MFIRSTNAME,
      A.VAR_APPL_MIDDLENAME, A.VAR_APPL_MMIDDLENAME,
      A.VAR_APPL_LASTNAME, A.VAR_APPL_MLASTNAME,
      A.VAR_APPL_MOBNO, A.VAR_APPL_AADHARNO, A.VAR_APPL_EMAIL,
      A.DAT_APPLICATION_INSDATE,
      S.VAR_SERVICE_ENG_NAME, S.VAR_SERVICE_DISPLAYNAME,
      AD.VAR_APPLICATION_STATUS,
      W.VAR_WARD_NAME AS ZONE_NAME,

      P.VAR_PLUMLICENSE_LICENSENO       AS LICENSE_NO,
      P.DAT_PLUMLICENSE_RENEWDATE       AS RENEW_DATE,
      P.DAT_PLUMLICENSE_FROMDATE        AS FROM_DATE,
      P.DAT_PLUMLICENSE_TODATE          AS TO_DATE,
      P.VAR_PLUMLICENSE_APPLIADDRESS    AS ADDRESS,
      P.VAR_PLUMLICENSE_APPLIFNAME      AS APPLI_FNAME,
      P.VAR_PLUMLICENSE_APPLIMNAME      AS APPLI_MNAME,
      P.VAR_PLUMLICENSE_APPLILNAME      AS APPLI_LNAME,
      P.VAR_PLUMLICENSE_APPLIMOBILE     AS APPLI_MOBILE,
      P.VAR_PLUMLICENSE_APPLIEMAIL      AS APPLI_EMAIL,
      P.DAT_PLUMLICENSE_OLDLCNDATE      AS OLD_LICENSE_DATE,
      P.NUM_PLUMLICENSE_SECONDMOBNO     AS SECOND_MOBILE,
      P.DAT_PLUMLICENSE_DOB             AS DOB

    FROM AORTS_APPLICANT_INFODET A
    INNER JOIN AORTS_SERVICE_DEF S
      ON S.NUM_SERVICE_SERVICEID = A.NUM_APPL_SERVICEID
    LEFT JOIN AORTS_APPLICATION_DET AD
      ON AD.VAR_APPLICATION_APPNO = COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP)
     AND AD.NUM_APPLICATION_ULBID  = A.NUM_APPL_ULBID
    LEFT JOIN PROP.AOMS_WARD_MAS W
      ON W.NUM_WARD_ID = A.NUM_APPLICATION_ZONEID
    LEFT JOIN AORTS_PLUMBERLICRENEW_MAS P
      ON P.VAR_PLUMLICENSE_RTSNO    = COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP)
     AND P.NUM_PLUMLICENSE_ULBID    = A.NUM_APPL_ULBID
    WHERE COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP) = :appNo
  `;
  const result = await executeQueryTMC(sql, { appNo });
  return result.rows?.[0] || null;
}

module.exports = {
  getEducationDropdownRepo,
  savePlumberLicenseRepo,
  renewPlumberLicenseRepo,
  getWaterAppliDetailsRepo,
  getNewPlumberDetailsRepo,
  getRenewPlumberDetailsRepo
};
