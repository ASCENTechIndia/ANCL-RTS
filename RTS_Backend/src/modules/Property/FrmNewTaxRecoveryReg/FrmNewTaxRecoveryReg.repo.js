const { executeQueryTMC } = require("../../../db/queryExecutor");
const { executeProcedureTMC } = require("../../../db/procedureExecutor");

const oracledb = require("oracledb");

async function getNOCPurposeList() {
  const query = `
    SELECT
      var_nocpurpose_id,
      var_nocpurpose_name
    FROM fire.aofr_nocpurpose_mas
  `;

  return await executeQueryTMC(query, {});
}

async function getWardList(ulbID) {
  let query = "";

  if (["1670", "4"].includes(String(ulbID))) {
    query = `
      SELECT
        var_ward_name,
        num_ward_id
      FROM prop.aoms_ward_mas
      WHERE num_ward_ulbid = :ulbID
        AND var_ward_activeflag = 'Y'
      ORDER BY num_ward_orderby
    `;
  } else if (String(ulbID) === "2") {
    query = `
      SELECT DISTINCT
        wardname,
        wardid
      FROM prop.vw_ward_mas
      WHERE ulbid = :ulbID
        AND wardid <> '1281'
      ORDER BY wardname
    `;
  } else {
    query = `
      SELECT DISTINCT
        wardname,
        wardid
      FROM prop.vw_ward_mas
      WHERE ulbid = :ulbID
      ORDER BY wardname
    `;
  }

  return await executeQueryTMC(query, { ulbID });
}

// 2. Get Usage Type
async function getUsageTypeList() {
  const query = `
    SELECT
      var_usagetype_name,
      num_usagetype_id
    FROM prop.aoms_usagetype_mas
    ORDER BY num_usagetype_id
  `;

  return await executeQueryTMC(query, {});
}

// 3. Get Construction Type
async function getConstructionTypeList() {
  const query = `
    SELECT
      var_consttype_name,
      num_consttype_id
    FROM prop.aoms_consttype_mas
    ORDER BY num_consttype_id
  `;

  return await executeQueryTMC(query, {});
}

// 4. Get User Mobile Number
async function getUserMobileNumber(userUniqueId, ulbID) {
  const query = `
    SELECT
      num_user_mobileno
    FROM aorts_user_def
    WHERE num_user_uniqueid = :userUniqueId
      AND num_user_ulbID = :ulbID
  `;

  return await executeQueryTMC(query, {
    userUniqueId,
    ulbID,
  });
}

// 5. Get Water Sewerage Type
async function getWaterSewerageTypeList() {
  const query = `
    SELECT
      var_wtsewarage_name,
      num_wtsewarage_id
    FROM aorts_watersewaragertype_def
  `;

  return await executeQueryTMC(query, {});
}

async function getPrefilledApplicantDetails(params) {
  const { corpId, serviceId, userId, ulbID, appNo } = params;

  let query = `
    SELECT
      a.num_appl_id,
      a.num_appl_corpid,
      a.num_appl_serviceid,
      a.var_appl_appno,
      a.var_appl_userid,
      a.var_appl_firstname,
      a.var_appl_mfirstname,
      a.var_appl_middlename,
      a.var_appl_mmiddlename,
      a.var_appl_lastname,
      a.var_appl_mlastname,
      a.var_appl_mobno,
      a.var_appl_aadharno,
      a.var_appl_email,
      a.var_appl_address,
      a.var_appl_maddress,
      a.var_appl_purpose,
      a.var_appl_mpurpose,
      a.var_applicant_uiqueno,
      a.dat_application_insdate,
      a.num_application_zoneid,
      a.num_application_wardno,
      a.var_application_propertyno,
      a.num_application_propertyusage AS propertyusage,
      a.var_application_sellername AS sellername,
      a.var_application_transfertowhom AS transfertowhom,
      a.dat_application_agreementdate AS agreementdate,
      a.num_applicant_wtsewrgtypeid,
      a.NUM_APPLICANT_FIRENOCPURPOSEID,
      a.var_appl_appnotemp,
      a.var_bdother_certissuetype
    FROM view_applicant_infodet a
    WHERE a.num_appl_corpid = :corpId
      AND a.num_appl_serviceid = :serviceId
      AND a.var_appl_userid = :userId
      AND a.num_appl_ulbid = :ulbID
  `;

  const binds = {
    corpId,
    serviceId,
    userId,
    ulbID,
  };

  if (!appNo || String(appNo).trim() === "") {
    query += ` AND a.var_appl_appno IS NULL `;
  } else {
    query += ` AND a.var_appl_appno = :appNo `;
    binds.appNo = appNo;
  }

  return await executeQueryTMC(query, binds);
}

