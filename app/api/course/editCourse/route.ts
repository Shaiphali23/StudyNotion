import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { writeFile } from "fs/promises";
import path from "path";
import os from "os";
import Course from "@/models/Course";
import Category from "@/models/Category";

async function parseBody(req: NextRequest): Promise<{
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  updates: Record<string, any>;
  thumbnailFile: File | null;
}> {
  const contentType = req.headers.get("content-type") || "";
  if (contentType.includes("multipart/form-data")) {
    const formData = await req.formData();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updates: Record<string, any> = {};
    for (const [key, value] of formData.entries()) {
      if (typeof value === "string") {
        updates[key] = value;
      }
    }
    const raw = formData.get("thumbnailImage") as unknown;
    const thumbnailFile =
      raw && typeof raw !== "string" ? (raw as File) : null;
    return { updates, thumbnailFile };
  }
  const updates = await req.json();
  return {
    updates: updates && typeof updates === "object" ? updates : {},
    thumbnailFile: null,
  };
}

function parseStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item)).filter(Boolean);
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item)).filter(Boolean);
      }
      if (typeof parsed === "string" && parsed) return [parsed];
    } catch {
      // not JSON, treat as a single value
    }
    return [trimmed];
  }
  return [];
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const auth = requireRole(req, "Instructor");
    if ("error" in auth) return auth.error;

    const { updates, thumbnailFile } = await parseBody(req);
    const { courseId } = updates;

    if (!courseId || typeof courseId !== "string") {
      return NextResponse.json(
        { success: false, message: "Course ID is required" },
        { status: 400 }
      );
    }

    if (!Types.ObjectId.isValid(courseId)) {
      return NextResponse.json(
        { success: false, message: "Invalid course ID" },
        { status: 400 }
      );
    }

    const existingCourse = await Course.findById(courseId);
    if (!existingCourse) {
      return NextResponse.json(
        { success: false, message: "Course not found" },
        { status: 404 }
      );
    }

    if (existingCourse.instructor?.toString() !== auth.user.id) {
      return NextResponse.json(
        { success: false, message: "You are not allowed to edit this course" },
        { status: 403 }
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateData: Record<string, any> = {};

    for (const [key, value] of Object.entries(updates)) {
      if (key === "courseId" || value === undefined || value === null) continue;

      switch (key) {
        case "courseName":
        case "courseDescription":
        case "whatYouWillLearn":
          updateData[key] = String(value);
          break;
        case "price": {
          const numericPrice = Number(value);
          if (!Number.isFinite(numericPrice) || numericPrice < 0) {
            return NextResponse.json(
              { success: false, message: "Price must be a valid number" },
              { status: 400 }
            );
          }
          updateData.price = numericPrice;
          break;
        }
        case "category": {
          const categoryId = String(value);
          if (!Types.ObjectId.isValid(categoryId)) {
            return NextResponse.json(
              { success: false, message: "Invalid category" },
              { status: 400 }
            );
          }
          const categoryExists = await Category.exists({ _id: categoryId });
          if (!categoryExists) {
            return NextResponse.json(
              { success: false, message: "Invalid category" },
              { status: 400 }
            );
          }
          updateData.category = categoryId;
          break;
        }
        case "tag":
        case "instructions":
          updateData[key] = parseStringArray(value);
          break;
        case "status":
          if (value !== "Draft" && value !== "Published") {
            return NextResponse.json(
              { success: false, message: "Invalid course status" },
              { status: 400 }
            );
          }
          updateData.status = value;
          break;
        case "thumbnail":
          if (typeof value === "string" && value) {
            updateData.thumbnail = value;
          }
          break;
        default:
          break;
      }
    }

    if (thumbnailFile && thumbnailFile.size > 0) {
      const bytes = Buffer.from(await thumbnailFile.arrayBuffer());
      const safeName = path
        .basename(thumbnailFile.name || "thumbnail")
        .replace(/[^a-zA-Z0-9._-]/g, "_");
      const tmpPath = path.join(os.tmpdir(), `${Date.now()}-${safeName}`);
      await writeFile(tmpPath, bytes);
      const thumbnailImage = await uploadToCloudinary(
        tmpPath,
        process.env.FOLDER_NAME || "StudyNotion"
      );
      updateData.thumbnail = (
        thumbnailImage as unknown as { secure_url: string }
      ).secure_url;
    }

    if (Object.keys(updateData).length > 0) {
      await Course.findByIdAndUpdate(
        courseId,
        { $set: updateData },
        { new: true, runValidators: true }
      );
    }

    const updatedCourse = await Course.findOne({ _id: courseId })
      .populate({
        path: "instructor",
        populate: { path: "additionalDetails" },
      })
      .populate("category")
      .populate("ratingAndReviews")
      .populate({
        path: "courseContent",
        populate: { path: "subSection" },
      })
      .exec();

    return NextResponse.json(
      {
        success: true,
        message: "Course updated successfully",
        data: updatedCourse,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("EDIT COURSE API ERROR:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, message: "Error updating course", error: message },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  return POST(req);
}
