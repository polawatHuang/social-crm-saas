"use client";
import { useQuery } from "@tanstack/react-query";
import api from "../../lib/api";
import { formatCurrency, formatDate, getStatusColor, generateAvatar, cn } from "../../lib/utils";

export default function CustomerPanel({ customerId }) {
  const { data: customer, isLoading } = useQuery({
    queryKey: ["customer", customerId],
    queryFn: () => api.get(`/customers/${customerId}`).then((r) => r.data.data),
    enabled: !!customerId,
  });

  if (isLoading) return (
    <div className="w-72 flex-shrink-0 border-l border-border bg-white dark:bg-slate-900 p-4">
      <div className="animate-pulse space-y-4">
        <div className="w-16 h-16 bg-muted rounded-full mx-auto" />
        <div className="h-4 bg-muted rounded w-3/4 mx-auto" />
        <div className="h-3 bg-muted rounded w-1/2 mx-auto" />
      </div>
    </div>
  );

  if (!customer) return null;

  return (
    <div className="w-72 flex-shrink-0 border-l border-border bg-white dark:bg-slate-900 flex flex-col">
      {/* Header */}
      <div className="p-4 text-center border-b border-border">
        <div className="w-14 h-14 rounded-full bg-linear-to-br from-primary/20 to-secondary/20 flex items-center justify-center text-primary font-bold text-lg mx-auto mb-2">
          {generateAvatar(customer.name)}
        </div>
        <h3 className="font-semibold text-foreground text-sm">{customer.name}</h3>
        <div className="flex items-center justify-center gap-2 mt-1">
          {customer.lead && (
            <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", getStatusColor(customer.lead.stage))}>
              {customer.lead.stage}
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Contact Info */}
        <Section title="ข้อมูลติดต่อ">
          {customer.phone && <InfoRow icon="📞" label="โทร" value={customer.phone} />}
          {customer.email && <InfoRow icon="📧" label="อีเมล" value={customer.email} />}
          {customer.address && <InfoRow icon="📍" label="ที่อยู่" value={customer.address} />}
        </Section>

        {/* Stats */}
        <Section title="สถิติลูกค้า">
          <div className="grid grid-cols-2 gap-2">
            <StatCard label="LTV" value={formatCurrency(customer.lifetimeValue)} />
            <StatCard label="ออเดอร์" value={customer._count?.orders || 0} />
            <StatCard label="AVG Order" value={formatCurrency(customer.avgOrderValue)} />
            <StatCard label="การสนทนา" value={customer._count?.conversations || 0} />
          </div>
        </Section>

        {/* Tags */}
        {customer.tags?.length > 0 && (
          <Section title="Tags">
            <div className="flex flex-wrap gap-1">
              {customer.tags.map((t) => (
                <span key={t.tag} className="text-xs px-2 py-0.5 bg-primary/10 text-primary rounded-full">
                  #{t.tag}
                </span>
              ))}
            </div>
          </Section>
        )}

        {/* Lead Score */}
        {customer.lead && (
          <Section title="Lead Score">
            <div className="flex items-center gap-2">
              <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-linear-to-r from-primary to-secondary rounded-full"
                  style={{ width: `${customer.lead.score}%` }}
                />
              </div>
              <span className="text-sm font-bold text-primary">{customer.lead.score}</span>
            </div>
          </Section>
        )}

        {/* Recent Notes */}
        {customer.notes?.length > 0 && (
          <Section title="Notes ล่าสุด">
            {customer.notes.slice(0, 3).map((note) => (
              <div key={note.id} className="bg-muted rounded-xl p-3 text-sm">
                <p className="text-foreground text-xs">{note.content}</p>
                <p className="text-muted-foreground text-[10px] mt-1">
                  {note.author?.name} · {formatDate(note.createdAt)}
                </p>
              </div>
            ))}
          </Section>
        )}
      </div>

      {/* Action buttons */}
      <div className="p-3 border-t border-border grid grid-cols-2 gap-2">
        <a
          href={`/crm/${customerId}`}
          className="text-xs text-center py-2 rounded-xl border border-border text-foreground hover:bg-muted transition"
        >
          👤 โปรไฟล์
        </a>
        <button className="text-xs py-2 rounded-xl bg-primary text-white hover:bg-primary/90 transition">
          📝 เพิ่ม Note
        </button>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div>
      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">{title}</h4>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function InfoRow({ icon, label, value }) {
  return (
    <div className="flex items-start gap-2 text-xs">
      <span className="text-base flex-shrink-0">{icon}</span>
      <div>
        <span className="text-muted-foreground">{label}: </span>
        <span className="text-foreground">{value}</span>
      </div>
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="bg-muted rounded-xl p-2 text-center">
      <div className="text-sm font-bold text-foreground">{value}</div>
      <div className="text-xs text-muted-foreground mt-0.5">{label}</div>
    </div>
  );
}
