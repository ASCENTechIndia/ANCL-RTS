const { getConnectionTMC } = require("../../../config/db");
const { executeProcedureTMC } = require("../../../db/procedureExecutor");
const { executeQueryTMC } = require("../../../db/queryExecutor");
const oracledb = require("oracledb");

async function getZones(ulbId) {
  let query = `
    SELECT DISTINCT wardname, wardid 
    FROM prop.vw_ward_mas 
    WHERE ulbid = :ulbId
  `;

  if (ulbId === "2") {
    query += ` AND wardid <> 1281`;
  }

  query += ` ORDER BY wardname`;

  return await executeQueryTMC(query, { ulbId: String(ulbId) });
}

async function getConnectionTypes() {
  const query = `
    SELECT var_conntype_name, num_conntype_id 
    FROM water.aowt_conntype_mas
  `;
  return await executeQueryTMC(query);
}

async function getConnectionSizes() {
  const query = `
    SELECT var_connsize_name, num_connsize_id 
    FROM water.aowt_connsize_mas
  `;
  return await executeQueryTMC(query);
}

async function getUsageTypes() {
  const query = `
    SELECT var_usagetype_name, num_usagetype_id 
    FROM water.aowt_usagetype_mas
  `;
  return await executeQueryTMC(query);
}

async function getUsageSubTypes(usageTypeId) {
  const query = `
    SELECT var_usagesubtype_name, num_usagesubtype_id 
    FROM water.aowt_usagesubtype_mas 
    WHERE num_usagesubtype_usagetypeid = :usageTypeId
  `;
  return await executeQueryTMC(query, { usageTypeId: String(usageTypeId) });
}

async function getConnectionStatuses() {
  const query = `
    SELECT var_connstatus_name, num_connstatus_id 
    FROM water.aowt_connstatus_mas
  `;
  return await executeQueryTMC(query);
}

async function getBusinessCertificates() {
  const query = `
    SELECT var_businesscerti_name, num_businesscerti_id 
    FROM water.aowt_businesscerti_mas
  `;
  return await executeQueryTMC(query);
}

async function getDocumentDefinitions(params) {
  const { corpId, serviceId, ulbId } = params;

  const query = `
    SELECT 
      num_doc_id AS num_document_id,
      var_doc_engname AS var_document_name,
      var_doc_engdocdesc AS engdocdesc,
      var_doc_type AS type,
      NULL AS noc_new,
      NULL AS noc_renewal,
      var_doc_active AS active
    FROM aorts_doc_def
    INNER JOIN aorts_serv_doc_config 
      ON num_serdoc_servid = num_doc_serviceid 
      AND num_serdoc_docid = num_doc_id
    INNER JOIN vw_services 
      ON num_service_serviceid = num_doc_serviceid
    WHERE num_doc_corpid = :corpId
      AND num_doc_serviceid = :serviceId
      AND num_serdoc_ulbid = :ulbId
  `;

  return await executeQueryTMC(query, {
    corpId: String(corpId),
    serviceId: String(serviceId),
    ulbId: String(ulbId),
  });
}

async function getServicePaymentFlag(serviceId) {
  const query = `
    SELECT var_service_payflag 
    FROM aorts_service_def 
    WHERE num_service_serviceid = :serviceId
  `;
  return await executeQueryTMC(query, { serviceId: String(serviceId) });
}

