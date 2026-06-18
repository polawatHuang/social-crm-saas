"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../../../lib/api";
import { formatCurrency, formatDate, getStatusColor, cn } from "../../../lib/utils";

const TABS = ["ออเดอร์", "สินค้า"];
const PLATFORMS = ["ทั้งหมด", "SHOPEE", "LAZADA", "FACEBOOK", "LINE", "MANUAL"];
const ORDER_STATUSES = ["ทั้งหมด", "PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"];

export default function CommercePage() {
  const [tab, setTab] = useState("ออเดอร์");
  const [platform, setPlatform] = useState("ทั้งหมด");
  const [status, setStatus] = useState("ทั้งหมด");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const { data: ordersData, isLoading: ordersLoading } = useQuery({
    queryKey: ["orders", { platform, status, search, page }],
    queryFn: () => api.get("/orders", {
      params: {
        platform: platform !== "ทั้งหมด" ? platform : undefined,
        status: status !== "ทั้งหมด" ? status : undefined,
        search, page, limit: 20,
      },
    }).then((r) => r.data),
    enabled: tab === "ออเดอร์",
  });

  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ["products"],
    queryFn: () => api.get("/products").then((r) => r.data),
    enabled: tab === "สินค้า",
  });

  const orders = ordersData?.data || [];
  const products = productsData?.data || [];
  const ordersMeta = ordersData?.meta || {};

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Social Commerce</h1>
          <p className="text-muted-foreground text-sm mt-1">จัดการออเดอร์และสินค้า</p>
        </div>
        {tab === "สินค้า" && (
          <button className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 transition">+ เพิ่มสินค้า</button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4 bg-muted rounded-xl p-1 w-fit">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={cn("px-4 py-2 rounded-lg text-sm font-medium transition", tab === t ? "bg-white dark:bg-slate-800 shadow text-foreground" : "text-muted-foreground")}>
            {t === "ออเดอร์" ? "🛒 ออเดอร์" : "📦 สินค้า"}
          </button>
        ))}
      </div>

      {tab === "ออเดอร์" && (
        <>
          {/* Filters */}
          <div className="flex flex-wrap gap-2 mb-4">
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="ค้นหาออเดอร์..." className="px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 w-48" />
            <div className="flex gap-1 flex-wrap">
              {PLATFORMS.map((p) => (
                <button key={p} onClick={() => { setPlatform(p); setPage(1); }}
                  className={cn("px-2.5 py-1.5 rounded-lg text-xs font-medium transition", platform === p ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-border")}>
                  {p}
                </button>
              ))}
            </div>
            <div className="flex gap-1 flex-wrap">
              {ORDER_STATUSES.slice(0, 4).map((s) => (
                <button key={s} onClick={() => { setStatus(s); setPage(1); }}
                  className={cn("px-2.5 py-1.5 rounded-lg text-xs font-medium transition", status === s ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-border")}>
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Orders Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border overflow-hidden">
            {ordersLoading ? (
              <div className="p-6 space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="animate-pulse h-12 bg-muted rounded-xl" />)}</div>
            ) : (
              <table className="w-full">
                <thead className="border-b border-border bg-muted/30">
                  <tr>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Order ID</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">ลูกค้า</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Platform</th>
                    <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground uppercase">ยอด</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">สถานะ</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">วันที่</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {orders.map((o) => (
                    <tr key={o.id} className="hover:bg-muted/30 transition">
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{o.externalOrderId || o.id.slice(0, 8)}</td>
                      <td className="px-4 py-3 text-sm font-medium text-foreground">{o.customer?.name}</td>
                      <td className="px-4 py-3">
                        <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{o.platform}</span>
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-medium">{formatCurrency(o.totalAmount)}</td>
                      <td className="px-4 py-3">
                        <span className={cn("text-xs px-2 py-1 rounded-lg font-medium", getStatusColor(o.status))}>{o.status}</span>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{formatDate(o.createdAt)}</td>
                      <td className="px-4 py-3">
                        <button onClick={() => setSelectedOrder(o)} className="text-xs px-2.5 py-1.5 rounded-lg bg-muted hover:bg-border transition">ดูรายละเอียด</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {orders.length === 0 && !ordersLoading && (
              <div className="text-center py-12 text-muted-foreground">
                <div className="text-4xl mb-2">🛒</div>
                <p>ยังไม่มีออเดอร์</p>
              </div>
            )}
          </div>

          {ordersMeta.total > 20 && (
            <div className="flex justify-center gap-2 mt-4">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-4 py-2 rounded-xl border border-border text-sm disabled:opacity-40">← ก่อนหน้า</button>
              <span className="flex items-center text-sm text-muted-foreground">หน้า {page}</span>
              <button onClick={() => setPage((p) => p + 1)} disabled={orders.length < 20} className="px-4 py-2 rounded-xl border border-border text-sm disabled:opacity-40">ถัดไป →</button>
            </div>
          )}
        </>
      )}

      {tab === "สินค้า" && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {productsLoading
            ? [...Array(8)].map((_, i) => <div key={i} className="animate-pulse h-48 bg-muted rounded-2xl" />)
            : products.map((p) => <ProductCard key={p.id} product={p} />)
          }
          {products.length === 0 && !productsLoading && (
            <div className="col-span-4 text-center py-12 text-muted-foreground">
              <div className="text-4xl mb-2">📦</div>
              <p>ยังไม่มีสินค้า</p>
            </div>
          )}
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border w-full max-w-lg p-6 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-foreground">รายละเอียดออเดอร์</h2>
              <button onClick={() => setSelectedOrder(null)} className="text-muted-foreground hover:text-foreground">✕</button>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Order ID</span>
                <span className="text-sm font-mono">{selectedOrder.externalOrderId || selectedOrder.id.slice(0, 8)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">ลูกค้า</span>
                <span className="text-sm font-medium">{selectedOrder.customer?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Platform</span>
                <span className="text-sm">{selectedOrder.platform}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">ยอดรวม</span>
                <span className="text-sm font-bold text-primary">{formatCurrency(selectedOrder.totalAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">สถานะ</span>
                <span className={cn("text-xs px-2 py-1 rounded-lg font-medium", getStatusColor(selectedOrder.status))}>{selectedOrder.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">การชำระ</span>
                <span className="text-sm">{selectedOrder.paymentStatus}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">การจัดส่ง</span>
                <span className="text-sm">{selectedOrder.shippingStatus || "-"}</span>
              </div>
              {selectedOrder.items && Array.isArray(selectedOrder.items) && (
                <div>
                  <div className="text-sm text-muted-foreground mb-2">รายการสินค้า</div>
                  {selectedOrder.items.map((item, i) => (
                    <div key={i} className="flex justify-between bg-muted rounded-xl p-2 mb-1">
                      <span className="text-xs text-foreground">{item.name}</span>
                      <span className="text-xs font-medium">{formatCurrency(item.price)} x{item.qty}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ProductCard({ product }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border p-4 hover:shadow-md transition">
      <div className="w-full h-32 bg-muted rounded-xl flex items-center justify-center mb-3 text-4xl">
        📦
      </div>
      <div className="text-sm font-semibold text-foreground truncate">{product.name}</div>
      <div className="text-xs text-muted-foreground mt-0.5">SKU: {product.sku}</div>
      <div className="flex items-center justify-between mt-2">
        <span className="text-sm font-bold text-primary">{formatCurrency(product.price)}</span>
        <span className="text-xs text-muted-foreground">คงเหลือ: {product.stock}</span>
      </div>
    </div>
  );
}
