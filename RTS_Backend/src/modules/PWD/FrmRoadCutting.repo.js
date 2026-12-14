const { executeQueryTMC } = require("../../db/queryExecutor");
const { withTxTMC } = require("../../db/tx");
const oracledb = require("oracledb");

const getRoadTypeListRepo = async () => {
  try {
     const query = `
  SELECT
    VAR_ROADTYPE_ENAME AS roadTypeName,
    NUM_ROADTYPE_ID AS roadTypeId
  FROM AORTS_ROADTYPE_MAS
  
`;

    const result = await executeQueryTMC(query, {});

    return {
      success: true,
      rows: result.rows || [],
    };
  } catch (error) {
    console.error("GET ROAD TYPE LIST REPO ERROR:", error);

    return {
      success: false,
      error: error.message,
    };
  }
};

const getWardListRepo = async (ulbId) => {
  try {
    console.log("Repo: Get Road Cutting Ward List", { ulbId });

    const ulbNumber = Number(ulbId);

    const binds = {
      ulbId: ulbNumber,
    };

    const conditions = ["ULBID = :ulbId"];

    let orderBy = "WARDNAME ASC";

    if ([1070, 1850].includes(ulbNumber)) {
      conditions.push("WARDID NOT IN (2041, 2042, 2043)");
      orderBy = "WARDID ASC";
    } else if (ulbNumber === 2) {
      conditions.push("WARDID <> 1281");
      orderBy = "WARDNAME ASC";
    }

    const query = `
  SELECT DISTINCT
    WARDNAME AS wardName,
    WARDID AS wardId
  FROM PROP.VW_WARD_MAS
  WHERE ${conditions.join(" AND ")}
  ORDER BY ${orderBy}
`;

    const result = await executeQueryTMC(query, binds);

    return {
      success: true,
      rows: result.rows || [],
    };
  } catch (error) {
    console.error("GET ROAD CUTTING WARD LIST REPO ERROR:", error);

    return {
      success: false,
      error: error.message,
    };
  }
};

const getRoadCuttingTypeListRepo = async () => {
  try {
    console.log("Repo: Get Road Cutting Type List");

    const query = `
  SELECT
    NUM_ROADCUTTINGTYPE_ID AS roadCuttingTypeId,
    VAR_ROADCUTTINGTYPE_NAME AS roadCuttingTypeName
  FROM AORTS_ROADCUTTINGTYPE
  ORDER BY VAR_ROADCUTTINGTYPE_NAME ASC
`;

    const result = await executeQueryTMC(query, {});

    return {
      success: true,
      rows: result.rows || [],
    };
  } catch (error) {
    console.error("GET ROAD CUTTING TYPE LIST REPO ERROR:", error);

    return {
      success: false,
      error: error.message,
    };
  }
};

const getPrabhagSamitiListRepo = async () => {
  try {
    console.log("Repo: Get Prabhag Samiti List");

    const query = `
  SELECT
    NUM_PRABHAG_ID AS prabhagId,
    VAR_PRABHAG_NAME AS prabhagName
  FROM AORTS_PRABHAGSAMITI
  ORDER BY VAR_PRABHAG_NAME ASC
`;

    const result = await executeQueryTMC(query, {});

    return {
      success: true,
      rows: result.rows || [],
    };
  } catch (error) {
    console.error("GET PRABHAG SAMITI LIST REPO ERROR:", error);

    return {
      success: false,
      error: error.message,
    };
  }
};

