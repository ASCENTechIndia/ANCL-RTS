const oracledb = require("oracledb");

const { executeQueryTMC } = require("../../../db/queryExecutor");
const {  getConnectionTMC } = require("../../../config/db");

// ============================================================
// GET APPLICATION DETAILS
// ============================================================
const getApplicationDetailsRepo = async (userId, ulbId) => {
  const query = `
    SELECT
      APPLID,
      ULBID,
      SERVICEID,
      SERVICNAME,
      APPNO,
      NAME,
      MOBNO,
      EMAIL,
      APLIDT,
      APPLISTATUS,
      DEPTID
    FROM view_trackingdtl
    WHERE USERID = :userId
      AND ULBID = :ulbId
    ORDER BY APLIDT DESC
  `;

  const result = await executeQueryTMC(query, {
    userId,
    ulbId,
  });

  return result.rows || [];
};

// ============================================================
// GET APPLICATION DOCUMENTS
// ============================================================
const getApplicationDocumentsRepo = async (applino) => {
  let connection;

  try {
    connection = await getConnectionTMC();

    const query = `
      SELECT
        ROWNUM AS docId,
        var_appverifdoc_applino AS applino,
        var_appverifdoc_docname AS docname,
        dat_appverifdoc_instdt AS docdate,
        blob_appverifdoc_documentimg AS filebytes
      FROM prop.aoms_appverifdoc_det
      WHERE var_appverifdoc_applino = :applino

      UNION ALL

      SELECT
        ROWNUM AS docId,
        var_appverifdoc_applino AS applino,
        var_appverifdoc_docname AS docname,
        dat_appverifdoc_instdt AS docdate,
        blob_appverifdoc_documentimg AS filebytes
      FROM aorts_appverifdoc_det
      WHERE var_appverifdoc_applino = :applino
        AND var_appverifdoc_docname NOT IN ('CertificateORG')
    `;

    const result = await connection.execute(
      query,
      {
        applino,
      },
      {
        outFormat: oracledb.OUT_FORMAT_OBJECT,

        // IMPORTANT:
        // Fetch Oracle BLOB as Buffer
        fetchInfo: {
          FILEBYTES: {
            type: oracledb.BUFFER,
          },
        },
      },
    );

    const rows = result.rows || [];

    // ========================================================
    // BUFFER -> BASE64
    // ========================================================
    for (const row of rows) {
      if (Buffer.isBuffer(row.FILEBYTES) && row.FILEBYTES.length > 0) {
        row.filebytes = row.FILEBYTES.toString("base64");
      } else {
        row.filebytes = null;
      }

      delete row.FILEBYTES;
    }

    return rows;
  } catch (error) {
    console.error("GET APPLICATION DOCUMENTS REPO ERROR:", error);

    throw error;
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (error) {
        console.error("ERROR CLOSING ANCL CONNECTION:", error.message);
      }
    }
  }
};

const getAppealDetailsRepo = async (appno) => {
  let connection;

  try {
    connection = await getConnectionTMC();

    // ----------------------------------------------------------
    // 1. CHECK APPLICATION APPEAL DAYS
    // ----------------------------------------------------------
    const applicationQuery = `
      SELECT
        var_appliaction_recieptno AS receiptno,

        (
          TRUNC(SYSDATE) -
          TRUNC(dat_application_recieptdate) +
          (
            SELECT COUNT(date_holiday_appealdt)
            FROM admins.aoma_holiday_mas
            WHERE TRUNC(date_holiday_appealdt)
              BETWEEN TRUNC(dat_application_recieptdate)
              AND TRUNC(SYSDATE)
          )
        ) AS appealday,

        num_service_maxdays AS maxdays,
        num_service_daysSecAppeal AS daysSecAppeal

      FROM aorts_application_det

      INNER JOIN aorts_service_def
        ON num_service_serviceid = num_application_serviceid

      WHERE var_appliaction_recieptno IS NOT NULL
        AND var_application_status IN ('NW', 'IP')
        AND var_application_appno = :appno
    `;

    const applicationResult = await connection.execute(
      applicationQuery,
      {
        appno,
      },
      {
        outFormat: oracledb.OUT_FORMAT_OBJECT,
      },
    );

    const applicationRows = applicationResult.rows || [];

    // ----------------------------------------------------------
    // DEFAULT RESPONSE
    // ----------------------------------------------------------
    const response = {
      firstAppealAvailable: false,
      secondAppealAvailable: false,
      firstAppealExists: false,
      secondAppealExists: false,
    };

    if (applicationRows.length === 0) {
      return response;
    }

    const application = applicationRows[0];

    // ----------------------------------------------------------
    // CHECK WHETHER FIRST APPEAL CAN BE RAISED
    // ----------------------------------------------------------
    if (Number(application.APPEALDAY || 0) > Number(application.MAXDAYS || 0)) {
      response.firstAppealAvailable = true;

      // --------------------------------------------------------
      // 2. CHECK FIRST APPEAL
      // --------------------------------------------------------
      const firstAppealQuery = `
        SELECT
          dat_appeal_insdt AS insdt,

          (
            TRUNC(SYSDATE) -
            TRUNC(dat_appeal_insdt) +
            (
              SELECT COUNT(date_holiday_appealdt)
              FROM admins.aoma_holiday_mas
              WHERE TRUNC(date_holiday_appealdt)
                BETWEEN TRUNC(dat_appeal_insdt)
                AND TRUNC(SYSDATE)
            )
          ) AS daySecAppeal

        FROM aorts_appeal_mas

        WHERE var_appeal_applicationno = :appno
          AND num_appeal_refappealealtyp = '1'
      `;

      const firstAppealResult = await connection.execute(
        firstAppealQuery,
        {
          appno,
        },
        {
          outFormat: oracledb.OUT_FORMAT_OBJECT,
        },
      );

      const firstAppealRows = firstAppealResult.rows || [];

      // --------------------------------------------------------
      // FIRST APPEAL DOES NOT EXIST
      // --------------------------------------------------------
      if (firstAppealRows.length === 0) {
        response.firstAppealAvailable = true;
        response.secondAppealAvailable = false;

        return response;
      }

      response.firstAppealExists = true;

      const firstAppeal = firstAppealRows[0];

      // --------------------------------------------------------
      // CHECK WHETHER SECOND APPEAL CAN BE RAISED
      // --------------------------------------------------------
      if (Number(firstAppeal.DAYSECAPPEAL || 0) > Number(application.DAYSSECAPPEAL || 0)) {
        response.secondAppealAvailable = true;
      }

      // --------------------------------------------------------
      // 3. CHECK SECOND APPEAL
      // --------------------------------------------------------
      const secondAppealQuery = `
        SELECT
          dat_appeal_updt AS insdt,

          (
            TRUNC(SYSDATE) -
            TRUNC(dat_appeal_updt) +
            (
              SELECT COUNT(date_holiday_appealdt)
              FROM admins.aoma_holiday_mas
              WHERE TRUNC(date_holiday_appealdt)
                BETWEEN TRUNC(dat_appeal_updt)
                AND TRUNC(SYSDATE)
            )
          ) AS daySecAppeal

        FROM aorts_appeal_mas

        WHERE var_appeal_applicationno = :appno
          AND num_appeal_refappealealtyp = '2'
      `;

      const secondAppealResult = await connection.execute(
        secondAppealQuery,
        {
          appno,
        },
        {
          outFormat: oracledb.OUT_FORMAT_OBJECT,
        },
      );

      const secondAppealRows = secondAppealResult.rows || [];

      if (secondAppealRows.length > 0) {
        response.secondAppealExists = true;
        response.secondAppealAvailable = false;
      }
    }
    console.log("response", response);
    return response;
  } catch (error) {
    console.error("GET APPEAL DETAILS REPO ERROR:", error);

    throw error;
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (error) {
        console.error("ERROR CLOSING ANCL CONNECTION:", error.message);
      }
    }
  }
};

