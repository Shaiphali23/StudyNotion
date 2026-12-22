import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import Category from "@/models/Category";
import Course from "@/models/Course";
import User from "@/models/User";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const auth = requireRole(req, "Admin");
    if ("error" in auth) return auth.error;

    const [
      totalCategories,
      totalCourses,
      totalStudents,
      totalInstructors,
      allCategories,
    ] = await Promise.all([
      Category.countDocuments(),
      Course.countDocuments(),
      User.countDocuments({ accountType: "Student" }),
      User.countDocuments({ accountType: "Instructor" }),
      Category.find({}, { name: true, description: true }).lean(),
    ]);

    const categories = await Promise.all(
      allCategories.map(async (category) => ({
        ...category,
        courseCount: await Course.countDocuments({ category: category._id }),
      }))
    );

    return NextResponse.json(
      {
        success: true,
        stats: {
          totalCategories,
          totalCourses,
          totalStudents,
          totalInstructors,
        },
        categories,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error(error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      {
        success: false,
        message: "An error occurred while fetching admin dashboard data",
        error: message,
      },
      { status: 500 }
    );
  }
}
