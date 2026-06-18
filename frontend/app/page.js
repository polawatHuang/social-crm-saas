"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import useAuthStore from "../store/authStore";

const FEATURES = [
  { icon: "💬", title: "Omnichannel Inbox", desc: "รวมทุกแชทจาก Facebook, Instagram, LINE, TikTok, Shopee, Lazada ในที่เดียว พร้อม Real-time notification" },
  { icon: "🤖", title: "AI Assistant", desc: "ตอบแชทอัตโนมัติ สร้าง Caption วิเคราะห์ Sentiment Score Lead ด้วย MiniMax AI" },
  { icon: "👥", title: "CRM 360°", desc: "โปรไฟล์ลูกค้าแบบ 360° พร้อม Pipeline Kanban, Lead Scoring และ Customer Journey" },
  { icon: "📅", title: "Content Planner", desc: "วางแผนคอนเทนต์ล่วงหน้า ระบบ Approval Workflow และ Auto Scheduler ทุก Platform" },
  { icon: "🛒", title: "Social Commerce", desc: "จัดการออเดอร์จาก Shopee, Lazada, Facebook Shop รวมถึง Cross-sell และ Upsell อัตโนมัติ" },
  { icon: "📊", title: "Analytics Dashboard", desc: "วิเคราะห์ผลลัพธ์แบบ Real-time KPI Revenue Tracking Agent Performance และ ROI" },
  { icon: "⚡", title: "Automation Workflow", desc: "สร้าง Workflow อัตโนมัติ ตอบกลับ ส่ง Notification อัปเดต Lead Stage โดยไม่ต้องแตะ" },
  { icon: "🧠", title: "Knowledge Base", desc: "ฐานความรู้ AI-powered ช่วย Agent ตอบคำถามได้แม่นยำและรวดเร็วยิ่งขึ้น" },
];

const PLATFORMS = [
  { name: "Facebook Page", emoji: "📘" },
  { name: "Instagram", emoji: "📷" },
  { name: "LINE OA", emoji: "💚" },
  { name: "TikTok", emoji: "🎵" },
  { name: "Shopee", emoji: "🛒" },
  { name: "Lazada", emoji: "🏪" },
];

const PLANS = [
  {
    name: "FREE",
    price: "0",
    period: "ตลอดไป",
    border: "border-slate-200",
    badge: null,
    features: ["1 Workspace", "2 Users", "1,000 ข้อความ/เดือน", "Analytics พื้นฐาน", "1 Social Channel"],
    cta: "เริ่มใช้ฟรี",
    ctaClass: "border-2 border-blue-600 text-blue-600 hover:bg-blue-600 hover:text-white",
  },
  {
    name: "STARTER",
    price: "990",
    period: "/เดือน",
    border: "border-slate-200",
    badge: null,
    features: ["3 Workspaces", "5 Users", "10,000 ข้อความ/เดือน", "Advanced Analytics", "3 Social Channels", "AI Assistant (50 ครั้ง)"],
    cta: "ทดลองฟรี 14 วัน",
    ctaClass: "border-2 border-blue-600 text-blue-600 hover:bg-blue-600 hover:text-white",
  },
  {
    name: "PROFESSIONAL",
    price: "2,490",
    period: "/เดือน",
    border: "border-blue-600 ring-4 ring-blue-600/10",
    badge: "ยอดนิยม",
    features: ["Unlimited Workspaces", "20 Users", "Unlimited ข้อความ", "Full Analytics", "10 Social Channels", "AI Assistant (500 ครั้ง)", "Automation Workflow"],
    cta: "ทดลองฟรี 14 วัน",
    ctaClass: "bg-blue-600 text-white hover:bg-blue-700",
  },
  {
    name: "ENTERPRISE",
    price: "ติดต่อ",
    period: "",
    border: "border-slate-200",
    badge: null,
    features: ["Unlimited ทุกอย่าง", "Custom Users", "Priority Support 24/7", "Custom Integrations", "White Label", "Dedicated Server"],
    cta: "ติดต่อทีมขาย",
    ctaClass: "border-2 border-blue-600 text-blue-600 hover:bg-blue-600 hover:text-white",
  },
];