// ============================================================
// GET APPLICATION CERTIFICATE DOCUMENT
// ============================================================

const getApplicationCertificateRepo = async (applino) => {
  let connection;

  try {
    connection = await getConnectionTMC();

    const query = `
      SELECT
        ROWNUM AS docId,
        var_appverifdoc_applino AS applino,
        var_appverifdoc_docname AS docname,
        blob_appverifdoc_documentimg AS fileBytes
      FROM aorts_appverifdoc_det
      WHERE var_appverifdoc_applino = :applino
        AND var_appverifdoc_docname = 'CertificateORG'
    `;

    const result = await connection.execute(
      query,
      {
        applino,
      },
      {
        outFormat: oracledb.OUT_FORMAT_OBJECT,
        fetchInfo: {
          FILEBYTES: {
            type: oracledb.BUFFER,
          },
        },
      },
    );

    if (!result.rows || result.rows.length === 0) {
      return [];
    }

    const rows = result.rows.map((row) => ({
      docId: row.DOCID,
      applino: row.APPLINO,
      docname: row.DOCNAME,
      fileBytes: Buffer.isBuffer(row.FILEBYTES) ? row.FILEBYTES.toString("base64") : null,
    }));

    return rows;
  } catch (error) {
    console.error("GET APPLICATION CERTIFICATE REPO ERROR:", error);

    throw error;
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (error) {
        console.error("ERROR CLOSING ANCL CONNECTION:", error.message);
      }
    }
  }
};

// ============================================================
// GET PAYMENT FLAG SERVICE IDS
// ============================================================
const getPaymentFlagRepo = async () => {
  const query = `
        SELECT
      RTRIM(
        LISTAGG(num_service_serviceid || ',')
        WITHIN GROUP(ORDER BY num_service_serviceid),
        ','
      ) AS L_DOCSERVICEID
    FROM aorts_service_def
    WHERE var_service_payflag = 'Y'
  `;

  const result = await executeQueryTMC(query);
console.log(result)
  return result.rows || [];
};

// ============================================================
// CHECK PAYMENT
// ============================================================
const checkPaymentRepo = async (applino) => {
  const query = `
    SELECT
      var_application_status
    FROM aorts_application_det
    WHERE var_application_appno = :applino
  `;

  const result = await executeQueryTMC(query, {
    applino,
  });
console.log(result)
  return result.rows || [];
};

// ============================================================
// GET APPLICATION DETAILS FOR PAYMENT
// ============================================================
const getApplicationPaymentDetailsRepo = async (applino, isDocVerifyService) => {
  let query;

  if (isDocVerifyService) {
    query = `
      SELECT
        var_appl_appno,
        var_service_eng_name,
        var_appl_email,
        CASE
          WHEN var_appl_mobno = '0' THEN NULL
          ELSE var_appl_mobno
        END AS mobno,
        var_appl_firstname,
        var_appl_address,
        num_application_amount AS rate
      FROM aorts_applicant_infodet
      INNER JOIN aorts_service_def
        ON num_service_serviceid = num_appl_serviceid
      INNER JOIN aorts_application_det
        ON var_application_appno = var_appl_appno
      WHERE var_appl_appno = :applino
    `;
  } else {
    query = `
     SELECT
        var_appl_appno,
        var_service_eng_name,
        var_appl_email,
        CASE
          WHEN var_appl_mobno = '0' THEN NULL
          ELSE var_appl_mobno
        END AS mobno,
        var_appl_firstname,
        var_appl_address,
        num_service_rate AS rate
      FROM aorts_applicant_infodet
      INNER JOIN aorts_service_def
        ON num_service_serviceid = num_appl_serviceid
      WHERE var_appl_appno = :applino
    `;
  }

  const result = await executeQueryTMC(query, {
    applino,
  });

  return result.rows || [];
};

// ============================================================
// GET APPLICATION STEPS / TRACKING DETAILS
// ============================================================
// const getApplicationStepsRepo = async (ulbId, applino, serviceId) => {
//   // ----------------------------------------------------------
//   // 1. Application Steps
//   // ----------------------------------------------------------
//   const stepsQuery = `
//     SELECT
//       det.num_applitrack_ulbid AS ULBID,
//       det.var_applitrack_applno AS APPNO,
//       mas.num_applstage_id AS stageid,
//       mas.var_applstage_name AS step,
//       det.var_applitrack_remark AS description,
//       det.dat_applitrack_insdt AS datetime,
//       NVL(det.var_applitrack_status, 'Pending') AS status
//     FROM aorts_applstage_mas mas
//     LEFT JOIN aorts_applitracking_det det
//       ON mas.num_applstage_id = det.num_applitrack_stageid
//      AND det.var_applitrack_applno = :applino
//      AND det.num_applitrack_ulbid = :ulbId
//     ORDER BY mas.num_applstage_id
//   `;

//   const stepsResult = await executeQueryTMC(stepsQuery, {
//     ulbId,
//     applino,
//   });

//   // ----------------------------------------------------------
//   // 2. Get Department ID
//   // ----------------------------------------------------------
//   const departmentQuery = `
//         SELECT
//           num_service_deptid AS departmentId
//         FROM aorts_service_def
//         WHERE num_service_serviceid = :serviceId
//   `;