async function getApplicationDetails(appNo) {
  const query = `
    SELECT 
      m.num_appliEntry_id,
      m.num_appliEntry_ulbid,
      m.var_appliEntry_Fname,
      m.var_appliEntry_Mname,
      m.var_appliEntry_Lname,
      m.num_appliEntry_MobNo,
      m.var_appliEntry_Email,
      m.num_appliEntry_Adharno,
      m.var_appliEntry_propno,
      m.var_appliEntry_resno,
      m.var_appliEntry_conFname,
      m.var_appliEntry_conMname,
      m.var_appliEntry_conLname,
      m.num_appliEntry_conMobNo,
      m.var_appliEntry_conEmail,
      m.num_appliEntry_ConAdharno,
      m.var_appliEntry_Conpropno,
      m.var_appliEntry_Conresno,
      m.var_appliEntry_cooFlag,
      m.var_appliEntry_cooFname1,
      m.var_appliEntry_cooMname1,
      m.var_appliEntry_cooLname1,
      m.var_appliEntry_cooFname2,
      m.var_appliEntry_cooMname2,
      m.var_appliEntry_cooLname2,
      m.num_appliEntry_contypeid,
      m.num_appliEntry_consizeid,
      m.num_appliEntry_usagetypeid,
      m.num_appliEntry_usagesubtypid,
      m.num_appliEntry_noofperson,
      m.num_appliEntry_nooffamily,
      m.num_appliEntry_noofConn,
      m.num_appliEntry_constatusid,
      m.num_appliEntry_busicertid,
      m.var_appliEntry_billtype,
      m.var_appliEntry_govpropflag,
      
      i.num_application_zoneid AS zoneId,
      i.var_appl_address AS address,
      i.VAR_APPL_MFIRSTNAME AS afNameMr,
      i.VAR_APPL_MMIDDLENAME AS amNameMr,
      i.VAR_APPL_MLASTNAME AS alNameMr,
      i.VAR_APPL_MADDRESS AS addressMr,
      i.VAR_APPL_PURPOSE AS remark,
      i.VAR_APPL_MPURPOSE AS reason
      
    FROM aorts_wtapplientry_mas m
    INNER JOIN AORTS_APPLICANT_INFODET i
      ON m.num_applientry_ulbid = i.num_appl_ulbid 
      AND m.var_applientry_rtsno = i.var_appl_appno
    WHERE m.var_applientry_rtsno = :appNo
  `;

  return await executeQueryTMC(query, { appNo: String(appNo) });
}

async function getApplicationDocuments(appliId) {
  const query = `
    SELECT 
      num_wtapplientdoc_id,
      num_wtapplientdoc_appliid AS appliid,
      num_wtapplientdoc_docid AS DocId,
      num_wtapplientdoc_doctype AS FileExtension,
      blo_wtapplientdoc_image AS FileByts
    FROM aorts_wtapplientrydoc_det
    WHERE num_wtapplientdoc_appliid = :appliId
  `;
  return await executeQueryTMC(query, { appliId: String(appliId) });
}

async function insertDocument(params) {
  const { corpId, serviceId, appNo, docType, documentId, docBuffer } = params;

  const query = `
    INSERT INTO aorts_appdoc_det (
      num_appdoc_corpid,
      num_appdoc_serviceid,
      var_appdoc_appno,
      var_appdoc_doctype,
      num_appdoc_documentid,
      blob_appdoc_documentimg
    ) VALUES (
      :corpId,
      :serviceId,
      :appNo,
      :docType,
      :documentId,
      :docBuffer
    )
  `;

  const connection = await getConnectionTMC();
  try {
    const result = await connection.execute(
      query,
      {
        corpId: Number(corpId),
        serviceId: Number(serviceId),
        appNo: String(appNo),
        docType: String(docType),
        documentId: Number(documentId),
        docBuffer: {
          val: Buffer.from(docBuffer),
          type: oracledb.BUFFER,
          dir: oracledb.BIND_IN,
        },
      },
      { autoCommit: true }
    );
    return { success: true, rowsAffected: result.rowsAffected };
  } catch (error) {
    console.error("insertDocument Error:", error);
    return { success: false, error: error.message };
  } finally {
    await connection.close();
  }
}

