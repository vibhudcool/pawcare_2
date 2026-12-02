import { redirect } from "next/navigation";
import { Certificate } from "@/models/certificate.model";
import { requireVetUser } from "@/lib/roles";
import { toCertificateDTO } from "@/lib/mappers";
import { CertificatesClient } from "@/components/vet/certificates-client";

export const dynamic = "force-dynamic";

export const metadata = { title: "Certificates · Vet" };

export default async function VetCertificatesPage() {
  const vet = await requireVetUser();
  if (!vet) redirect("/dashboard");
  if (!vet.doctor) redirect("/vet");

  const certificates = await Certificate.find({
    doctorId: String(vet.doctor._id),
  }).sort({ createdAt: -1 });

  return (
    <CertificatesClient certificates={certificates.map(toCertificateDTO)} />
  );
}
