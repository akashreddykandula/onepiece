import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import {
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiX,
  FiCheck,
  FiGrid,
  FiLayers,
  FiStar,
  FiCornerDownRight,
  FiFolder,
} from "react-icons/fi";
import { categoryAPI } from "@services/api";
import PageLoader from "@components/ui/PageLoader";
import toast from "react-hot-toast";

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.04 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 320, damping: 26 },
  },
};

export default function AdminCategories() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm();

  const { data, isLoading } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: () =>
      categoryAPI
        .getAll({ includeSubcategories: "true" })
        .then((r) => r.data.categories),
    staleTime: 30000,
  });

  const parentCategories = data || [];

  const saveMutation = useMutation({
    mutationFn: (d) =>
      editItem ? categoryAPI.update(editItem._id, d) : categoryAPI.create(d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-categories"] });
      toast.success(editItem ? "Category updated!" : "Category created!");
      closeForm();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Save failed"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => categoryAPI.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-categories"] });
      toast.success("Category deleted successfully");
    },
    onError: (err) =>
      toast.error(err.response?.data?.message || "Delete failed"),
  });

  const openEdit = (cat) => {
    setEditItem(cat);
    setValue("name", cat.name);
    setValue("description", cat.description || "");
    setValue("isFeatured", cat.isFeatured || false);
    setValue("sortOrder", cat.sortOrder || 0);
    setValue("parent", cat.parent || "");
    setShowForm(true);
  };

  const openNew = (parentId = "") => {
    setEditItem(null);
    reset();
    if (parentId) setValue("parent", parentId);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditItem(null);
    reset();
  };

  const totalSubcategories =
    data?.reduce((acc, cat) => acc + (cat.subcategories?.length || 0), 0) || 0;
  const featuredCount = data?.filter((cat) => cat.isFeatured).length || 0;

  return (
    <>
      <Helmet>
        <title>Categories | Admin</title>
      </Helmet>

      <div className="space-y-6 max-w-[1600px] mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white border border-slate-200/80 rounded-2xl px-6 py-5 shadow-xs">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-rose-700/80 mb-1">
              Catalog Structure
            </p>
            <h1 className="font-display font-bold text-2xl text-slate-900 tracking-tight flex items-center gap-2.5">
              <FiGrid className="text-rose-700" size={22} /> Categories
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Organize parent categories, nested subcategories, and featured
              storefront picks
            </p>
          </div>

          <motion.button
            type="button"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => openNew()}
            className="inline-flex items-center justify-center gap-2 bg-rose-800 hover:bg-rose-900 text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-xs transition cursor-pointer shrink-0"
          >
            <FiPlus size={16} /> Add Category
          </motion.button>
        </div>

        {/* KPI Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex items-center gap-3.5 shadow-xs">
            <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-200/60 text-rose-700 flex items-center justify-center shrink-0">
              <FiFolder size={19} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Main Categories
              </p>
              <p className="text-xl font-bold text-slate-900 tabular-nums">
                {data?.length || 0}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex items-center gap-3.5 shadow-xs">
            <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <FiLayers size={19} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Subcategories
              </p>
              <p className="text-xl font-bold text-slate-900 tabular-nums">
                {totalSubcategories}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex items-center gap-3.5 shadow-xs">
            <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200/70 text-amber-700 flex items-center justify-center shrink-0">
              <FiStar size={19} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Featured Picks
              </p>
              <p className="text-xl font-bold text-slate-900 tabular-nums">
                {featuredCount}
              </p>
            </div>
          </div>
        </div>

        {/* Create / Edit Modal */}
        <AnimatePresence>
          {showForm && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={closeForm}
                className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs"
              />

              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 12 }}
                transition={{ type: "spring", duration: 0.25 }}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl relative z-10 w-full max-w-xl"
              >
                <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-100">
                  <div>
                    <h2 className="font-bold text-lg text-slate-900">
                      {editItem ? "Edit Category" : "New Category"}
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {editItem
                        ? "Update category details and hierarchy"
                        : "Create a main category or nested subcategory"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={closeForm}
                    className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                  >
                    <FiX size={18} />
                  </button>
                </div>

                <form
                  onSubmit={handleSubmit((d) =>
                    saveMutation.mutate({ ...d, parent: d.parent || null }),
                  )}
                  className="grid md:grid-cols-2 gap-4"
                >
                  <div className="md:col-span-2">
                    <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                      Name *
                    </label>
                    <input
                      {...register("name", { required: "Name is required" })}
                      className={`w-full text-sm bg-white border rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-600/10 ${
                        errors.name
                          ? "border-rose-500 focus:border-rose-500"
                          : "border-slate-200 focus:border-rose-600"
                      }`}
                      placeholder="e.g. Men's Collection"
                    />
                    {errors.name && (
                      <p className="text-xs text-rose-600 mt-1 font-medium">
                        {errors.name.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                      Parent Category
                    </label>
                    <select
                      {...register("parent")}
                      className="w-full text-sm bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:border-rose-600 focus:ring-2 focus:ring-rose-600/10"
                    >
                      <option value="">None (Main Category)</option>
                      {parentCategories
                        .filter((c) => c._id !== editItem?._id)
                        .map((cat) => (
                          <option key={cat._id} value={cat._id}>
                            {cat.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                      Sort Order
                    </label>
                    <input
                      {...register("sortOrder")}
                      type="number"
                      className="w-full text-sm bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:border-rose-600 focus:ring-2 focus:ring-rose-600/10"
                      placeholder="0"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                      Description
                    </label>
                    <input
                      {...register("description")}
                      className="w-full text-sm bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:border-rose-600 focus:ring-2 focus:ring-rose-600/10"
                      placeholder="Short category summary"
                    />
                  </div>

                  <label
                    htmlFor="isFeatured"
                    className="md:col-span-2 flex items-center gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 cursor-pointer"
                  >
                    <input
                      {...register("isFeatured")}
                      type="checkbox"
                      id="isFeatured"
                      className="w-4 h-4 accent-rose-800 rounded cursor-pointer"
                    />
                    <span className="text-sm font-medium text-slate-800">
                      Featured on storefront homepage
                    </span>
                  </label>

                  <div className="md:col-span-2 flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={closeForm}
                      className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saveMutation.isPending}
                      className="inline-flex items-center gap-2 bg-rose-800 hover:bg-rose-900 disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
                    >
                      <FiCheck size={15} />
                      {saveMutation.isPending
                        ? "Saving…"
                        : editItem
                          ? "Update Category"
                          : "Create Category"}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Categories Grid */}
        {isLoading ? (
          <PageLoader />
        ) : (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="grid md:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {data?.map((cat) => (
              <motion.div
                layout
                variants={itemVariants}
                key={cat._id}
                className="group bg-white border border-slate-200/80 hover:border-slate-300 rounded-2xl p-5 shadow-xs hover:shadow-sm transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start gap-3.5">
                    <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200/70 overflow-hidden shrink-0 flex items-center justify-center">
                      {cat.image?.url ? (
                        <img
                          src={cat.image.url}
                          alt={cat.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <span className="font-bold text-lg text-slate-500">
                          {cat.name?.[0]?.toUpperCase()}
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-semibold text-slate-900 text-base truncate">
                            {cat.name}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                            {cat.productCount || 0} products · Order{" "}
                            {cat.sortOrder || 0}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEdit(cat)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                            title="Edit Category"
                          >
                            <FiEdit2 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Delete "${cat.name}"?`))
                                deleteMutation.mutate(cat._id);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
                            title="Delete Category"
                          >
                            <FiTrash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {cat.isFeatured && (
                        <span className="inline-flex items-center gap-1 mt-2 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80">
                          <FiStar size={10} /> Featured
                        </span>
                      )}
                    </div>
                  </div>

                  {cat.description && (
                    <p className="text-xs text-slate-500 mt-3 line-clamp-2 leading-relaxed">
                      {cat.description}
                    </p>
                  )}

                  {/* Subcategories */}
                  <div className="mt-4 pt-3.5 border-t border-slate-100">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Subcategories ({cat.subcategories?.length || 0})
                      </span>
                      <button
                        type="button"
                        onClick={() => openNew(cat._id)}
                        className="text-xs font-semibold text-rose-700 hover:text-rose-900 inline-flex items-center gap-0.5 cursor-pointer"
                      >
                        <FiPlus size={12} /> Add
                      </button>
                    </div>

                    {cat.subcategories?.length > 0 ? (
                      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                        {cat.subcategories.map((s) => (
                          <div
                            key={s._id}
                            className="group/sub flex items-center justify-between rounded-xl bg-slate-50/90 hover:bg-rose-50/50 border border-slate-200/50 px-3 py-1.5 transition-colors"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <FiCornerDownRight
                                className="text-slate-400 shrink-0"
                                size={12}
                              />
                              <span className="text-xs font-medium text-slate-700 truncate">
                                {s.name}
                              </span>
                            </div>

                            <div className="flex items-center gap-0.5 opacity-80 group-hover/sub:opacity-100 shrink-0">
                              <button
                                type="button"
                                onClick={() => openEdit(s)}
                                className="p-1 rounded-md text-slate-400 hover:text-slate-900 hover:bg-white transition cursor-pointer"
                                title="Edit Subcategory"
                              >
                                <FiEdit2 size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`Delete "${s.name}"?`)) {
                                    deleteMutation.mutate(s._id);
                                  }
                                }}
                                className="p-1 rounded-md text-slate-400 hover:text-rose-700 hover:bg-white transition cursor-pointer"
                                title="Delete Subcategory"
                              >
                                <FiTrash2 size={12} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic py-1">
                        No subcategories yet
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}

            {!data?.length && (
              <div className="md:col-span-3 bg-white border border-dashed border-slate-200 rounded-2xl text-center py-14 text-slate-400">
                <FiFolder className="mx-auto mb-2.5 text-slate-300" size={32} />
                <p className="text-sm font-medium text-slate-600">
                  No categories found
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Create your first category to organize products.
                </p>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </>
  );
}
