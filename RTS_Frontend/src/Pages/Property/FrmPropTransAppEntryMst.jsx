import React, { useState, useEffect } from "react";
import { Formik, Form } from "formik";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ShadCNTable from "@/components/ui/table";
import Swal from "sweetalert2";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { useAuth } from "@/context/AuthContext";
import config from "@/utils/config";

const initialValues = {
  zoneId: "",
  serviceId: "",
  subServiceId: "",
  propNo: "",
  applicantName: "",
  existingOwner: "",
  newOwnerFname: "",
  newOwnerMname: "",
  newOwnerLname: "",
  existingOccpName: "",
  newOccpFname: "",
  newOccpMname: "",
  newOccpLname: "",
  address: "",
  usageType: "",
  rateableVal: "",
  totalTax: "",
  purchaseVal: "",
  orderNumber: "",
  remark: "",
  notary: false,
  propId: "",
  wardName: "",
  constrType: "",
  propArea: "",
};

const FrmPropTransAppEntryMst = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, token } = useAuth();

  const locationState = location.state || {};
  console.log("locationState: ", locationState);
  console.log("token: ", token);

  const ulbId = locationState.ulbId || user?.ulbId;
  const userId = locationState.userId || user?.userId;
  const corpId = locationState.corpId || user?.corpId;
  const serviceIdFromAuth = locationState.serviceId || user?.serviceId;
  const serviceName = locationState.serviceName || user?.serviceName;
  const appNo = locationState.appNo || "";

  const BASE_URL = import.meta.env.VITE_BASE_URL;
  const authHeader = {
    Authorization: `Bearer ${token || localStorage.getItem("token")}`,
  };

  const [loading, setLoading] = useState(false);
  const [isSearchingProp, setIsSearchingProp] = useState(false);
  const [services, setServices] = useState([]);
  const [subServices, setSubServices] = useState([]);
  const [propertyFound, setPropertyFound] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const [charges, setCharges] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [selectedCharges, setSelectedCharges] = useState({});
  const [selectedDocs, setSelectedDocs] = useState({});
  const [docFiles, setDocFiles] = useState({});
  const [masterData, setMasterData] = useState({ wards: [] });

  useEffect(() => {
    document.title = serviceName || "Property Transfer Application";
  }, [ulbId, serviceName]);

  useEffect(() => {
    if (ulbId) {
      fetchWardList();
    }
  }, [ulbId]);

  const fetchWardList = async () => {
    try {
      const resp = await axios.post(
        `${BASE_URL}/api/FrmNewTaxRecoveryReg/ward-list`,
        { ulbID: Number(ulbId) },
        { headers: authHeader },
      );
      setMasterData((p) => ({ ...p, wards: resp.data?.data?.rows || [] }));
    } catch (e) {
      console.error("ward-list:", e);
    }
  };

  const fetchServices = async (setFieldValue) => {
    debugger;
    try {
      const resp = await axios.post(
        `${BASE_URL}/api/FrmPropTransAppEntryMst/services`,
        { ulbId: Number(ulbId) },
        { headers: authHeader },
      );
      const data = resp.data?.data?.data || [];
      setServices(data);

      if (data.length > 0) {
        let targetServiceId = "321";
        if (String(serviceIdFromAuth) === "5") {
          targetServiceId = "322";
        }

        const defaultService = data.find(
          (s) => String(s.SERVICEID) === targetServiceId,
        );

        if (defaultService && setFieldValue) {
          setFieldValue("serviceId", String(defaultService.SERVICEID));
          handleServiceChange(String(defaultService.SERVICEID), setFieldValue);
        }
      }
    } catch (e) {
      console.error("Error fetching services", e);
    }
  };

  const handleServiceChange = async (val, setFieldValue) => {
    setFieldValue("serviceId", val);
    setFieldValue("subServiceId", "");
    setCharges([]);
    setDocuments([]);
    setSelectedCharges({});
    setSelectedDocs({});
    try {
      const resp = await axios.post(
        `${BASE_URL}/api/FrmPropTransAppEntryMst/sub-services`,
        { ulbId: Number(ulbId), serviceId: val },
        { headers: authHeader },
      );
      console.log("resp: ", resp);
      console.log("val: ", val);
      setSubServices(resp.data?.data?.data || []);
    } catch (e) {
      console.error("Error fetching sub services", e);
    }
  };

  const handleSearchProperty = async (values, setFieldValue) => {
    setHasSearched(true);
    setPropertyFound(false);

    if (!values.propNo) {
      return Swal.fire({
        text: "Please Enter Property Number",
        confirmButtonColor: "#1e3a8a",
      });
    }

    setIsSearchingProp(true);
    try {
      const resp = await axios.post(
        `${BASE_URL}/api/FrmPropTransAppEntryMst/search-property`,
        { ulbId: Number(ulbId), propNo: values.propNo.trim() },
        { headers: authHeader },
      );

      const p = resp.data?.data?.data;
      if (p) {
        setPropertyFound(true);

        setFieldValue("propId", p.PROPID);
        setFieldValue("existingOwner", p.EXISTING_OWNER || "");
        setFieldValue("existingOccpName", p.EXISTING_OCCUPIER || "");
        setFieldValue("address", p.ADDRESS || "");
        setFieldValue("usageType", p.USAGETYPE || "");
        setFieldValue("rateableVal", p.RATABLE_VALUE || "");
        setFieldValue("totalTax", p.TOTAL_TAX || "");
        setFieldValue("wardName", p.WARDNAME || "");
        setFieldValue("constrType", p.CONSTTYPE_NAME || "");
        setFieldValue("propArea", p.PROP_AREA || "");

        Swal.fire({
          text: "Property details fetched successfully!",
          confirmButtonColor: "#1e3a8a",
          timer: 1500,
        });
      }
    } catch (err) {
      Swal.fire({
        text:
          err?.response?.data?.message || "Property Not Found For This Prop No",
        confirmButtonColor: "#1e3a8a",
      });
      setPropDetails(null);
    } finally {
      setIsSearchingProp(false);
    }
  };

  const handleSubServiceChange = async (val, setFieldValue, values) => {
    setFieldValue("subServiceId", val);
    if (!values.propNo) return;

    try {
      const resp = await axios.post(
        `${BASE_URL}/api/FrmPropTransAppEntryMst/docs-and-charges`,
        {
          ulbId: Number(ulbId),
          subServiceId: val,
          propNo: values.propNo.trim(),
        },
        { headers: authHeader },
      );
      const fetchedCharges = resp.data?.data?.charges || [];
      setCharges(fetchedCharges);
      setDocuments(resp.data?.data?.documents || []);

      const initialCharges = {};
      fetchedCharges.forEach((c) => {
        const isPercentage = c.VALUETYPE === "P";
        let calc = isPercentage
          ? (Number(values.rateableVal) * Number(c.CHARGVALUE)) / 100
          : Number(c.CHARGVALUE);

        if (calc < Number(c.SERVICERATE_MAXAMT)) {
          calc = Number(c.SERVICERATE_MAXAMT);
        }
        initialCharges[c.CHARGID] = {
          checked: false,
          amount: calc.toFixed(2),
          valuetype: c.VALUETYPE,
        };
      });
      setSelectedCharges(initialCharges);
      setSelectedDocs({});
    } catch (e) {
      console.error("Error fetching charges/docs", e);
    }
  };

  const handleFileChange = (docId, e) => {
    const file = e.target.files?.[0];
    if (file) {
      setDocFiles((prev) => ({ ...prev, [docId]: file }));
      setSelectedDocs((prev) => ({ ...prev, [docId]: true }));
    }
  };

  const handleSubmit = async (values) => {
    debugger;
    if (!values.zoneId) {
      return Swal.fire({
        text: "Select valid Zone from the list",
        confirmButtonColor: "#1e3a8a",
      });
    }
    if (!values.subServiceId) {
      return Swal.fire({
        text: "Select SubService Name",
        confirmButtonColor: "#1e3a8a",
      });
    }
    if (!propertyFound) {
      return Swal.fire({
        text: "Search property first",
        confirmButtonColor: "#1e3a8a",
      });
    }
    if (!values.applicantName) {
      return Swal.fire({
        text: "Enter Applicant Name",
        confirmButtonColor: "#1e3a8a",
      });
    }

    const selectedDocIds = Object.keys(selectedDocs).filter(
      (id) => selectedDocs[id],
    );
    if (selectedDocIds.length === 0) {
      return Swal.fire({
        text: "Select Atleast One Documet for upload",
        confirmButtonColor: "#1e3a8a",
      });
    }

    const missingFiles = selectedDocIds.some((id) => !docFiles[id]);
    if (missingFiles) {
      return Swal.fire({
        text: "Please upload files for all selected documents",
        confirmButtonColor: "#1e3a8a",
      });
    }

    setLoading(true);
    const loader = Swal.fire({
      title: "Submitting Application...",
      allowOutsideClick: false,
      showConfirmButton: false,
      didOpen: () => Swal.showLoading(),
    });

    try {
      const payload = {
        ulbId: Number(ulbId),
        corpId: Number(corpId),
        userId: String(userId),
        rtsServiceId: Number(serviceIdFromAuth),
        serviceId: Number(values.serviceId),
        subServiceId: Number(values.subServiceId),

        propId: Number(values.propId),
        propertyNo: values.propNo || null,
        address: values.address || null,
        applicantName: values.applicantName,

        newOwnerFname: values.newOwnerFname || null,
        newOwnerMname: values.newOwnerMname || null,
        newOwnerLname: values.newOwnerLname || null,

        newOccpFname: values.newOccpFname || null,
        newOccpMname: values.newOccpMname || null,
        newOccpLname: values.newOccpLname || null,

        purchaseVal: values.purchaseVal ? Number(values.purchaseVal) : 0,
        orderNumber: values.orderNumber || null,
        remark: values.remark || null,
        zoneId: Number(values.zoneId),
        selectedDocs: selectedDocIds.map((id) => ({
          docId: id,
          docNumber: "",
          remark: "",
        })),
      };

      const resp = await axios.post(
        `${BASE_URL}/api/FrmPropTransAppEntryMst/submit`,
        payload,
        { headers: authHeader },
      );

      if (!resp.data?.ok || !resp.data?.data?.success) {
        loader.close();
        return Swal.fire({
          text: resp.data?.message || "Submission failed",
          confirmButtonColor: "#1e3a8a",
        });
      }

      const appNoRes = resp.data.data.appNo;
      const outDocStr = resp.data.data.outDocStr;

      if (outDocStr) {
        const docRows = outDocStr.split("$");
        for (const row of docRows) {
          const [appliId, detailId, docId] = row.split("#");
          const file = docFiles[docId];

          if (file) {
            const fd1 = new FormData();
            fd1.append("appliId", appliId);
            fd1.append("detailId", detailId);
            fd1.append("docId", docId);
            fd1.append("document", file);
            await axios.post(
              `${BASE_URL}/api/FrmPropTransAppEntryMst/upload-servapplidoc`,
              fd1,
              {
                headers: {
                  ...authHeader,
                  "Content-Type": "multipart/form-data",
                },
              },
            );

            // Upload to aorts_appdoc_det
            const fd2 = new FormData();
            fd2.append("corpId", corpId);
            fd2.append("serviceId", values.serviceId);
            fd2.append("appNo", appNoRes);
            fd2.append("docType", "");
            fd2.append("documentId", docId);
            fd2.append("document", file);
            await axios.post(
              `${BASE_URL}/api/FrmPropTransAppEntryMst/upload-appdocdet`,
              fd2,
              {
                headers: {
                  ...authHeader,
                  "Content-Type": "multipart/form-data",
                },
              },
            );
          }
        }
      }

      if (
        ["1890", "1150"].includes(String(ulbId)) &&
        ["5", "58"].includes(String(serviceIdFromAuth))
      ) {
        try {
          const karjatPayload = {
            ulbID: Number(ulbId),
            corpId: Number(corpId),
            serviceId: Number(serviceIdFromAuth),
            userId: String(userId),
            appNo: appNoRes,
            firstName: values.applicantName || "",
            firstNameM: "",
            middleName: "",
            middleNameM: "",
            lastName: "",
            lastNameM: "",
            mobileNo: "",
            aadharNo: "",
            email: "",
            address: values.address || "",
            addressM: values.address || "",
            purpose: "",
            purposeM: "",
            zoneId: values.zoneId ? Number(values.zoneId) : null,
            wardNo: null,
            propertyNo: values.propNo || null,
            propertyUsage: null,
            sellerName: null,
            transferToWhom: null,
            wtsewrgtypeid: null,
            nocpurposeid: null,
            regiNo: null,
            uniqueNo: null,
            appSource: config.source || "WEB",
          };

          await axios.post(
            `${BASE_URL}/api/FrmPropTransAppEntryMst/insert-karjat-module`,
            karjatPayload,
            { headers: authHeader },
          );
        } catch (kErr) {
          console.warn("Karjat insert failed", kErr);
        }
      }

      loader.close();
      Swal.fire({
        text: resp.data.data.message || "Application submitted successfully",
        confirmButtonColor: "#1e3a8a",
      }).then(() => {
        if (
          [
            "5",
            "44",
            "45",
            "46",
            "48",
            "49",
            "51",
            "52",
            "58",
            "61",
            "133",
          ].includes(String(serviceIdFromAuth))
        ) {
          navigate("/Step1", {
            state: {
              applicationNo: appNoRes,
              serviceId: serviceIdFromAuth,
              ulbId,
              userId,
              corpId,
              serviceName,
            },
          });
        } else {
          navigate("/app/FrmTrackApplication", {
            state: { applicationNo: appNoRes },
          });
        }
      });
    } catch (err) {
      loader.close();
      Swal.fire({
        text: err?.response?.data?.error || "Error submitting application",
        confirmButtonColor: "#1e3a8a",
      });
    } finally {
      setLoading(false);
    }
  };

  const chargeHeaders = ["", "शुल्क", "मूल्य"];
  const chargeKeyMapping = {
    "": "select",
    शुल्क: "name",
    मूल्य: "value",
  };

  const transformedCharges = charges.map((c) => ({
    select: (
      <input
        type="checkbox"
        checked={selectedCharges[c.CHARGID]?.checked || false}
        onChange={(e) =>
          setSelectedCharges((p) => ({
            ...p,
            [c.CHARGID]: { ...p[c.CHARGID], checked: e.target.checked },
          }))
        }
        className="h-4 w-4"
      />
    ),
    name: c.CHARGNAME,
    value: (
      <Input
        className="h-8 text-right w-24 ml-auto"
        value={selectedCharges[c.CHARGID]?.amount || ""}
        onChange={(e) =>
          setSelectedCharges((p) => ({
            ...p,
            [c.CHARGID]: { ...p[c.CHARGID], amount: e.target.value },
          }))
        }
      />
    ),
  }));

  const docHeaders = ["", "दस्तऐवजचे नांव", "Upload"];
  const docKeyMapping = {
    "": "select",
    "दस्तऐवजचे नांव": "name",
    Upload: "upload",
  };

  const transformedDocs = documents.map((d) => ({
    select: (
      <input
        type="checkbox"
        checked={selectedDocs[d.DOCID] || false}
        onChange={(e) =>
          setSelectedDocs((p) => ({ ...p, [d.DOCID]: e.target.checked }))
        }
        className="h-4 w-4"
      />
    ),
    name: d.DOCUMENTMNAME,
    upload: (
      <div className="flex items-center justify-center gap-2">
        <Input
          type="file"
          accept=".jpg,.jpeg,.png,.pdf"
          maxFileSize={5 * 1024 * 1024}
          onInvalidFile={() => {
            Swal.fire({
              text: "Document size must not exceed 5 MB.",
              confirmButtonColor: "#1e3a8a",
            });
            setDocFiles((prev) => {
              const updatedFiles = { ...prev };
              delete updatedFiles[d.DOCID];
              return updatedFiles;
            });
          }}
          onChange={(e) => handleFileChange(d.DOCID, e)}
          className="h-9 text-sm p-1 w-[80%]"
        />
      </div>
    ),
  }));

  return (
    <Formik initialValues={initialValues} onSubmit={handleSubmit}>
      {({ values, handleChange, setFieldValue }) => {
        useEffect(() => {
          document.title = serviceName || "Property Transfer Application";
          if (ulbId) {
            fetchServices(setFieldValue);
          }
        }, [ulbId]);

        return (
          <Form>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Card className="border shadow-sm">
                <CardHeader className="border-b">
                  <CardTitle className="text-lg font-semibold">
                    {serviceName || "Applicant Information / अर्जदाराचे माहिती"}
                  </CardTitle>
                </CardHeader>

                <CardContent className="p-4 sm:p-6 space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 md:col-span-2">
                      <div className="sm:w-40 shrink-0 flex justify-between items-center">
                        <Label required text="Property No" />
                        <span>:</span>
                      </div>
                      <Input
                        name="propNo"
                        value={values.propNo}
                        onChange={(e) => {
                          handleChange(e);
                          if (propertyFound || hasSearched) {
                            setPropertyFound(false);
                            setHasSearched(false);
                            setFieldValue("propId", "");
                          }
                        }}
                        className="w-full h-9"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        className="bg-blue-900 hover:bg-blue-800 text-white"
                        onClick={() =>
                          handleSearchProperty(values, setFieldValue)
                        }
                        disabled={isSearchingProp}
                      >
                        {isSearchingProp ? "Searching..." : "Search"}
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 border-y border-gray-300 py-3">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-32 shrink-0 flex justify-start sm:justify-between items-center">
                        <Label text="Ward" /> <span>:</span>
                      </div>
                      <div className="w-full min-h-9 flex items-center px-2">
                        {values.wardName || ""}
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-32 shrink-0 flex justify-start sm:justify-between items-center">
                        <Label text="Usage Type" /> <span>:</span>
                      </div>
                      <div className="w-full min-h-9 flex items-center px-2">
                        {values.usageType || ""}
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-32 shrink-0 flex justify-start sm:justify-between items-center">
                        <Label text="Construction Type" /> <span>:</span>
                      </div>
                      <div className="w-full min-h-9 flex items-center px-2">
                        {values.constrType || ""}
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-32 shrink-0 flex justify-start sm:justify-between items-center">
                        <Label text="Prop Area" /> <span>:</span>
                      </div>
                      <div className="w-full min-h-9 flex items-center px-2">
                        {values.propArea || ""}
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-32 shrink-0 flex justify-start sm:justify-between items-center">
                        <Label text="Prop Owner Name" /> <span>:</span>
                      </div>
                      <div className="w-full min-h-9 flex items-center px-2">
                        {values.existingOwner || ""}
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-32 shrink-0 flex justify-start sm:justify-between items-center">
                        <Label text="Address" /> <span>:</span>
                      </div>
                      <div className="w-full min-h-9 flex items-center px-2">
                        {values.address || ""}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-40 shrink-0 flex justify-between items-center">
                        <Label required text="Zone" />
                        <span>:</span>
                      </div>
                      <Select
                        value={values.zoneId}
                        onValueChange={(v) => setFieldValue("zoneId", v)}
                      >
                        <SelectTrigger className="w-full h-9">
                          <SelectValue placeholder="-- Select Option --" />
                        </SelectTrigger>
                        <SelectContent>
                          {masterData.wards.map((w) => {
                            const id = w.WARDID ?? w.wardid;
                            const name = w.WARDNAME ?? w.wardname;
                            return (
                              <SelectItem key={id} value={String(id)}>
                                {name}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-40 shrink-0 flex justify-between items-center">
                        <Label required text="सेवा" /> <span>:</span>
                      </div>
                      <Select
                        value={values.serviceId}
                        onValueChange={(v) =>
                          handleServiceChange(v, setFieldValue)
                        }
                        // disabled={true}
                      >
                        <SelectTrigger className="w-full! overflow-hidden h-9">
                          <SelectValue placeholder="-- Select --" />
                        </SelectTrigger>
                        <SelectContent>
                          {services.map((s) => (
                            <SelectItem
                              key={s.SERVICEID}
                              value={String(s.SERVICEID)}
                            >
                              {s.SERVICEMNAME}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-40 shrink-0 flex justify-between items-center">
                        <Label required text="मालमत्ता क्र." /> <span>:</span>
                      </div>
                      <Input
                        value={values.propNo}
                        disabled={true}
                        className="h-9 bg-gray-100"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-40 shrink-0 flex justify-between items-center">
                        <Label required text="अर्जदाराचे नांव" /> <span>:</span>
                      </div>
                      <Input
                        name="applicantName"
                        value={values.applicantName}
                        onChange={handleChange}
                        className="h-9"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-40 shrink-0 flex justify-between items-center">
                        <Label required text="जुने मालकाचे नांव" />{" "}
                        <span>:</span>
                      </div>
                      <Input
                        value={values.existingOwner}
                        disabled={true}
                        className="h-9 bg-gray-100"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-40 shrink-0 flex justify-between items-center">
                        <Label required text="जुने भोगवटदाराचे नांव" />{" "}
                        <span>:</span>
                      </div>
                      <Input
                        value={values.existingOccpName}
                        disabled={true}
                        className="h-9 bg-gray-100"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-40 shrink-0 flex justify-between items-center">
                        <Label required text="पत्ता" /> <span>:</span>
                      </div>
                      <Input
                        value={values.address}
                        disabled={true}
                        className="h-9 bg-gray-100"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-40 shrink-0 flex justify-between items-center">
                        <Label text="नविन मालकाचे पहिले नांव" /> <span>:</span>
                      </div>
                      <Input
                        name="newOwnerFname"
                        value={values.newOwnerFname}
                        onChange={handleChange}
                        className="h-9"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-40 shrink-0 flex justify-between items-center">
                        <Label text="नविन मालकाचे मधले नांव" /> <span>:</span>
                      </div>
                      <Input
                        name="newOwnerMname"
                        value={values.newOwnerMname}
                        onChange={handleChange}
                        className="h-9"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-40 shrink-0 flex justify-between items-center">
                        <Label text="नविन मालकाचे आडनाव" /> <span>:</span>
                      </div>
                      <Input
                        name="newOwnerLname"
                        value={values.newOwnerLname}
                        onChange={handleChange}
                        className="h-9"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-40 shrink-0 flex justify-between items-center">
                        <Label text="भोगवटदाराचे पहिले नांव" /> <span>:</span>
                      </div>
                      <Input
                        name="newOccpFname"
                        value={values.newOccpFname}
                        onChange={handleChange}
                        className="h-9"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-40 shrink-0 flex justify-between items-center">
                        <Label text="भोगवटदाराचे मधले नांव" /> <span>:</span>
                      </div>
                      <Input
                        name="newOccpMname"
                        value={values.newOccpMname}
                        onChange={handleChange}
                        className="h-9"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-40 shrink-0 flex justify-between items-center">
                        <Label text="भोगवटदाराचे आडनाव" /> <span>:</span>
                      </div>
                      <Input
                        name="newOccpLname"
                        value={values.newOccpLname}
                        onChange={handleChange}
                        className="h-9"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-40 shrink-0 flex justify-between items-center">
                        <Label text="वापराचे प्रकार" /> <span>:</span>
                      </div>
                      <Input
                        value={values.usageType}
                        disabled={true}
                        className="h-9 bg-gray-100"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-40 shrink-0 flex justify-between items-center">
                        <Label required text="उप सेवा" /> <span>:</span>
                      </div>
                      <Select
                        value={values.subServiceId}
                        onValueChange={(v) =>
                          handleSubServiceChange(v, setFieldValue, values)
                        }
                      >
                        <SelectTrigger className="w-full! overflow-hidden h-9">
                          <SelectValue placeholder="-- Select --" />
                        </SelectTrigger>
                        <SelectContent>
                          {subServices.map((s) => (
                            <SelectItem
                              key={s.SUBSERVID}
                              value={String(s.SUBSERVID)}
                            >
                              {s.SUBSERVMNAME}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-40 shrink-0 flex justify-between items-center">
                        <Label text="करयोग्य मूल्य" /> <span>:</span>
                      </div>
                      <Input
                        name="rateableVal"
                        value={values.rateableVal}
                        disabled={true}
                        className="h-9 bg-gray-100"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-40 shrink-0 flex justify-between items-center">
                        <Label text="एकूण कर" /> <span>:</span>
                      </div>
                      <Input
                        name="totalTax"
                        value={values.totalTax}
                        disabled={true}
                        className="h-9 bg-gray-100"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="sm:w-40 shrink-0 flex justify-between items-center">
                        <Label text="NOTARY" />
                      </div>
                      <Input
                        type="checkbox"
                        name="notary"
                        checked={values.notary}
                        onChange={handleChange}
                        className="h-4 w-4"
                      />
                    </div>
                  </div>

                  {(charges.length > 0 || documents.length > 0) && (
                    <div className="grid grid-cols-1 md:grid-cols-1 gap-6 pt-4 border-t">
                      {/* {charges.length > 0 && (
                      <div className="space-y-2">
                      <h3 className="font-semibold text-blue-900">
                        शुल्क लागू
                      </h3>
                      <div className="border rounded max-h-[300px] overflow-auto">
                        <ShadCNTable
                          headers={chargeHeaders}
                          data={transformedCharges}
                          keyMapping={chargeKeyMapping}
                          pagination={false}
                        />
                      </div>
                      </div>
                    )} */}
                      <div className="space-y-2">
                        <div className="sm:w-40 shrink-0 flex justify-between items-center">
                          <Label text="दस्तऐवज" required />
                        </div>
                        <div className="border rounded max-h-[300px] overflow-auto">
                          <ShadCNTable
                            headers={docHeaders}
                            data={transformedDocs}
                            keyMapping={docKeyMapping}
                            pagination={false}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-center items-center gap-3 pt-6 border-t">
                    <Button
                      type="submit"
                      className="bg-blue-900 hover:bg-blue-800 text-white w-48"
                      disabled={loading || !propertyFound}
                    >
                      {loading ? "Submitting..." : "Save Details"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="bg-gray-100 hover:bg-gray-200"
                      onClick={() => navigate("/")}
                    >
                      Back
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </Form>
        );
      }}
    </Formik>
  );
};

export default FrmPropTransAppEntryMst;