// 8. Insert New Tax Application
async function insertNewTaxApplication(params) {
  const {
    ulbID,
    corpId,
    serviceId,
    userId,
    firstName,
    firstNameM,
    middleName,
    middleNameM,
    lastName,
    lastNameM,
    mobileNo,
    aadharNo,
    email,
    address,
    addressM,
    purpose,
    purposeM,
    zoneId,
    wardNo,
    propertyNo,
    mode,
    propertyUsage,
    sellerName,
    transferToWhom,
    agreementDate,
    appNo,
    wtsewrgtypeid,
    nocpurposeid,
    regiNo,
    uniqueNo,
    appSource,
    deliveryFlag,
    oldstr,
  } = params;

  const sql = `
    BEGIN
      aorts_applicant_info_ins_new(
        :in_ulbid,
        :in_corpid,
        :in_serviceid,
        :in_userid,
        :in_firstname,
        :in_firstnameM,
        :in_middlename,
        :in_middlenameM,
        :in_lastname,
        :in_lastnameM,
        :in_mobileno,
        :in_adharno,
        :in_email,
        :in_address,
        :in_addressM,
        :in_purpose,
        :in_purposeM,
        :in_zoneid,
        :in_wardno,
        :in_propertyno,
        :in_mode,
        :in_PropertyUsage,
        :in_SellerName,
        :in_TransferToWhom,
        :in_AgreementDate,
        :in_AppNo,
        :in_wtsewrgtypeid,
        :in_nocpurposeid,
        :in_RegiNo,
        :in_UniqueNo,
        :in_appsource,
        :in_deliveryflag,
        :in_str,
        :out_AppNo,
        :out_errcode,
        :out_ErrMsg
      );
    END;
  `;

  const inputNumber = (value) => {
    if (value === null || value === undefined || value === "") {
      return {
        val: null,
        type: oracledb.NUMBER,
        dir: oracledb.BIND_IN,
      };
    }

    const num = Number(value);

    if (!Number.isFinite(num)) {
      throw new Error(`Invalid numeric bind value: ${value}`);
    }

    return {
      val: num,
      type: oracledb.NUMBER,
      dir: oracledb.BIND_IN,
    };
  };

  const inputString = (value) => ({
    val: value === null || value === undefined || value === "" ? null : String(value),
    type: oracledb.STRING,
    dir: oracledb.BIND_IN,
  });

  const inputDate = (value) => {
    if (!value) {
      return {
        val: null,
        type: oracledb.DB_TYPE_DATE,
        dir: oracledb.BIND_IN,
      };
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      throw new Error("Invalid Agreement Date");
    }

    return {
      val: date,
      type: oracledb.DB_TYPE_DATE,
      dir: oracledb.BIND_IN,
    };
  };

  const binds = {
    in_ulbid: inputNumber(ulbID),
    in_corpid: inputNumber(corpId),
    in_serviceid: inputNumber(serviceId),
    in_userid: inputNumber(userId),

    in_firstname: inputString(firstName),
    in_firstnameM: inputString(firstNameM),
    in_middlename: inputString(middleName),
    in_middlenameM: inputString(middleNameM),
    in_lastname: inputString(lastName),
    in_lastnameM: inputString(lastNameM),

    in_mobileno: inputNumber(mobileNo),
    in_adharno: inputString(aadharNo),
    in_email: inputString(email),
    in_address: inputString(address),
    in_addressM: inputString(addressM),
    in_purpose: inputString(purpose),
    in_purposeM: inputString(purposeM),

    in_zoneid: inputNumber(zoneId),
    in_wardno: inputNumber(wardNo),
    in_propertyno: inputString(propertyNo),
    in_mode: inputNumber(mode),
    in_PropertyUsage: inputNumber(propertyUsage),
    in_SellerName: inputString(sellerName),
    in_TransferToWhom: inputString(transferToWhom),
    in_AgreementDate: inputDate(agreementDate),
    in_AppNo: inputString(appNo),

    in_wtsewrgtypeid: inputNumber(wtsewrgtypeid),
    in_nocpurposeid: inputNumber(nocpurposeid),

    in_RegiNo: inputString(regiNo),
    in_UniqueNo: inputString(uniqueNo),
    in_appsource: inputString(appSource),
    in_deliveryflag: inputString(deliveryFlag),
    in_str: inputString(oldstr),

    out_AppNo: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 50,
    },

    out_errcode: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },

    out_ErrMsg: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 500,
    },
  };

  console.log("binds: ", binds);

  const result = await executeProcedureTMC({ sql, binds });

  console.log("Result: ", result)

  if (!result.success) {
    throw new Error(result.error);
  }

  return result.outBinds;
}

