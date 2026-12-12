// FrmWaterRegister.jsx
import React, { useState, useEffect, useRef, useMemo } from "react";
import { FormikProvider, Form, useFormik } from "formik";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  Card, CardContent, CardHeader, CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import Swal from "sweetalert2";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { useAuth } from "@/context/AuthContext";
import config from "@/utils/config";
import useBilingualTranslation from "@/utils/useBilingualTranslation";

const initialValues = {
  zoneId: "",
  serviceType: "",
  consumerNo: "",
  disconType: "",
  reason: "",
  usageType: "",
  tariffRate: "",
  newConSize: "",
  remark: "",
  consumerAddr: "",
  ownName: "",
  propNo: "",
  tarriff: "",
  currConnsize: "",
  existUsage: "",
  lblWard: "",
  lblZone: "",
  lblBlock: "",
  lblPTN: "",
  lblConAddress: "",
  lblOwnerName: "",
  lblUsageType: "",
  lblExisttraRate: "",
  lblCurConsize: "",
  firstName: "",
  middleName: "",
  lastName: "",
  address: "",
  firstNameMr: "",
  middleNameMr: "",
  lastNameMr: "",
  addressMr: "",
  reasonMar: "",
  remarkMar: "",
};

const SERVICE_FIELD_MAP = {
  "19":  { disconType: false, reason: false, reasonMar: false, usageType: true, tariffRate: true, newConSize: true,  remark: true, remarkMar: true },
  "21":  { disconType: false, reason: false, reasonMar: false, usageType: true, tariffRate: true, newConSize: true,  remark: true, remarkMar: true },
  "22":  { disconType: false, reason: false, reasonMar: false, usageType: true, tariffRate: true, newConSize: true,  remark: true, remarkMar: true },
  "196": { disconType: true,  reason: true,  reasonMar: true,  usageType: false, tariffRate: false, newConSize: false, remark: true, remarkMar: true },
};

const DEFAULT_FIELD_VISIBILITY = {
  disconType: true,
  reason: true,
  reasonMar: true,
  usageType: true,
  tariffRate: true,
  newConSize: true,
  remark: true,
  remarkMar: true,
};

const col = (row, upper, lower) => row?.[upper] ?? row?.[lower] ?? "";