//   const departmentResult = await executeQueryTMC(departmentQuery, {
//     serviceId,
//   });

//   console.log("stepsResult", stepsResult);

//   return {
//     steps: stepsResult.rows || [],
//     departmentId: departmentResult.rows && departmentResult.rows.length > 0 ? departmentResult.rows[0].DEPARTMENTID : null,
//   };
// };

const getApplicationStepsRepo = async (ulbId, applino, serviceId) => {
  let stepsQuery;

  if (serviceId == 2 || serviceId == 3) {
    stepsQuery = `
      SELECT
        NVL(det.num_applitrack_ulbid, :ulbId) AS ULBID,
        NVL(det.var_applitrack_applno, :applino) AS APPNO,
        mas.num_applstage_id AS stageid,
        mas.var_applstage_name AS step,
        det.var_applitrack_remark AS description,
        CASE
          WHEN mas.num_applstage_id IN (3, 4)
            AND det.var_applitrack_status IS NULL
            AND pay.var_applitrack_status = 'Done'
          THEN pay.dat_applitrack_insdt
          ELSE det.dat_applitrack_insdt
        END AS datetime,
        CASE
          WHEN mas.num_applstage_id IN (3, 4)
            AND det.var_applitrack_status IS NULL
            AND pay.var_applitrack_status = 'Done'
          THEN 'Done'
          ELSE NVL(det.var_applitrack_status, 'Pending')
        END AS status
      FROM aorts_applstage_mas mas
      LEFT JOIN aorts_applitracking_det det
        ON mas.num_applstage_id = det.num_applitrack_stageid
       AND det.var_applitrack_applno = :applino
       AND det.num_applitrack_ulbid = :ulbId
      LEFT JOIN aorts_applitracking_det pay
        ON pay.num_applitrack_stageid = 2
       AND pay.var_applitrack_applno = :applino
       AND pay.num_applitrack_ulbid = :ulbId
      ORDER BY mas.num_applstage_id
    `;
  } else {
    stepsQuery = `
      SELECT
        det.num_applitrack_ulbid AS ULBID,
        det.var_applitrack_applno AS APPNO,
        mas.num_applstage_id AS stageid,
        mas.var_applstage_name AS step,
        det.var_applitrack_remark AS description,
        det.dat_applitrack_insdt AS datetime,
        NVL(det.var_applitrack_status, 'Pending') AS status
      FROM aorts_applstage_mas mas
      LEFT JOIN aorts_applitracking_det det
        ON mas.num_applstage_id = det.num_applitrack_stageid
       AND det.var_applitrack_applno = :applino
       AND det.num_applitrack_ulbid = :ulbId
      ORDER BY mas.num_applstage_id
    `;
  }

  const stepsResult = await executeQueryTMC(stepsQuery, {
    ulbId,
    applino,
  });

  console.log("stepsResult: ", stepsResult);

  const departmentQuery = `
    SELECT
      num_service_deptid AS departmentId
    FROM aorts_service_def
    WHERE num_service_serviceid = :serviceId
  `;

  const departmentResult = await executeQueryTMC(departmentQuery, {
    serviceId,
  });

  return {
    steps: stepsResult.rows || [],
    departmentId:
      departmentResult.rows && departmentResult.rows.length > 0
        ? departmentResult.rows[0].DEPARTMENTID
        : null,
  };
};