// 9. Insert Karjat Module Application
async function insertKarjatModule(params) {
  const { userId, flag, requeststr, requestdtlsstr } = params;

  const sql = `
    BEGIN
      prop.aoms_AppliEnrty_karjat_ins(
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

  const inputString = (value) => ({
    val: value === null || value === undefined ? "" : String(value),
    type: oracledb.STRING,
    dir: oracledb.BIND_IN,
  });

  const binds = {
    in_UserId: inputString(userId),
    in_appliflag: inputString(flag),
    in_applidata: inputString(requeststr),
    in_applidtlsdata: inputString(requestdtlsstr),

    out_ErrorCode: {
      dir: oracledb.BIND_OUT,
      type: oracledb.NUMBER,
    },

    out_ErrorMsg: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 500,
    },

    out_str: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 500,
    },
  };

  const result = await executeProcedureTMC({ sql, binds });

    console.log("Karjat Result: ", result)

  if (!result.success) {
    throw new Error(result.error);
  }

  return result.outBinds;
}

async function getCorporationCode(ulbID) {
  const sql = `
        SELECT var_corporation_code AS corporation_code
        FROM admins.aoma_corporation_mas
        WHERE 1=1
        AND num_corporation_id = :ulbID
    `;

  const binds = {
    ulbID: Number(ulbID),
  };

  const result = await executeQueryTMC(sql, binds);

  console.log("Corporation Query Result:", result);

  return result;
}

async function updateAMCNoDuesAmount({ appNo, payAmount, ulbID }) {
  const sql = `
        UPDATE aorts.aorts_application_det
        SET num_application_amount = :payAmount
        WHERE var_application_appno = :appNo
        AND num_application_ulbid = :ulbID
    `;

  const binds = {
    payAmount: Number(payAmount),
    appNo: String(appNo),
    ulbID: Number(ulbID),
  };

  return await executeQueryTMC(sql, binds);
}

async function getAMCNoDuesApplicationDetails({ appNo, serviceId, ulbID }) {
  const sql = `
        SELECT
            a.var_application_appno AS appno,
            b.var_application_propertyno AS propertyno,
            b.dat_application_insdate AS applidate,
            w.wardname AS wardname,
            a.num_application_amount AS amount
        FROM aorts_application_det a
        INNER JOIN aorts_applicant_infodet b
            ON b.var_appl_appno = a.var_application_appno
            AND b.num_appl_ulbid = a.num_application_ulbid
        INNER JOIN aorts_user_def c
            ON c.num_user_uniqueid = a.var_application_userid
        LEFT JOIN prop.vw_ward_mas w
            ON w.ulbid = a.num_application_ulbid
            AND w.wardid = a.num_application_zoneid
        WHERE a.var_application_appno = :appNo
        AND a.num_application_serviceid = :serviceId
        AND a.num_application_ulbid = :ulbID
        ORDER BY a.var_application_appno DESC
    `;

  const binds = {
    appNo: String(appNo),
    serviceId: Number(serviceId),
    ulbID: Number(ulbID),
  };

  return await executeQueryTMC(sql, binds);
}

async function searchBNDRecords({ serviceId, registrationNo, bndDate, fatherName, motherName }) {
  let sql = "";
  let conditions = ["1=1"];
  const binds = {};

  if (Number(serviceId) === 15) {
    sql = `
            SELECT
                uniqueno AS uniqueNo,
                num_death_regno AS regno,
                var_death_name AS name,
                CASE
                    WHEN var_death_gender = 'M' THEN 'Male'
                    ELSE 'Female'
                END AS gender,
                dat_death_deathdate AS BNDdate,
                var_death_monthername AS mothername,
                var_death_fathername AS fathername,
                num_death_noofcopies AS copies
            FROM birthdeath.aobd_death_def bd
            WHERE 1=1
        `;

    if (registrationNo) {
      conditions.push("num_death_regno = :registrationNo");
      binds.registrationNo = registrationNo;
    }

    if (bndDate) {
      conditions.push("TRUNC(dat_death_deathdate) = TO_DATE(:bndDate, 'YYYY-MM-DD')");
      binds.bndDate = bndDate;
    }

    if (fatherName) {
      conditions.push("var_death_fathername LIKE :fatherName");
      binds.fatherName = `%${fatherName}%`;
    }

    if (motherName) {
      conditions.push("var_death_monthername LIKE :motherName");
      binds.motherName = `%${motherName}%`;
    }
  } else if (Number(serviceId) === 14) {
    sql = `
            SELECT
                uniqueno AS uniqueNo,
                num_birth_regno AS regno,
                var_birth_name AS name,
                CASE
                    WHEN var_birth_gender = 'M' THEN 'Male'
                    ELSE 'Female'
                END AS gender,
                dat_birth_birthdate AS BNDdate,
                var_birth_monthername AS mothername,
                var_birth_fathername AS fathername,
                num_birth_noofcopies AS copies
            FROM birthdeath.aobd_birth_def bd
            WHERE 1=1
        `;

    if (registrationNo) {
      conditions.push("num_birth_regno = :registrationNo");
      binds.registrationNo = registrationNo;
    }

    if (bndDate) {
      conditions.push("TRUNC(dat_birth_birthdate) = TO_DATE(:bndDate, 'YYYY-MM-DD')");
      binds.bndDate = bndDate;
    }

    if (fatherName) {
      conditions.push("var_birth_fathername LIKE :fatherName");
      binds.fatherName = `%${fatherName}%`;
    }

    if (motherName) {
      conditions.push("var_birth_monthername LIKE :motherName");
      binds.motherName = `%${motherName}%`;
    }
  }

  sql += ` AND ${conditions.slice(1).join(" AND ")}`;

  return await executeQueryTMC(sql, binds);
}

async function getPreviewAssessmentCertData(propNo) {
  const query = `
    SELECT
      prop_mas.num_prop_srno AS sr_no,
      prop_mas.num_prop_prop AS prop,
      prop_mas.num_prop_zoneid AS zoneid,
      wa.var_ward_name AS prabhag_name,
      wa.var_ward_name AS wardname,
      prop_mas.var_prop_propno AS prop_no,
      prop_mas.var_prop_oldhouseno AS OldPropNo,
      wa.num_ward_id AS ward_no,
      prop_mas.var_prop_roadname AS road_name,
      prop_mas.num_prop_surveyno AS surveno,
      prop_mas.num_prop_resrv AS ratable,
      prop_mas.num_prop_hissano AS hissano,
      prop_mas.num_prop_legal AS legal,
      prop_mas.var_prop_buildnm AS build_nm,
      prop_mas.num_prop_rate AS rate,
      consttype.var_consttype_name AS const_type,
      propertytype.var_propertytype_name AS property_type,
      prop_mas.num_prop_area AS area,
      prop_mas.num_prop_constyear AS const_year,
      prop_mas.var_prop_houseno AS houseno,
      prop_mas.var_prop_flatno AS flatno,
      prop_mas.var_prop_ownersfnm AS owners_fnm,
      prop_mas.var_prop_ownersmnm AS owners_mnm,
      prop_mas.var_prop_ownerslnm AS owners_lnm,
      prop_mas.var_prop_ocpfnm AS ocp_fnm,
      prop_mas.var_prop_ocpmnm AS ocp_mnm,
      prop_mas.var_prop_ocplnm AS ocp_lnm,
      consttype.var_consttype_name AS constr_usg,
      0 AS unit,
      zonez.num_zone_id AS var_zone_zoneid,
      NVL(taxdet.num_assess_cptax, 0) AS num_assess_cptax,
      NVL(taxdet.num_assess_edutax, 0) AS num_assess_edutax,
      NVL(taxdet.num_assess_emptax, 0) AS num_assess_emptax,
      NVL(taxdet.num_assess_treetax, 0) AS num_assess_treetax,
      0 AS num_assess_othertax,
      NVL(taxdet.num_assess_notfee, 0) AS num_assess_notfee,
      NVL(taxdet.num_assess_warfee, 0) AS num_assess_warfee,
      NVL(taxdet.num_assess_intfee, 0) AS num_assess_intfee,
      0 AS num_assess_etc,
      '' AS var_assess_wardprop,
      NVL(taxdet.num_assess_electric, 0) AS num_assess_electric,
      NVL(taxdet.num_assess_notno, 0) AS num_assess_notno,
      NVL(taxdet.num_assess_cleaning, 0) AS num_assess_cleaning,
      NVL(taxdet.num_assess_fine, 0) AS num_assess_fine,
      NVL(taxdet.num_assess_illegalfine, 0) AS num_assess_illegalfine,
      assess.num_prop_annualrent AS annualrent,
      TRIM(prop_mas.var_prop_ownersfnm || ' ' || prop_mas.var_prop_ownersmnm || ' ' || prop_mas.var_prop_ownerslnm) AS fullname,
      0 AS transcertinum,
      rc.var_rec_recno AS recno,
      rc.dat_rec_receiptdt AS receiptdt,
      rc.var_rec_bookno AS bookno,
      (NVL(prop_mas.num_prop_baltax, 0) + NVL(bill.num_bill_tottax, 0)) AS arrearsdemand,
      (NVL(billprint.num_billprint_ctotal_s1, 0) + NVL(billprint.num_billprint_ctotal_s2, 0)) AS currentdemand,
      0 AS arrearscoll,
      (NVL(rc.num_rec_ctotal_s1, 0) + NVL(rc.num_rec_ctotal_s2, 0)) AS currentcoll,
      prop_mas.num_prop_mobile AS mobile,
      NVL(prop_mas.num_prop_discount, 0) AS discount,
      CASE WHEN usage.var_usagetype_code = 'RES' THEN prop_mas.num_prop_area ELSE NULL END AS resarea,
      CASE WHEN usage.var_usagetype_code = 'NRES' THEN prop_mas.num_prop_area ELSE NULL END AS nonresarea,
      0 AS resfloorids,
      0 AS nonresfloorids
    FROM prop.aoms_prop_mas prop_mas
    INNER JOIN prop.aoms_usagetype_mas usage ON usage.num_usagetype_id = prop_mas.num_prop_usagetypeid
    INNER JOIN prop.aoms_propertytype_mas propertytype ON propertytype.num_propertytype_id = prop_mas.num_prop_proptypeid
    INNER JOIN prop.aoms_zone_mas zonez ON zonez.num_zone_id = prop_mas.num_prop_zoneid
    INNER JOIN prop.aoms_ward_mas wa ON wa.num_ward_id = zonez.num_zone_wardid
    LEFT JOIN prop.aoms_consttype_mas consttype ON consttype.num_consttype_id = prop_mas.num_prop_consttypeid
    LEFT JOIN (
      SELECT * FROM (
        SELECT a.*, ROW_NUMBER() OVER (PARTITION BY a.num_prop_zoneid, a.var_prop_propno ORDER BY a.ROWID DESC) AS rn
        FROM prop.aoms_propassess_mas a
      ) WHERE rn = 1
    ) assess ON assess.num_prop_zoneid = prop_mas.num_prop_zoneid AND assess.var_prop_propno = prop_mas.var_prop_propno
    LEFT JOIN (
      SELECT * FROM (
        SELECT b.*, ROW_NUMBER() OVER (PARTITION BY b.num_bill_propid ORDER BY b.num_bill_billid DESC) AS rn
        FROM prop.aoms_bill_mas b
      ) WHERE rn = 1
    ) bill ON bill.num_bill_propid = prop_mas.num_propmas_propid
    LEFT JOIN (
      SELECT bt.num_billtax_billmasid,
        SUM(CASE WHEN bt.num_billtax_taxid = 481 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END) AS num_assess_cptax,
        SUM(CASE WHEN bt.num_billtax_taxid = 482 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END) AS num_assess_edutax,
        SUM(CASE WHEN bt.num_billtax_taxid = 484 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END) AS num_assess_emptax,
        SUM(CASE WHEN bt.num_billtax_taxid = 483 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END) AS num_assess_treetax,
        SUM(CASE WHEN bt.num_billtax_taxid = 490 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END) AS num_assess_notfee,
        SUM(CASE WHEN bt.num_billtax_taxid = 491 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END) AS num_assess_warfee,
        SUM(CASE WHEN bt.num_billtax_taxid = 510 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END) AS num_assess_intfee,
        SUM(CASE WHEN bt.num_billtax_taxid = 497 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END) AS num_assess_electric,
        SUM(CASE WHEN bt.num_billtax_taxid = 490 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END) AS num_assess_notno,
        SUM(CASE WHEN bt.num_billtax_taxid = 512 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END) AS num_assess_cleaning,
        SUM(CASE WHEN bt.num_billtax_taxid = 493 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END) AS num_assess_fine,
        SUM(CASE WHEN bt.num_billtax_taxid = 494 THEN NVL(bt.num_billtax_billamt_s1, 0) + NVL(bt.num_billtax_billamt_s2, 0) ELSE 0 END) AS num_assess_illegalfine
      FROM prop.aoms_billtax_det bt
      GROUP BY bt.num_billtax_billmasid
    ) taxdet ON taxdet.num_billtax_billmasid = bill.num_bill_billid
    LEFT JOIN (
      SELECT * FROM (
        SELECT bp.*, ROW_NUMBER() OVER (PARTITION BY bp.num_billprint_propid ORDER BY bp.ROWID DESC) AS rn
        FROM prop.aoms_billprint_mas bp
      ) WHERE rn = 1
    ) billprint ON billprint.num_billprint_propid = prop_mas.num_propmas_propid
    LEFT JOIN (
      SELECT * FROM (
        SELECT r.*, ROW_NUMBER() OVER (PARTITION BY r.num_rec_propid ORDER BY r.dat_rec_receiptdt DESC, r.var_rec_recno DESC) AS rn
        FROM prop.aoms_rec_mas r
      ) WHERE rn = 1
    ) rc ON rc.num_rec_propid = prop_mas.num_propmas_propid
    WHERE prop_mas.var_prop_propno = :propNo
  `;

  return await executeQueryTMC(query, { propNo: String(propNo).trim() });
}

async function getPreviewNoDueCertData(propNo) {
  const query = `
    SELECT
      var_ward_name AS prabhag_name,
      var_zone_name AS zonename,
      var_prop_ownersfnm || ' ' || var_prop_ownersmnm || ' ' || var_prop_ownerslnm AS owner3name,
      var_prop_propno AS propno,
      num_prop_zoneid AS zoneid,
      num_zone_wardid AS wardno,
      var_prop_buildnm AS address,
      0 AS transcertinum,
      var_rec_recno AS recno,
      dat_rec_receiptdt AS receiptdt,
      var_rec_bookno AS bookno,
      (NVL(num_bill_tottax, 0) + NVL(num_prop_baltax, 0)) AS arrearsdemand,
      (NVL(num_billprint_ctotal_s1, 0) + NVL(num_billprint_ctotal_s2, 0)) AS currentdemand,
      NVL(num_rec_btotal, 0) AS arrearscoll,
      (NVL(num_rec_ctotal_s1, 0) + NVL(num_rec_ctotal_s2, 0)) AS currentcoll,
      num_prop_mobile AS mobile,
      num_rec_totdiscamt AS discount,
      var_propertytype_name AS propertytype
    FROM prop.aoms_prop_mas
    INNER JOIN prop.aoms_propertytype_mas ON num_propertytype_id = num_prop_proptypeid
    LEFT JOIN prop.aoms_bill_mas ON num_bill_propid = num_propmas_propid AND num_bill_ulbid = num_prop_ulbid
    LEFT JOIN prop.aoms_billprint_mas ON num_bill_propid = num_billprint_propid AND num_billprint_ulbid = num_bill_ulbid
    LEFT JOIN prop.aoms_rec_mas ON num_rec_propid = num_propmas_propid
    INNER JOIN prop.aoms_zone_mas ON num_zone_id = num_prop_zoneid
    INNER JOIN prop.aoms_ward_mas ON num_ward_id = num_zone_wardid
    WHERE var_prop_propno = :propNo
  `;

  return await executeQueryTMC(query, { propNo: String(propNo).trim() });
}

async function getApplicationPreviewDataRepo(appNo, ulbId, serviceId) {
  try {
    const baseSql = `
      SELECT
        A.NUM_APPL_ID,
        A.NUM_APPL_CORPID,
        A.NUM_APPL_ULBID,
        A.NUM_APPL_SERVICEID,
        COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP) AS APPLICATION_NO,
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
        A.VAR_APPLICATION_SELLERNAME,
        A.VAR_APPLICATION_TRANSFERTOWHOM,
        A.DAT_APPLICATION_AGREEMENTDATE,

        S.VAR_SERVICE_ENG_NAME,
        S.VAR_SERVICE_DISPLAYNAME,

        AD.VAR_APPLICATION_STATUS,
        AD.VAR_APPLIACTION_RECIEPTNO,
        AD.DAT_APPLICATION_RECIEPTDATE,
        AD.VAR_APPLICATION_REMARK,
        W.VAR_WARD_NAME AS ZONE_NAME
      FROM AORTS_APPLICANT_INFODET A
      INNER JOIN AORTS_SERVICE_DEF S
        ON S.NUM_SERVICE_SERVICEID = A.NUM_APPL_SERVICEID
      LEFT JOIN AORTS_APPLICATION_DET AD
        ON AD.VAR_APPLICATION_APPNO =
           COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP)
       AND AD.NUM_APPLICATION_SERVICEID = A.NUM_APPL_SERVICEID
       AND AD.NUM_APPLICATION_ULBID = A.NUM_APPL_ULBID
      LEFT JOIN PROP.AOMS_WARD_MAS W
        ON W.NUM_WARD_ID = A.NUM_APPLICATION_ZONEID
      WHERE COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP) = :appNo
    `;

    const base = await executeQueryTMC(baseSql, { appNo });
    if (!base.success) throw base.error;

    console.log("baseSql: ", baseSql);

    const application = base.rows?.[0] || null;
    if (!application) return null;

    return { application };
  } catch (error) {
    console.error("getApplicationPreviewDataRepo error:", error);
    throw error;
  }
}

async function getPropTransferPreviewDataRepo(appNo, ulbId) {
  try {
    const baseSql = `
      SELECT
        A.NUM_APPL_ID,
        A.NUM_APPL_CORPID,
        A.NUM_APPL_ULBID,
        A.NUM_APPL_SERVICEID,
        COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP) AS APPLICATION_NO,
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
        S.VAR_SERVICE_ENG_NAME,
        S.VAR_SERVICE_DISPLAYNAME,
        AD.VAR_APPLICATION_STATUS,
        AD.VAR_APPLIACTION_RECIEPTNO,
        W.VAR_WARD_NAME AS ZONE_NAME
      FROM AORTS_APPLICANT_INFODET A
      INNER JOIN AORTS_SERVICE_DEF S
        ON S.NUM_SERVICE_SERVICEID = A.NUM_APPL_SERVICEID
      LEFT JOIN AORTS_APPLICATION_DET AD
        ON AD.VAR_APPLICATION_APPNO = COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP)
       AND AD.NUM_APPLICATION_SERVICEID = A.NUM_APPL_SERVICEID
       AND AD.NUM_APPLICATION_ULBID = A.NUM_APPL_ULBID
      LEFT JOIN PROP.AOMS_WARD_MAS W
        ON W.NUM_WARD_ID = A.NUM_APPLICATION_ZONEID
      WHERE COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP) = :appNo
    `;
    const base = await executeQueryTMC(baseSql, { appNo });
    if (!base.success) throw base.error;
    const application = base.rows?.[0];
    if (!application) return null;

    let transfer = null;
    try {
      const transferSql = `
        SELECT
          var_servappli_applino          AS APPLI_NO,
          dat_servappli_applidt          AS APPLI_DATE,
          num_servappli_propid           AS PROP_ID,
          var_servappli_applicantName    AS APPLICANT_NAME,
          num_servappli_subserviceid     AS SUBSERVICE_ID,
          num_servappli_purchasevalue    AS PURCHASE_VALUE,
          var_servappli_oldownfname      AS OLD_OWN_FNAME,
          var_servappli_oldownmname      AS OLD_OWN_MNAME,
          var_servappli_oldownlname      AS OLD_OWN_LNAME,
          var_servappli_newownfname      AS NEW_OWN_FNAME,
          var_servappli_newownmname      AS NEW_OWN_MNAME,
          var_servappli_newownlname      AS NEW_OWN_LNAME,
          var_servappli_oldocpfname      AS OLD_OCP_FNAME,
          var_servappli_oldocpmname      AS OLD_OCP_MNAME,
          var_servappli_oldocplname      AS OLD_OCP_LNAME,
          var_servappli_newocpfname      AS NEW_OCP_FNAME,
          var_servappli_newocpmname      AS NEW_OCP_MNAME,
          var_servappli_newocplname      AS NEW_OCP_LNAME
        FROM prop.aoms_ServAppli_mas
        WHERE var_servappli_applino = :appNo
      `;
      const t = await executeQueryTMC(transferSql, { appNo });
      if (t.success && t.rows?.[0]) transfer = t.rows[0];
    } catch (e) {
      console.warn("transfer-detail fetch skipped:", e.message);
    }

    let propNo = application.VAR_APPLICATION_PROPERTYNO;
    
    if (!propNo && transfer?.PROP_ID) {
      try {
        const propNoSql = `
          SELECT var_prop_propno AS PROPNO
          FROM prop.aoms_prop_mas
          WHERE num_propmas_propid = :propId
            AND num_prop_ulbid = :ulbId
        `;
        const pn = await executeQueryTMC(propNoSql, {
          propId: transfer.PROP_ID,
          ulbId: Number(ulbId),
        });
        if (pn.success && pn.rows?.[0]) {
          propNo = pn.rows[0].PROPNO;
          application.VAR_APPLICATION_PROPERTYNO = propNo;
        }
      } catch (e) {
        console.warn("propno lookup failed:", e.message);
      }
    }

    let property = null;
    if (propNo) {
      const propertySql = `
        SELECT var_prop_propno                                AS PROPNO,
              num_propmas_propid                             AS PROPID,
              var_prop_ownersfnm || ' ' || var_prop_ownersmnm || ' ' || var_prop_ownerslnm
                                                              AS EXISTING_OWNER,
              var_prop_ocpfnm  || ' ' || var_prop_ocpmnm  || ' ' || var_prop_ocplnm
                                                              AS EXISTING_OCCUPIER,
              var_prop_roadname || ' ' || var_prop_buildnm   AS ADDRESS,
              var_usagetype_name                             AS USAGETYPE,
              NVL(num_prop_ratable,0)                        AS RATABLE_VALUE,
              NVL(num_prop_baltax,0) + NVL(num_bill_tottax,0) AS TOTAL_TAX,
              wardname                                       AS WARDNAME,
              var_consttype_name                             AS CONSTTYPE_NAME,
              num_prop_area                                  AS PROP_AREA
        FROM prop.aoms_prop_mas
        INNER JOIN prop.aoms_usagetype_mas
          ON num_prop_usagetypeid = num_usagetype_id
        INNER JOIN prop.aoms_bill_mas
          ON num_bill_ulbid  = num_prop_ulbid
        AND num_bill_propid = num_propmas_propid
        INNER JOIN prop.vw_zonemas
          ON zoneid = num_prop_zoneid
        INNER JOIN prop.aoms_consttype_mas
          ON num_consttype_id = num_prop_consttypeid
        INNER JOIN prop.aoms_block_mas
          ON num_block_id = num_prop_blockno
        WHERE var_prop_propno = :propNo
          AND num_prop_ulbid  = :ulbId
      `;
      const prop = await executeQueryTMC(propertySql, {
        propNo,
        ulbId: Number(ulbId),
      });
      if (prop.success && prop.rows?.[0]) {
        property = prop.rows[0];
      }
    }

    console.log("Final Repo Output:", { application, property, transfer });
    return { application, property, transfer };
  } catch (error) {
    console.error("getPropTransferPreviewDataRepo error:", error);
    throw error;
  }
}

async function getPropertyAppealPreviewDataRepo(appNo, ulbId) {
  try {
    const baseSql = `
      SELECT
        A.NUM_APPL_ID,
        A.NUM_APPL_CORPID,
        A.NUM_APPL_ULBID,
        A.NUM_APPL_SERVICEID,
        COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP) AS APPLICATION_NO,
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
        A.DAT_APPLICATION_INSDATE,
        A.NUM_APPLICATION_ZONEID,
        A.VAR_APPLICATION_PROPERTYNO,
        S.VAR_SERVICE_ENG_NAME,
        S.VAR_SERVICE_DISPLAYNAME,
        AD.VAR_APPLICATION_STATUS,
        AD.VAR_APPLIACTION_RECIEPTNO,
        W.VAR_WARD_NAME AS ZONE_NAME
      FROM AORTS_APPLICANT_INFODET A
      INNER JOIN AORTS_SERVICE_DEF S
        ON S.NUM_SERVICE_SERVICEID = A.NUM_APPL_SERVICEID
      LEFT JOIN AORTS_APPLICATION_DET AD
        ON AD.VAR_APPLICATION_APPNO =
           COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP)
       AND AD.NUM_APPLICATION_SERVICEID = A.NUM_APPL_SERVICEID
       AND AD.NUM_APPLICATION_ULBID = A.NUM_APPL_ULBID
      LEFT JOIN PROP.AOMS_WARD_MAS W
        ON W.NUM_WARD_ID = A.NUM_APPLICATION_ZONEID
      WHERE COALESCE(A.VAR_APPL_APPNO, A.VAR_APPL_APPNOTEMP) = :appNo
    `;
    const base = await executeQueryTMC(baseSql, { appNo });
    if (!base.success) throw base.error;
    const application = base.rows?.[0];
    if (!application) return null;

    let appeal = null;
    try {
      const appealSql = `
        SELECT
          P.NUM_PROPAPPEL_ID                AS PROPAPPEL_ID,
          P.VAR_PROPAPPEL_APPLIFNAME        AS APPLI_FNAME,
          P.VAR_PROPAPPEL_APPLIMNAME        AS APPLI_MNAME,
          P.VAR_PROPAPPELL_APPLILNAME       AS APPLI_LNAME,
          P.VAR_PROPAPPEL_MOBILENO          AS MOBILE_NO,
          P.VAR_PROPAPPEL_EMAIL             AS EMAIL,
          P.VAR_PROPAPPEL_ADHARNO           AS AADHAR_NO,
          P.VAR_PROPAPPEL_TELEPHNO          AS TELEPH_NO,
          P.VAR_PROPAPPEL_OBJETOWHAT        AS OBJETOWHAT_ID,
          P.NUM_PROPAPPELL_BILLTAXNO        AS BILL_TAX_NO,
          P.VAR_PROPAPPEL_PROPADDRES        AS PROP_ADDRESS,
          P.VAR_PROPAPPEL_OWNENGFNAME       AS OWN_ENG_FNAME,
          P.VAR_PROPAPPEL_OWNENGMNAME       AS OWN_ENG_MNAME,
          P.VAR_PROPAPPELL_OWNENGLNAME      AS OWN_ENG_LNAME,
          P.VAR_PROPAPPEL_OWNMARFNAME       AS OWN_MAR_FNAME,
          P.var_propappel_ownmarmname      AS OWN_MAR_MNAME,
          P.VAR_PROPAPPELL_OWNMARLNAME      AS OWN_MAR_LNAME,
          P.VAR_PROPAPPEL_OBJETIONDESC      AS OBJ_DESC,
          P.DATE_PROPAPPEL_TAXDATE          AS TAX_DATE,
          P.NUM_PROPAPPEL_USAGTYPE          AS USAGTYPE_ID,
          P.NUM_PROPAPPEL_USAGSUBTYPE       AS USAGSUBTYPE_ID,
          P.VAR_PROPAPPEL_AREACONSTRUCT     AS AREA_CONSTRUCT,
          P.VAR_PROPAPPEL_ANNUALTAXABLE     AS ANNUAL_TAXABLE,
          P.VAR_PROPAPPEL_TAXABLE           AS TAXABLE,
          P.VAR_PROPAPPEL_PROPNO            AS PROP_NO,
          P.VAR_PROPAPPEL_RTSNO             AS RTS_NO,
          P.DAT_PROPAPPEL_INSDATE           AS INS_DATE,
          O.VAR_OBJECTION_NAME              AS OBJETOWHAT_NAME
        FROM AORTS_PROPERTYAPPEL_MAS P
        LEFT JOIN AORTS_OBJECTION_MAS O
          ON O.NUM_OBJECTION_ID = P.VAR_PROPAPPEL_OBJETOWHAT
        WHERE P.VAR_PROPAPPEL_RTSNO = :appNo
      `;
      const a = await executeQueryTMC(appealSql, { appNo });
      if (a.success && a.rows?.[0]) appeal = a.rows[0];
    } catch (e) {
      console.warn("property-appeal fetch skipped:", e.message);
    }

    return { application, appeal };
  } catch (error) {
    console.error("getPropertyAppealPreviewDataRepo error:", error);
    throw error;
  }
}

module.exports = {
  getNOCPurposeList,
  getWardList,
  getUsageTypeList,
  getConstructionTypeList,
  getUserMobileNumber,
  getWaterSewerageTypeList,
  getPrefilledApplicantDetails,
  insertNewTaxApplication,
  insertKarjatModule,
  getCorporationCode,
  updateAMCNoDuesAmount,
  getAMCNoDuesApplicationDetails,
  executeProcedureTMC,
  searchBNDRecords,
  getPreviewAssessmentCertData,
  getPreviewNoDueCertData,
  getApplicationPreviewDataRepo,
  getPropTransferPreviewDataRepo,
  getPropertyAppealPreviewDataRepo
};
