import Navbar from "@/components/common/Navbar";
import Footer from "@/components/common/Footer";
import NotFoundContent from "@/components/common/NotFoundContent";

export const metadata = {
  title: "404 — Page Not Found | StudyNotion",
};

export default function NotFound() {
  return (
    <>
      <Navbar />
      <NotFoundContent />
      <Footer />
    </>
  );
}
