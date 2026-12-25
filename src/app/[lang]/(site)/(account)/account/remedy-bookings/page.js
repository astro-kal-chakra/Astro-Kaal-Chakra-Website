import { MyRemedyBookingsView } from "@/features/remedy-store/components/MyRemedyBookingsView";
import { accountMetadata } from "@/features/account/lib/metadata";

export const generateMetadata = accountMetadata("remedyBookings");

export default function Page() {
  return <MyRemedyBookingsView />;
}