const FrmWaterRegister = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, token } = useAuth();
  const isFirstRender = useRef(true);

  const locationState = location.state || {};

  const ulbId       = locationState.ulbId       ?? user?.ulbId       ?? sessionStorage.getItem("ulbID");
  const userId      = locationState.userId      ?? user?.userId      ?? sessionStorage.getItem("UserUniqueId");
  const deptId      = locationState.deptId      ?? sessionStorage.getItem("DepartmentId");
  const serviceId   = locationState.serviceId   ?? sessionStorage.getItem("ServiceId");
  const serviceName = locationState.serviceName ?? sessionStorage.getItem("ServEngName");
  const appNo       = locationState.appNo       ?? sessionStorage.getItem("AppNo");
  const mode        = locationState.mode        ?? Number(sessionStorage.getItem("Mode") || 0);
  const corpId      = locationState.corpId      ?? sessionStorage.getItem("CorpId");

  const isViewMode = mode === 4;

  const BASE_URL = import.meta.env.VITE_BASE_URL;
  const API = `${BASE_URL}/api/FrmWaterRegister`;
  const isManualEntryUlb =
    Array.isArray(config.connSearchUlbs) &&
    config.connSearchUlbs.map(Number).includes(Number(ulbId));

  const showSearchButton = !isManualEntryUlb;

  const authHeaders = useMemo(() => ({
    Authorization: `Bearer ${token || localStorage.getItem("token")}`,
    "Content-Type": "application/json",
  }), [token]);

  const post = (path, body)   => axios.post(`${API}${path}`, body, { headers: authHeaders });
  const get  = (path, params) => axios.get(`${API}${path}`, { params, headers: authHeaders });
  const unwrap = (res) => res?.data?.data?.data ?? res?.data?.data ?? [];

  const [loading, setLoading]     = useState(false);
  const [searching, setSearching] = useState(false);
  const [pageTitle, setPageTitle] = useState(serviceName || "Water Registration");
  const [servCode, setServCode]   = useState("");

  const [zoneIdList, setZoneIdList]           = useState([]);
  const [serviceTypeList, setServiceTypeList] = useState([]);
  const [disconTypeList, setDisconTypeList]   = useState([]);
  const [usageTypeList, setUsageTypeList]     = useState([]);
  const [existUsageList, setExistUsageList]   = useState([]);
  const [newConSizeList, setNewConSizeList]   = useState([]);
  const [currConSizeList, setCurrConSizeList] = useState([]);

  const initialServiceValue = useMemo(() => {
    if (!serviceId) return "";
    const inList = serviceTypeList.some(
      (s) => String(col(s, "NUM_SERVICE_SERVICEID", "num_service_serviceid")) === String(serviceId)
    );
    return inList || serviceTypeList.length === 0 ? String(serviceId) : "";
  }, [serviceId, serviceTypeList]);

  const computedInitialValues = useMemo(
    () => ({ ...initialValues, serviceType: initialServiceValue }),
    [initialServiceValue]
  );

  const formik = useFormik({
    initialValues: computedInitialValues,
    enableReinitialize: true,
    onSubmit: async (values) => {
      await handleSubmit(values);
    },
  });

  const { handleTranslationChange } = useBilingualTranslation(formik);
  const { values, handleChange, setFieldValue, resetForm, setSubmitting } = formik;

  useEffect(() => {
    if (!serviceTypeList.length) return;
    if (!values.serviceType) return;
    const match = serviceTypeList.find(
      (s) => String(col(s, "NUM_SERVICE_SERVICEID", "num_service_serviceid")) === String(values.serviceType)
    );
    setServCode(match?.SERVCODE || match?.servCode || "");
  }, [serviceTypeList, values.serviceType]);

  const showDisconPanel = !servCode ? true : servCode !== "CDC";

  const fieldVisibility =
    SERVICE_FIELD_MAP[String(values.serviceType)] ?? DEFAULT_FIELD_VISIBILITY;

  const fetchAllData = async () => {
    try {
      const [zonesRes, servicesRes, disconRes, usageRes, sizesRes] = await Promise.all([
        post("/get-ward-list", { ulbID: Number(ulbId) }),
        post("/get-service-list", {
          ulbID: Number(ulbId),
          ...(Number(mode) !== 4 && deptId ? { departmentId: Number(deptId) } : {}),
          mode: Number(mode),
        }),
        post("/get-disconnection-types", {}),
        post("/get-usage-types", { ulbID: Number(ulbId) }),
        post("/get-connection-sizes", { ulbID: Number(ulbId) }),
      ]);

      const zones  = unwrap(zonesRes);
      const svc    = unwrap(servicesRes);
      const discon = unwrap(disconRes);
      const usage  = unwrap(usageRes);
      const sizes  = unwrap(sizesRes);

      setZoneIdList(zones);
      setServiceTypeList(svc);
      setDisconTypeList(discon);
      setUsageTypeList(usage);
      setExistUsageList(usage);
      setNewConSizeList(sizes);
      setCurrConSizeList(sizes);

      if (isViewMode && appNo) prefill(appNo);
    } catch (err) {
      console.error("Error loading dropdowns:", err);
      Swal.fire({
        text: err.response?.data?.message || "Failed to load dropdown data",
        confirmButtonColor: "#1e3a8a",
      });
    }
  };

  useEffect(() => {
    if (!ulbId || !isFirstRender.current) return;
    isFirstRender.current = false;
    fetchAllData();
  }, [ulbId]);

  const prefill = async (applicationNo) => {
    try {
      const res = await post("/get-water-register-prefill", { appliNo: applicationNo });
      const d = res?.data?.data?.data;
      if (d) applyPrefill(d);
    } catch (e) {
      console.error("Prefill failed", e);
    }
  };

  const applyPrefill = (d) => {
    setFieldValue("serviceType", String(d.serviceId ?? serviceId ?? ""));
    setFieldValue("consumerNo",  d.consumerNo ?? "");
    setFieldValue("disconType",  String(d.disconnectionId ?? ""));
    setFieldValue("reason",      d.reason ?? "");
    setFieldValue("usageType",   String(d.usageId ?? ""));
    setFieldValue("tariffRate",  d.tariffRate ?? "");
    setFieldValue("newConSize",  String(d.connectionSizeId ?? ""));
    setFieldValue("remark",      d.remark ?? "");
  };

  const fetchConnectionDetails = async (consumerNo) => {
    const value = consumerNo?.trim();

    if (!value) {
      Swal.fire({ text: "Please enter Consumer No.", confirmButtonColor: "#1e3a8a" });
      return;
    }

    setSearching(true);
    Swal.fire({
      text: "Loading...",
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      didOpen: () => Swal.showLoading(),
    });

    try {
      const response = await get("/connection-details", {
        consumerNo: value,
        userId,
        ulbId: Number(ulbId),
      });

      const payload = response?.data?.data;
      const details = payload?.connectionOwners;
      const errors  = payload?.errors;

      if (!details) {
        Swal.fire({
          text:
            errors?.[0]?.detail ||
            response?.data?.message ||
            `Connection not found for ${value}`,
          confirmButtonColor: "#1e3a8a",
        });
        return;
      }

      const owner   = details.owner      || "";
      const address = (details.address   || "").trim();
      const usage   = details.usage_type || "";

      const usageMatch = usageTypeList.find(
        (item) =>
          String(col(item, "VAR_USAGETYPE_NAME", "var_usagetype_name"))
            .trim().toLowerCase() === String(usage).trim().toLowerCase()
      );

      const sizeMatch = currConSizeList.find(
        (item) =>
          String(col(item, "VAR_CONNSIZE_NAME", "var_connsize_name"))
            .trim().toLowerCase() === String(details.connsize_size ?? "").trim().toLowerCase()
      );

      const zoneMatch = zoneIdList.find(
        (item) =>
          String(col(item, "WARDNAME", "wardname"))
            .trim().toLowerCase() === String(details.zone_name || "").trim().toLowerCase()
      );

      setFieldValue("consumerNo",      details.connno || value);
      setFieldValue("lblWard",         details.ward_name     || "");
      setFieldValue("lblZone",         details.zone_name     || "");
      setFieldValue("lblBlock",        details.block_name    || "");
      setFieldValue("lblPTN",          details.conn_ptnno    || "");
      setFieldValue("lblConAddress",   address);
      setFieldValue("lblOwnerName",    owner);
      setFieldValue("lblUsageType",    usage);
      setFieldValue("lblExisttraRate", details.rate != null ? String(details.rate) : "");
      setFieldValue("lblCurConsize",   details.connsize_size != null ? String(details.connsize_size) : "");

      setFieldValue("consumerAddr", address);
      setFieldValue("ownName",      owner);
      setFieldValue("tarriff",      details.rate != null ? String(details.rate) : "");
      setFieldValue(
        "existUsage",
        usageMatch ? String(col(usageMatch, "NUM_USAGETYPE_ID", "num_usagetype_id")) : ""
      );
      setFieldValue(
        "currConnsize",
        sizeMatch ? String(col(sizeMatch, "NUM_CONNSIZE_ID", "num_connsize_id")) : ""
      );

      if (zoneMatch) {
        setFieldValue("zoneId", String(col(zoneMatch, "WARDID", "wardid")));
      }

      Swal.close();
      Swal.fire({
        icon: "success",
        text: "Connection details fetched successfully.",
        timer: 1200,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error("Connection Details Error:", error);
      Swal.fire({
        icon: "error",
        text:
          error?.response?.data?.message ||
          error?.response?.data?.error ||
          "Unable to fetch connection details.",
      });
    } finally {
      setSearching(false);
    }
  };

  const validateFields = (values) => {
    const show = (msg) => { Swal.fire({ text: msg, confirmButtonColor: "#1e3a8a" }); return false; };

    if (!values.zoneId || values.zoneId === "0") return show("Select valid Zone from the list");
    if (!values.serviceType)                     return show("Select valid Service from the list");

    if (isManualEntryUlb) {
      if (!values.consumerAddr?.trim()) return show("Please Enter Consumer Address");
      if (!values.ownName?.trim())      return show("Please Enter Owner Name");
      if (!values.propNo?.trim())       return show("Please Enter Property No");
      if (!values.tarriff?.trim())      return show("Please Enter Tarriff Rate");
      if (!values.currConnsize || values.currConnsize === "0") return show("Select valid Connection Size");
      if (!values.existUsage  || values.existUsage  === "0")   return show("Select valid Usage Type");
    } else {
      if (!values.consumerNo?.trim()) return show("Please Enter Consumer No");
    }

    if (!values.firstName?.trim())    return show("First Name can not be blank");
    if (!values.middleName?.trim())   return show("Middle Name can not be blank");
    if (!values.lastName?.trim())     return show("Last Name can not be blank");
    if (!values.firstNameMr?.trim())  return show("First Name Marathi can not be blank");
    if (!values.middleNameMr?.trim()) return show("Middle Name Marathi can not be blank");
    if (!values.lastNameMr?.trim())   return show("Last Name Marathi can not be blank");
    if (!values.address?.trim())      return show("Address can not be blank");
    if (!values.addressMr?.trim())    return show("Address Marathi can not be blank");
    if (!values.remark?.trim())       return show("Please Enter Remark");

    return true;
  };

  const extractAppNo = (msg) => {
    if (!msg) return "";
    const s = String(msg);
    if (s.includes(":")) {
      const parts = s.split(":");
      const candidate = parts[parts.length - 1].trim();
      if (candidate) return candidate;
    }
    return s;
  };

  const handleSubmit = async (values) => {
    if (!validateFields(values)) return;
    setLoading(true);
    setSubmitting(true);

    Swal.fire({
      title: "",
      text: "Submitting Application...",
      allowOutsideClick: false,
      showConfirmButton: false,
      didOpen: () => Swal.showLoading(),
    });

    try {
      const inStr = isManualEntryUlb
        ? [
            values.ward ?? "", values.zone ?? "", values.block ?? "",
            values.consumerAddr, values.ownName, values.propNo,
            values.tarriff, values.currConnsize, values.existUsage,
          ].join("$")
        : "";

      const savePayload = {
        userId,
        wtregId: 0,
        servId: values.serviceType,
        consNo: values.consumerNo?.trim() || "",
        disConId: values.disconType ? Number(values.disconType) : null,
        reason: values.reason?.trim() || "",
        usageTypeId: values.usageType ? Number(values.usageType) : null,
        tarifRate: values.tariffRate ? Number(values.tariffRate) : null,
        connSize: values.newConSize ? Number(values.newConSize) : null,
        remark: values.remark?.trim() || "",
        ulbid: Number(ulbId),
        zoneId: Number(values.zoneId),
        source: config.source,
        ownerName: isManualEntryUlb ? values.ownName?.trim() : values.lblOwnerName,
        usageType: isManualEntryUlb ? "" : values.lblUsageType,
        inStr,
        firstName:  values.firstName?.trim(),
        middleName: values.middleName?.trim(),
        lastName:   values.lastName?.trim(),
        appAddress: values.address?.trim(),
        firstNameMr:  values.firstNameMr?.trim(),
        middleNameMr: values.middleNameMr?.trim(),
        lastNameMr:   values.lastNameMr?.trim(),
        addressMr:    values.addressMr?.trim(),
        remarkMar:    values.remarkMar?.trim() || "",
        reasonMar:    values.reasonMar?.trim() || "",
      };

      const saveRes = await post("/save-water-register", savePayload);
      const saveData = saveRes?.data?.data;

      if (!saveData?.success || Number(saveData?.errorCode) !== 9999) {
        Swal.close();
        Swal.fire({
          title: "Error",
          text: saveData?.message || "Submission failed",
          confirmButtonColor: "#1e3a8a",
        });
        return;
      }

      const applicationNo = extractAppNo(saveData?.message);

      const KARJAT_ULBS       = ["1890", "1150"];
      const KARJAT_SERVICEIDS = ["19", "21", "22", "91", "196"];
      const isKarjat =
        KARJAT_ULBS.map(String).includes(String(ulbId)) &&
        KARJAT_SERVICEIDS.map(String).includes(String(values.serviceType)) &&
        applicationNo;

      let karjatOk = null;
      if (isKarjat) {
        try {
          const karjatRes = await post("/insert-karjat-water-register", {
            ulbID: String(ulbId),
            corpId: String(ulbId),
            serviceId: String(values.serviceType),
            appNo: applicationNo,
            userId,
            firstName:  values.firstName?.trim(),
            firstNameMr:  values.firstNameMr?.trim(),
            middleName: values.middleName?.trim(),
            middleNameMr: values.middleNameMr?.trim(),
            lastName:   values.lastName?.trim(),
            lastNameMr:   values.lastNameMr?.trim(),
            appAddress: values.address?.trim(),
            addressMr:  values.addressMr?.trim(),
            zoneId: Number(values.zoneId),
            consumerNo: values.consumerNo?.trim() || "",
            appSource: config.source,
            disConId: values.disconType ? Number(values.disconType) : null,
            reason: values.reason?.trim() || "",
            usageTypeId: values.usageType ? Number(values.usageType) : null,
            tarifRate: values.tariffRate ? Number(values.tariffRate) : null,
            connSize: values.newConSize ? Number(values.newConSize) : null,
            remark: values.remark?.trim() || "",
            ownerName: isManualEntryUlb ? values.ownName?.trim() : values.lblOwnerName,
            address:   isManualEntryUlb ? values.consumerAddr     : values.lblConAddress,
            remarkMar: values.remarkMar?.trim() || "",
            reasonMar: values.reasonMar?.trim() || "",
          });
          karjatOk = karjatRes?.data?.data?.success === true;
        } catch (e) {
          karjatOk = false;
        }
      }

      Swal.close();

      Swal.fire({
        icon: karjatOk === false ? "warning" : "success",
        text: karjatOk === false
          ? `Application saved but Karjat module insert failed. App No: ${applicationNo}.`
          : `Application submitted successfully. Your Application No is ${applicationNo}`,
        confirmButtonText: "OK",
        confirmButtonColor: "#1e3a8a",
      }).then((r) => {
        if (r.isConfirmed && karjatOk !== false) {
          navigate("/Step1", {
            state: {
              applicationNo: applicationNo,
              serviceId: Number(values.serviceType),
              mode: 1,
              ulbId,
              serviceName: pageTitle,
            },
          });
        }
      });

    } catch (err) {
      Swal.close();
      Swal.fire({
        text: err.response?.data?.message || "Error submitting application",
        confirmButtonColor: "#1e3a8a",
      });
    } finally {
      setLoading(false);
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    Swal.fire({
      text: "Want to Reset?",
      showCancelButton: true,
      confirmButtonColor: "#1e3a8a",
      confirmButtonText: "Yes",
      cancelButtonText: "Cancel",
    }).then((r) => r.isConfirmed && resetForm());
  };

  const ro = isViewMode;

  return (
    <FormikProvider value={formik}>
      <Form>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Card className="border shadow-sm">
            <CardHeader className="border-b">
              <CardTitle className="text-lg font-semibold">{pageTitle}</CardTitle>
            </CardHeader>

            <CardContent className="p-4 sm:p-6 space-y-4">

              {/* Zone + Service */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <div className="sm:w-36 w-full shrink-0 whitespace-nowrap"><Label required text="Zone Id" /></div>
                  <Select
                    value={values.zoneId}
                    onValueChange={(v) => setFieldValue("zoneId", v)}
                    disabled={ro}
                  >
                    <SelectTrigger className="w-full h-9"><SelectValue placeholder="-- Select Zone --" /></SelectTrigger>
                    <SelectContent>
                      {zoneIdList.length > 0
                        ? zoneIdList.map((z) => {
                            const id = z.WARDID ?? z.wardid ?? z.wardId;
                            const nm = z.WARDNAME ?? z.wardname ?? z.wardName;
                            return <SelectItem key={id} value={String(id)}>{nm}</SelectItem>;
                          })
                        : <SelectItem value="0">No Zone available</SelectItem>}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <div className="sm:w-36 w-full shrink-0 whitespace-nowrap"><Label required text="Service Type" /></div>
                  <Select
                    value={values.serviceType}
                    onValueChange={(v) => setFieldValue("serviceType", v)}
                    disabled={ro || !!serviceId}
                  >
                    <SelectTrigger className="w-full h-9"><SelectValue placeholder="-- Select Service --" /></SelectTrigger>
                    <SelectContent>
                      {serviceTypeList.length > 0
                        ? serviceTypeList.map((s) => {
                            const id = col(s, "NUM_SERVICE_SERVICEID", "num_service_serviceid");
                            const nm = col(s, "DISPLAYNAME", "displayname");
                            return <SelectItem key={id} value={String(id)}>{nm}</SelectItem>;
                          })
                        : <SelectItem value="0">No services available</SelectItem>}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Consumer No + Search */}
              {showSearchButton && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <div className="sm:w-36 w-full shrink-0 whitespace-nowrap">
                    <Label required text="Consumer No" />
                  </div>
                  <Input
                    name="consumerNo"
                    value={values.consumerNo}
                    onChange={handleChange}
                    disabled={ro}
                    className="w-full h-9"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        fetchConnectionDetails(values.consumerNo);
                      }
                    }}
                  />
                  <Button
                    type="button"
                    className="bg-blue-900 hover:bg-blue-800 text-white"
                    onClick={() => fetchConnectionDetails(values.consumerNo)}
                    disabled={ro || searching}
                  >
                    {searching ? "Searching..." : "Search"}
                  </Button>
                </div>
              )}

              {/* Applicant name */}
              <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-14 md:col-span-2">
                  <Label required text="Name" />
                  <Input
                    name="firstName"
                    placeholder="First Name"
                    value={values.firstName}
                    onChange={(e) => handleTranslationChange(e, "firstName", "firstNameMr")}
                    onBlur={formik.handleBlur}
                    disabled={ro}
                    className="w-full h-9"
                  />
                </div>
                <div className="md:col-span-2">
                  <Input
                    name="middleName"
                    placeholder="Middle Name"
                    value={values.middleName}
                    onChange={(e) => handleTranslationChange(e, "middleName", "middleNameMr")}
                    onBlur={formik.handleBlur}
                    disabled={ro}
                    className="w-full h-9"
                  />
                </div>
                <div className="md:col-span-2">
                  <Input
                    name="lastName"
                    placeholder="Last Name"
                    value={values.lastName}
                    onChange={(e) => handleTranslationChange(e, "lastName", "lastNameMr")}
                    onBlur={formik.handleBlur}
                    disabled={ro}
                    className="w-full h-9"
                  />
                </div>
              </div>

              {/* Marathi name */}
              <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 md:col-span-2 whitespace-nowrap">
                  <Label required text="Name (Marathi)" />
                  <Input
                    name="firstNameMr"
                    placeholder="First Name (Marathi)"
                    value={values.firstNameMr}
                    onChange={(e) => handleTranslationChange(e, "firstName", "firstNameMr")}
                    onBlur={formik.handleBlur}
                    disabled={ro}
                    className="h-9"
                  />
                </div>
                <div className="md:col-span-2">
                  <Input
                    name="middleNameMr"
                    placeholder="Middle Name (Marathi)"
                    value={values.middleNameMr}
                    onChange={(e) => handleTranslationChange(e, "middleName", "middleNameMr")}
                    onBlur={formik.handleBlur}
                    disabled={ro}
                    className="h-9"
                  />
                </div>
                <div className="md:col-span-2">
                  <Input
                    name="lastNameMr"
                    placeholder="Last Name (Marathi)"
                    value={values.lastNameMr}
                    onChange={(e) => handleTranslationChange(e, "lastName", "lastNameMr")}
                    onBlur={formik.handleBlur}
                    disabled={ro}
                    className="h-9"
                  />
                </div>
              </div>

              {/* Address */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-17 md:col-span-2">
                  <Label required text="Address" />
                  <Input
                    name="address"
                    value={values.address}
                    onChange={(e) => handleTranslationChange(e, "address", "addressMr")}
                    onBlur={formik.handleBlur}
                    disabled={ro}
                    className="h-9"
                  />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-10 md:col-span-2 whitespace-nowrap">
                  <Label required text="Address (Marathi)" />
                  <Input
                    name="addressMr"
                    value={values.addressMr}
                    onChange={(e) => handleTranslationChange(e, "address", "addressMr")}
                    onBlur={formik.handleBlur}
                    disabled={ro}
                    className="h-9"
                  />
                </div>
              </div>

              {/* Read-only connection details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  ["Ward",             "lblWard"],
                  ["Zone",             "lblZone"],
                  ["Block",            "lblBlock"],
                  ["PTN",              "lblPTN"],
                  ["Consumer Address", "lblConAddress"],
                  ["Owner Name",       "lblOwnerName"],
                  ["Existing Tariff Rate", "lblExisttraRate"],
                  ["Current Conn Size","lblCurConsize"],
                  ["Usage Type",       "lblUsageType"],
                ].map(([label, key]) => (
                  <div key={key} className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="sm:w-36 w-full shrink-0 whitespace-nowrap"><Label text={label} /></div>
                    <Input value={values[key]} readOnly className="w-full h-9 bg-gray-50" />
                  </div>
                ))}
              </div>

              {/* Manual-entry ULBs only */}
              {isManualEntryUlb && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 md:col-span-2">
                    <div className="sm:w-36 w-full shrink-0"><Label required text="Consumer Address" /></div>
                    <Input name="consumerAddr" value={values.consumerAddr} onChange={handleChange} disabled={ro} className="w-full h-9" />
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="sm:w-36 w-full shrink-0"><Label required text="Owner Name" /></div>
                    <Input name="ownName" value={values.ownName} onChange={handleChange} disabled={ro} className="w-full h-9" />
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="sm:w-36 w-full shrink-0"><Label required text="Property No" /></div>
                    <Input name="propNo" value={values.propNo} onChange={handleChange} disabled={ro} className="w-full h-9" />
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="sm:w-36 w-full shrink-0"><Label required text="Tariff Rate" /></div>
                    <Input name="tarriff" value={values.tarriff} onChange={handleChange} disabled={ro} className="w-full h-9" />
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="sm:w-36 w-full shrink-0"><Label required text="Current Conn Size" /></div>
                    <Select value={values.currConnsize} onValueChange={(v) => setFieldValue("currConnsize", v)} disabled={ro}>
                      <SelectTrigger className="w-full h-9"><SelectValue placeholder="-- Select --" /></SelectTrigger>
                      <SelectContent>
                        {currConSizeList.map((c) => {
                          const id = col(c, "NUM_CONNSIZE_ID", "num_connsize_id");
                          const nm = col(c, "VAR_CONNSIZE_NAME", "var_connsize_name");
                          return <SelectItem key={id} value={String(id)}>{nm}</SelectItem>;
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="sm:w-36 w-full shrink-0"><Label required text="Usage Type" /></div>
                    <Select value={values.existUsage} onValueChange={(v) => setFieldValue("existUsage", v)} disabled={ro}>
                      <SelectTrigger className="w-full h-9"><SelectValue placeholder="-- Select --" /></SelectTrigger>
                      <SelectContent>
                        {existUsageList.map((u) => {
                          const id = col(u, "NUM_USAGETYPE_ID", "num_usagetype_id");
                          const nm = col(u, "VAR_USAGETYPE_NAME", "var_usagetype_name");
                          return <SelectItem key={id} value={String(id)}>{nm}</SelectItem>;
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {/* Disconnection / change-type fields */}
              {showDisconPanel && (fieldVisibility.disconType || fieldVisibility.usageType || fieldVisibility.tariffRate || fieldVisibility.newConSize) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {fieldVisibility.disconType && (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-36 w-full shrink-0 whitespace-nowrap"><Label text="Disconnection Type" /></div>
                      <Select value={values.disconType} onValueChange={(v) => setFieldValue("disconType", v)} disabled={ro}>
                        <SelectTrigger className="w-full h-9"><SelectValue placeholder="-- Select --" /></SelectTrigger>
                        <SelectContent>
                          {disconTypeList.map((d) => {
                            const id = col(d, "NUM_DISCONN_ID", "num_disconn_id");
                            const nm = col(d, "VAR_DISCONN_NAME", "var_disconn_name");
                            return <SelectItem key={id} value={String(id)}>{nm}</SelectItem>;
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {fieldVisibility.usageType && (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-36 w-full shrink-0 whitespace-nowrap"><Label text="Changes Usage Type" /></div>
                      <Select value={values.usageType} onValueChange={(v) => setFieldValue("usageType", v)} disabled={ro}>
                        <SelectTrigger className="w-full h-9"><SelectValue placeholder="-- Select --" /></SelectTrigger>
                        <SelectContent>
                          {usageTypeList.map((u) => {
                            const id = col(u, "NUM_USAGETYPE_ID", "num_usagetype_id");
                            const nm = col(u, "VAR_USAGETYPE_NAME", "var_usagetype_name");
                            return <SelectItem key={id} value={String(id)}>{nm}</SelectItem>;
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {fieldVisibility.tariffRate && (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-36 w-full shrink-0 whitespace-nowrap"><Label text="Applicable Tariff Rate" /></div>
                      <Input name="tariffRate" value={values.tariffRate} onChange={handleChange} disabled={ro} className="w-full h-9" type="number" />
                    </div>
                  )}

                  {fieldVisibility.newConSize && (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-36 w-full shrink-0 whitespace-nowrap"><Label text="New Conn. Size" /></div>
                      <Select value={values.newConSize} onValueChange={(v) => setFieldValue("newConSize", v)} disabled={ro}>
                        <SelectTrigger className="w-full h-9"><SelectValue placeholder="-- Select --" /></SelectTrigger>
                        <SelectContent>
                          {newConSizeList.map((c) => {
                            const id = col(c, "NUM_CONNSIZE_ID", "num_connsize_id");
                            const nm = col(c, "VAR_CONNSIZE_NAME", "var_connsize_name");
                            return <SelectItem key={id} value={String(id)}>{nm}</SelectItem>;
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              )}

              {/* Remark / Reason — bilingual pairs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {fieldVisibility.remark && (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="sm:w-36 w-full shrink-0 whitespace-nowrap"><Label required text="Remark" /></div>
                    <Input
                      name="remark"
                      value={values.remark}
                      onChange={(e) => handleTranslationChange(e, "remark", "remarkMar")}
                      onBlur={formik.handleBlur}
                      disabled={ro}
                      className="w-full h-9"
                    />
                  </div>
                )}
                {fieldVisibility.reason && (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="sm:w-36 w-full shrink-0 whitespace-nowrap"><Label text="Reason" /></div>
                    <Input
                      name="reason"
                      value={values.reason}
                      onChange={(e) => handleTranslationChange(e, "reason", "reasonMar")}
                      onBlur={formik.handleBlur}
                      disabled={ro}
                      className="w-full h-9"
                    />
                  </div>
                )}
                {fieldVisibility.reasonMar && (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="sm:w-36 w-full shrink-0 whitespace-nowrap"><Label text="Reason (Marathi)" /></div>
                    <Input
                      name="reasonMar"
                      value={values.reasonMar}
                      onChange={(e) => handleTranslationChange(e, "reason", "reasonMar")}
                      onBlur={formik.handleBlur}
                      disabled={ro}
                      className="w-full h-9"
                    />
                  </div>
                )}
                {fieldVisibility.remarkMar && (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="sm:w-36 w-full shrink-0 whitespace-nowrap"><Label text="Remark (Marathi)" /></div>
                    <Input
                      name="remarkMar"
                      value={values.remarkMar}
                      onChange={(e) => handleTranslationChange(e, "remark", "remarkMar")}
                      onBlur={formik.handleBlur}
                      disabled={ro}
                      className="w-full h-9"
                    />
                  </div>
                )}
              </div>

              {/* Buttons */}
              <div className="flex justify-center items-center gap-3 pt-4 border-t mt-4">
                <Button
                  type="submit"
                  className="bg-blue-900 hover:bg-blue-800 text-white"
                  disabled={loading || formik.isSubmitting || isViewMode}
                >
                  {loading ? "Submitting..." : "Submit"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="bg-gray-100 hover:bg-gray-200"
                  onClick={handleReset}
                  disabled={isViewMode}
                >
                  Reset
                </Button>
              </div>

            </CardContent>
          </Card>
        </motion.div>
      </Form>
    </FormikProvider>
  );
};

export default FrmWaterRegister;