const STATS = [
  { value: "50K+", label: "ข้อความต่อวัน" },
  { value: "99.9%", label: "Uptime SLA" },
  { value: "6", label: "Platforms" },
  { value: "< 2s", label: "Response Time" },
];

const TESTIMONIALS = [
  { name: "คุณสมหญิง วงศ์ทอง", role: "Marketing Manager, BrandX", avatar: "ส", text: "ก่อนใช้ระบบนี้ต้องเปิด 6 แอปพร้อมกัน ตอนนี้จัดการทุกอย่างในที่เดียว ประหยัดเวลาได้มากกว่า 3 ชั่วโมง/วัน" },
  { name: "คุณวีระ อินทรวงศ์", role: "CEO, ShopSmart Thailand", avatar: "ว", text: "AI ช่วย Score Lead ได้แม่นมาก ยอดขายเพิ่มขึ้น 40% ใน 3 เดือนแรก เพราะ Sales โฟกัสกับ Lead ที่ใช่" },
  { name: "คุณนภัส เจริญรัตน์", role: "Head of CS, TechCo", avatar: "น", text: "ระบบ Automation ช่วยตอบ FAQ อัตโนมัติ ลด Workload ของทีม CS ได้ 60% ทีมมีเวลาโฟกัสกับเคสที่ซับซ้อน" },
];

