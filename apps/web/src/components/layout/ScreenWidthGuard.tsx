import React from "react";
import { useLocation } from "react-router-dom";
import { Monitor } from "lucide-react";

interface ScreenWidthGuardProps {
  children: React.ReactNode;
}

/**
 * ScreenWidthGuard
 * Displays a full-screen prompt on narrow viewports (< 768px / mobile)
 * for all application screens EXCEPT the landing page and onboarding.
 */
export const ScreenWidthGuard: React.FC<ScreenWidthGuardProps> = ({ children }) => {
  const location = useLocation();

  // Exclude landing page ("/") and onboarding flow ("/onboarding", "/register", "/login")
  const isExcluded =
    location.pathname === "/" ||
    location.pathname.startsWith("/onboarding") ||
    location.pathname.startsWith("/register") ||
    location.pathname.startsWith("/login");

  if (isExcluded) {
    return <>{children}</>;
  }

  return (
    <>
      {/* Mobile/Narrow Screen Warning Overlay */}
      <div className="md:hidden flex flex-col items-center justify-center min-h-[80vh] px-6 py-12 text-center bg-slate-50">
        <div className="w-16 h-16 rounded-3xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 mb-5 shadow-xs">
          <Monitor className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">
          Screen width too narrow
        </h2>
        <p className="text-sm text-slate-600 max-w-sm leading-relaxed">
          Screen width too narrow. Please use a device with a broader screen.
        </p>
      </div>

      {/* Render children normally on md and broader screens */}
      <div className="hidden md:contents">{children}</div>
    </>
  );
};