async function insertWaterApplication(params) {
  const {
    userId,
    ulbId,
    zoneId,
    serviceId,
    appSource,
    afName,
    amName,
    alName,
    mobileNo,
    email,
    aadharNo,
    propNo,
    resNo,
    address,
    afNameMr,
    amNameMr,
    alNameMr,
    addressMr,
    conFName,
    conMName,
    conLName,
    conMobNo,
    conEmail,
    conAadharNo,
    conPropNo,
    conResNo,
    conFNameMr,
    conMNameMr,
    conLNameMr,
    cooFlag,
    cooFName1,
    cooMName1,
    cooLName1,
    cooFName2,
    cooMName2,
    cooLName2,
    cooAddress,
    cooAddressMr,
    connType,
    connSize,
    usageType,
    usageSubType,
    noOfPerson,
    noOfFamily,
    noOfConn,
    connStatus,
    busiCert,
    billingType,
    govPropFlag,
    remark,
    reason,
    docString,
  } = params;

  // Safely convert numeric inputs.
  const toNumber = (value) => {
    if (value === null || value === undefined || value === "") {
      return null;
    }

    const num = Number(value);
    return Number.isFinite(num) ? num : null;
  };

  // Oracle procedure declares IN_USERID as VARCHAR2.
  const numericUserId =
    userId === null || userId === undefined || userId === ""
      ? null
      : String(userId);

  const sql = `
    BEGIN
      aorts_WTAppliEntry_ins(
        :IN_USERID,
        :IN_AppID,
        :in_ulbID,
        :IN_AppliFName,
        :IN_AppliMName,
        :IN_AppliLName,
        :IN_MobNO,
        :IN_EMAIL,
        :IN_AADHARNO,
        :IN_PROPNO,
        :IN_RESNO,
        :IN_CONFName,
        :IN_CONMName,
        :IN_CONLName,
        :IN_CONMobNO,
        :IN_CONEMAIL,
        :IN_CONAADHARNO,
        :IN_CONPROPNO,
        :IN_CONRESNO,
        :IN_COOFLAG,
        :IN_COOFName1,
        :IN_COOMName1,
        :IN_COOLName1,
        :IN_COOFName2,
        :IN_COOMName2,
        :IN_COOLName2,
        :IN_CONTYPEID,
        :IN_CONSIZEID,
        :IN_USAGETYPEID,
        :IN_USAGESUBTYID,
        :IN_NOOFPERSON,
        :IN_NOOFFAMILY,
        :IN_NOOFCON,
        :IN_CONSTATUSID,
        :IN_BUSICERTID,
        :IN_BILLINGTYPE,
        :IN_GOVPROPFLAG,
        :in_Docstring,
        :IN_ZoneId,
        :in_source,
        :in_address,
        :in_ServId,
        :in_mraplifnm,
        :in_mraplimdlnm,
        :in_mraplilstnm,
        :in_mraddress,
        :in_mrconsfnm,
        :in_mrconsmdnm,
        :in_mrconslstnm,
        :in_coownadress,
        :in_mrcoownadress,
        :in_nwremark,
        :in_reson,
        :out_errcode,
        :out_ErrMsg,
        :Out_DocStr,
        :out_AppliNo
      );
    END;
  `;

  const binds = {
    // Required procedure inputs
    IN_USERID: numericUserId,
    IN_AppID: 0,
    in_ulbID: toNumber(ulbId),

    IN_AppliFName: afName || null,
    IN_AppliMName: amName || null,
    IN_AppliLName: alName || null,

    IN_MobNO: mobileNo || null,
    IN_EMAIL: email || null,
    IN_AADHARNO: aadharNo || null,
    IN_PROPNO: propNo || null,
    IN_RESNO: resNo || null,

    IN_CONFName: conFName || null,
    IN_CONMName: conMName || null,
    IN_CONLName: conLName || null,

    IN_CONMobNO: conMobNo || null,
    IN_CONEMAIL: conEmail || null,
    IN_CONAADHARNO: conAadharNo || null,
    IN_CONPROPNO: conPropNo || null,
    IN_CONRESNO: conResNo || null,

    IN_COOFLAG: cooFlag || null,
    IN_COOFName1: cooFName1 || null,
    IN_COOMName1: cooMName1 || null,
    IN_COOLName1: cooLName1 || null,
    IN_COOFName2: cooFName2 || null,
    IN_COOMName2: cooMName2 || null,
    IN_COOLName2: cooLName2 || null,

    IN_CONTYPEID: toNumber(connType),
    IN_CONSIZEID: toNumber(connSize),
    IN_USAGETYPEID: toNumber(usageType),
    IN_USAGESUBTYID: toNumber(usageSubType),
    IN_NOOFPERSON: toNumber(noOfPerson),
    IN_NOOFFAMILY: toNumber(noOfFamily),
    IN_NOOFCON: toNumber(noOfConn),
    IN_CONSTATUSID: toNumber(connStatus),
    IN_BUSICERTID: toNumber(busiCert),

    IN_BILLINGTYPE: billingType || null,
    IN_GOVPROPFLAG: govPropFlag || null,
    in_Docstring: docString || null,
    IN_ZoneId: toNumber(zoneId),
    in_source: appSource || "WEB",

    // Existing frontend field
    in_address: address || null,
    in_ServId: toNumber(serviceId),

    // Newly added procedure parameters:
    // Use supplied values when available; otherwise bind NULL.
    in_mraplifnm: afNameMr || null,
    in_mraplimdlnm: amNameMr || null,
    in_mraplilstnm: alNameMr || null,
    in_mraddress: addressMr || null,

    in_mrconsfnm: conFNameMr || null,
    in_mrconsmdnm: conMNameMr || null,
    in_mrconslstnm: conLNameMr || null,

    in_coownadress: cooAddress || null,
    in_mrcoownadress: cooAddressMr || null,

    in_nwremark: remark || null,
    in_reson: reason || null,

    // Output parameters
    out_errcode: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },

    out_ErrMsg: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 500,
    },

    Out_DocStr: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 1500,
    },

    out_AppliNo: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 500,
    },
  };

  console.log("=== Water Application Procedure Call ===");
  console.log("User ID:", numericUserId);
  console.log("ULB ID:", binds.in_ulbID);
  console.log("Service ID:", binds.in_ServId);
  console.log("Zone ID:", binds.IN_ZoneId);
  console.log("========================================");

  const result = await executeProcedureTMC({ sql, binds });

  console.log("Water Application Procedure Result:", result);

  return result;
}