const insertRoadCuttingRepo = async (data) => {
try {

const sql = `
  BEGIN
    AORTS.AORTS_ROADCUTTING_INS(
      :IN_USERID,
      :IN_SERVID,
      :IN_ROADC_ID,
      :IN_ULBID,
      :IN_APPLIFNAME,
      :IN_APPLIMNAME,
      :IN_APPLILNAME,
      :IN_MOBNO,
      :IN_EMAIL,
      :IN_AADHARNO,
      :IN_PROPNO,
      :IN_RESNO,
      :IN_ROADTYPE,
      :IN_ROADLEN,
      :IN_ROADWIDTH,
      :IN_ROADLENWID,
      :IN_ROAD_EXACSIZE,
      :IN_ROAD_EXACSTART,
      :IN_ROAD_EXACEND,
      :IN_LATITUDE,
      :IN_LONGITUDE,
      :IN_ZONE,
      :IN_SOURCE,
      :IN_PRABHAG,
      :IN_ROADCUTTYPE,
      :IN_ROADCUTREASON,
      :IN_ROAD_VCEXACSTART,
      :IN_ROAD_VCEXACEND,
      :OUT_ERRCODE,
      :OUT_ERRMSG,
      :OUT_APPLINO
    );
  END;
`;

const binds = {
  IN_USERID: String(data.userId),
  IN_SERVID: Number(data.serviceId),
  IN_ROADC_ID: Number(data.roadCuttingId || 0),
  IN_ULBID: Number(data.ulbId),

  IN_APPLIFNAME: String(data.appliFName || "").trim(),
  IN_APPLIMNAME: String(data.appliMName || "").trim(),
  IN_APPLILNAME: String(data.appliLName || "").trim(),

  IN_MOBNO: String(data.mobile || ""),
  IN_EMAIL: String(data.email || "").trim(),
  IN_AADHARNO: String(data.aadharNo || ""),

  IN_PROPNO: String(data.propNo || "").trim(),
  IN_RESNO: String(data.resNo || "").trim(),

  IN_ROADTYPE: Number(data.roadType),
  IN_ROADLEN: Number(data.roadLength),
  IN_ROADWIDTH: Number(data.roadWidth),
  IN_ROADLENWID: Number(data.roadLengthWidth),

  IN_ROAD_EXACSIZE: Number(data.excavationSize),
  IN_ROAD_EXACSTART: Number(data.excavationStart || 0),
  IN_ROAD_EXACEND: Number(data.excavationEnd || 0),

  IN_LATITUDE: Number(data.latitude),
  IN_LONGITUDE: Number(data.longitude),

  IN_ZONE: Number(data.zoneId || 0),
  IN_SOURCE: String(data.source || "WEB"),

  IN_PRABHAG:
    data.prabhagId !== undefined &&
    data.prabhagId !== null &&
    data.prabhagId !== ""
      ? { val: Number(data.prabhagId), type: oracledb.NUMBER }
      : null,

  IN_ROADCUTTYPE:
    data.roadCutTypeId !== undefined &&
    data.roadCutTypeId !== null &&
    data.roadCutTypeId !== ""
      ? { val: Number(data.roadCutTypeId), type: oracledb.NUMBER }
      : null,

  IN_ROADCUTREASON:
    data.roadCutReason && String(data.roadCutReason).trim() !== ""
      ? {
          val: String(data.roadCutReason).trim().slice(0, 500),
          type: oracledb.STRING,
          maxSize: 500,
        }
      : null,

  IN_ROAD_VCEXACSTART:
    data.vcStartPoint !== undefined &&
    data.vcStartPoint !== null &&
    data.vcStartPoint !== ""
      ? { val: String(data.vcStartPoint).slice(0, 100), type: oracledb.STRING, maxSize: 100 }
      : null,

  IN_ROAD_VCEXACEND:
    data.vcEndPoint !== undefined &&
    data.vcEndPoint !== null &&
    data.vcEndPoint !== ""
      ? { val: String(data.vcEndPoint).slice(0, 100), type: oracledb.STRING, maxSize: 100 }
      : null,

  OUT_ERRCODE: {
    dir: oracledb.BIND_OUT,
    type: oracledb.NUMBER,
  },

  OUT_ERRMSG: {
    dir: oracledb.BIND_OUT,
    type: oracledb.STRING,
    maxSize: 2000,
  },

  OUT_APPLINO: {
    dir: oracledb.BIND_OUT,
    type: oracledb.STRING,
    maxSize: 500,
  },
};

console.log("Road Cutting Procedure Input:", {
  ...binds,
  OUT_ERRCODE: "OUT",
  OUT_ERRMSG: "OUT",
  OUT_APPLINO: "OUT",
});

const result = await withTxTMC(async (connection) => {
  const executionResult = await connection.execute(
    sql,
    binds,
    {
      autoCommit: false,
    },
  );

  return executionResult;
});

console.log(
  "Road Cutting Procedure Output:",
  result.outBinds,
);

const outBinds = result.outBinds || {};

const errCode = Number(outBinds.OUT_ERRCODE || 0);
const errMsg = outBinds.OUT_ERRMSG || "";
const applicationNo = outBinds.OUT_APPLINO || "";

return {
  success: errCode === 9999,
  errCode,
  errMsg,
  applicationNo,
};


} catch (error) {

console.error("INSERT ROAD CUTTING REPO ERROR:");
console.error(error);

return {
  success: false,
  errCode: 1500,
  errMsg:
    error.message || "Failed to save Road Cutting application.",
  applicationNo: "",
};


}
};

