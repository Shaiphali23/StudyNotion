"use client";
import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import Link from "next/link";
import {
  VscAccount,
  VscCollection,
  VscMortarBoard,
  VscVm,
} from "react-icons/vsc";
import { getAdminStats } from "../../../../services/operations/courseDetailsAPI";
import { ACCOUNT_TYPE } from "../../../../utils/constants";

const AdminDashboard = () => {
  const { token } = useSelector((state) => state.auth);
  const { user } = useSelector((state) => state.profile);
  const [stats, setStats] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.accountType !== ACCOUNT_TYPE.ADMIN) return;
    const loadDashboardData = async () => {
      const result = await getAdminStats(token);
      if (result) {
        setStats(result.stats);
        setCategories(result.categories || []);
      }
      setLoading(false);
    };
    loadDashboardData();
  }, [token, user]);

  if (user?.accountType !== ACCOUNT_TYPE.ADMIN) {
    return (
      <div className="text-white">
        <h1 className="text-2xl font-bold mb-2">Admin Dashboard</h1>
        <p className="text-richblack-300">
          This page is only accessible to Admin accounts.
        </p>
      </div>
    );
  }

  const statCards = [
    {
      label: "Total Categories",
      value: stats?.totalCategories ?? 0,
      icon: VscCollection,
    },
    {
      label: "Total Courses",
      value: stats?.totalCourses ?? 0,
      icon: VscVm,
    },
    {
      label: "Students",
      value: stats?.totalStudents ?? 0,
      icon: VscMortarBoard,
    },
    {
      label: "Instructors",
      value: stats?.totalInstructors ?? 0,
      icon: VscAccount,
    },
  ];

  return (
    <div className="text-white">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold">
          Hi, {user?.firstName ?? ""}
        </h1>
        <p className="text-richblack-400">Welcome to the Admin Dashboard.</p>
      </div>

      {loading ? (
        <div className="flex justify-center items-center">
          <p className="text-lg">Loading...</p>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="bg-richblack-800 border border-richblack-700 rounded-lg p-5 flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm text-richblack-300">{card.label}</p>
                    <p className="text-2xl font-semibold mt-1">{card.value}</p>
                  </div>
                  <Icon className="text-4xl text-yellow-50" />
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-richblack-800 border border-richblack-700 rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Categories</h2>
                <Link
                  href="/dashboard/admin-categories"
                  className="text-sm text-yellow-50 hover:underline"
                >
                  Manage all
                </Link>
              </div>

              {categories.length === 0 ? (
                <div className="text-richblack-300">
                  <p>No categories created yet.</p>
                  <Link
                    href="/dashboard/admin-categories"
                    className="inline-block mt-4 rounded-md bg-yellow-50 hover:bg-yellow-100 text-black font-semibold py-2 px-5 transition-all"
                  >
                    Create Category
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {categories.map((category) => (
                    <div
                      key={category._id}
                      className="flex items-start justify-between gap-4 rounded-md bg-richblack-700 p-4"
                    >
                      <div>
                        <p className="font-semibold">{category.name}</p>
                        {category.description && (
                          <p className="text-sm text-richblack-300 mt-1">
                            {category.description}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 text-xs text-richblack-300 bg-richblack-800 px-3 py-1 rounded-full">
                        {category.courseCount ?? 0} course(s)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-richblack-800 border border-richblack-700 rounded-lg p-6 h-fit">
              <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
              <div className="flex flex-col gap-3">
                <Link
                  href="/dashboard/admin-categories"
                  className="rounded-md bg-yellow-50 hover:bg-yellow-100 text-black font-semibold py-2 px-5 text-center transition-all"
                >
                  Manage Categories
                </Link>
                <Link
                  href="/dashboard/my-profile"
                  className="rounded-md bg-richblack-700 hover:bg-richblack-600 text-richblack-5 font-semibold py-2 px-5 text-center transition-all"
                >
                  View Profile
                </Link>
              </div>
              <p className="text-xs text-richblack-400 mt-4">
                Categories created here are saved in MongoDB and appear in the
                navbar catalog and the Add Course form.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
