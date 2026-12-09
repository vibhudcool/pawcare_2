"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import {
  createRazorpayOrder,
  markAppointmentPaid,
} from "@/app/actions/payments";
import type { RazorpayOrderResult } from "@/app/actions/payments";
import { Button } from "@/components/ui/button";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function PayOnlineButton({
  appointmentId,
  amount,
  className,
}: {
  appointmentId: string;
  amount: number;
  className?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  async function pay() {
    setLoading(true);
    try {
      const result = await createRazorpayOrder(appointmentId);
      if (!result.success) {
        toast.error(result.error);
        return;
      }

      const order = result.data as RazorpayOrderResult;

      // No keys configured → clearly labelled demo payment.
      if (order.demo) {
        await markAppointmentPaid(appointmentId, `demo_${order.orderId}`);
        toast.success(
          "Demo payment recorded. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to take real payments."
        );
        router.refresh();
        return;
      }

      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded || !window.Razorpay) {
        toast.error("Could not load the payment gateway. Please try again.");
        return;
      }

      const razorpay = new window.Razorpay({
        key: order.keyId,
        amount: order.amount * 100,
        currency: order.currency,
        name: order.name,
        description: "Pet grooming / veterinary appointment",
        order_id: order.orderId,
        handler: async () => {
          const paid = await markAppointmentPaid(
            appointmentId,
            `rzp_${order.orderId}`
          );
          if (paid.success) {
            toast.success("Payment successful — appointment confirmed!");
            router.refresh();
          } else {
            toast.error(paid.error);
          }
        },
        theme: { color: "#2f7a5c" },
      });

      razorpay.open();
    } catch {
      toast.error("Something went wrong with the payment.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      type="button"
      onClick={pay}
      disabled={loading}
      className={className}
      variant="outline"
    >
      {loading ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
      {loading ? "Starting payment…" : `Pay ₹${amount} online · test mode`}
    </Button>
  );
}