async function getRoadCuttingApplicationByApplNoRepo(applNo) {
    const sql = `
        SELECT
            -- Applicant details (from AORTS_APPLICANT_INFODET)
            A.NUM_APPL_ID,
            A.NUM_APPL_CORPID,
            A.NUM_APPL_ULBID,
            A.NUM_APPL_SERVICEID,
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

            -- Application/property details
            A.DAT_APPLICATION_INSDATE,
            A.NUM_APPLICATION_ZONEID,
            A.NUM_APPLICATION_WARDNO,
            A.VAR_APPLICATION_PROPERTYNO,
            A.NUM_APPLICATION_PROPERTYUSAGE,
            A.VAR_APPLICATION_SELLERNAME,
            A.VAR_APPLICATION_TRANSFERTOWHOM,
            A.DAT_APPLICATION_AGREEMENTDATE,
            A.NUM_APPLICANT_WTSEWRGTYPEID,
            A.NUM_APPLICANT_FIRENOCPURPOSEID,
            A.VAR_APPLICANT_REGNO,
            A.VAR_APPLICANT_UIQUENO,
            A.VAR_APPL_APPSOURCE,
            A.VAR_APPL_MAHAPAY,
            A.VAR_APPL_DELIVERYSTATUS,

            -- Service details
            S.VAR_SERVICE_SHRT_NAME,
            S.NUM_SERVICE_DEPTID,

             -- Prabhag (प्रभाग) details
            A.NUM_APPLICATION_ZONEID        AS PRABHAG_ID,
            W.VAR_WARD_CODE                 AS PRABHAG_CODE,
            W.VAR_WARD_NAME                 AS PRABHAG_NAME,

            -- Road Cutting specific details (from AORTS_ROADCUTTING_MAS)
            RC.NUM_ROADC_ID,
            RC.NUM_ROADC_SERVID,
            RC.NUM_ROADC_ULBID,
            RC.VAR_ROADC_RTSAPPNO,
            RC.VAR_ROADC_APPLIFNAME,
            RC.VAR_ROADC_APPLIMNAME,
            RC.VAR_ROADC_APPLILNAME,
            RC.VAR_ROADC_MOBNO,
            RC.VAR_ROADC_EMAIL,
            RC.VAR_ROADC_AADHARNO,
            RC.VAR_ROADC_PROPNO,
            RC.VAR_ROADC_RESNO,
            RC.NUM_ROADC_ROADTYPE,
            RC.NUM_ROADC_ROADLENGTH,
            RC.NUM_ROADC_ROADWIDTH,
            RC.NUM_ROADC_ROADLENWID,
            RC.NUM_ROADC_EXCA_SIZE,
            RC.NUM_ROADC_EXCA_START,
            RC.NUM_ROADC_EXCA_END,
            RC.NUM_ROADC_LATITUDE,
            RC.NUM_ROADC_LONGITUDE,
            RC.NUM_ROADC_PRABHAG,
            RC.NUM_ROADC_ROADCUTTYPE,
            RC.VAR_ROADC_REASONROADCUT,
            RC.VAR_ROADC_EXCA_START       AS ROAD_VCEXACSTART,
            RC.VAR_ROADC_EXCA_END         AS ROAD_VCEXACEND,
            RC.VAR_ROADC_INSBY,
            RC.DAT_ROADC_INSDATE,
            RC.VAR_ROADC_UPDTBY,
            RC.DAT_ROADC_UPDT,

            -- Application processing details
            AD.NUM_APPLICATION_CORPID,
            AD.NUM_APPLICATION_SERVICEID,
            AD.VAR_APPLICATION_APPNO,
            AD.VAR_APPLICATION_USERID,
            AD.NUM_APPLICATION_NOOFCOPY,
            AD.NUM_APPLICATION_AMOUNT,
            AD.VAR_APPLICATION_DOCUPLOADFLG,
            AD.VAR_APPLICATION_STATUS,
            AD.VAR_APPLIACTION_RECIEPTNO,
            AD.VAR_APPLICATION_RECIEPTREFNO,
            AD.DAT_APPLICATION_RECIEPTDATE,
            AD.DAT_APPLICATION_DOWNLOADDATE,
            AD.VAR_APPLIACTION_DOWNLOADBY,
            AD.DAT_APPLICATION_AUTHORISEDATE,
            AD.NUM_APPLICATION_REASONID,
            AD.NUM_APPLICATION_APPOINTMNTID,
            AD.DAT_APPLICATION_DELIVEREDDATE,
            AD.VAR_APPLICATION_DELIVEREDBY,
            AD.NUM_APPLICATION_ZONEID,
            AD.NUM_APPLICATION_DEPTID,
            AD.VAR_APPLICATION_ISHDCOPYREQ,
            AD.DAT_APPLICATION_MARRIGEDATE,
            AD.VAR_APPLICATION_DOWNCERTURL,
            AD.VAR_APPLICATION_CORPREJREASON,
            AD.VAR_APPLICATION_REASON,
            AD.DAT_APPLICATION_INSDATE,
            AD.VAR_APPLICATION_AAPLESAR_PAY,
            AD.NUM_APPLICATION_ULBID,
            AD.VAR_APPLICATION_CHALLANNO,
            AD.VAR_APPLICATION_REMARK,

            -- Online tracking information
            T.VAR_ONLTRACK_MODULE,
            T.VAR_ONLTRACK_SERVICE,
            T.VAR_ONLTRACK_STEPFLAG,
            T.VAR_ONLTRACK_APPFLAG,
            T.VAR_ONLTRACK_APPDESC,
            T.DATE_ONLTRACK_APPINSDT,
            T.VAR_ONLTRACK_SOURCE

        FROM AORTS_APPLICANT_INFODET A

        INNER JOIN AORTS_SERVICE_DEF S
            ON S.NUM_SERVICE_SERVICEID = A.NUM_APPL_SERVICEID

        LEFT JOIN AORTS_APPLICATION_DET AD
            ON AD.VAR_APPLICATION_APPNO = COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP)
           AND AD.NUM_APPLICATION_SERVICEID = A.NUM_APPL_SERVICEID
           AND AD.NUM_APPLICATION_ULBID     = A.NUM_APPL_ULBID

        -- Road Cutting master (inserted by aorts_RoadCutting_ins)
        LEFT JOIN AORTS_ROADCUTTING_MAS RC
            ON RC.VAR_ROADC_RTSAPPNO = COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP)
           AND RC.NUM_ROADC_SERVID   = A.NUM_APPL_SERVICEID
           AND RC.NUM_ROADC_ULBID    = A.NUM_APPL_ULBID

        LEFT JOIN PROP.AOMS_WARD_MAS W
            ON W.NUM_WARD_ID   = A.NUM_APPLICATION_ZONEID
           AND W.NUM_WARD_ULBID = A.NUM_APPL_ULBID
           
        LEFT JOIN ADMINS.AOMA_ONLTRACK_DET T
            ON T.VAR_ONLTRACK_APPLINO = COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP)
           AND T.NUM_ONLTRACK_ULBID   = A.NUM_APPL_ULBID

        WHERE
            COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP) = :applNo
    `;

    const result = await executeQueryTMC(sql, { applNo });

    if (!result || !result.success) {
        throw new Error(
            result?.error ||
                "Failed to fetch Road Cutting application details"
        );
    }

    return result.rows;
}


module.exports = {
  getRoadTypeListRepo,
  getWardListRepo,
  getRoadCuttingTypeListRepo,
  getPrabhagSamitiListRepo,
  insertRoadCuttingRepo,
  getRoadCuttingApplicationByApplNoRepo,
};
