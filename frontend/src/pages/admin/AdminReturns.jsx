import { useState, useMemo } from "react";
import { Helmet } from "react-helmet-async";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  FiEye,
  FiCheck,
  FiX,
  FiUser,
  FiMapPin,
  FiCreditCard,
  FiClock,
  FiImage,
  FiPackage,
  FiCornerUpLeft,
  FiChevronRight,
} from "react-icons/fi";
import { returnAPI } from "@services/api";
import { formatPrice, formatDate, formatDateTime } from "@utils/helpers";
import PageLoader from "@components/ui/PageLoader";
import toast from "react-hot-toast";

const STATUS_OPTS = [
  "pending",
  "approved",
  "pickup_scheduled",
  "picked_up",
  "processing",
  "refund_initiated",
  "completed",
  "rejected",
];

const STATUS_FLOW = {
  pending: ["approved", "rejected"],
  approved: ["pickup_scheduled", "rejected"],
  pickup_scheduled: ["picked_up", "rejected"],
  picked_up: ["processing"],
  processing: ["refund_initiated", "rejected"],
  refund_initiated: ["completed"],
  completed: [],
  rejected: [],
};

const statusColor = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  approved: "bg-sky-50 text-sky-700 border-sky-200",
  pickup_scheduled: "bg-indigo-50 text-indigo-700 border-indigo-200",
  picked_up: "bg-violet-50 text-violet-700 border-violet-200",
  processing: "bg-cyan-50 text-cyan-700 border-cyan-200",
  refund_initiated: "bg-emerald-50 text-emerald-700 border-emerald-200",
  completed: "bg-green-50 text-green-700 border-green-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
};

const statusDot = {
  pending: "bg-amber-500",
  approved: "bg-sky-500",
  pickup_scheduled: "bg-indigo-500",
  picked_up: "bg-violet-500",
  processing: "bg-cyan-500",
  refund_initiated: "bg-emerald-500",
  completed: "bg-green-500",
  rejected: "bg-rose-500",
};

