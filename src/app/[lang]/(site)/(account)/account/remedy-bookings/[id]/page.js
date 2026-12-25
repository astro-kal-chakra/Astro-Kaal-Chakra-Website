import { RemedyBookingDetailView } from "@/features/remedy-store/components/RemedyBookingDetailView";
import { accountMetadata } from "@/features/account/lib/metadata";

export const generateMetadata = accountMetadata("remedyBooking");

/** Notification links point here: /account/remedy-bookings/{bookingId}. */
export default async function Page({ params }) {
  const { id } = await params;
  return <RemedyBookingDetailView id={id} />;
}
