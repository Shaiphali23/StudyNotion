"use client";
import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { MdModeEditOutline } from "react-icons/md";
import { RiDeleteBinLine } from "react-icons/ri";
import {
  createCategory,
  deleteCategory,
  fetchCourseCategories,
  updateCategory,
} from "../../../../services/operations/courseDetailsAPI";
import { ACCOUNT_TYPE } from "../../../../utils/constants";
import ConfirmationModal from "../../../common/ConfirmationModal";

const notifyCategoriesUpdated = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("categories:updated"));
  }
};

const CreateCategory = () => {
  const { token } = useSelector((state) => state.auth);
  const { user } = useSelector((state) => state.profile);
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [confirmationModal, setConfirmationModal] = useState(null);

  useEffect(() => {
    if (user?.accountType !== ACCOUNT_TYPE.ADMIN) return;
    const loadCategories = async () => {
      const result = await fetchCourseCategories();
      setCategories(result);
      setFetching(false);
    };
    loadCategories();
  }, [user]);

  if (user?.accountType !== ACCOUNT_TYPE.ADMIN) {
    return (
      <div className="text-white">
        <h1 className="text-2xl font-bold mb-2">Manage Categories</h1>
        <p className="text-richblack-300">
          This page is only accessible to Admin accounts.
        </p>
      </div>
    );
  }

  const resetForm = () => {
    setName("");
    setDescription("");
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    if (!trimmedName || !trimmedDescription) {
      toast.error("All fields are required");
      return;
    }

    setLoading(true);
    if (editingId) {
      const updated = await updateCategory(
        { categoryId: editingId, name: trimmedName, description: trimmedDescription },
        token
      );
      setLoading(false);
      if (updated) {
        setCategories((prev) =>
          prev.map((category) =>
            category._id === editingId
              ? {
                  ...category,
                  name: updated.name,
                  description: updated.description,
                }
              : category
          )
        );
        notifyCategoriesUpdated();
        resetForm();
      }
    } else {
      const created = await createCategory(
        { name: trimmedName, description: trimmedDescription },
        token
      );
      setLoading(false);
      if (created) {
        setCategories((prev) => [
          ...prev,
          { ...created, courseCount: created.courseCount ?? 0 },
        ]);
        notifyCategoriesUpdated();
        resetForm();
      }
    }
  };

  const handleEdit = (category) => {
    setEditingId(category._id);
    setName(category.name);
    setDescription(category.description || "");
  };

  const handleDelete = async (categoryId) => {
    setLoading(true);
    const deleted = await deleteCategory({ categoryId }, token);
    setLoading(false);
    if (deleted) {
      setCategories((prev) =>
        prev.filter((category) => category._id !== categoryId)
      );
      notifyCategoriesUpdated();
      if (editingId === categoryId) resetForm();
    }
    setConfirmationModal(null);
  };

  const requestDelete = (category) => {
    if ((category.courseCount ?? 0) > 0) {
      toast.error(
        `Cannot delete "${category.name}" because it has ${category.courseCount} course(s). Remove or reassign them first.`
      );
      return;
    }
    setConfirmationModal({
      text1: `Delete "${category.name}"?`,
      text2: "This category will be permanently removed.",
      btn1Text: "Delete",
      btn2Text: "Cancel",
      btn1Handler: loading ? () => {} : () => handleDelete(category._id),
      btn2Handler: loading ? () => {} : () => setConfirmationModal(null),
    });
  };

  return (
    <div className="text-white">
      <h1 className="text-2xl font-bold mb-6">Manage Categories</h1>
      <div className="flex flex-col lg:flex-row gap-8">
        <form
          onSubmit={handleSubmit}
          className="lg:w-1/2 rounded-md border border-richblack-700 bg-richblack-800 p-6 space-y-6"
        >
          <h2 className="text-lg font-semibold">
            {editingId ? "Edit Category" : "Create Category"}
          </h2>

          <div className="flex flex-col">
            <label htmlFor="categoryName" className="text-sm text-richblack-5 mb-2">
              Category Name <sup className="text-pink-600">*</sup>
            </label>
            <input
              id="categoryName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter category name"
              className="p-2 bg-richblack-700 text-white rounded-md focus:outline-none"
            />
          </div>

          <div className="flex flex-col">
            <label
              htmlFor="categoryDescription"
              className="text-sm text-richblack-5 mb-2"
            >
              Description <sup className="text-pink-600">*</sup>
            </label>
            <textarea
              id="categoryDescription"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter category description"
              className="p-2 bg-richblack-700 text-white rounded-md focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-x-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                disabled={loading}
                className="rounded-md bg-richblack-300 py-2 px-5 font-semibold text-richblack-900 disabled:opacity-60"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-x-2 rounded-md bg-yellow-50 hover:bg-yellow-100 text-black font-semibold py-2 px-5 transition-all disabled:opacity-60"
            >
              {loading
                ? editingId
                  ? "Updating..."
                  : "Creating..."
                : editingId
                  ? "Update Category"
                  : "Create Category"}
            </button>
          </div>
        </form>

        <div className="lg:w-1/2">
          <h2 className="text-lg font-semibold mb-4">
            Existing Categories {categories.length > 0 && `(${categories.length})`}
          </h2>
          {fetching ? (
            <p className="text-richblack-300">Loading...</p>
          ) : categories.length === 0 ? (
            <p className="text-richblack-300">
              No categories yet. Create the first one.
            </p>
          ) : (
            <div className="space-y-3">
              {categories.map((category) => (
                <div
                  key={category._id}
                  className="flex items-start justify-between gap-4 rounded-md border border-richblack-700 bg-richblack-800 p-4"
                >
                  <div>
                    <p className="font-semibold text-richblack-5">
                      {category.name}
                    </p>
                    {category.description && (
                      <p className="text-sm text-richblack-300 mt-1">
                        {category.description}
                      </p>
                    )}
                    <p className="text-xs text-richblack-400 mt-2">
                      {category.courseCount ?? 0} course(s)
                    </p>
                  </div>

                  <div className="flex items-center gap-x-4 shrink-0">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleEdit(category)}
                      className="text-yellow-50 hover:text-yellow-100 transition disabled:opacity-60"
                      title="Edit category"
                    >
                      <MdModeEditOutline size={20} />
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => requestDelete(category)}
                      className="text-[#D11A2A] transition disabled:opacity-60"
                      title="Delete category"
                    >
                      <RiDeleteBinLine size={20} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {confirmationModal && <ConfirmationModal modalData={confirmationModal} />}
    </div>
  );
};

export default CreateCategory;