export default function AdminReturns() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [selected, setSelected] = useState(null);
  const [newStatus, setNewStatus] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [activePreviewImage, setActivePreviewImage] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-returns", statusFilter],
    queryFn: () =>
      returnAPI
        .getAll({ status: statusFilter || undefined })
        .then((r) => r.data),
    staleTime: 0,
  });

  const updateMutation = useMutation({
    mutationFn: (d) => returnAPI.updateStatus(selected._id, d),
    onSuccess: (res) => {
      qc.invalidateQueries(["admin-returns"]);
      toast.success("Return status updated successfully");
      setSelected(res.data?.return || null);
    },
    onError: (err) =>
      toast.error(err.response?.data?.message || "Update failed"),
  });

  const loadReturnDetails = async (id) => {
    try {
      const res = await returnAPI.getById(id);

      const returnData = res.data.return;

      setSelected(returnData);
      setNewStatus(returnData.status);
      setAdminNotes(returnData.adminNotes || "");
      setRefundAmount(returnData.refundAmount || "");
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to load return details",
      );
    }
  };

  const handleUpdate = () => {
    if (!newStatus) return toast.error("Please select a status");
    updateMutation.mutate({
      status: newStatus,
      adminNotes,
      refundAmount: refundAmount ? Number(refundAmount) : undefined,
    });
  };

  const returns = data?.returns || [];

  // Derive counts for badges without extra API calls
  const statusCounts = useMemo(() => {
    const counts = {};
    if (data?.counts && typeof data.counts === "object") {
      return data.counts;
    }
    if (!statusFilter) {
      counts[""] = data?.total ?? returns.length;
      for (const ret of returns) {
        counts[ret.status] = (counts[ret.status] || 0) + 1;
      }
    } else {
      counts[statusFilter] = data?.total ?? returns.length;
    }
    return counts;
  }, [data, returns, statusFilter]);

  // Extract uploaded proof images across return items
  const allImages = selected?.items?.flatMap((item) => item.images || []) || [];

  const isLocked =
    selected?.status === "completed" || selected?.status === "rejected";

  // Presentation-only helpers
  const titleCase = (s) =>
    s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const initials = (name) =>
    name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "?";
  const progressSteps = STATUS_OPTS.filter((s) => s !== "rejected");
  const progressIndex = progressSteps.indexOf(selected?.status);

  const card = "rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5";
  const heading =
    "text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2 mb-3";
  const field =
    "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs sm:text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:ring-4 focus:ring-slate-900/10";
  const row = "flex items-center justify-between gap-4 py-2.5";

  return (
    <>
      <Helmet>
        <title>Returns & Exchanges | Admin</title>
      </Helmet>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 pb-16 space-y-5">
        {/* Header */}
        <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 px-5 sm:px-7 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg shadow-slate-900/10">
          <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="relative flex items-center gap-4">
            <div className="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-white ring-1 ring-white/15">
              <FiCornerUpLeft size={22} />
            </div>
            <div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-white">
                Returns & Exchanges
              </h1>
              <p className="text-sm text-slate-300 mt-1">
                Inspect proof media, verify pickup details, and process refunds.
              </p>
            </div>
          </div>
          <div className="relative self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-slate-900 text-xs font-bold tabular-nums">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {data?.total || 0} Requests
          </div>
        </header>

        {/* Status Filters */}
        <nav className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-sm">
          {[
            { v: "", l: "All" },
            ...STATUS_OPTS.map((s) => ({ v: s, l: titleCase(s) })),
          ].map((tab) => {
            const active = statusFilter === tab.v;
            const count = statusCounts[tab.v];
            return (
              <button
                key={tab.v}
                onClick={() => setStatusFilter(tab.v)}
                aria-pressed={active}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? "bg-slate-900 text-white shadow-md shadow-slate-900/20"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {tab.v && (
                  <span
                    className={`w-2 h-2 rounded-full ${statusDot[tab.v]}`}
                  />
                )}
                <span>{tab.l}</span>
                {count !== undefined && (
                  <span
                    className={`min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold inline-flex items-center justify-center tabular-nums ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Left: Queue (no internal scroll) */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-slate-50/70 overflow-hidden shadow-sm">
            <div className="px-4 py-3.5 border-b border-slate-200/70 bg-white flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">Queue</span>
              <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 rounded-full px-2.5 py-1 tabular-nums">
                Showing {returns.length}
              </span>
            </div>

            {isLoading ? (
              <div className="p-10">
                <PageLoader />
              </div>
            ) : !returns.length ? (
              <div className="p-12 text-center">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white border border-slate-200 text-slate-400">
                  <FiCornerUpLeft size={24} />
                </div>
                <p className="text-sm font-semibold text-slate-700">
                  No return requests found
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Try selecting a different status filter.
                </p>
              </div>
            ) : (
              <div className="p-2.5 space-y-2">
                {returns.map((ret) => {
                  const isSelected = selected?._id === ret._id;
                  const hasProof = ret.items?.some((i) => i.images?.length > 0);
                  return (
                    <div
                      key={ret._id}
                      onClick={() => loadReturnDetails(ret._id)}
                      className={`group flex items-center gap-3 rounded-xl border bg-white p-3.5 cursor-pointer transition-all ${
                        isSelected
                          ? "border-slate-900 ring-1 ring-slate-900 shadow-md"
                          : "border-slate-200/70 hover:border-slate-300 hover:shadow-md"
                      }`}
                    >
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          isSelected
                            ? "bg-slate-900 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {initials(ret.user?.name)}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono font-bold text-xs sm:text-sm text-slate-900">
                            #{ret.returnNumber}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border ${
                              statusColor[ret.status] ||
                              "bg-slate-100 text-slate-600 border-slate-200"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                statusDot[ret.status] || "bg-slate-400"
                              }`}
                            />
                            {ret.status.replace(/_/g, " ")}
                          </span>
                        </div>

                        <p className="text-xs text-slate-600 truncate">
                          <span className="font-semibold text-slate-800">
                            {ret.user?.name}
                          </span>
                          <span className="mx-1.5 text-slate-300">·</span>
                          Order #{ret.order?.orderNumber || "N/A"}
                        </p>

                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                          <span>{formatDate(ret.createdAt)}</span>
                          <span className="capitalize rounded-md bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">
                            {ret.returnType}
                          </span>
                          {hasProof && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-1.5 py-0.5 font-medium text-indigo-700">
                              <FiImage size={11} /> Proof
                            </span>
                          )}
                        </div>
                      </div>

                      <FiChevronRight
                        size={16}
                        className={`shrink-0 transition-transform group-hover:translate-x-0.5 ${
                          isSelected ? "text-slate-900" : "text-slate-300"
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Inspector (no internal scroll) */}
          <div className="lg:col-span-7">
            {selected ? (
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50 shadow-sm overflow-hidden">
                {/* Inspector Header */}
                <div className="px-5 sm:px-6 py-4 border-b border-slate-200/70 bg-white flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-mono font-bold text-lg sm:text-xl text-slate-900">
                        #{selected.returnNumber}
                      </h2>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                          statusColor[selected.status] ||
                          "bg-slate-100 text-slate-600 border-slate-200"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            statusDot[selected.status] || "bg-slate-400"
                          }`}
                        />
                        {selected.status.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Submitted {formatDateTime(selected.createdAt)}
                    </p>
                  </div>

                  <button
                    onClick={() => setSelected(null)}
                    aria-label="Close"
                    className="p-2 rounded-full border border-slate-200 text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                  >
                    <FiX size={16} />
                  </button>
                </div>

                <div className="p-4 sm:p-5 space-y-4">
                  {/* Progress */}
                  {progressIndex >= 0 && (
                    <div className={card}>
                      <div className="flex gap-1.5">
                        {progressSteps.map((s, i) => (
                          <div
                            key={s}
                            title={titleCase(s)}
                            className={`h-1.5 flex-1 rounded-full ${
                              i <= progressIndex
                                ? "bg-slate-900"
                                : "bg-slate-200"
                            }`}
                          />
                        ))}
                      </div>
                      <p className="mt-2 text-xs text-slate-500">
                        Step {progressIndex + 1} of {progressSteps.length}:{" "}
                        <span className="font-semibold text-slate-900">
                          {titleCase(selected.status)}
                        </span>
                      </p>
                    </div>
                  )}

                  {/* Key Metrics */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Type
                      </span>
                      <span className="text-base font-bold capitalize text-slate-900 mt-1 block">
                        {selected.returnType}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700/70 block">
                        Paid (Incl. Delivery)
                      </span>
                      <span className="text-base font-bold text-emerald-700 mt-1 block tabular-nums">
                        {formatPrice(
                          selected.order?.pricing?.total ??
                            selected.order?.pricing?.grandTotal ??
                            selected.order?.pricing?.subtotal ??
                            0,
                        )}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 col-span-2 sm:col-span-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Refund Status
                      </span>
                      <span className="text-base font-bold capitalize text-slate-900 mt-1 block">
                        {selected.refundStatus}
                      </span>
                    </div>
                  </div>

                  {/* Reason */}
                  <div className={card}>
                    <h3 className={heading}>
                      <FiPackage size={14} /> Return Reason
                    </h3>
                    <p className="text-sm font-semibold text-slate-900">
                      {selected.reason}
                    </p>
                    {selected.comment && (
                      <blockquote className="mt-2.5 rounded-xl bg-amber-50 border border-amber-100 px-3.5 py-2.5 text-xs sm:text-sm italic text-slate-700">
                        &ldquo;{selected.comment}&rdquo;
                      </blockquote>
                    )}
                  </div>

                  {/* Customer & Pickup */}
                  {/* Customer & Pickup */}
                  <div className={card}>
                    <h3 className={heading}>
                      <FiUser size={14} /> Customer &amp; Pickup
                    </h3>

                    <div className="space-y-4">
                      {/* Customer */}
                      <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">
                          {initials(selected.user?.name)}
                        </div>
                        <div className="min-w-0 space-y-0.5 text-xs sm:text-sm">
                          <p className="font-semibold text-slate-900">
                            {selected.user?.name}
                          </p>
                          <p className="text-slate-600 break-all">
                            {selected.user?.email}
                          </p>
                          {selected.user?.phone && (
                            <p className="text-slate-600">
                              {selected.user.phone}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Pickup Address */}
                      {selected.pickupAddress && (
                        <div className="border-t border-slate-100 pt-4 flex items-start gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                            <FiMapPin size={15} />
                          </div>
                          <div className="min-w-0 space-y-1 text-xs sm:text-sm">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                              Pickup Address
                            </p>
                            <p className="font-semibold text-slate-900">
                              {selected.pickupAddress.name}
                            </p>
                            <p className="text-slate-600 leading-relaxed text-xs">
                              {selected.pickupAddress.line1}
                              {selected.pickupAddress.line2 &&
                                `, ${selected.pickupAddress.line2}`}
                              <br />
                              {selected.pickupAddress.city},{" "}
                              {selected.pickupAddress.state} -{" "}
                              {selected.pickupAddress.pincode}
                              <br />
                              {selected.pickupAddress.country}
                            </p>
                            <p className="text-slate-500 text-xs pt-0.5 break-all">
                              {selected.pickupAddress.phone}
                              {selected.pickupAddress.email &&
                                ` · ${selected.pickupAddress.email}`}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Refund Details */}
                  <div className={`${card} text-xs sm:text-sm`}>
                    <h3 className={heading}>
                      <FiCreditCard size={14} /> Refund Details
                    </h3>
                    <div className="divide-y divide-slate-100">
                      <div className={row}>
                        <span className="text-slate-500">Refund Method</span>
                        <span className="font-semibold capitalize text-slate-900">
                          {selected.refundMethod
                            ? selected.refundMethod.replace(/_/g, " ")
                            : "Original Payment"}
                        </span>
                      </div>
                      {selected.upiId && (
                        <div className={row}>
                          <span className="text-slate-500">UPI ID</span>
                          <span className="font-mono text-xs text-slate-900 break-all">
                            {selected.upiId}
                          </span>
                        </div>
                      )}
                      {selected.bankDetails && (
                        <>
                          <div className={row}>
                            <span className="text-slate-500">
                              Account Holder
                            </span>
                            <span className="text-slate-900 font-medium">
                              {selected.bankDetails.accountHolder}
                            </span>
                          </div>
                          <div className={row}>
                            <span className="text-slate-500">
                              Account Number
                            </span>
                            <span className="font-mono text-xs text-slate-900">
                              {selected.bankDetails.accountNumber}
                            </span>
                          </div>
                          <div className={row}>
                            <span className="text-slate-500">IFSC</span>
                            <span className="font-mono text-xs text-slate-900">
                              {selected.bankDetails.ifscCode}
                            </span>
                          </div>
                          <div className={row}>
                            <span className="text-slate-500">Bank</span>
                            <span className="text-slate-900 font-medium">
                              {selected.bankDetails.bankName}
                            </span>
                          </div>
                        </>
                      )}
                      {selected.refundAmount && (
                        <div className={row}>
                          <span className="text-slate-500">Refund Amount</span>
                          <span className="text-base font-bold text-emerald-600 tabular-nums">
                            {formatPrice(selected.refundAmount)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Proof Images */}
                  {allImages.length > 0 && (
                    <div className={card}>
                      <h3 className={heading}>
                        <FiImage size={14} /> Proof Images ({allImages.length})
                      </h3>
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                        {allImages.map((image, index) => (
                          <div
                            key={index}
                            onClick={() =>
                              setActivePreviewImage(image.url || image)
                            }
                            className="relative aspect-square rounded-xl overflow-hidden ring-1 ring-slate-200 cursor-pointer group bg-slate-100"
                          >
                            <img
                              src={image.url || image}
                              alt={`Proof ${index + 1}`}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                              <FiEye size={20} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Timeline */}
                  {selected.timeline?.length > 0 && (
                    <div className={card}>
                      <h3 className={heading}>
                        <FiClock size={14} /> Timeline
                      </h3>
                      <div>
                        {selected.timeline.map((step, index) => (
                          <div key={index} className="flex gap-3">
                            <div className="flex flex-col items-center">
                              <div
                                className={`w-3 h-3 rounded-full mt-1 shrink-0 ring-4 ring-slate-100 ${
                                  statusDot[step.status] || "bg-slate-900"
                                }`}
                              />
                              {index !== selected.timeline.length - 1 && (
                                <div className="w-px flex-1 bg-slate-200 my-1.5" />
                              )}
                            </div>
                            <div className="pb-4">
                              <p className="font-semibold text-xs sm:text-sm text-slate-900">
                                {titleCase(step.status)}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {step.message}
                              </p>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                {formatDateTime(step.timestamp)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Status Update Form */}
                  <div className="rounded-2xl border-2 border-slate-900/10 bg-white p-4 sm:p-5 space-y-4">
                    <h3 className="text-sm font-bold text-slate-900">
                      Update Return Status
                    </h3>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Next Status
                        </label>
                        <select
                          value={newStatus}
                          onChange={(e) => setNewStatus(e.target.value)}
                          disabled={isLocked}
                          className={`${field} font-semibold disabled:opacity-50 disabled:cursor-not-allowed`}
                        >
                          {[
                            selected.status,
                            ...(STATUS_FLOW[selected.status] || []),
                          ].map((s) => (
                            <option key={s} value={s}>
                              {titleCase(s)}
                            </option>
                          ))}
                        </select>
                      </div>

                      {["approved", "refund_initiated", "completed"].includes(
                        newStatus,
                      ) && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Refund Amount (₹)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={refundAmount}
                            onChange={(e) => setRefundAmount(e.target.value)}
                            className={`${field} tabular-nums`}
                            placeholder="e.g. 1499"
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Admin Comments / Customer Notes
                      </label>
                      <textarea
                        value={adminNotes}
                        onChange={(e) => setAdminNotes(e.target.value)}
                        className={`${field} resize-none h-24`}
                        placeholder="Internal notes or updates visible to the customer..."
                      />
                    </div>

                    <button
                      onClick={handleUpdate}
                      disabled={updateMutation.isPending || isLocked}
                      className="w-full py-3 bg-slate-900 text-white rounded-xl text-sm font-semibold shadow-lg shadow-slate-900/15 hover:bg-slate-800 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none transition-all flex items-center justify-center gap-2"
                    >
                      <FiCheck size={16} />
                      {updateMutation.isPending ? "Updating..." : "Save Status"}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white px-8 py-20 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <FiEye size={28} />
                </div>
                <p className="text-base font-bold text-slate-800">
                  No Return Selected
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Pick a request from the queue to view details and update
                  status.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Image Preview Modal Lightbox */}
      {activePreviewImage && (
        <div
          onClick={() => setActivePreviewImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full max-h-[90vh] flex flex-col items-center"
          >
            <button
              onClick={() => setActivePreviewImage(null)}
              aria-label="Close preview"
              className="absolute -top-11 right-0 rounded-full bg-white/10 text-white hover:bg-white/20 p-2"
            >
              <FiX size={20} />
            </button>
            <img
              src={activePreviewImage}
              alt="Proof full preview"
              className="max-h-[82vh] w-auto object-contain rounded-2xl border border-white/15 shadow-2xl"
            />
          </div>
        </div>
      )}
    </>
  );
}
