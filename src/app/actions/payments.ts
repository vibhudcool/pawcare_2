"use server";

import { revalidatePath } from "next/cache";
import { Appointment } from "@/models/appointment.model";
import { requireUser } from "@/lib/session";
import { getRazorpay, isRazorpayConfigured, razorpayCredentials, toPaise } from "@/lib/razorpay";
import { priceForService } from "@/lib/pricing";
import { notify } from "@/lib/notifications";
import { paymentEmailHtml } from "@/lib/emails";
import { userEmailName } from "@/lib/mailer";
import type { ActionResult } from "@/types";

export interface RazorpayOrderResult {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  name: string;
  demo: boolean;
}

/**
 * Create a Razorpay order for an appointment. When no keys are configured the
 * app runs in demo mode and returns a fake order id so the flow still works.
 */
export async function createRazorpayOrder(
  appointmentId: string
): Promise<ActionResult<RazorpayOrderResult>> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const appointment = await Appointment.findOne({
    _id: appointmentId,
    ownerId: user.id,
  });
  if (!appointment) return { success: false, error: "Appointment not found." };
  if (appointment.paymentStatus === "paid") {
    return { success: false, error: "This appointment is already paid." };
  }
  if (appointment.paymentMethod !== "razorpay") {
    return { success: false, error: "This appointment is not a prepaid booking." };
  }
  // Cancelled, expired or already-completed visits are no longer payable.
  if (
    appointment.status !== "pending" &&
    appointment.status !== "confirmed" &&
    appointment.status !== "in_progress"
  ) {
    return {
      success: false,
      error: "This appointment is no longer open for payment.",
    };
  }

  const amount = await priceForService(appointment.serviceName);

  if (!isRazorpayConfigured()) {
    return {
      success: true,
      data: {
        orderId: `demo_order_${appointment._id}`,
        amount,
        currency: "INR",
        keyId: "demo",
        name: "PawCare",
        demo: true,
      },
    };
  }

  try {
    const razorpay = getRazorpay();
    const credentials = razorpayCredentials();
    if (!razorpay || !credentials) {
      return { success: false, error: "Payment gateway is not configured." };
    }

    const order = await razorpay.orders.create({
      amount: toPaise(amount),
      currency: "INR",
      receipt: `appt_${String(appointment._id).slice(-8)}`,
      notes: {
        appointmentId: String(appointment._id),
        serviceName: appointment.serviceName,
        email: user.email,
      },
    });

    appointment.amount = amount;
    await appointment.save();

    return {
      success: true,
      data: {
        orderId: order.id,
        amount,
        currency: "INR",
        keyId: credentials.keyId,
        name: "PawCare",
        demo: false,
      },
    };
  } catch {
    return { success: false, error: "Could not start the payment. Please try again." };
  }
}

/** Record a successful payment (called after Razorpay confirms it). */
export async function markAppointmentPaid(
  appointmentId: string,
  paymentId: string
): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const appointment = await Appointment.findOne({
    _id: appointmentId,
    ownerId: user.id,
  });
  if (!appointment) return { success: false, error: "Appointment not found." };
  if (
    appointment.status !== "pending" &&
    appointment.status !== "confirmed" &&
    appointment.status !== "in_progress"
  ) {
    return {
      success: false,
      error: "This appointment is no longer open for payment.",
    };
  }

  appointment.paymentStatus = "paid";
  appointment.paymentId = paymentId || `cod_${String(appointment._id)}`;
  appointment.amount =
    appointment.amount || (await priceForService(appointment.serviceName));
  await appointment.save();

  const owner = await userEmailName(user.id);
  await notify(user.id, {
    type: "payment",
    title: "Payment received",
    message: `₹${appointment.amount} for ${appointment.serviceName} was paid successfully.`,
    appointmentId: String(appointment._id),
    email: {
      subject: "Your PawCare payment receipt",
      html: paymentEmailHtml(
        owner?.name ?? "",
        appointment.serviceName,
        appointment.amount,
        appointment.paymentMethod === "razorpay" ? "Paid online" : "Pay at store",
        appointment.appointmentDate,
        "/dashboard/appointments"
      ),
    },
  });

  revalidatePath("/dashboard/appointments");
  return { success: true };
}
