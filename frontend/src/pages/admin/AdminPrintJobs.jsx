import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  FiEye,
  FiCheck,
  FiDownload,
  FiMaximize2,
  FiX,
  FiFileText,
  FiUploadCloud,
  FiPaperclip,
  FiTrash2,
  FiLayers,
  FiMessageSquare,
  FiLock,
  FiPackage,
} from "react-icons/fi";
import { customPrintAPI } from "@services/api";
import { socket } from "@services/socket";
import { formatDate } from "@utils/helpers";
import PageLoader from "@components/ui/PageLoader";
import toast from "react-hot-toast";

const STATUS_OPTS = [
  "Pending",
  "Reviewing",
  "Waiting Approval",
  "Approved",
  "Printing",
  "Packed",
  "Shipped",
  "Delivered",
  "Rejected",
];

const STATUS_COLORS = {
  Pending: "bg-amber-50 text-amber-800 border-amber-200/80",
  Reviewing: "bg-blue-50 text-blue-800 border-blue-200/80",
  "Waiting Approval": "bg-orange-50 text-orange-800 border-orange-200/80",
  Approved: "bg-emerald-50 text-emerald-800 border-emerald-200/80",
  Printing: "bg-indigo-50 text-indigo-800 border-indigo-200/80",
  Packed: "bg-sky-50 text-sky-800 border-sky-200/80",
  Shipped: "bg-cyan-50 text-cyan-800 border-cyan-200/80",
  Delivered: "bg-teal-50 text-teal-800 border-teal-200/80",
  Rejected: "bg-rose-50 text-rose-800 border-rose-200/80",
};

const STATUS_DOTS = {
  Pending: "bg-amber-500",
  Reviewing: "bg-blue-500",
  "Waiting Approval": "bg-orange-500",
  Approved: "bg-emerald-500",
  Printing: "bg-indigo-500",
  Packed: "bg-sky-500",
  Shipped: "bg-cyan-500",
  Delivered: "bg-teal-500",
  Rejected: "bg-rose-500",
};

const LOCKED_PRICE_STATUSES = [
  "Approved",
  "Printing",
  "Packed",
  "Shipped",
  "Delivered",
];

const isImageFile = (file) => {
  if (!file) return false;
  const type = file.type || "";
  const url = file.url || "";
  return (
    type.startsWith("image/") ||
    /\.(jpg|jpeg|png|webp|gif|svg)($|\?)/i.test(url)
  );
};

const getDownloadUrl = (url, fileName = "download") => {
  if (!url) return "#";
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return url.replace("/upload/", `/upload/fl_attachment:${safeName}/`);
};