// ============================================================
// GET CERTIFICATE DATA
// ============================================================
const getCertificateDataRepo = async (serviceId, appNo, ulbId) => {

  console.log("serviceId: ", serviceId, appNo, ulbId);

  let query = "";

  // ============================================================
  // SERVICE ID = 2
  // ============================================================
  if (serviceId == "2") {

    query = `
      SELECT prop_mas.num_prop_srno AS sr_no,prop_mas.num_prop_prop AS prop,prop_mas.num_prop_zoneid AS zoneid,
      wa.var_ward_name AS prabhag_name,wa.var_ward_name AS wardname,
      prop_mas.var_prop_propno AS prop_no,prop_mas.var_prop_oldhouseno AS OldPropNo,wa.num_ward_id AS ward_no,
      prop_mas.var_prop_roadname AS road_name,prop_mas.num_prop_surveyno AS surveno,prop_mas.num_prop_resrv AS ratable,prop_mas.num_prop_hissano AS hissano,
      prop_mas.num_prop_legal AS legal,prop_mas.var_prop_buildnm AS build_nm,prop_mas.num_prop_rate AS rate,
      consttype.var_consttype_name AS const_type,propertytype.var_propertytype_name AS property_type,
      prop_mas.num_prop_area AS area,prop_mas.num_prop_constyear AS const_year,prop_mas.var_prop_houseno AS houseno,
      prop_mas.var_prop_flatno AS flatno,prop_mas.var_prop_ownersfnm AS owners_fnm,
      prop_mas.var_prop_ownersmnm AS owners_mnm,prop_mas.var_prop_ownerslnm AS owners_lnm,
      prop_mas.var_prop_ocpfnm AS ocp_fnm,prop_mas.var_prop_ocpmnm AS ocp_mnm,prop_mas.var_prop_ocplnm AS ocp_lnm,
      consttype.var_consttype_name AS constr_usg,0 AS unit,zonez.num_zone_id AS var_zone_zoneid,
      NVL(taxdet.num_assess_cptax, 0) AS num_assess_cptax,NVL(taxdet.num_assess_edutax, 0) AS num_assess_edutax,
      NVL(taxdet.num_assess_emptax, 0) AS num_assess_emptax,NVL(taxdet.num_assess_treetax, 0) AS num_assess_treetax,
      0 AS num_assess_othertax,NVL(taxdet.num_assess_notfee, 0) AS num_assess_notfee,NVL(taxdet.num_assess_warfee, 0) AS num_assess_warfee,
      NVL(taxdet.num_assess_intfee, 0) AS num_assess_intfee,0 AS num_assess_etc,'' AS var_assess_wardprop,
      NVL(taxdet.num_assess_electric, 0) AS num_assess_electric,NVL(taxdet.num_assess_notno, 0) AS num_assess_notno,
      NVL(taxdet.num_assess_cleaning, 0) AS num_assess_cleaning,NVL(taxdet.num_assess_fine, 0) AS num_assess_fine,
      NVL(taxdet.num_assess_illegalfine, 0) AS num_assess_illegalfine,
      assess.num_prop_annualrent AS annualrent,
      TRIM(prop_mas.var_prop_ownersfnm || ' ' || prop_mas.var_prop_ownersmnm || ' ' || prop_mas.var_prop_ownerslnm) AS fullname,
      'KJPONLINE' || '/' || getaccyear (SYSDATE)||'/'||LPAD(prop.seq_RTSNoDues_ID.NEXTVAL, 5, '0') transcertinum,
      rc.var_rec_recno AS recno,rc.dat_rec_receiptdt AS receiptdt,rc.var_rec_bookno AS bookno,
      (NVL(prop_mas.num_prop_baltax, 0) + NVL(bill.num_bill_tottax, 0)) AS arrearsdemand,
      (NVL(billprint.num_billprint_ctotal_s1, 0) + NVL(billprint.num_billprint_ctotal_s2, 0) ) AS currentdemand,
      0 AS arrearscoll,(NVL(rc.num_rec_ctotal_s1, 0)+NVL(rc.num_rec_ctotal_s2, 0)) AS currentcoll,
      prop_mas.num_prop_mobile AS mobile,NVL(prop_mas.num_prop_discount, 0) AS discount,
      CASE WHEN usage.var_usagetype_code = 'RES' THEN prop_mas.num_prop_area ELSE NULL END AS resarea,
      CASE WHEN usage.var_usagetype_code = 'NRES' THEN prop_mas.num_prop_area ELSE NULL END AS nonresarea,
      0 AS resfloorids,0 AS nonresfloorids
      FROM prop.aoms_prop_mas prop_mas
      INNER JOIN prop.aoms_usagetype_mas usage ON usage.num_usagetype_id = prop_mas.num_prop_usagetypeid
      INNER JOIN prop.aoms_propertytype_mas propertytype ON propertytype.num_propertytype_id = prop_mas.num_prop_proptypeid
      INNER JOIN prop.aoms_zone_mas zonez ON zonez.num_zone_id = prop_mas.num_prop_zoneid
      INNER JOIN prop.aoms_ward_mas wa ON wa.num_ward_id = zonez.num_zone_wardid
      LEFT JOIN prop.aoms_consttype_mas consttype ON consttype.num_consttype_id = prop_mas.num_prop_consttypeid
      LEFT JOIN( SELECT * FROM ( SELECT a.*, ROW_NUMBER() OVER ( PARTITION BY a.num_prop_zoneid, a.var_prop_propno ORDER BY a.ROWID DESC ) AS rn
      FROM prop.aoms_propassess_mas a ) WHERE rn = 1 ) assess ON assess.num_prop_zoneid = prop_mas.num_prop_zoneid AND assess.var_prop_propno = prop_mas.var_prop_propno
      LEFT JOIN (SELECT * FROM ( SELECT b.*, ROW_NUMBER() OVER ( PARTITION BY b.num_bill_propid ORDER BY b.num_bill_billid DESC ) AS rn
      FROM prop.aoms_bill_mas b ) WHERE rn = 1 ) bill ON bill.num_bill_propid = prop_mas.num_propmas_propid
      LEFT JOIN ( SELECT bt.num_billtax_billmasid, 
      SUM( CASE WHEN bt.num_billtax_taxid = 481 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END ) AS num_assess_cptax,
      SUM( CASE WHEN bt.num_billtax_taxid = 482 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END ) AS num_assess_edutax,
      SUM( CASE WHEN bt.num_billtax_taxid = 484 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END ) AS num_assess_emptax,
      SUM( CASE WHEN bt.num_billtax_taxid = 483 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END ) AS num_assess_treetax,
      SUM( CASE WHEN bt.num_billtax_taxid = 490 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END ) AS num_assess_notfee,
      SUM( CASE WHEN bt.num_billtax_taxid = 491 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END ) AS num_assess_warfee,
      SUM( CASE WHEN bt.num_billtax_taxid = 510 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END ) AS num_assess_intfee,
      SUM( CASE WHEN bt.num_billtax_taxid = 497 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END ) AS num_assess_electric,
      SUM( CASE WHEN bt.num_billtax_taxid = 490 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END ) AS num_assess_notno,
      SUM( CASE WHEN bt.num_billtax_taxid = 512 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END ) AS num_assess_cleaning,
      SUM( CASE WHEN bt.num_billtax_taxid = 493 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END ) AS num_assess_fine,
      SUM( CASE WHEN bt.num_billtax_taxid = 494 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END ) AS num_assess_illegalfine
      FROM prop.aoms_billtax_det bt
      GROUP BY bt.num_billtax_billmasid ) taxdet ON taxdet.num_billtax_billmasid = bill.num_bill_billid
      LEFT JOIN ( SELECT * FROM ( SELECT bp.*, ROW_NUMBER() OVER ( PARTITION BY bp.num_billprint_propid ORDER BY bp.ROWID DESC ) AS rn
      FROM prop.aoms_billprint_mas bp ) WHERE rn = 1 ) billprint ON billprint.num_billprint_propid = prop_mas.num_propmas_propid
      LEFT JOIN ( SELECT * FROM ( SELECT r.*, ROW_NUMBER() OVER ( PARTITION BY r.num_rec_propid ORDER BY r.dat_rec_receiptdt DESC, r.var_rec_recno DESC ) AS rn
      FROM prop.aoms_rec_mas r ) WHERE rn = 1 ) rc ON rc.num_rec_propid = prop_mas.num_propmas_propid  
      
        WHERE prop_mas.var_prop_propno = (
          SELECT var_application_propertyno
          FROM (
              select var_appl_appno,var_application_propertyno from aorts_applicant_infodet 
              WHERE var_appl_appno = '${appNo}'
              AND num_appl_ulbid = '${ulbId}'
          )
      )
    `;
  }

    
  else if (serviceId === "3") {

    query = `
      SELECT
          var_ward_name prabhag_name,
          var_zone_name zonename,
          var_prop_ownersfnm || ' ' ||
          var_prop_ownersmnm || ' ' ||
          var_prop_ownerslnm owner3name,
          var_prop_propno propno,
          num_prop_zoneid zoneid,
          num_zone_wardid wardno,
          var_prop_buildnm address,
          'KJPONLINE' || '/' || getaccyear(SYSDATE) || '/' ||
          LPAD(prop.seq_RTSNoDues_ID.NEXTVAL, 5, '0') transcertinum,
          var_rec_recno recno,
          dat_rec_receiptdt receiptdt,
          var_rec_bookno bookno,
          (NVL(num_bill_tottax, 0) + NVL(num_prop_baltax, 0)) arrearsdemand,
          (NVL(num_billprint_ctotal_s1, 0) + NVL(num_billprint_ctotal_s2, 0))
          currentdemand,
          NVL(num_rec_btotal, 0) arrearscoll,
          (NVL(num_rec_ctotal_s1, 0) + NVL(num_rec_ctotal_s2, 0)) currentcoll,
          num_prop_mobile mobile,
          num_rec_totdiscamt discount,
          var_propertytype_name propertytype

      FROM prop.aoms_prop_mas

      INNER JOIN prop.aoms_propertytype_mas
          ON num_propertytype_id = num_prop_proptypeid

      LEFT JOIN prop.aoms_bill_mas
          ON num_bill_propid = num_propmas_propid
          AND num_bill_ulbid = num_prop_ulbid

      LEFT JOIN prop.aoms_billprint_mas
          ON num_bill_propid = num_billprint_propid
          AND num_billprint_ulbid = num_bill_ulbid

      LEFT JOIN prop.aoms_rec_mas
          ON num_rec_propid = num_propmas_propid

      INNER JOIN prop.aoms_zone_mas
          ON num_zone_id = num_prop_zoneid

      INNER JOIN prop.aoms_ward_mas
          ON num_ward_id = num_zone_wardid

      WHERE var_prop_propno = (
          SELECT var_application_propertyno
          FROM (
              SELECT var_application_propertyno
              FROM aorts_applicant_infodet
              WHERE var_appl_appno = '${appNo}'
                AND num_appl_serviceid = '${serviceId}'
                AND num_appl_ulbid = '${ulbId}'
              ORDER BY dat_application_insdate DESC
          )
          WHERE ROWNUM = 1
      )
    `;
  }


  // ============================================================
  // SERVICE ID = 43 OR 289
  // ============================================================
  else if (serviceId === "43" || serviceId === "289") {
    query = " select var_service_eng_name || '/' || var_service_mar_name servid,zonename zoneid, wardname, var_newtaxasses_appno appno, ";
    query += " var_propassess_appliname appliname, dat_newtaxasses_insdate appdate, var_newtaxasses_appliadd address, dat_applitrack_insdt authdate, VAR_NEWTAXASSES_JAVAKNO outno ";
    query += " from aorts_newtaxasses_mas ";
    query += " inner join aorts_service_def on num_service_serviceid = num_newtaxasses_servid ";
    query += " inner join prop.vw_zonemas on num_newtaxasses_zoneid = zoneid INNER JOIN aorts_applitracking_det ON var_applitrack_applno = var_newtaxasses_appno ";
    query += " where var_newtaxasses_appno = '" + appNo + "' and ulbid = '" + ulbId + "' ";
  }

  // ============================================================
  // SERVICE ID = 56, 291, 51, 100, 44
  // ============================================================
  else if (serviceId === "56" || serviceId === "291" || serviceId === "51" || serviceId === "100" || serviceId === "44") {
    query = "select var_service_eng_name || '/' || var_service_mar_name servid,zonename zoneid, wardname, ";
    query += " var_noduescert_appno appno, var_noduescert_appliname appliname,dat_noduescert_insdate appdate, var_noduescert_address address, ";
    query +=
      " case when var_noduescert_subcode is not null then var_noduescert_propno||'/'||var_noduescert_subcode else var_noduescert_propno end  propno, var_noduescert_subcode subcode,var_noduescert_owndtls owndtls, NUM_NODUESCERT_YEARTAX YEARTAX, dat_applitrack_insdt authdate, var_noduescert_javakno outno ";
    query += " from aorts_noduescert_mas";
    query += " inner join aorts_service_def on num_service_serviceid = num_noduescert_servid";
    query += " inner join prop.vw_zonemas on num_noduescert_zoneid = zoneid inner join aorts_applitracking_det on var_applitrack_applno=var_noduescert_appno and num_applitrack_stageid=3 ";
    query += " where var_noduescert_appno = '" + appNo + "' and ulbid = '" + ulbId + "' ";
  }

  // ============================================================
  // SERVICE ID = 4 OR 5
  // ============================================================
  else if (serviceId === "4" || serviceId === "5") {
    query = " SELECT var_service_eng_name || '/' || var_service_mar_name servid, ";
    query += " zonename zoneid, wardname, case when var_proptrans_subcode is not null then var_propassess_propno||'/'||var_proptrans_subcode else var_propassess_propno end propno, ";
    query += " var_proptrans_subcode subcode, var_proptrans_appno appno, ";
    query += " var_proptrans_landholder landholder, dat_proptrans_insdate appdate, ";
    query += " var_proptrans_structowner strucholder, ";
    query += " var_proptrans_oldownname ownername, var_proptrans_occupname occupname, ";
    query += " var_proptrans_areaofprop areaofprop, ";
    query += " var_proptrans_legalstatus legalstatus, var_proptrans_proptype proptype, ";
    query += " var_proptrans_address address, var_transfertype_name transfertype, ";
    query += " var_proptrans_newownname newownname, dat_applitrack_insdt authdate, VAR_PROPTRANS_JAVAKNO outno ";
    query += " FROM aorts_proptrans_mas ";
    query += " INNER JOIN aorts_service_def ";
    query += " ON num_service_serviceid = num_proptrans_servid ";
    query += " INNER JOIN prop.vw_zonemas ON num_proptrans_zoneid = zoneid ";
    query += " INNER JOIN prop.aoms_transfertype_mas ";
    query += " ON num_transfertype_id = num_proptrans_transtype  inner join aorts_applitracking_det on var_applitrack_applno=var_proptrans_appno and num_applitrack_stageid=3 ";
    query += " WHERE var_proptrans_appno = '" + appNo + "' ";
    query += " AND ulbid = '" + ulbId + "' ";
  }

  // ============================================================
  // SERVICE ID = 287 OR 46
  // ============================================================
  else if (serviceId === "287" || serviceId === "46") {
    query = " SELECT var_service_eng_name || '/' || var_service_mar_name servid, ";
    query += " zonename zoneid, wardname,case when var_taxexemption_subcode is not null then var_taxexemption_propno||'/'||var_taxexemption_subcode else var_taxexemption_propno end propno, ";
    query += " var_taxexemption_subcode subcode, var_taxexemption_appno appno, ";
    query += " var_taxexemption_landholder landholder, ";
    query += " dat_taxexemption_insdate appdate, ";
    query += " var_taxexemption_strucholder strucholder, ";
    query += " var_taxexemption_ownername ownername, ";
    query += " var_rebatetype_name exemptiontype, dat_applitrack_insdt authdate, VAR_TAXEXEMPTION_JAVAKNO outno ";
    query += " FROM aorts_taxexemption_mas ";
    query += " INNER JOIN aorts_service_def ";
    query += " ON num_service_serviceid = num_taxexemption_servid ";
    query += " INNER JOIN prop.vw_zonemas ON num_taxexemption_zoneid = zoneid ";
    query += " LEFT JOIN aorts_rebatetype_mas ";
    query += " ON num_rebatetype_id = var_taxexemption_exemptiontype ";
    query += " INNER JOIN aorts_applitracking_det on var_applitrack_applno=var_taxexemption_appno and num_applitrack_stageid=3 ";
    query += " WHERE var_taxexemption_appno = '" + appNo + "' ";
    query += " AND ulbid = '" + ulbId + "' ";
  }

  // ============================================================
  // SERVICE ID = 290
  // ============================================================
  else if (serviceId === "290") {
    query = " SELECT var_service_eng_name || '/' || var_service_mar_name servid, ";
    query += " zonename zoneid, wardname, var_propappeal_appno appno,";
    query += " var_propappeal_appliname appliname, dat_propappeal_insdate appdate,";
    query += " var_propappeal_address address, dat_applitrack_insdt authdate, VAR_PROPAPPEAL_JAVAKNO outno FROM aorts_tmcpropertyappeal_mas";
    query += " INNER JOIN aorts_tmcservice_def ON num_service_serviceid = num_propappeal_servid";
    query += " INNER JOIN prop.vw_zonemas ON num_propappeal_zoneid = zoneid inner join aorts_applitracking_det on var_applitrack_applno=var_propappeal_appno and num_applitrack_stageid=3 ";
    query += " where var_propappeal_appno = '" + appNo + "' and ulbid = '" + ulbId + "' ";
  }

  // ============================================================
  // SERVICE ID = 341
  // ============================================================
  else if (serviceId === "341") {
    query = " select OUTNO, AUTHDATE, CUSTNAME, CUSTADDRESS, YOUR, CONTEXTDATE, CUSTNO, SIZEOFORIGIN, ";
    query += " VENUEADDRESS, HOUSEHOLD, WTRCONSUMTION, FAMILYNO, WTRCONNAGREMNTDT, APRVNODT,";
    query += " MDFYPLNSIZ, ADITNMDFYSIZEDT from vw_chnginconsize ";
    query += " where appno = '" + appNo + "' and ULBID = '" + ulbId + "' ";
  }

  // ============================================================
  // SERVICE ID = 18
  // ============================================================
  else if (serviceId === "18") {
    query = " select OUTNO, AUTHDATE, CUSTMNAME, CUSTMADDRESS, YOUR, YOURDT, CUSTNO, NAMEOGHOLDER, ";
    query += " METRSIZE, VENUADDRESEVNT, HOUSEHOLD, AMMENDEDHOLDRNM, AMENDEDTRNSFRDT ";
    query += " from vw_wtrchnginowner ";
    query += " where APPNO = '" + appNo + "' and ULBID = '" + ulbId + "' ";
  }

  // ============================================================
  // SERVICE ID = 22
  // ============================================================
  else if (serviceId === "22") {
    query = " select OUTNO, AUTHDATE, CUSTMNAME, CUSTMADDRESS, YOUR, YOURDT, CUSTNO, METRSIZE, ";
    query += " VENUADDRESEVNT, HOUSEHOLD, REVISECATEGORY, RVISEDCTEGYDT ";
    query += " from vw_wtrchnginusg ";
    query += " where APPNO = '" + appNo + "' and ULBID = '" + ulbId + "' ";
  }

  // ============================================================
  // SERVICE ID = 27
  // ============================================================
  else if (serviceId === "27") {
    query = " select OUTNO, AUTHDATE, WTRCONNAME, MOBILENO, CUSTMADDRES, COMLTADDRESS, HOUSENO, ";
    query += " PRABHAGNO, WTRCUNSUPTION, NUMBRFAMILY, CONNAGREEMNTNODT, CATNODT, FAUSENTCONSIZE, ";
    query += " TWNTYFOURHR, MTRFAILURDT, METRRPRDT from vw_wtrfaultymtrcomln ";
    query += " where APPNO = '" + appNo + "' and ULBID = '" + ulbId + "' ";
  }

  // ============================================================
  // SERVICE ID = 26
  // ============================================================
  else if (serviceId === "26") {
    query = " select OUTNO, AUTHDATE, CUSTNAME, CUSTADDRESS, WORDNO, HOUSENO, PROPNO, WTRBILNO, ";
    query += " WTRBILRECORD, MRCHONWTRBILL, SOCITYWTRBIL, FULAMTRECIPTNO, PRABHGSAMITI, ";
    query += " PRABHGSAMITIDT, OUTSTDBLNCE from vw_wtrnodusecerti ";
    query += " where APPNO = '" + appNo + "' and ULBID = '" + ulbId + "' ";
  }

  // ============================================================
  // SERVICE ID = 24
  // ============================================================
  else if (serviceId === "24") {
    query = " select APPNO, OUTNO, AUTHDATE, NAMEADRESS, PLUMBLICSENO, RENEWLPERD, RENEWLPERDFRMDT, ";
    query += " RENEWLPERDTODT, APLIEMILID, APLIHOUSENO, LASTDTOFVALIDITYDT ";
    query += " from vw_wtrplumberlicense ";
    query += " where APPNO = '" + appNo + "' and ULBID = '" + ulbId + "' ";
  }

  // ============================================================
  // SERVICE ID = 21
  // ============================================================
  else if (serviceId === "21") {
    query = " select OUTNO, AUTHDATE, WTRCONNHOLDRNM, MOBNO, PLACEOFCONN, COMPLTADDRESS, HOUSENO, ";
    query += " PRABHAGNO, WTRUSAGE, NOFAMILY, WTRCONNAGRMNTDT, APROVDT, FOCENTCONNSIZE, ";
    query += " TWENTYFORHRDAY, RECONCTINGWTRCONNDT, BECOUSE, RMRK from vw_wtrrconnection ";
    query += " where APPNO = '" + appNo + "' and ULBID = '" + ulbId + "' ";
  }

  // ============================================================
  // SERVICE ID = 161
  // ============================================================
  else if (serviceId === "161") {
    query = " select OUTNO, AUTHDATE, WTRCONNHOLDRNM, MOBNO, PLACEOFCONN, COMPLTADDRESS, HOUSENO, ";
    query += " PRABHAGNO, WTRUSAGE, NOFAMILY, WTRCONNAGRMNTDT, APROVDT, FOCENTCONNSIZE, ";
    query += " TWENTYFORHRDAY, WTRCONNDT, INSTLMETRCONNDT, SUBCONNDT, SUBCONNME, DATOFTAPCUTTING, BECAUSE, RMRK from vw_wtrtempermntdisconn ";
    query += " where APPNO = '" + appNo + "' and ULBID = '" + ulbId + "' ";
  }

  // ============================================================
  // SERVICE ID = 28
  // ============================================================
  else if (serviceId === "28") {
    query = " select OUTNO, AUTHDATE, APLINAMME, APLIADRESS, YOUR, YOURDT, DOCWEREFOUND, STATCOMBINTN, ";
    query += " CONNBORKEN, PUNNATIVACTION ";
    query += " from vw_wtrunauthconncomplnt ";
    query += " where APPNO = '" + appNo + "' and ULBID = '" + ulbId + "' ";
  }

  // ============================================================
  // SERVICE ID = 29
  // ============================================================
  else if (serviceId === "29") {
    query = " select OUTNO, AUTHDATE, APLINAMME, APLIADRESS, YOUR, YOURDT, PROPERPRESSUR, MAINTAPPING, ";
    query += " WESTSTUCKMETR, SUPLYBNK, LOWDUETOSUTDOWN, DISRIBUTIONCHANL, COMPLNRESOLVED ";
    query += " from vw_wtrpresurecomplnt ";
    query += " where APPNO = '" + appNo + "' and ULBID = '" + ulbId + "' ";
  }

  // ============================================================
  // SERVICE ID = 30
  // ============================================================
  else if (serviceId === "30") {
    query = " select OUTNO, AUTHDATE, APLINAMME, APLIADRESS, YOUR, YOURDT, WTRSMPLCONNDT, WTRSMPLTESTINCONNDT, ";
    query += " CUSTNO, METRSIZE, VENUADDRSSMITNG, APROPRITWTERSMPLE, INPROPERWTRSMPLE ";
    query += " from vw_wtrqualitycomplnt ";
    query += " where APPNO = '" + appNo + "' and ULBID = '" + ulbId + "' ";
  }

  else if (["840", "841", "842", "843", "844", "845", "846","847","848"].includes(serviceId)) {
    query = " SELECT var_nocappli_applno AS APPLNO, dat_application_recieptdate AS RECEIPTDATE, ";
    query += " var_appliaction_recieptno AS RECEIPTNO, var_nocappli_certno AS CERTIFICATENO, ";
    query += " var_nocappli_fname || ' ' || var_nocappli_mname || ' ' || var_nocappli_lname AS APPLINAME, ";
    query += " var_nocappli_address AS APPLIADDRESS, num_nocappli_mobileno AS APPLIMOBILE, ";
    query += " num_nocappli_serviceid AS SERVICEID, var_service_eng_name AS SERVICEENGNAME, ";
    query += " var_service_mar_name AS SERVICEMARNAME, var_service_shrt_name AS SERVICESHORTNAME, ";
    query += " var_nocappli_nocdetails AS NOCDETAILS, var_nocappli_nocaddress AS NOCADDRESS, ";
    query += " dt_nocappli_insdt AS NOCINSDATE, dat_application_recieptdate AS APPLICATIONDATE ";
    query += " FROM aorts_nocapplication_def ";
    query += " INNER JOIN aorts_application_det ON var_application_appno = var_nocappli_applno ";
    query += " INNER JOIN aorts_service_def ON num_service_serviceid = num_nocappli_serviceid ";
    query += " WHERE var_application_appno = '" + appNo + "' ";
    query += " AND num_service_serviceid = '" + serviceId + "' ";
    query += " AND num_nocappli_ulbid = '" + ulbId + "' ";
  }

  // ============================================================
  // NO QUERY FOR SERVICE
  // ============================================================
  else {
    return [];
  }

  // console.log("Certificate Data Query:", query);

  const result = await executeQueryTMC(query);
  console.log("SQL query: ", query);
  console.log("SQL result: ", result);

  return result.rows || [];
};

