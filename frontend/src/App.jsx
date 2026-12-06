import { useEffect, useLayoutEffect, useState, lazy, Suspense } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence, MotionConfig } from "framer-motion";
import { Toaster } from "react-hot-toast";

import Navbar from "./components/Navbar";
import ProtectedRoute from "./routes/ProtectedRoute";
import IntroLoader from "./pages/IntroLoader";
import NotFound from "./pages/NotFound";

// Public pages that make up the crawlable site stay in the main bundle.
import Home from "./pages/Home";
import AboutPage from "./pages/AboutPage";
import Gallery from "./pages/Gallery";
import StoryDetail from "./pages/StoryDetail";
import ContactPage from "./pages/ContactPage";
import PackageSection from "./components/PackageSection";
import TestimonialSection from "./components/TestimonialSection";
import Footer from "./components/Footer";
import WeddingCategory from "./pages/WeddingCategory";
import PreWeddingCategory from "./pages/PreWeddingCategory";
import FilmsCategory from "./pages/FilmsCategory";

// Admin screens and the legacy standalone service pages are split out so
// visitors (and Googlebot) never download studio back-office code.
const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
const AdminForgotPassword = lazy(() => import("./pages/admin/AdminForgotPassword"));
const AdminResetPassword = lazy(() => import("./pages/admin/AdminResetPassword"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminHomeContent = lazy(() => import("./pages/admin/AdminHomeContent"));
const AdminGlimpse = lazy(() => import("./pages/admin/AdminGlimpse"));
const AdminAboutStory = lazy(() => import("./pages/admin/AdminAboutStory"));
const AdminBanner = lazy(() => import("./pages/admin/AdminBanner"));
const AdminGallery = lazy(() => import("./pages/admin/AdminGallery"));
const AdminWeddings = lazy(() => import("./pages/admin/AdminWeddings"));
const AdminReviews = lazy(() => import("./pages/admin/AdminReviews"));
const AdminPackages = lazy(() => import("./pages/admin/AdminPackages"));
const AdminInquiries = lazy(() => import("./pages/admin/AdminInquiries"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));

const WeddingPhotography = lazy(() => import("./pages/WeddingPhotography"));
const CinematicVideography = lazy(() => import("./pages/CinematicVideography"));
const PreWeddingShoots = lazy(() => import("./pages/PreWeddingShoots"));
const DroneCover = lazy(() => import("./pages/DroneCover"));

function PageFallback() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      className="flex min-h-screen w-full items-center justify-center bg-[#080807]"
    >
      <span className="loading-sheen h-px w-28" />
    </div>
  );
}

function ScrollToTop() {
  const { pathname, key } = useLocation();

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [key, pathname]);

  return null;
}

function App() {
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");

  useEffect(() => {
    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const timer = setTimeout(() => setLoading(false), prefersReducedMotion ? 160 : 880);
    return () => clearTimeout(timer);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#080807]">
        <ScrollToTop />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: "#171717",
              color: "#fff",
              border: "1px solid rgba(198,167,94,.35)",
            },
          }}
        />
        <AnimatePresence>{loading && <IntroLoader />}</AnimatePresence>

        {!loading && (
          <>
            {!isAdminRoute && (
              <a
                href="#main-content"
                className="sr-only rounded-full bg-[#C6A75E] px-4 py-2 text-xs font-bold uppercase tracking-widest text-black focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200]"
              >
                Skip to content
              </a>
            )}

            <Suspense fallback={<PageFallback />}>
              <div id="main-content" tabIndex={-1}>
                <Routes>
                  {/* Public */}
                  <Route path="/" element={<Home />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route
                    path="/packages"
                    element={
                      <>
                        <PackageSection />
                        <Footer />
                      </>
                    }
                  />
                  <Route path="/gallery" element={<Gallery />} />
                  <Route
                    path="/gallery/story/:slug"
                    element={<StoryDetail key={location.pathname} />}
                  />
                  <Route
                    path="/testimonials"
                    element={
                      <>
                        <TestimonialSection asPage />
                        <Footer />
                      </>
                    }
                  />
                  <Route
                    path="/contact"
                    element={
                      <>
                        <ContactPage asPage />
                        <Footer />
                      </>
                    }
                  />

                  {/* "View more" pages from the homepage categories. */}
                  <Route path="/wedding" element={<WeddingCategory />} />
                  <Route path="/pre-wedding" element={<PreWeddingCategory />} />
                  <Route path="/films" element={<FilmsCategory />} />

                  {/* Admin - login is public, everything else requires a token. */}
                  <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
                  <Route path="/admin/login" element={<AdminLogin />} />
                  <Route path="/admin/forgot-password" element={<AdminForgotPassword />} />
                  <Route path="/admin/reset-password" element={<AdminResetPassword />} />
                  <Route path="/admin/reset-password/:token" element={<AdminResetPassword />} />
                  <Route
                    path="/admin/dashboard"
                    element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>}
                  />
                  <Route
                    path="/admin/home-content"
                    element={<ProtectedRoute><AdminHomeContent /></ProtectedRoute>}
                  />
                  <Route
                    path="/admin/glimpse"
                    element={<ProtectedRoute><AdminGlimpse /></ProtectedRoute>}
                  />
                  <Route
                    path="/admin/about-story"
                    element={<ProtectedRoute><AdminAboutStory /></ProtectedRoute>}
                  />
                  <Route
                    path="/admin/banner"
                    element={<ProtectedRoute><AdminBanner /></ProtectedRoute>}
                  />
                  <Route
                    path="/admin/gallery"
                    element={<ProtectedRoute><AdminGallery /></ProtectedRoute>}
                  />
                  <Route
                    path="/admin/weddings"
                    element={<ProtectedRoute><AdminWeddings /></ProtectedRoute>}
                  />
                  <Route
                    path="/admin/reviews"
                    element={<ProtectedRoute><AdminReviews /></ProtectedRoute>}
                  />
                  <Route
                    path="/admin/testimonials"
                    element={<Navigate to="/admin/reviews" replace />}
                  />
                  <Route
                    path="/admin/packages"
                    element={<ProtectedRoute><AdminPackages /></ProtectedRoute>}
                  />
                  <Route
                    path="/admin/inquiries"
                    element={<ProtectedRoute><AdminInquiries /></ProtectedRoute>}
                  />
                  <Route
                    path="/admin/settings"
                    element={<ProtectedRoute><AdminSettings /></ProtectedRoute>}
                  />

                  {/* Legacy standalone service detail pages. */}
                  <Route path="/services/weddingp" element={<WeddingPhotography />} />
                  <Route path="/services/cinematic" element={<CinematicVideography />} />
                  <Route path="/services/prewedshoots" element={<PreWeddingShoots />} />
                  <Route path="/services/droneCover" element={<DroneCover />} />

                  <Route path="*" element={<NotFound />} />
                </Routes>
              </div>
            </Suspense>

            {!isAdminRoute && <Navbar />}
          </>
        )}
      </div>
    </MotionConfig>
  );
}

export default App;