export default function AdminPrintJobs() {
  const qc = useQueryClient();

  useEffect(() => {
    socket.on("connect", () => {});

    socket.on("customPrintUpdated", () => {
      qc.invalidateQueries({
        queryKey: ["custom-print-orders"],
      });
    });

    return () => {
      socket.off("connect");
      socket.off("customPrintUpdated");
    };
  }, [qc]);

  const [statusFilter, setStatusFilter] = useState("");
  const [selected, setSelected] = useState(null);
  const [newStatus, setNewStatus] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [quotedPrice, setQuotedPrice] = useState("");
  const [previewImage, setPreviewImage] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["custom-print-orders"],
    queryFn: () => customPrintAPI.getAll().then((res) => res.data.data),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => customPrintAPI.updateStatus(id, data),
    onSuccess: ({ data }) => {
      qc.invalidateQueries({ queryKey: ["custom-print-orders"] });
      setSelected(data.data);
      setAdminNotes("");
      toast.success("Job updated successfully");
    },
    onError: () => {
      toast.error("Update failed");
    },
  });

  const uploadPreviewMutation = useMutation({
    mutationFn: ({ id, formData }) =>
      customPrintAPI.uploadPreview(id, formData),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["custom-print-orders"] });
      toast.success("Preview uploaded successfully");
    },
    onError: (error) => {
      console.error("Preview upload error:", error.response?.data || error);
      toast.error(error.response?.data?.message || "Failed to upload preview");
    },
  });

  const removePreviewMutation = useMutation({
    mutationFn: (id) =>
      customPrintAPI.removePreview
        ? customPrintAPI.removePreview(id)
        : customPrintAPI.updateStatus(id, { previewImage: null }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["custom-print-orders"] });
      toast.success("Preview removed");
    },
    onError: () => {
      toast.error("Failed to remove preview");
    },
  });

  const handlePreviewFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !selected) return;

    if (files.length > 10) {
      toast.error("Maximum 10 images allowed at once");
      e.target.value = "";
      return;
    }

    const invalidFile = files.find((file) => !file.type.startsWith("image/"));
    if (invalidFile) {
      toast.error("Please select only image files");
      e.target.value = "";
      return;
    }

    const oversizedFile = files.find((file) => file.size > 15 * 1024 * 1024);
    if (oversizedFile) {
      toast.error("Each image must be 15 MB or smaller");
      e.target.value = "";
      return;
    }

    const formData = new FormData();
    files.forEach((file) => {
      formData.append("previews", file);
    });

    uploadPreviewMutation.mutate({
      id: selected._id,
      formData,
    });

    e.target.value = "";
  };

  const allJobs = data || [];
  useEffect(() => {
    if (!selected || !allJobs.length) return;

    const latest = allJobs.find((j) => j._id === selected._id);
    if (latest) {
      setSelected(latest);
      setNewStatus(latest.status);
      setQuotedPrice(latest.quotedPrice || "");
      setAdminNotes(latest.adminNotes || latest.designerNotes || "");
    }
  }, [allJobs]);

  const filteredJobs = statusFilter
    ? allJobs.filter((job) => job.status === statusFilter)
    : allJobs;

  const isPriceLocked =
    selected && LOCKED_PRICE_STATUSES.includes(selected.status);

  const selectJob = (job) => {
    setSelected(job);
    setNewStatus(job.status);
    setAdminNotes(job.adminNotes || job.designerNotes || "");
    setQuotedPrice(job.quotedPrice || "");
  };

  return (
    <>
      <Helmet>
        <title>Print Jobs | Admin</title>
      </Helmet>

      {/* Lightbox Modal */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] w-full flex flex-col items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewImage(null)}
              className="absolute -top-12 right-0 text-white/80 hover:text-white p-2.5 rounded-full bg-white/10 hover:bg-white/20 transition"
            >
              <FiX size={20} />
            </button>
            <img
              src={previewImage.url}
              alt={previewImage.name || "Design Preview"}
              className="max-h-[78vh] w-auto max-w-full rounded-2xl object-contain shadow-2xl bg-white p-2"
            />
            <div className="mt-4 flex items-center gap-4 bg-slate-900/95 px-5 py-2.5 rounded-full text-white text-xs border border-white/10">
              <span className="truncate max-w-xs font-medium">
                {previewImage.name || "Design File"}
              </span>
              <a
                href={previewImage.url}
                download={previewImage.name || "design-preview.jpg"}
                className="flex items-center gap-1.5 text-rose-300 hover:text-rose-200 font-semibold"
              >
                <FiDownload size={14} /> Download
              </a>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-5 max-w-[1600px] mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="font-display font-bold text-2xl tracking-tight text-slate-900">
              Custom Print Orders
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Showing{" "}
              <span className="font-semibold text-slate-800">
                {filteredJobs.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-slate-800">
                {allJobs.length}
              </span>{" "}
              print jobs
            </p>
          </div>
        </div>

        {/* Filter Tabs — wrapped so mouse users never need horizontal scroll */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { v: "", l: "All Jobs" },
            ...STATUS_OPTS.map((s) => ({ v: s, l: s })),
          ].map((tab) => {
            const active = statusFilter === tab.v;
            const count = tab.v
              ? allJobs.filter((j) => j.status === tab.v).length
              : allJobs.length;
            return (
              <button
                key={tab.v}
                type="button"
                onClick={() => setStatusFilter(tab.v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer border ${
                  active
                    ? "bg-rose-800 text-white border-rose-800 shadow-xs"
                    : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900"
                }`}
              >
                {tab.v && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      active ? "bg-rose-200" : STATUS_DOTS[tab.v]
                    }`}
                  />
                )}
                <span>{tab.l}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold tabular-nums ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Split Layout — natural page scrolling, no trapped inner boxes */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Job List */}
          <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-xs">
            {isLoading ? (
              <PageLoader />
            ) : (
              <div className="space-y-2.5">
                {filteredJobs.map((job) => {
                  const isSelected = selected?._id === job._id;
                  return (
                    <button
                      key={job._id}
                      type="button"
                      onClick={() => selectJob(job)}
                      className={`w-full text-left p-4 rounded-xl border transition cursor-pointer ${
                        isSelected
                          ? "border-rose-600 bg-rose-50/50 ring-2 ring-rose-600/10"
                          : "border-slate-200/70 bg-white hover:border-slate-300 hover:bg-slate-50/70"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <p className="font-semibold text-sm text-slate-900 truncate">
                            {job.product?.name || "Custom Item"}
                          </p>
                          <p className="text-xs text-slate-600 truncate">
                            {job.customerName ||
                              job.customer?.name ||
                              "Guest Customer"}{" "}
                            <span className="text-slate-400">
                              · Qty {job.quantity}
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {job.customerEmail || job.customer?.email} ·{" "}
                            {formatDate(job.createdAt)}
                          </p>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border shrink-0 ${
                            STATUS_COLORS[job.status] ||
                            "bg-slate-100 text-slate-600 border-slate-200"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              STATUS_DOTS[job.status] || "bg-slate-400"
                            }`}
                          />
                          {job.status}
                        </span>
                      </div>

                      {job.uploadedDesigns?.length > 0 && (
                        <div className="flex items-center gap-1.5 mt-3 pt-2.5 border-t border-slate-100">
                          {job.uploadedDesigns.slice(0, 4).map((f, i) =>
                            isImageFile(f) ? (
                              <img
                                key={i}
                                src={f.url}
                                alt={f.name || "Upload"}
                                className="w-9 h-9 object-cover rounded-lg border border-slate-200"
                              />
                            ) : (
                              <span
                                key={i}
                                className="w-9 h-9 rounded-lg border border-slate-200 bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500"
                              >
                                PDF
                              </span>
                            ),
                          )}
                          {job.uploadedDesigns.length > 4 && (
                            <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-1 rounded-lg">
                              +{job.uploadedDesigns.length - 4}
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}

                {!filteredJobs.length && (
                  <div className="text-center py-14 text-slate-400 text-sm">
                    <FiLayers
                      size={28}
                      className="mx-auto mb-2 text-slate-300"
                    />
                    No print jobs found matching this filter.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Details & Action Panel */}
          <div className="lg:col-span-7">
            {selected ? (
              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-6 shadow-xs">
                {/* Selected Product Banner */}
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-200/70 text-rose-800 flex items-center justify-center shrink-0 mt-0.5">
                      <FiPackage size={20} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
                        Selected Product
                      </p>
                      <h2 className="font-bold text-slate-900 text-lg sm:text-xl leading-snug">
                        {selected.product?.name || "Custom Item"}
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {selected.customerName ||
                          selected.customer?.name ||
                          "Guest"}{" "}
                        ·{" "}
                        {selected.customerEmail ||
                          selected.customer?.email ||
                          "—"}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border shrink-0 ${
                      STATUS_COLORS[selected.status] ||
                      "bg-slate-100 text-slate-600 border-slate-200"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        STATUS_DOTS[selected.status] || "bg-slate-400"
                      }`}
                    />
                    {selected.status}
                  </span>
                </div>

                {/* Specs Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    ["Quantity", `${selected.quantity} pcs`],
                    ["Size", selected.selectedSize || "—"],
                    [
                      "Colour",
                      selected.selectedColor?.name ||
                        selected.selectedColor ||
                        "—",
                    ],
                    ["Print Area", selected.selectedPrintArea || "—"],
                  ].map(([label, val]) => (
                    <div
                      key={label}
                      className="bg-slate-50/90 border border-slate-200/70 rounded-xl px-3.5 py-2.5"
                    >
                      <span className="text-[11px] text-slate-400 font-medium block">
                        {label}
                      </span>
                      <span className="text-sm font-semibold text-slate-900 truncate block mt-0.5">
                        {val}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Contact & Notes */}
                <div className="bg-slate-50/70 border border-slate-200/70 rounded-2xl p-4 space-y-3 text-xs sm:text-sm">
                  <div className="flex flex-wrap gap-x-6 gap-y-1 text-slate-600">
                    <span>
                      <strong className="text-slate-800">Phone:</strong>{" "}
                      {selected.customerPhone || "—"}
                    </span>
                    <span>
                      <strong className="text-slate-800">Ordered:</strong>{" "}
                      {formatDate(selected.createdAt)}
                    </span>
                  </div>

                  {selected.printText && (
                    <div className="pt-2 border-t border-slate-200/70">
                      <p className="text-xs font-semibold text-slate-500 mb-1 flex items-center gap-1">
                        <FiFileText size={12} /> Text to Print
                      </p>
                      <p className="font-medium text-slate-900 bg-white p-3 rounded-xl border border-slate-200/80">
                        "{selected.printText}"
                      </p>
                    </div>
                  )}

                  {selected.customerNotes && (
                    <div>
                      <p className="text-xs font-semibold text-slate-500 mb-1 flex items-center gap-1">
                        <FiMessageSquare size={12} /> Customer Notes
                      </p>
                      <p className="text-xs text-slate-700 italic bg-white p-3 rounded-xl border border-slate-200/80">
                        {selected.customerNotes}
                      </p>
                    </div>
                  )}

                  {selected.customerFeedback && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                      <p className="text-xs font-semibold text-amber-800 mb-1">
                        Customer Response
                      </p>
                      <p className="text-sm text-amber-950">
                        {selected.customerFeedback}
                      </p>
                    </div>
                  )}
                </div>

                {/* Uploaded Assets */}
                {selected.uploadedDesigns?.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                        <FiPaperclip size={15} className="text-rose-700" />{" "}
                        Uploaded Assets
                      </p>
                      <span className="text-xs bg-slate-100 text-slate-700 font-semibold px-2.5 py-0.5 rounded-full">
                        {selected.uploadedDesigns.length}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {selected.uploadedDesigns.map((f, i) => {
                        const image = isImageFile(f);
                        return (
                          <div
                            key={i}
                            className="group bg-slate-50 border border-slate-200/80 rounded-xl p-2 flex flex-col justify-between"
                          >
                            {image ? (
                              <div className="relative aspect-video w-full rounded-lg overflow-hidden bg-slate-200 mb-2">
                                <img
                                  src={f.url}
                                  alt={f.name || `Design ${i + 1}`}
                                  className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-slate-950/45 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setPreviewImage(f)}
                                    className="p-1.5 bg-white rounded-lg text-slate-800 hover:bg-slate-100"
                                    title="Preview"
                                  >
                                    <FiMaximize2 size={13} />
                                  </button>
                                  <a
                                    href={getDownloadUrl(
                                      f.url,
                                      f.name || `design-${i + 1}`,
                                    )}
                                    className="p-1.5 bg-white rounded-lg text-slate-800 hover:bg-slate-100"
                                    title="Download"
                                  >
                                    <FiDownload size={13} />
                                  </a>
                                </div>
                              </div>
                            ) : (
                              <div className="aspect-video w-full rounded-lg bg-slate-100 border border-slate-200 flex flex-col items-center justify-center text-slate-500 mb-2">
                                <FiFileText size={20} className="mb-1" />
                                <span className="text-[10px] font-bold uppercase">
                                  {f.type ? f.type.split("/")[1] : "FILE"}
                                </span>
                              </div>
                            )}

                            <div className="flex items-center justify-between gap-1 text-xs">
                              <span className="truncate text-slate-700 text-[11px] font-medium">
                                {f.name || `File ${i + 1}`}
                              </span>
                              <a
                                href={getDownloadUrl(
                                  f.url,
                                  f.name || `design-${i + 1}`,
                                )}
                                className="text-rose-700 hover:text-rose-900 p-0.5 shrink-0"
                                title="Download"
                              >
                                <FiDownload size={13} />
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Designer Previews */}
                {(selected.previewImages?.length > 0 ||
                  selected.previewImage?.url) && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                        <FiEye size={15} className="text-rose-700" /> Designer
                        Previews
                      </p>
                      <span className="text-xs bg-rose-50 text-rose-700 border border-rose-200/70 px-2.5 py-0.5 rounded-full font-semibold">
                        {selected.previewImages?.length || 1} Images
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {(selected.previewImages?.length
                        ? selected.previewImages
                        : [selected.previewImage]
                      ).map((preview, index) => (
                        <div
                          key={preview._id || index}
                          className="rounded-xl overflow-hidden border border-slate-200/80 bg-white"
                        >
                          <img
                            src={preview.url}
                            alt={preview.fileName || `Preview ${index + 1}`}
                            className="w-full h-36 object-contain bg-slate-50 p-2"
                          />
                          <div className="px-2.5 py-2 flex items-center justify-between gap-2 border-t border-slate-100">
                            <span className="text-xs text-slate-600 truncate">
                              {preview.fileName || `Preview ${index + 1}`}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewImage({
                                    url: preview.url,
                                    name:
                                      preview.fileName ||
                                      `Preview ${index + 1}`,
                                  })
                                }
                                className="text-slate-500 hover:text-slate-900 p-1"
                              >
                                <FiMaximize2 size={14} />
                              </button>
                              <a
                                href={preview.url}
                                download={
                                  preview.fileName || `preview-${index + 1}.jpg`
                                }
                                className="text-slate-500 hover:text-slate-900 p-1"
                              >
                                <FiDownload size={14} />
                              </a>
                              {preview._id && (
                                <button
                                  type="button"
                                  disabled={removePreviewMutation.isPending}
                                  onClick={() => {
                                    if (
                                      !window.confirm(
                                        "Delete this preview image?",
                                      )
                                    )
                                      return;
                                    customPrintAPI
                                      .removePreviewImage(
                                        selected._id,
                                        preview._id,
                                      )
                                      .then(() => {
                                        qc.invalidateQueries({
                                          queryKey: ["custom-print-orders"],
                                        });
                                        toast.success("Preview removed");
                                      })
                                      .catch((error) => {
                                        toast.error(
                                          error.response?.data?.message ||
                                            "Failed to remove preview",
                                        );
                                      });
                                  }}
                                  className="text-rose-500 hover:text-rose-700 p-1"
                                >
                                  <FiTrash2 size={14} />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Preview Upload */}
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-slate-800">
                    {selected.previewImages?.length ||
                    selected.previewImage?.url
                      ? "Add More Designer Previews"
                      : "Upload Designer Previews"}
                  </label>
                  <label className="flex flex-col items-center justify-center gap-1 border-2 border-dashed border-slate-200 hover:border-rose-400 bg-slate-50/60 hover:bg-rose-50/30 rounded-2xl p-4 cursor-pointer transition">
                    <FiUploadCloud size={20} className="text-rose-700" />
                    <span className="text-xs font-semibold text-slate-700">
                      Click to upload preview images
                    </span>
                    <span className="text-[11px] text-slate-400">
                      PNG, JPG, WEBP · Up to 10 files · Max 15 MB each
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploadPreviewMutation.isPending}
                      onChange={handlePreviewFileChange}
                      className="sr-only"
                    />
                  </label>
                  {uploadPreviewMutation.isPending && (
                    <p className="text-xs text-rose-700 font-semibold flex items-center gap-1.5 animate-pulse">
                      <FiUploadCloud size={14} /> Uploading preview image...
                    </p>
                  )}
                </div>

                {/* Update Form */}
                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                        Update Order Status
                      </label>
                      <select
                        value={newStatus}
                        onChange={(e) => setNewStatus(e.target.value)}
                        className="text-sm w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:border-rose-600 focus:ring-2 focus:ring-rose-600/10 font-medium"
                      >
                        {STATUS_OPTS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between gap-1">
                        <span>Final Price (₹)</span>
                        {isPriceLocked && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-md font-semibold">
                            <FiLock size={10} /> Locked
                          </span>
                        )}
                      </label>
                      <input
                        type="number"
                        min="1"
                        disabled={isPriceLocked}
                        value={quotedPrice}
                        onChange={(e) => setQuotedPrice(e.target.value)}
                        className={`text-sm w-full border rounded-xl px-3.5 py-2.5 font-medium ${
                          isPriceLocked
                            ? "bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed"
                            : "bg-white border-slate-200 text-slate-900 focus:outline-none focus:border-rose-600 focus:ring-2 focus:ring-rose-600/10"
                        }`}
                        placeholder="Enter final price"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                      Admin / Designer Notes (Sent to customer)
                    </label>
                    <textarea
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      className="resize-none h-24 text-sm w-full bg-white border border-slate-200 rounded-xl p-3.5 text-slate-800 focus:outline-none focus:border-rose-600 focus:ring-2 focus:ring-rose-600/10"
                      placeholder="e.g. Design vector approved. Printing in progress..."
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      updateMutation.mutate({
                        id: selected._id,
                        data: {
                          status: newStatus,
                          quotedPrice: Number(quotedPrice),
                          designerNotes: adminNotes,
                          adminNotes,
                        },
                      })
                    }
                    disabled={
                      updateMutation.isPending ||
                      uploadPreviewMutation.isPending
                    }
                    className="w-full inline-flex items-center justify-center gap-2 bg-rose-800 hover:bg-rose-900 disabled:opacity-50 text-white font-semibold text-sm py-3 px-5 rounded-xl shadow-sm transition cursor-pointer"
                  >
                    <FiCheck size={17} />
                    {updateMutation.isPending
                      ? "Saving Updates..."
                      : uploadPreviewMutation.isPending
                        ? "Uploading Image..."
                        : "Save Job Updates"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-12 flex flex-col items-center justify-center text-center min-h-[380px]">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3.5">
                  <FiEye size={26} />
                </div>
                <p className="text-base font-semibold text-slate-800">
                  Select a print job to review details
                </p>
                <p className="text-xs text-slate-400 mt-1 max-w-xs">
                  Click any order on the left to inspect the product, assets,
                  previews, and status.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