// ============================================================
// GET RE-APPLY SERVICE DETAILS
// ============================================================
const getReApplyServiceDetailsRepo = async (serviceId) => {
  const query = `
     SELECT
      var_servmenu_pageurl,
      num_service_rate,
      var_service_eng_name
    FROM aorts_service_def
    inner join  aorts_servmenu_mas on num_servmenu_servid=num_service_serviceid
    WHERE num_service_serviceid = :serviceId
  `;

  const result = await executeQueryTMC(query, {
    serviceId,
  });

  return result.rows || [];
};


// ============================================================
// INSERT CERTIFICATE INTO aorts_appliCert_det (Your Custom Table)
// Matches CertificateInsert in DOTNET but uses your table
// ============================================================
const insertCertificateDocRepo = async (applino, userId, pdfBuffer) => {
  let connection;
  
  try {
    connection = await getConnectionTMC();
    
    const query = `
      INSERT INTO aorts_appliCert_det (
        num_cert_id,
        var_cert_applino,
        var_cert_docname,
        blob_cert_document,
        dat_cert_insdt,
        var_cert_insby
      ) VALUES (
        SEQ_AORTS_APPLICERT_DET.NEXTVAL,
        :applino,
        'CertificateORG',
        :pdfBuffer,
        SYSDATE,
        :userId
      )
    `;
    
    const result = await connection.execute(
      query,
      {
        applino,
        pdfBuffer,
        userId,
      },
      {
        autoCommit: true,
      }
    );
    
    return {
      success: true,
      rowsAffected: result.rowsAffected || 0,
    };
  } catch (error) {
    console.error("INSERT CERTIFICATE DOC REPO ERROR:", error);
    throw error;
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (err) {
        console.error("ERROR CLOSING CONNECTION:", err.message);
      }
    }
  }
};

