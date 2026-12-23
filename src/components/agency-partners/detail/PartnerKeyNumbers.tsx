// src/components/agency-partners/detail/PartnerKeyNumbers.tsx
// The partnership at a glance: cars, earned this cycle, expected payout, and payday.
import { CalendarBlank, Car, HandCoins, Wallet } from "@phosphor-icons/react";
import StatTile from "@/components/my-profile/StatTile";
import { formatDay, money } from "@/lib/agency-partners/format";
import type { PartnerDetail } from "@/lib/agency-partners/types";

const days = (n: number) => `${n} day${n === 1 ? "" : "s"}`;

export default function PartnerKeyNumbers({ detail }: { detail: PartnerDetail }) {
  const { vehicles, statement } = detail;
  const waiting = vehicles.filter((v) => v.waiting_for_contract).length;
  const running = statement ? Number(statement.earning_now_days) : 0;
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <StatTile
        icon={Car}
        label="Cars"
        value={String(vehicles.length)}
        hint={
          waiting
            ? `${waiting} waiting for the contract`
            : vehicles.length
              ? "All earning when hired"
              : "None assigned yet"
        }
      />
      <StatTile
        icon={HandCoins}
        label="Earned this cycle"
        value={statement ? money(statement.earned) : "—"}
        hint={
          statement ? `${days(statement.earned_days)}${running ? ` · +${days(running)} running` : ""}` : "No cycle yet"
        }
      />
      <StatTile
        icon={Wallet}
        label="Expected payout"
        value={statement ? money(statement.expected_payout) : "—"}
        hint={statement ? "After deductions and payouts" : "No cycle yet"}
      />
      <StatTile
        icon={CalendarBlank}
        label="Next payday"
        value={statement ? formatDay(statement.cycle_end) : "—"}
        hint={statement ? "End of this cycle" : "Starts with the agreement"}
      />
    </div>
  );
}