async function insertRTSAppliDetails(params) {
  const { userId, appliFlag, appliData, appliDtlsData } = params;

  const sql = `
    BEGIN
      water.aoms_RTSAppliDetails_ins(
        :in_UserId,
        :in_appliflag,
        :in_applidata,
        :in_applidtlsdata,
        :out_ErrorCode,
        :out_ErrorMsg,
        :out_str
      );
    END;
  `;

  const binds = {
    in_UserId: String(userId),
    in_appliflag: appliFlag,
    in_applidata: appliData,
    in_applidtlsdata: appliDtlsData || null,
    out_ErrorCode: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
    out_ErrorMsg: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 4000 },
    out_str: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 4000 },
  };

  console.log("Module Inserting Procedure User ID:", userId);
  console.log("Module Inserting Procedure Application Flag:", appliFlag);

  const result = await executeProcedureTMC({ sql, binds });
  console.log("Module Inserting Procedure Details Result:", result);

  return result;
}

async function insertKarjatWaterApplication(params) {
  const { userId, appliFlag, appliData, appliDtlsData } = params;

  const sql = `
    BEGIN
      water.aowt_AppliEnrty_karjat_ins(
        :in_UserId,
        :in_appliflag,
        :in_applidata,
        :in_applidtlsdata,
        :out_ErrorCode,
        :out_ErrorMsg,
        :out_str
      );
    END;
  `;

  const binds = {
    in_UserId: String(userId),
    in_appliflag: appliFlag,
    in_applidata: appliData,
    in_applidtlsdata: appliDtlsData || null,
    out_ErrorCode: {dir: oracledb.BIND_OUT,type: oracledb.NUMBER},
    out_ErrorMsg: {dir: oracledb.BIND_OUT,type: oracledb.STRING,maxSize: 4000},
    out_str: {dir: oracledb.BIND_OUT,type: oracledb.STRING,maxSize: 4000},
  };

  console.log("Karjat Water Application User ID:", userId);
  console.log("Karjat Water Application Application Flag:", appliFlag);

  const result = await executeProcedureTMC({ sql, binds });
  console.log("Karjat Water Application Result:", result);

  return result;
}