// ============================================================
// UPDATE CERTIFICATE STATUS - Matches AppcertificateUpd in DOTNET
// Updates tracking status for Certificate Generated stage
// ============================================================
const updateCertificateStatusRepo = async (serviceId, applino, userId) => {
  let connection;
  
  try {
    connection = await getConnectionTMC();
    
    // Update tracking status for Certificate Generated stage (stageid = 4)
    const query = `
      UPDATE aorts_applitracking_det
      SET var_applitrack_status = 'Done',
          dat_applitrack_updt = SYSDATE,
          var_applitrack_updtby = :userId
      WHERE var_applitrack_applno = :applino
        AND num_applitrack_stageid = 4
    `;
    
    const result = await connection.execute(
      query,
      {
        applino,
        userId,
      },
      {
        autoCommit: true,
      }
    );
    
    return {
      success: true,
      rowsAffected: result.rowsAffected || 0,
    };
  } catch (error) {
    console.error("UPDATE CERTIFICATE STATUS REPO ERROR:", error);
    throw error;
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (err) {
        console.error("ERROR CLOSING CONNECTION:", err.message);
      }
    }
  }
};

// ============================================================
// GET CERTIFICATE FROM aorts_appliCert_det (Your Custom Table)
// ============================================================
const getCertificateDocRepo = async (applino) => {
  let connection;
  
  try {
    connection = await getConnectionTMC();
    
    const query = `
      SELECT
        num_cert_id AS certId,
        var_cert_applino AS applino,
        var_cert_docname AS docname,
        blob_cert_document AS filebytes,
        dat_cert_insdt AS insdt
      FROM aorts_appliCert_det
      WHERE var_cert_applino = :applino
        AND var_cert_docname = 'CertificateORG'
      ORDER BY dat_cert_insdt DESC
    `;
    
    const result = await connection.execute(
      query,
      {
        applino,
      },
      {
        outFormat: oracledb.OUT_FORMAT_OBJECT,
        fetchInfo: {
          FILEBYTES: {
            type: oracledb.BUFFER,
          },
        },
      }
    );
    
    const rows = result.rows || [];
    
    // Convert BLOB to base64 for JSON response
    for (const row of rows) {
      if (Buffer.isBuffer(row.FILEBYTES) && row.FILEBYTES.length > 0) {
        row.filebytes = row.FILEBYTES.toString("base64");
      } else {
        row.filebytes = null;
      }
      delete row.FILEBYTES;
    }
    
    return rows;
  } catch (error) {
    console.error("GET CERTIFICATE DOC REPO ERROR:", error);
    throw error;
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (err) {
        console.error("ERROR CLOSING CONNECTION:", err.message);
      }
    }
  }
};

