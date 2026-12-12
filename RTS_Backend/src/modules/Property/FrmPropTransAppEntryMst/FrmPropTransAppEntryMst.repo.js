const {
  executeQueryTMC
} = require("../../../db/queryExecutor");
const { executeProcedureTMC } = require("../../../db/procedureExecutor");
const { getConnectionTMC } = require("../../../config/db");
const oracledb = require("oracledb");

async function getServices(ulbId) {
  const query = `
    SELECT DISTINCT servicemname, serviceid 
    FROM prop.vw_subservice 
    WHERE serviceid IN (322, 321) 
      AND ulbid = :ulbId
  `;
  const result = await executeQueryTMC(query, { ulbId });
  console.log("result: ", result);
  return result;
}

async function getSubServices(ulbId, serviceId) {
  const query = `
    SELECT DISTINCT subservmname, subservid 
    FROM prop.vw_subservice 
    WHERE ulbid = :ulbId AND serviceid = :serviceId
  `;
  return await executeQueryTMC(query, { ulbId, serviceId });
}

async function getReadableData(ulbId, propNo) {
  const query = `
    SELECT var_prop_propno propno,
           num_propmas_propid PropId, 
           var_prop_ownersfnm || ' ' || var_prop_ownersmnm || ' ' || var_prop_ownerslnm AS existing_owner,
           var_prop_ocpfnm || ' ' || var_prop_ocpmnm || ' ' || var_prop_ocplnm AS existing_occupier,
           var_prop_roadname || ' ' || var_prop_buildnm AS address, 
           var_usagetype_name usagetype, 
           NVL(num_prop_ratable,0) ratable_value,
           NVL(num_prop_baltax, 0) + NVL(num_bill_tottax,0) total_tax,
           wardname, 
           var_consttype_name consttype_name, 
           num_prop_area prop_area
    FROM prop.aoms_prop_mas  
    INNER JOIN prop.aoms_usagetype_mas ON num_prop_usagetypeid = num_usagetype_id 
    INNER JOIN prop.aoms_bill_mas ON num_bill_ulbid = num_prop_ulbid AND num_bill_propid = num_propmas_propid 
    INNER JOIN prop.vw_zonemas ON zoneid = num_prop_zoneid 
    INNER JOIN prop.aoms_consttype_mas ON num_consttype_id = num_prop_consttypeid
    INNER JOIN prop.aoms_block_mas ON num_block_id = num_prop_blockno  
    WHERE var_prop_propno = :propNo AND num_prop_ulbid = :ulbId
  `;
  return await executeQueryTMC(query, { propNo, ulbId });
}

async function getPropUsage(ulbId, propNo) {
  const query = `
    SELECT num_propmas_propid, var_prop_propno, num_prop_ulbid, 
           num_prop_usagetypeid, num_prop_usagesubtypeid, num_prop_area 
    FROM prop.vw_propdata 
    WHERE num_prop_ulbid = :ulbId AND var_prop_propno = :propNo
  `;
  return await executeQueryTMC(query, { ulbId, propNo });
}

async function getDocuments(ulbId, subServId) {
  const query = `
    SELECT docid, documentmname 
    FROM prop.vw_subdocument 
    WHERE ulbid = :ulbId AND subservid = :subServId 
    ORDER BY docid
  `;
  return await executeQueryTMC(query, { ulbId, subServId });
}

async function getChargesDtls(
  ulbId,
  subServId,
  usageTypeId,
  usageSubTypeId,
  area,
) {
  const query = `
    SELECT chargid, chargname, chargvalue, valuetype, servicerate_maxamt 
    FROM prop.vw_service_rate_mas 
    WHERE ulbid = :ulbId 
      AND subservid = :subServId 
      AND (usagetype = :usageTypeId OR usagetype = 0) 
      AND (usagesubtype = :usageSubTypeId OR usagesubtype = 0)
  `;
  return await executeQueryTMC(query, {
    ulbId,
    subServId,
    usageTypeId,
    usageSubTypeId,
  });
}

async function getPendingTax(ulbId, propNo) {
  const query = `
    SELECT NVL(num_bill_tottax, 0) + NVL(num_prop_baltax, 0) AS totalamt
    FROM prop.aoms_prop_mas
    INNER JOIN prop.aoms_bill_mas ON num_bill_propid = num_propmas_propid AND num_bill_ulbid = num_prop_ulbid
    WHERE var_prop_propno = :propNo AND num_prop_ulbid = :ulbId
  `;
  return await executeQueryTMC(query, { ulbId, propNo });
}