export default function LandingPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setMounted(true);
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (mounted && isAuthenticated()) router.push("/inbox");
  }, [mounted]);

  if (!mounted) return null;
  if (isAuthenticated()) return null;

  return (
    <div className="min-h-screen bg-white text-slate-900 overflow-x-hidden">

      {/* ── Navbar ── */}
      <nav className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${scrolled ? "bg-white/90 backdrop-blur-xl shadow-sm border-b border-slate-100" : "bg-transparent"}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-linear-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white font-extrabold text-sm shadow-md shadow-blue-600/30">S</div>
            <span className={`font-extrabold text-lg transition ${scrolled ? "text-slate-900" : "text-white"}`}>Social CRM</span>
          </div>

          <div className="hidden md:flex items-center gap-8 text-sm font-medium">
            {[["ฟีเจอร์", "#features"], ["Platforms", "#platforms"], ["ราคา", "#pricing"], ["รีวิว", "#testimonials"]].map(([label, href]) => (
              <a key={href} href={href} className={`transition hover:text-blue-400 ${scrolled ? "text-slate-600 hover:text-blue-600" : "text-white/80"}`}>{label}</a>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-3">
            <Link href="/login" className={`text-sm font-medium px-3 py-2 transition ${scrolled ? "text-slate-600 hover:text-blue-600" : "text-white/80 hover:text-white"}`}>เข้าสู่ระบบ</Link>
            <Link href="/register" className="text-sm font-bold bg-blue-600 text-white px-5 py-2.5 rounded-xl hover:bg-blue-700 transition shadow-lg shadow-blue-600/25">
              ทดลองฟรี 14 วัน →
            </Link>
          </div>

          <button onClick={() => setMobileOpen(!mobileOpen)} className={`md:hidden p-2 rounded-xl transition ${scrolled ? "text-slate-700 hover:bg-slate-100" : "text-white hover:bg-white/10"}`}>
            <div className="w-6 space-y-1.5">
              <span className={`block h-0.5 bg-current rounded transition-all origin-center ${mobileOpen ? "rotate-45 translate-y-2" : ""}`} />
              <span className={`block h-0.5 bg-current rounded transition-all ${mobileOpen ? "opacity-0 scale-x-0" : ""}`} />
              <span className={`block h-0.5 bg-current rounded transition-all origin-center ${mobileOpen ? "-rotate-45 -translate-y-2" : ""}`} />
            </div>
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden bg-white/95 backdrop-blur-xl border-b border-slate-100 px-4 pb-5 pt-2 space-y-1">
            {[["ฟีเจอร์", "#features"], ["Platforms", "#platforms"], ["ราคา", "#pricing"], ["รีวิว", "#testimonials"]].map(([label, href]) => (
              <a key={href} href={href} onClick={() => setMobileOpen(false)} className="block py-2.5 text-sm font-medium text-slate-700 hover:text-blue-600">{label}</a>
            ))}
            <div className="pt-3 flex flex-col gap-2">
              <Link href="/login" className="text-center py-2.5 rounded-xl border-2 border-slate-200 text-sm font-semibold text-slate-700">เข้าสู่ระบบ</Link>
              <Link href="/register" className="text-center py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold">ทดลองฟรี 14 วัน →</Link>
            </div>
          </div>
        )}
      </nav>

      {/* ── Hero ── */}
      <section className="relative min-h-screen flex items-center justify-center pt-16 overflow-hidden">
        <div className="absolute inset-0 bg-linear-to-br from-slate-950 via-blue-950 to-slate-950" />
        <div className="absolute top-1/4 -left-32 w-[500px] h-[500px] bg-blue-600/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 -right-32 w-[400px] h-[400px] bg-cyan-500/15 rounded-full blur-3xl animate-pulse [animation-delay:1.5s]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-violet-600/10 rounded-full blur-3xl" />
        <div className="absolute inset-0" style={{backgroundImage:"linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)", backgroundSize:"64px 64px"}} />

        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 text-center py-24">
          <div className="inline-flex items-center gap-2 bg-blue-500/10 backdrop-blur border border-blue-500/20 rounded-full px-4 py-2 text-blue-300 text-xs font-semibold mb-8 tracking-wide">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Enterprise AI Omnichannel CRM สำหรับธุรกิจไทย
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold text-white leading-[1.05] tracking-tight mb-6">
            จัดการทุกแชท<br />
            <span className="text-transparent bg-clip-text bg-linear-to-r from-blue-400 via-cyan-400 to-violet-400">
              ทุก Platform
            </span>
            <br />ในที่เดียว
          </h1>

          <p className="max-w-2xl mx-auto text-lg sm:text-xl text-slate-300 mb-10 leading-relaxed">
            รวม Facebook, Instagram, LINE OA, TikTok, Shopee และ Lazada ไว้ใน Inbox เดียว
            พร้อม AI ช่วยตอบ วิเคราะห์ และเพิ่มยอดขายอัตโนมัติ
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Link href="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-linear-to-r from-blue-600 to-cyan-500 text-white font-bold text-base px-8 py-4 rounded-2xl hover:opacity-90 hover:-translate-y-0.5 transition-all shadow-2xl shadow-blue-600/40">
              เริ่มทดลองฟรี 14 วัน
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
            </Link>
            <Link href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white/10 backdrop-blur border border-white/20 text-white font-semibold text-base px-8 py-4 rounded-2xl hover:bg-white/20 transition">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              ดู Demo Live
            </Link>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-px max-w-2xl mx-auto bg-white/10 rounded-2xl overflow-hidden border border-white/10 backdrop-blur-sm">
            {STATS.map((s) => (
              <div key={s.label} className="bg-slate-900/50 px-5 py-4">
                <div className="text-2xl sm:text-3xl font-extrabold text-white">{s.value}</div>
                <div className="text-xs text-slate-400 mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="absolute bottom-0 inset-x-0 h-28 bg-linear-to-t from-white to-transparent" />
      </section>

      {/* ── Platforms ── */}
      <section id="platforms" className="py-16 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <p className="text-center text-xs font-bold text-slate-400 uppercase tracking-[0.2em] mb-10">
            เชื่อมต่อกับ Platform ชั้นนำ
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
            {PLATFORMS.map((p) => (
              <div key={p.name} className="flex items-center gap-2.5 bg-slate-50 hover:bg-blue-50 border border-slate-100 hover:border-blue-200 rounded-2xl px-5 py-3 transition-all group cursor-default hover:-translate-y-0.5 hover:shadow-md">
                <span className="text-2xl">{p.emoji}</span>
                <span className="font-semibold text-slate-700 text-sm">{p.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <span className="text-blue-600 text-xs font-bold uppercase tracking-[0.2em]">ฟีเจอร์ครบครัน</span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 mt-3 mb-4 leading-tight">
              ครบทุกเครื่องมือที่ธุรกิจต้องการ
            </h2>
            <p className="text-slate-500 text-lg max-w-2xl mx-auto">
              ไม่ต้องใช้หลายแอปอีกต่อไป ทุกอย่างอยู่ในแพลตฟอร์มเดียว ตั้งแต่ Inbox ถึง Analytics
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURES.map((f, i) => (
              <div key={i}
                className="bg-white rounded-3xl border border-slate-100 p-6 hover:shadow-2xl hover:shadow-blue-600/8 hover:-translate-y-1.5 transition-all duration-300 group cursor-default">
                <div className="w-12 h-12 rounded-2xl bg-linear-to-br from-blue-50 to-cyan-50 border border-blue-100 flex items-center justify-center text-2xl mb-4 group-hover:scale-110 group-hover:shadow-lg transition-all duration-300">
                  {f.icon}
                </div>
                <h3 className="font-bold text-slate-900 mb-2 text-[15px]">{f.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section className="py-24 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <span className="text-blue-600 text-xs font-bold uppercase tracking-[0.2em]">วิธีใช้งาน</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-3">เริ่มต้นใน 3 ขั้นตอน</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
            <div className="hidden md:block absolute top-10 left-[calc(33%+2rem)] right-[calc(33%+2rem)] h-px bg-linear-to-r from-blue-200 via-cyan-200 to-blue-200" />
            {[
              { n: "01", icon: "🔗", title: "เชื่อมต่อ Platform", desc: "เชื่อมต่อ Facebook, LINE, Instagram และ Platform อื่นๆ ภายใน 5 นาที ไม่ต้องมีความรู้ด้าน Tech" },
              { n: "02", icon: "⚙️", title: "ตั้งค่า AI & Workflow", desc: "ตั้ง AI Reply, Automation และ Lead Pipeline ให้ระบบทำงานแทนคุณตลอด 24 ชั่วโมง" },
              { n: "03", icon: "📈", title: "ปิดการขาย & วิเคราะห์", desc: "ติดตาม KPI แบบ Real-time วิเคราะห์ Lead Score และปิดการขายได้เร็วขึ้นด้วย AI Insights" },
            ].map((item, i) => (
              <div key={i} className="relative flex flex-col items-center text-center p-8 bg-slate-50 rounded-3xl border border-slate-100 hover:border-blue-200 hover:shadow-xl transition-all group">
                <span className="absolute top-4 right-5 text-xs font-black text-slate-200 text-xl">{item.n}</span>
                <div className="w-16 h-16 rounded-3xl bg-linear-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-3xl mb-5 shadow-xl shadow-blue-600/25 group-hover:-translate-y-1 transition">
                  {item.icon}
                </div>
                <h3 className="font-extrabold text-slate-900 text-lg mb-3">{item.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ── */}
      <section id="pricing" className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <span className="text-blue-600 text-xs font-bold uppercase tracking-[0.2em]">ราคา</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-3 mb-4">
              แผนที่เหมาะกับทุกขนาดธุรกิจ
            </h2>
            <p className="text-slate-500 text-lg">ไม่มีสัญญาผูกมัด · ยกเลิกได้ทุกเมื่อ · ทดลองฟรี 14 วัน</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {PLANS.map((plan) => (
              <div key={plan.name}
                className={`relative bg-white rounded-3xl border-2 ${plan.border} p-6 flex flex-col gap-5 hover:shadow-2xl transition-all duration-300 hover:-translate-y-1`}>
                {plan.badge && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-linear-to-r from-blue-600 to-cyan-500 text-white text-xs font-extrabold px-4 py-1.5 rounded-full shadow-lg shadow-blue-600/30 tracking-wide">
                    ⭐ {plan.badge}
                  </span>
                )}
                <div>
                  <h3 className="font-extrabold text-slate-900 text-lg tracking-wide">{plan.name}</h3>
                  <div className="flex items-end gap-1 mt-2">
                    {plan.price !== "ติดต่อ" ? (
                      <>
                        <span className="text-slate-400 text-sm font-medium">฿</span>
                        <span className="text-4xl font-extrabold text-slate-900 leading-none">{plan.price}</span>
                        <span className="text-slate-400 text-sm pb-0.5">{plan.period}</span>
                      </>
                    ) : (
                      <span className="text-3xl font-extrabold text-slate-900 leading-none">ติดต่อเรา</span>
                    )}
                  </div>
                </div>

                <ul className="space-y-2.5 flex-1">
                  {plan.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-slate-600">
                      <svg className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      {f}
                    </li>
                  ))}
                </ul>

                <Link href="/register"
                  className={`block text-center py-3 rounded-xl text-sm font-bold transition-all ${plan.ctaClass}`}>
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section id="testimonials" className="py-24 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <span className="text-blue-600 text-xs font-bold uppercase tracking-[0.2em]">รีวิวจากลูกค้า</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-3">
              ลูกค้าพูดถึงเราอย่างไร
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t, i) => (
              <div key={i} className="bg-slate-50 rounded-3xl border border-slate-100 p-7 flex flex-col gap-5 hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                <div className="flex gap-1">
                  {[...Array(5)].map((_, j) => (
                    <svg key={j} className="w-4 h-4 text-amber-400 fill-current" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>
                <p className="text-slate-700 text-sm leading-relaxed flex-1 italic">&ldquo;{t.text}&rdquo;</p>
                <div className="flex items-center gap-3 pt-2 border-t border-slate-100">
                  <div className="w-10 h-10 rounded-2xl bg-linear-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white font-extrabold text-sm shadow-md shadow-blue-600/20 flex-shrink-0">
                    {t.avatar}
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 text-sm">{t.name}</div>
                    <div className="text-slate-400 text-xs">{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="relative py-28 overflow-hidden">
        <div className="absolute inset-0 bg-linear-to-br from-slate-950 via-blue-950 to-slate-950" />
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-blue-600/20 rounded-full blur-3xl" />
        <div className="absolute inset-0" style={{backgroundImage:"linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)", backgroundSize:"64px 64px"}} />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/20 rounded-full px-4 py-2 text-blue-300 text-xs font-semibold mb-8">
            🎉 ทดลองใช้ฟรี ไม่ต้องใช้บัตรเครดิต
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-6 leading-tight">
            พร้อมยกระดับธุรกิจด้วย
            <br />
            <span className="text-transparent bg-clip-text bg-linear-to-r from-blue-400 via-cyan-400 to-violet-400">
              AI CRM แล้วหรือยัง?
            </span>
          </h2>
          <p className="text-slate-400 text-lg mb-10">เริ่มต้นฟรี 14 วัน · ไม่ต้องใช้บัตรเครดิต · ยกเลิกได้ทุกเมื่อ</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-linear-to-r from-blue-600 to-cyan-500 text-white font-extrabold text-base px-10 py-4 rounded-2xl hover:opacity-90 hover:-translate-y-0.5 transition-all shadow-2xl shadow-blue-600/40">
              เริ่มทดลองฟรี 14 วัน
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
            </Link>
            <Link href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center bg-white/10 border border-white/20 text-white font-semibold text-base px-10 py-4 rounded-2xl hover:bg-white/20 transition">
              เข้าสู่ระบบ
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-slate-950 py-12 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-linear-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white font-extrabold text-xs shadow-md">S</div>
              <span className="font-extrabold text-white">Social CRM</span>
              <span className="text-slate-600 text-sm">· AI Omnichannel Platform</span>
            </div>
            <div className="flex flex-wrap justify-center gap-6 text-sm text-slate-500">
              <a href="#features" className="hover:text-white transition">ฟีเจอร์</a>
              <a href="#pricing" className="hover:text-white transition">ราคา</a>
              <Link href="/login" className="hover:text-white transition">เข้าสู่ระบบ</Link>
              <Link href="/register" className="hover:text-white transition">สมัครใช้งาน</Link>
            </div>
            <p className="text-xs text-slate-700">© 2026 Social CRM. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
