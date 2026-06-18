"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import api from "../../../lib/api";
import useAuthStore from "../../../store/authStore";

const schema = z.object({
  orgName: z.string().min(2, "ชื่อองค์กรต้องมีอย่างน้อย 2 ตัวอักษร"),
  workspaceName: z.string().min(2, "ชื่อ Workspace ต้องมีอย่างน้อย 2 ตัวอักษร"),
  name: z.string().min(2, "ชื่อต้องมีอย่างน้อย 2 ตัวอักษร"),
  email: z.string().email("อีเมลไม่ถูกต้อง"),
  password: z.string().min(8, "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร"),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: "รหัสผ่านไม่ตรงกัน",
  path: ["confirmPassword"],
});

export default function RegisterPage() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data) => {
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/auth/register", {
        orgName: data.orgName,
        workspaceName: data.workspaceName,
        name: data.name,
        email: data.email,
        password: data.password,
      });
      const { accessToken, user, workspace } = res.data.data;
      setAuth({ user, accessToken, workspace });
      router.push("/inbox");
    } catch (err) {
      setError(err.response?.data?.error?.message || "เกิดข้อผิดพลาด กรุณาลองใหม่");
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    { name: "orgName", label: "ชื่อองค์กร / บริษัท", placeholder: "บริษัท ABC จำกัด" },
    { name: "workspaceName", label: "ชื่อ Workspace", placeholder: "Main Workspace" },
    { name: "name", label: "ชื่อของคุณ", placeholder: "สมชาย ใจดี" },
    { name: "email", label: "อีเมล", placeholder: "you@company.com", type: "email" },
    { name: "password", label: "รหัสผ่าน", placeholder: "••••••••", type: "password" },
    { name: "confirmPassword", label: "ยืนยันรหัสผ่าน", placeholder: "••••••••", type: "password" },
  ];

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-border p-8">
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary mb-3">
          <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-foreground">สมัครใช้งาน</h1>
        <p className="text-muted-foreground text-sm mt-1">เริ่มต้นใช้งาน Social CRM ฟรี</p>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {fields.map((f) => (
          <div key={f.name}>
            <label className="block text-sm font-medium text-foreground mb-1.5">{f.label}</label>
            <input
              {...register(f.name)}
              type={f.type || "text"}
              placeholder={f.placeholder}
              className="w-full px-4 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
            />
            {errors[f.name] && (
              <p className="text-red-500 text-xs mt-1">{errors[f.name].message}</p>
            )}
          </div>
        ))}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 px-4 bg-primary hover:bg-primary/90 text-white font-medium rounded-xl transition disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? "กำลังสร้างบัญชี..." : "สมัครใช้งาน"}
        </button>
      </form>

      <p className="text-center text-sm text-muted-foreground mt-6">
        มีบัญชีแล้ว?{" "}
        <Link href="/login" className="text-primary hover:underline font-medium">
          เข้าสู่ระบบ
        </Link>
      </p>
    </div>
  );
}