// ============================================================
// GET DOCUMENT BY ID - Matches btnView_Click in DOTNET
// Fetches from ALL document tables
// ============================================================
const getDocumentByIdRepo = async (docId) => {
  let connection;
  
  try {
    connection = await getConnectionTMC();
    
    const query = `
      SELECT * FROM (
        SELECT
          ROWNUM AS docId,
          var_appverifdoc_applino AS applino,
          var_appverifdoc_docname AS docname,
          blob_appverifdoc_documentimg AS filebytes
        FROM prop.aoms_appverifdoc_det
        
        UNION ALL
        
        SELECT
          ROWNUM AS docId,
          var_appverifdoc_applino AS applino,
          var_appverifdoc_docname AS docname,
          blob_appverifdoc_documentimg AS filebytes
        FROM aorts_appverifdoc_det
        
        UNION ALL
        
        SELECT
          ROWNUM AS docId,
          var_cert_applino AS applino,
          var_cert_docname AS docname,
          blob_cert_document AS filebytes
        FROM aorts_appliCert_det
      ) WHERE docId = :docId
    `;
    
    const result = await connection.execute(
      query,
      {
        docId: Number(docId),
      },
      {
        outFormat: oracledb.OUT_FORMAT_OBJECT,
        fetchInfo: {
          FILEBYTES: {
            type: oracledb.BUFFER,
          },
        },
      }
    );
    
    const rows = result.rows || [];
    
    for (const row of rows) {
      if (Buffer.isBuffer(row.FILEBYTES) && row.FILEBYTES.length > 0) {
        row.filebytes = row.FILEBYTES.toString("base64");
      } else {
        row.filebytes = null;
      }
      delete row.FILEBYTES;
    }
    
    return rows;
  } catch (error) {
    console.error("GET DOCUMENT BY ID REPO ERROR:", error);
    throw error;
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (err) {
        console.error("ERROR CLOSING CONNECTION:", err.message);
      }
    }
  }
};

