import Link from "next/link";

type NotFoundContentProps = {
  code?: string;
  title?: string;
  description?: string;
  primaryHref?: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
};

export default function NotFoundContent({
  code = "404",
  title = "Page Not Found",
  description = "Sorry, the page you are looking for doesn't exist or has been moved. Let's get you back on track.",
  primaryHref = "/",
  primaryLabel = "Back to Home",
  secondaryHref = "/dashboard/my-profile",
  secondaryLabel = "Go to Dashboard",
}: NotFoundContentProps) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-20 text-white">
      <div className="w-full max-w-2xl rounded-2xl border border-richblack-700 bg-richblack-800 px-6 py-12 text-center shadow-xl sm:px-12">
        <p className="text-7xl font-extrabold text-yellow-50 sm:text-8xl">
          {code}
        </p>
        <h1 className="mt-4 text-2xl font-semibold sm:text-3xl">{title}</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-richblack-300 sm:text-base">
          {description}
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href={primaryHref}
            className="rounded-md bg-yellow-50 px-6 py-2.5 font-semibold text-richblack-900 transition hover:bg-yellow-100"
          >
            {primaryLabel}
          </Link>
          <Link
            href={secondaryHref}
            className="rounded-md border border-richblack-600 bg-richblack-700 px-6 py-2.5 font-semibold text-richblack-5 transition hover:bg-richblack-600"
          >
            {secondaryLabel}
          </Link>
        </div>
      </div>
    </main>
  );
}