async function insertApplication(params) {
  const sql = `
    BEGIN
      aorts_PropstransAppliEntry_ins_pre(
        :in_UserId, :in_ULBID, :in_corpid, :in_PropID, :in_AppliName, :in_ServiceID, :in_SubServiceID, :in_rtsServiceID,
        :in_newownfname, :in_newownmname, :in_newownlname, :in_newocpfname, :in_newocpmname, :in_newocplname,
        :in_PurchaseValue, :in_Doclist, :in_Chargeslist, :IN_Address, :in_source, :in_orderno, :in_remark, :in_zoneid,
        :Out_errorCode, :Out_ErrorMsg, :Out_DocStr, :Out_appno
      );
    END;
  `;

  const binds = {
    in_UserId: {
      val: params.userId,
      type: oracledb.STRING,
      dir: oracledb.BIND_IN,
    },
    in_ULBID: {
      val: Number(params.ulbId),
      type: oracledb.NUMBER,
      dir: oracledb.BIND_IN,
    },
    in_corpid: {
      val: Number(params.corpId),
      type: oracledb.NUMBER,
      dir: oracledb.BIND_IN,
    },
    in_PropID: {
      val: Number(params.propId),
      type: oracledb.NUMBER,
      dir: oracledb.BIND_IN,
    },
    in_AppliName: {
      val: params.applicantName,
      type: oracledb.STRING,
      dir: oracledb.BIND_IN,
    },
    in_ServiceID: {
      val: Number(params.serviceId),
      type: oracledb.NUMBER,
      dir: oracledb.BIND_IN,
    },
    in_SubServiceID: {
      val: Number(params.subServiceId),
      type: oracledb.NUMBER,
      dir: oracledb.BIND_IN,
    },
    in_rtsServiceID: {
      val: Number(params.rtsServiceId),
      type: oracledb.NUMBER,
      dir: oracledb.BIND_IN,
    },
    in_newownfname: {
      val: params.newOwnerFname,
      type: oracledb.STRING,
      dir: oracledb.BIND_IN,
    },
    in_newownmname: {
      val: params.newOwnerMname,
      type: oracledb.STRING,
      dir: oracledb.BIND_IN,
    },
    in_newownlname: {
      val: params.newOwnerLname,
      type: oracledb.STRING,
      dir: oracledb.BIND_IN,
    },
    in_newocpfname: {
      val: params.newOccpFname,
      type: oracledb.STRING,
      dir: oracledb.BIND_IN,
    },
    in_newocpmname: {
      val: params.newOccpMname,
      type: oracledb.STRING,
      dir: oracledb.BIND_IN,
    },
    in_newocplname: {
      val: params.newOccpLname,
      type: oracledb.STRING,
      dir: oracledb.BIND_IN,
    },
    in_PurchaseValue: {
      val: Number(params.purchaseVal || 0),
      type: oracledb.NUMBER,
      dir: oracledb.BIND_IN,
    },
    in_Doclist: {
      val: params.docString || "",
      type: oracledb.STRING,
      dir: oracledb.BIND_IN,
    },
    in_Chargeslist: {
      val: params.chargesString || "",
      type: oracledb.STRING,
      dir: oracledb.BIND_IN,
    },
    IN_Address: {
      val: params.address,
      type: oracledb.STRING,
      dir: oracledb.BIND_IN,
    },
    in_source: { val: null, type: oracledb.STRING, dir: oracledb.BIND_IN },
    in_orderno: {
      val: params.orderNo || "",
      type: oracledb.STRING,
      dir: oracledb.BIND_IN,
    },
    in_remark: {
      val: params.remark || "",
      type: oracledb.STRING,
      dir: oracledb.BIND_IN,
    },
    in_zoneid: {
      val: params.zoneId ? Number(params.zoneId) : null,
      type: oracledb.NUMBER,
      dir: oracledb.BIND_IN,
    },
    Out_errorCode: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
    Out_ErrorMsg: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 5000,
    },
    Out_DocStr: {
      dir: oracledb.BIND_OUT,
      type: oracledb.STRING,
      maxSize: 5000,
    },
    Out_appno: { dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 5000 },
  };

  const result = await executeProcedureTMC({ sql, binds });
  console.log("result: ", result);
  console.log("binds: ", binds);
  if (!result.success) throw new Error(result.error);
  return result.outBinds;
}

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
  console.log("Karjat binds: ", binds)

  if (!result.success) {
    throw new Error(result.error);
  }

  return result.outBinds;
}

async function updateServAppliDocBlob(params) {
  const { appliId, detailId, docId, fileBuffer } = params;
  let connection;
  try {
    connection = await getConnectionTMC();
    const buffer =
      fileBuffer && fileBuffer.length > 0
        ? Buffer.from(fileBuffer)
        : Buffer.alloc(1);

    const query = `
      UPDATE prop.aoms_ServAppliDoc_det 
      SET blo_servapplidoc_image = :blobParam 
      WHERE num_servapplidoc_id = :detailId 
        AND num_servapplidoc_servappliid = :appliId 
        AND num_servapplidoc_docid = :docId
    `;

    const binds = {
      blobParam: {
        val: buffer,
        type: oracledb.BUFFER,
        dir: oracledb.BIND_IN,
        maxSize: buffer.length,
      },
      detailId: Number(detailId),
      appliId: Number(appliId),
      docId: Number(docId),
    };

    const result = await connection.execute(query, binds, { autoCommit: true });
    return { success: true, rowsAffected: result.rowsAffected };
  } catch (error) {
    console.error("updateServAppliDocBlob Error:", error);
    throw error;
  } finally {
    if (connection) await connection.close();
  }
}

async function insertAppDocDetBlob(params) {
  const { corpId, serviceId, appNo, docType, documentId, fileBuffer } = params;
  let connection;
  try {
    connection = await getConnectionTMC();
    const buffer =
      fileBuffer && fileBuffer.length > 0
        ? Buffer.from(fileBuffer)
        : Buffer.alloc(1);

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

    const binds = {
      corpId: Number(corpId),
      serviceId: Number(serviceId),
      appNo: String(appNo),
      docType: String(docType),
      documentId: Number(documentId),
      docBuffer: {
        val: buffer,
        type: oracledb.BUFFER,
        dir: oracledb.BIND_IN,
        maxSize: buffer.length,
      },
    };

    const result = await connection.execute(query, binds, { autoCommit: true });
    return { success: true, rowsAffected: result.rowsAffected };
  } catch (error) {
    console.error("insertAppDocDetBlob Error:", error);
    throw error;
  } finally {
    if (connection) await connection.close();
  }
}

module.exports = {
  getServices,
  getSubServices,
  getReadableData,
  getPropUsage,
  getDocuments,
  getChargesDtls,
  getPendingTax,
  insertApplication,
  insertKarjatModule,
  updateServAppliDocBlob,
  insertAppDocDetBlob,
};
