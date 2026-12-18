import React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowUpRight, ArrowRight, Check, Heart } from "lucide-react";
import { useAuthStore } from "../stores/auth.store";
import heroCoupleImg from "/hero-couple.jpg";

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryOrientation = searchParams.get("orientation")?.toLowerCase();
  const { isAuthenticated, profile, openLoginModal } = useAuthStore();

  const heroImageUrl =
    queryOrientation === "gay"
      ? "/hero-gay.jpg"
      : queryOrientation === "lesbian"
        ? "/hero-lesbian.jpg"
        : heroCoupleImg;

  const handlePrimaryCta = () => {
    if (isAuthenticated) {
      navigate(profile ? "/discover" : "/onboarding");
    } else {
      openLoginModal();
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6F2] text-[#22151C] font-sans selection:bg-[#6B1248]/15 selection:text-[#6B1248]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 bg-[#FAF6F2]/95 backdrop-blur-sm border-b border-[#E9DFD7]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between">
          <a href="#" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-[#6B1248] text-white flex items-center justify-center shadow-xs">
              <Heart className="w-4 h-4 fill-current" />
            </span>
            <span className="font-serif text-xl font-semibold tracking-tight text-[#22151C]">
              Ever Pride
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#4A3842]">
            <a href="#how-it-works" className="hover:text-[#6B1248] transition-colors">
              How it works
            </a>
            <a href="#safety" className="hover:text-[#6B1248] transition-colors">
              Safety
            </a>
            <a href="#success-stories" className="hover:text-[#6B1248] transition-colors">
              Success stories
            </a>
            <a href="#faqs" className="hover:text-[#6B1248] transition-colors">
              FAQs
            </a>
          </nav>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handlePrimaryCta}
              className="text-sm font-semibold text-[#6B1248] hover:text-[#510D36] transition-colors cursor-pointer"
            >
              {isAuthenticated ? "Dashboard" : "Log in"}
            </button>
            <button
              type="button"
              onClick={handlePrimaryCta}
              className="px-4 sm:px-5 py-2.5 rounded-full bg-[#6B1248] hover:bg-[#510D36] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <span>Join Ever Pride</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 sm:pt-14 sm:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-[#F4E8EE] text-[#6B1248] text-[11px] font-bold tracking-[0.14em] uppercase">
              LGBTQ+ CENTERED / ALL ORIENTATIONS WELCOME
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] leading-[1.06] tracking-tight text-[#22151C]">
              Find someone
              <br />
              <span className="italic text-[#6B1248]">to build a life with.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#5A4952] leading-relaxed max-w-lg">
              Ever Pride is a U.S. matchmaking community for LGBTQ+ adults and anyone looking for marriage.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handlePrimaryCta}
                className="px-6 py-3 rounded-full bg-[#6B1248] hover:bg-[#510D36] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer shadow-sm"
              >
                <span>Find my match</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
              <a
                href="#how-it-works"
                className="px-6 py-3 rounded-full border border-[#D8C9D1] bg-white/70 hover:bg-white text-[#22151C] text-sm font-semibold transition-colors"
              >
                See how it works
              </a>
            </div>

            <p className="text-xs text-[#7B6973] pt-1">
              18+ · For marriage-minded adults across the United States
            </p>
          </div>

          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div className="w-full max-w-[460px] aspect-[4/4.2] rounded-t-full rounded-b-3xl overflow-hidden border border-[#E6DAD1] shadow-md bg-[#EFE7DF]">
              <img
                src={heroImageUrl}
                alt="Happy couple"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Plum Pillars Strip */}
      <div className="bg-[#6B1248] text-white py-3.5 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs sm:text-sm font-medium">
          <span>
            <span className="text-white/70 mr-2 font-semibold">01</span>
            LGBTQ+ centered
          </span>
          <span>
            <span className="text-white/70 mr-2 font-semibold">02</span>
            Marriage-minded
          </span>
          <span>
            <span className="text-white/70 mr-2 font-semibold">03</span>
            Privacy on your terms
          </span>
        </div>
      </div>

      {/* 01 / HOW IT WORKS */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-8">
        <div className="space-y-2">
          <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#6B1248]">
            01 / HOW IT WORKS
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#22151C]">
            From hello to something lasting.
          </h2>
          <p className="text-sm sm:text-base text-[#5A4952]">
            Start with what matters to you, then get to know people at your own pace.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="p-6 rounded-2xl bg-white border border-[#EAE0D8] space-y-2.5">
            <p className="text-xs font-semibold text-[#7B6973]">01 /</p>
            <h3 className="font-serif text-xl text-[#22151C]">Show up as yourself</h3>
            <p className="text-sm text-[#5A4952] leading-relaxed">
              Tell people what matters to you and what a life together might look like.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#F4E8EE] border border-[#E7D4DF] space-y-2.5">
            <p className="text-xs font-semibold text-[#6B1248]">02 /</p>
            <h3 className="font-serif text-xl text-[#22151C]">Meet with intention</h3>
            <p className="text-sm text-[#5A4952] leading-relaxed">
              Explore people who are open to marriage and narrow your search by location and shared priorities.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#F9E8B2] border border-[#EED995] space-y-2.5">
            <p className="text-xs font-semibold text-[#7A5D12]">03 /</p>
            <h3 className="font-serif text-xl text-[#22151C]">Take it at your pace</h3>
            <p className="text-sm text-[#5A4952] leading-relaxed">
              Send an interest when you&apos;re ready. If it&apos;s mutual, start a conversation.
            </p>
          </div>
        </div>
      </section>

      {/* 02 / SAFETY & PRIVACY */}
      <section id="safety" className="max-w-6xl mx-auto px-4 sm:px-6 pb-14 sm:pb-20">
        <div className="rounded-3xl bg-[#331126] text-white p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-3">
            <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#E7B7D2]">
              02 / SAFETY &amp; PRIVACY
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl">You set the boundaries.</h2>
            <p className="text-sm text-white/75">
              Choose what to share and who to connect with.
            </p>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <div className="p-4 rounded-xl bg-white/8 border border-white/10">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Check className="w-4 h-4 text-[#E7B7D2]" />
                <span>Profile visibility</span>
              </div>
              <p className="text-xs text-white/70 mt-1 pl-6">
                Choose whether details like pronouns and orientation appear.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-white/8 border border-white/10">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Check className="w-4 h-4 text-[#E7B7D2]" />
                <span>Mutual interest</span>
              </div>
              <p className="text-xs text-white/70 mt-1 pl-6">
                Messaging opens when you both express interest.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-white/8 border border-white/10">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Check className="w-4 h-4 text-[#E7B7D2]" />
                <span>Block or report</span>
              </div>
              <p className="text-xs text-white/70 mt-1 pl-6">
                Access safety controls directly from a member&apos;s profile.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 03 / SUCCESS STORIES */}
      <section id="success-stories" className="bg-[#F4E8EE] border-y border-[#E9D7E1] py-10 sm:py-12 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#6B1248]">
              03 / SUCCESS STORIES
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl text-[#22151C]">
              What connection can look like.
            </h2>
          </div>

          <button
            type="button"
            onClick={handlePrimaryCta}
            className="self-start sm:self-auto px-5 py-2.5 rounded-full border border-[#D4BECA] bg-white/80 hover:bg-white text-xs sm:text-sm font-semibold text-[#22151C] inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <span>Explore success stories</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* 04 / GOOD TO KNOW (FAQs) */}
      <section id="faqs" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 space-y-2">
            <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#6B1248]">
              04 / GOOD TO KNOW
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#22151C]">
              A few answers before you begin.
            </h2>
          </div>

          <div className="lg:col-span-8 space-y-3">
            <div className="p-5 rounded-2xl bg-white border border-[#EAE0D8]">
              <h3 className="text-sm font-bold text-[#22151C]">Who is Ever Pride for?</h3>
              <p className="text-xs sm:text-sm text-[#5A4952] mt-1">
                Ever Pride centers LGBTQ+ adults in the U.S. Straight adults looking for marriage are welcome, too.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-[#EAE0D8]">
              <h3 className="text-sm font-bold text-[#22151C]">
                Do I have to share my orientation or pronouns?
              </h3>
              <p className="text-xs sm:text-sm text-[#5A4952] mt-1">
                No. Both are optional, and you can choose what other members see.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-[#EAE0D8]">
              <h3 className="text-sm font-bold text-[#22151C]">
                Can I look for matches outside my city?
              </h3>
              <p className="text-xs sm:text-sm text-[#5A4952] mt-1">
                Yes. You can change your search location and distance.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="bg-[#F4E8EE] border-t border-[#E9D7E1] py-14 sm:py-16 px-4 sm:px-6 text-center">
        <div className="max-w-xl mx-auto space-y-4">
          <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#6B1248]">
            YOUR NEXT CHAPTER
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#22151C]">
            Ready to meet someone?
          </h2>
          <p className="text-sm text-[#5A4952]">
            Tell us who you&apos;d like to meet and what you want to build together.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={handlePrimaryCta}
              className="px-6 py-3 rounded-full bg-[#6B1248] hover:bg-[#510D36] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer shadow-sm"
            >
              <span>Find my match</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#FAF6F2] border-t border-[#EAE0D8] py-8 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5A4952]">
          <span className="font-serif text-base font-semibold text-[#6B1248]">Ever Pride</span>
          <div className="flex flex-wrap items-center gap-6 font-medium text-[#22151C]">
            <a href="#safety" className="hover:text-[#6B1248]">
              Community guidelines
            </a>
            <a href="#safety" className="hover:text-[#6B1248]">
              Privacy
            </a>
            <a href="#faqs" className="hover:text-[#6B1248]">
              Terms
            </a>
            <a href="#faqs" className="hover:text-[#6B1248]">
              Contact
            </a>
          </div>
          <span>© 2026 Ever Pride · United States</span>
        </div>
      </footer>
    </div>
  );
};
