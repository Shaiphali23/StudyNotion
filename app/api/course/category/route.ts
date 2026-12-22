import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import Category from "@/models/Category";
import Course from "@/models/Course";

export async function GET() {
  try {
    await connectDB();
    const allCategories = await Category.find(
      {},
      { name: true, description: true }
    ).lean();

    const categories = await Promise.all(
      allCategories.map(async (category) => ({
        ...category,
        courseCount: await Course.countDocuments({ category: category._id }),
      }))
    );

    return NextResponse.json(
      {
        success: true,
        message: "All Category retrieved Successfully",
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
        message: "An error occurred while fetching categories",
        error: message,
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const auth = requireRole(req, "Admin");
    if ("error" in auth) return auth.error;

    const { name, description } = await req.json();

    if (!name || !description) {
      return NextResponse.json(
        { success: false, message: "All fields are required" },
        { status: 400 }
      );
    }

    const categoryDetails = await Category.create({
      name: name.trim(),
      description: description.trim(),
    });

    return NextResponse.json(
      {
        success: true,
        message: "Category created Successfully",
        category: categoryDetails,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      {
        success: false,
        message: "An error occurred while creating the category",
        error: message,
      },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    await connectDB();
    const auth = requireRole(req, "Admin");
    if ("error" in auth) return auth.error;

    const { categoryId, name, description } = await req.json();

    if (!categoryId || !mongoose.Types.ObjectId.isValid(categoryId)) {
      return NextResponse.json(
        { success: false, message: "Invalid category ID" },
        { status: 400 }
      );
    }

    if (!name || !description) {
      return NextResponse.json(
        { success: false, message: "All fields are required" },
        { status: 400 }
      );
    }

    const categoryDetails = await Category.findByIdAndUpdate(
      categoryId,
      { name: name.trim(), description: description.trim() },
      { new: true }
    );

    if (!categoryDetails) {
      return NextResponse.json(
        { success: false, message: "Category not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Category updated Successfully",
        category: categoryDetails,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      {
        success: false,
        message: "An error occurred while updating the category",
        error: message,
      },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await connectDB();
    const auth = requireRole(req, "Admin");
    if ("error" in auth) return auth.error;

    const { categoryId } = await req.json();

    if (!categoryId || !mongoose.Types.ObjectId.isValid(categoryId)) {
      return NextResponse.json(
        { success: false, message: "Invalid category ID" },
        { status: 400 }
      );
    }

    const categoryDetails = await Category.findById(categoryId);
    if (!categoryDetails) {
      return NextResponse.json(
        { success: false, message: "Category not found" },
        { status: 404 }
      );
    }

    const courseCount = await Course.countDocuments({ category: categoryId });
    if (courseCount > 0) {
      return NextResponse.json(
        {
          success: false,
          message: `Cannot delete category with ${courseCount} course(s). Remove or reassign them first.`,
        },
        { status: 400 }
      );
    }

    await Category.findByIdAndDelete(categoryId);

    return NextResponse.json(
      {
        success: true,
        message: "Category deleted Successfully",
        categoryId,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      {
        success: false,
        message: "An error occurred while deleting the category",
        error: message,
      },
      { status: 500 }
    );
  }
}