async function getBirthDeathApplicationPreviewRepo(appNo) {
  try {
    const sql = `
      SELECT
          -- Applicant details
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

          -- Birth/death details
          BD.NUM_BDOTHER_ID,
          BD.NUM_BDOTHER_SERVID,
          BD.NUM_BDOTHER_ULBID,
          BD.VAR_BDOTHER_APPNO,
          BD.VAR_BDOTHER_PURPOSE,
          BD.VAR_BDOTHER_REGNO,
          BD.VAR_BDOTHER_NAME,
          BD.VAR_BDOTHER_GENDER,
          BD.DATE_BDOTHER_DATE,
          BD.VAR_BDOTHER_MNAME,
          BD.VAR_BDOTHER_FNAME,
          BD.VAR_BDOTHER_CERTISSUETYPE,

          -- Online tracking details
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
          ON AD.VAR_APPLICATION_APPNO =
             COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP)
         AND AD.NUM_APPLICATION_SERVICEID = A.NUM_APPL_SERVICEID
         AND AD.NUM_APPLICATION_ULBID = A.NUM_APPL_ULBID

      LEFT JOIN AORTS_BDOTHER_MAS BD
          ON BD.VAR_BDOTHER_APPNO =
             COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP)
         AND BD.NUM_BDOTHER_SERVID = A.NUM_APPL_SERVICEID
         AND BD.NUM_BDOTHER_ULBID = A.NUM_APPL_ULBID

      LEFT JOIN ADMINS.AOMA_ONLTRACK_DET T
          ON T.VAR_ONLTRACK_APPLINO =
             COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP)
         AND T.NUM_ONLTRACK_ULBID = A.NUM_APPL_ULBID

      WHERE COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP) = :appNo
    `;

    console.log(
      "Repository: Fetch Birth/Death Application Preview",
      { appNo }
    );

    const result = await executeQueryTMC(sql, { appNo });

    if (!result.success) {
      throw result.error;
    }

    return result.rows || [];

  } catch (error) {
    console.error(
      "Error in getBirthDeathApplicationPreviewRepo:",
      error
    );
    throw error;
  }
}


module.exports = {
  getApplicationDetailsRepo,
  getApplicationDocumentsRepo,
  getAppealDetailsRepo,
  getApplicationCertificateRepo,
  getPaymentFlagRepo,
  checkPaymentRepo,
  getApplicationPaymentDetailsRepo,
  getApplicationStepsRepo,
  getCertificateDataRepo,
  getReApplyServiceDetailsRepo,
  insertCertificateDocRepo,
  updateCertificateStatusRepo,
  getCertificateDocRepo,
  getDocumentByIdRepo,
  getBirthDeathApplicationPreviewRepo,
};
