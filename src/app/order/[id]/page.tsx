"use client";
// src/app/order/[id]/page.tsx — Order Status Page

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { fetchOrder, subscribeToOrders, updateOrderStatus } from "@/lib/supabase";
import { Order, OrderStatus, formatPrice } from "@/types";
import { useCartStore } from "@/lib/cartStore";

const STATUS_CONFIG: Record<OrderStatus, { label: string; icon: string; color: string; desc: string }> = {
  pending:    { label: "Ausstehend",    icon: "⏳", color: "text-gray-500",   desc: "Bestellung wird bearbeitet..." },
  paid:       { label: "Bezahlt",       icon: "✅", color: "text-green-600",  desc: "Zahlung erfolgreich! Deine Bestellung wird vorbereitet." },
  preparing:  { label: "In Zubereitung",icon: "🔥", color: "text-orange-500", desc: "Dein Döner wird frisch zubereitet!" },
  ready:      { label: "Fertig!",       icon: "🎉", color: "text-green-600",  desc: "Deine Bestellung ist fertig! Bitte abhole oder warte auf Lieferung." },
  cancelled:  { label: "Storniert",     icon: "❌", color: "text-red-500",    desc: "Die Bestellung wurde storniert." },
};

export default function OrderPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const isSuccess = searchParams.get("success") === "1";
  const { clearCart } = useCartStore();

  useEffect(() => {
    if (!params.id) return;
    fetchOrder(params.id as string).then((o) => {
      setOrder(o);
      setLoading(false);
      if (isSuccess) clearCart();
    });

    // Realtime updates
    const sub = subscribeToOrders((updated) => {
      if (updated.id === params.id) setOrder(updated);
    });
    return () => { sub.unsubscribe(); };
  }, [params.id]);

  if (loading) return (
    <div className="min-h-screen bg-[#FFF8F0] flex items-center justify-center">
      <div className="text-center">
        <div className="text-5xl mb-4 animate-spin">🌯</div>
        <p className="font-bold text-[#4A3728]">Bestellung wird geladen...</p>
      </div>
    </div>
  );

  if (!order) return (
    <div className="min-h-screen bg-[#FFF8F0] flex items-center justify-center">
      <div className="text-center">
        <div className="text-5xl mb-4">❓</div>
        <p className="font-bold text-[#4A3728]">Bestellung nicht gefunden</p>
        <a href="/" className="mt-4 inline-block text-[#C0392B] font-bold underline">Zurück zur Karte</a>
      </div>
    </div>
  );

  const statusCfg = STATUS_CONFIG[order.status];

  return (
    <div className="min-h-screen bg-[#FFF8F0] p-6 max-w-lg mx-auto">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="text-7xl mb-4">{statusCfg.icon}</div>
        <div className={`font-black text-3xl ${statusCfg.color}`}>{statusCfg.label}</div>
        <div className="text-[#7D6248] mt-2">{statusCfg.desc}</div>
      </div>

      {/* Order number */}
      <div className="bg-[#C0392B] text-white rounded-2xl p-6 text-center mb-6 shadow-lg">
        <div className="text-sm font-bold opacity-80 mb-1">BESTELLNUMMER</div>
        <div className="font-black text-4xl tracking-widest">{order.order_number}</div>
        <div className="text-sm opacity-70 mt-2">
          {order.order_type === "pickup" ? "🏃 Abholung" : "🛵 Lieferung"}
        </div>
      </div>

      {/* Items */}
      <div className="bg-white rounded-2xl p-5 shadow-sm mb-4">
        <h3 className="font-black text-[#1A0800] mb-4 text-lg">Deine Bestellung</h3>
        {order.items.map((item, i) => (
          <div key={i} className="flex justify-between items-start py-2 border-b border-gray-100 last:border-0">
            <div className="flex-1">
              <div className="font-bold text-[#1A0800] text-sm">{item.quantity}× {item.name}</div>
              {item.options && Object.keys(item.options).length > 0 && (
                <div className="text-xs text-[#7D6248] mt-0.5">
                  {Object.values(item.options).flat().join(" · ")}
                </div>
              )}
            </div>
            <div className="font-bold text-[#C0392B] text-sm ml-3">{formatPrice(item.price_cents * item.quantity)}</div>
          </div>
        ))}
        <div className="mt-3 pt-3 border-t border-gray-200 flex justify-between font-black text-[#1A0800]">
          <span>Gesamt</span>
          <span className="text-[#C0392B]">{formatPrice(order.total_cents)}</span>
        </div>
      </div>

      <a href="/" className="block text-center text-[#C0392B] font-bold py-3 hover:underline">
        ← Neue Bestellung
      </a>
    </div>
  );
}