async function getWTAppliEntryApplicationByApplNoRepo(applNo) {
    const sql = `
        SELECT
        -- Applicant entry master details (from aorts_wtapplientry_mas)
        WM.NUM_APPLIENTRY_ID,
        WM.NUM_APPLIENTRY_ULBID,
        WM.VAR_APPLIENTRY_FNAME,
        WM.VAR_APPLIENTRY_MNAME,
        WM.VAR_APPLIENTRY_LNAME,
        WM.NUM_APPLIENTRY_MOBNO,
        WM.VAR_APPLIENTRY_EMAIL,
        WM.NUM_APPLIENTRY_ADHARNO,
        WM.VAR_APPLIENTRY_PROPNO,
        WM.VAR_APPLIENTRY_RESNO,
        
        -- New owner (constructor) details
        WM.VAR_APPLIENTRY_CONFNAME,
        WM.VAR_APPLIENTRY_CONMNAME,
        WM.VAR_APPLIENTRY_CONLNAME,
        WM.NUM_APPLIENTRY_CONMOBNO,
        WM.VAR_APPLIENTRY_CONEMAIL,
        WM.NUM_APPLIENTRY_CONADHARNO,
        WM.VAR_APPLIENTRY_CONPROPNO,
        WM.VAR_APPLIENTRY_CONRESNO,
        
        -- Co-owner details
        WM.VAR_APPLIENTRY_COOFLAG,
        WM.VAR_APPLIENTRY_COOFNAME1,
        WM.VAR_APPLIENTRY_COOMNAME1,
        WM.VAR_APPLIENTRY_COOLNAME1,
        WM.VAR_APPLIENTRY_COOFNAME2,
        WM.VAR_APPLIENTRY_COOMNAME2,
        WM.VAR_APPLIENTRY_COOLNAME2,
        
        -- Property/usage details
        WM.NUM_APPLIENTRY_CONTYPEID,
        WM.NUM_APPLIENTRY_CONSIZEID,
        WM.NUM_APPLIENTRY_USAGETYPEID,
        WM.NUM_APPLIENTRY_USAGESUBTYPID,
        WM.NUM_APPLIENTRY_NOOFPERSON,
        WM.NUM_APPLIENTRY_NOOFFAMILY,
        WM.NUM_APPLIENTRY_NOOFCONN,
        WM.NUM_APPLIENTRY_CONSTATUSID,
        WM.NUM_APPLIENTRY_BUSICERTID,
        WM.VAR_APPLIENTRY_BILLTYPE,
        WM.VAR_APPLIENTRY_GOVPROPFLAG,
        
        -- Audit
        WM.VAR_APPLIENTRY_INSBY,
        WM.DAT_APPLIENTRY_INSDT,
        WM.VAR_APPLIENTRY_APPLSTATUS,
        WM.VAR_APPLIENTRY_RTSNO,          -- Application No generated by procedure
        
        -- Marathi fields
        WM.VAR_APPLIENTRY_FNAMEMR,
        WM.VAR_APPLIENTRY_MNAMEMR,
        WM.VAR_APPLIENTRY_LNAMEMR,
        WM.VAR_APPLIENTRY_ADDRESS,
        WM.VAR_APPLIENTRY_ADDRESSMR,
        WM.VAR_APPLIENTRY_CONFNAMEMR,
        WM.VAR_APPLIENTRY_CONMNAMEMR,
        WM.VAR_APPLIENTRY_CONLNAMEMR,
        WM.VAR_APPLIENTRY_COOWNADDRESS,
        WM.VAR_APPLIENTRY_COOWNADDRESSMR,
        WM.VAR_APPLIENTRY_NWREMARK,
        WM.VAR_APPLIENTRY_NWRESON,

        -- Applicant info details (from aorts_applicant_infodet)
        A.NUM_APPL_ID,
        A.NUM_APPL_CORPID,
        A.NUM_APPL_SERVICEID,
        A.NUM_APPL_ULBID,
        A.VAR_APPL_APPNO,
        A.VAR_APPL_APPNOTEMP,
        COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP) AS APPLICATION_NO,
        A.VAR_APPL_USERID,
        A.VAR_APPL_FIRSTNAME,
        A.VAR_APPL_MFIRSTNAME,
        A.VAR_APPL_MIDDLENAME,
        A.VAR_APPL_MMIDDLENAME,
        A.VAR_APPL_LASTNAME,
        A.VAR_APPL_MLASTNAME,
        A.VAR_APPL_MOBNO,
        A.VAR_APPL_AADHARNO,
        A.VAR_APPL_EMAIL,
        A.VAR_APPL_ADDRESS,
        A.VAR_APPL_MADDRESS,
        A.VAR_APPL_PURPOSE,
        A.VAR_APPL_MPURPOSE,
        A.DAT_APPLICATION_INSDATE,
        A.NUM_APPLICATION_ZONEID,
        A.NUM_APPLICATION_WARDNO,
        A.VAR_APPLICATION_PROPERTYNO,
        A.NUM_APPLICATION_PROPERTYUSAGE,
        A.VAR_APPL_APPSOURCE,

        -- Prabhag (प्रभाग) details
        A.NUM_APPLICATION_ZONEID        AS PRABHAG_ID,
        W.VAR_WARD_CODE                 AS PRABHAG_CODE,
        W.VAR_WARD_NAME                 AS PRABHAG_NAME,

        -- Application processing details (from aorts_application_det)
        AD.NUM_APPLICATION_CORPID,
        AD.NUM_APPLICATION_SERVICEID,
        AD.VAR_APPLICATION_APPNO,
        AD.VAR_APPLICATION_USERID,
        AD.NUM_APPLICATION_NOOFCOPY,
        AD.NUM_APPLICATION_AMOUNT,
        AD.VAR_APPLICATION_DOCUPLOADFLG,
        AD.VAR_APPLICATION_STATUS,
        AD.VAR_APPLIACTION_RECIEPTNO,
        AD.DAT_APPLICATION_RECIEPTDATE,
        AD.DAT_APPLICATION_INSDATE,
        AD.NUM_APPLICATION_ULBID,
        AD.NUM_APPLICATION_ZONEID,
        AD.NUM_APPLICATION_DEPTID,
        AD.VAR_APPLICATION_AAPLESAR_PAY,

        -- Application tracking (from aorts_applitracking_det - only for ULB 1890)
        AT.NUM_APPLITRACK_ID,
        AT.NUM_APPLITRACK_ULBID,
        AT.VAR_APPLITRACK_APPLNO,
        AT.NUM_APPLITRACK_STAGEID,
        AT.VAR_APPLITRACK_STAGENAME,
        AT.VAR_APPLITRACK_STATUS,
        AT.VAR_APPLITRACK_INSBY,
        AT.DAT_APPLITRACK_INSDT,

        -- Uploaded documents (from aorts_wtapplientrydoc_det)
        WD.NUM_WTAPPLIENTDOC_ID,
        WD.NUM_WTAPPLIENTDOC_APPLIID,
        WD.NUM_WTAPPLIENTDOC_DOCID,
        WD.NUM_WTAPPLIENTDOC_DOCTYPE 

    FROM AORTS_WTAPPLIENTRY_MAS WM

    LEFT JOIN AORTS_APPLICANT_INFODET A
        ON A.NUM_APPL_CORPID   = WM.NUM_APPLIENTRY_ULBID
      AND A.NUM_APPL_SERVICEID = 72
      AND A.VAR_APPL_USERID    = WM.VAR_APPLIENTRY_INSBY
      AND COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP) = WM.VAR_APPLIENTRY_RTSNO

    LEFT JOIN AORTS_APPLICATION_DET AD
        ON AD.VAR_APPLICATION_APPNO    = WM.VAR_APPLIENTRY_RTSNO
      AND AD.NUM_APPLICATION_SERVICEID = 72
      AND AD.NUM_APPLICATION_ULBID     = WM.NUM_APPLIENTRY_ULBID

    LEFT JOIN AORTS_APPLITRACKING_DET AT
        ON AT.VAR_APPLITRACK_APPLNO  = WM.VAR_APPLIENTRY_RTSNO
      AND AT.NUM_APPLITRACK_ULBID   = WM.NUM_APPLIENTRY_ULBID
      AND AT.NUM_APPLITRACK_STAGEID = 1

    LEFT JOIN AORTS_WTAPPLIENTRYDOC_DET WD
        ON WD.NUM_WTAPPLIENTDOC_APPLIID = WM.NUM_APPLIENTRY_ID

    LEFT JOIN PROP.AOMS_WARD_MAS W
            ON W.NUM_WARD_ID   = A.NUM_APPLICATION_ZONEID
           AND W.NUM_WARD_ULBID = A.NUM_APPL_ULBID    

    WHERE WM.VAR_APPLIENTRY_RTSNO =  :applNo
      -- AND WM.NUM_APPLIENTRY_ULBID =  :p_ulbid 
    `;
  const result = await executeQueryTMC(sql, { applNo });
    // const result = await executeQueryTMC(sql, {
    //       p_appno: String(applNo),
    //       p_ulbid: Number(ulbId),
    //   });

      if (!result || !result.success) {
          throw new Error(
              result?.error ||
                  "Failed to fetch WT AppliEntry application details"
          );
      }

      return result.rows;
  }

module.exports = {
  getZones,
  getConnectionTypes,
  getConnectionSizes,
  getUsageTypes,
  getUsageSubTypes,
  getConnectionStatuses,
  getBusinessCertificates,
  getDocumentDefinitions,
  getServicePaymentFlag,
  getApplicationDetails,
  getApplicationDocuments,
  insertDocument,
  insertWaterApplication,
  insertRTSAppliDetails,
  insertKarjatWaterApplication,
  getWTAppliEntryApplicationByApplNoRepo
};