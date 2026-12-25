"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowUp, Add, ReceiptText, Chart, Money, ReceiptEdit } from "@/lib/iconsax";
import { DateRangeSwitch } from "@/components/admin/dashboard/date-range-switch";
import { KpiCard } from "@/components/admin/dashboard/kpi-card";
import { SalesTrendChart, type PanelState } from "@/components/admin/dashboard/sales-trend-chart";
import { OrderOverviewPanel } from "@/components/admin/dashboard/order-overview-panel";
import { RecentOrdersPanel } from "@/components/admin/dashboard/recent-orders-panel";
import {
  formatBDT,
  type DateRangeKey,
  type KpiData,
  type OrderOverviewRow,
  type QueryResult,
  type RecentOrderRow,
  type SalesTrendPoint,
} from "@/lib/dashboard/format";

interface OverviewApiResponse {
  kpis: QueryResult<KpiData>;
  salesTrend: QueryResult<SalesTrendPoint[]>;
  orderOverview: QueryResult<{ rows: OrderOverviewRow[]; total: number }>;
  recentOrders: QueryResult<{ rows: RecentOrderRow[]; page: number; pageCount: number }>;
}

function toPanelState<T>(result: QueryResult<T> | null, fetching: boolean): PanelState<T> {
  if (fetching || result === null) return { status: "loading" };
  if (result.status === "error") return { status: "error" };
  if (result.status === "empty") return { status: "empty" };
  return { status: "success", data: result.data };
}

function greeting(now: Date) {
  const hour = now.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formattedToday(now: Date) {
  return now.toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function deltaLabelFor(range: DateRangeKey) {
  if (range === "today") return "vs prev. day";
  if (range === "30d") return "vs prev. 30 days";
  return "vs prev. 7 days";
}

export function OverviewContent({
  firstName,
  initial,
}: {
  firstName: string;
  initial: OverviewApiResponse;
}) {
  const router = useRouter();
  const [range, setRange] = React.useState<DateRangeKey>("7d");
  const [page, setPage] = React.useState(0);
  const [data, setData] = React.useState<OverviewApiResponse>(initial);
  const [fetching, setFetching] = React.useState(false);
  const [greetingText] = React.useState(() => greeting(new Date()));
  const [todayText] = React.useState(() => formattedToday(new Date()));

  const load = React.useCallback(async (r: DateRangeKey, p: number) => {
    setFetching(true);
    try {
      const res = await fetch(`/admin/api/overview?range=${r}&page=${p}`);
      const json: OverviewApiResponse = await res.json();
      setData(json);
    } catch {
      setData({
        kpis: { status: "error", message: "network" },
        salesTrend: { status: "error", message: "network" },
        orderOverview: { status: "error", message: "network" },
        recentOrders: { status: "error", message: "network" },
      });
    } finally {
      setFetching(false);
    }
  }, []);

  function handleRangeChange(next: DateRangeKey) {
    setRange(next);
    setPage(0);
    load(next, 0);
  }

  function handlePageChange(next: number) {
    setPage(next);
    load(range, next);
  }

  function handleRetry() {
    load(range, page);
  }

  const kpis = data.kpis.status === "success" ? data.kpis.data : null;

  return (
    <div className="flex flex-col gap-[var(--spacing-3xl)]">
      <div className="flex flex-col gap-[var(--spacing-xl)] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[length:var(--text-display-xs)] font-medium leading-[var(--leading-display-xs)] text-[var(--color-text-primary)]">
            {greetingText}, {firstName}
          </h1>
          <p className="mt-1 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
            {todayText} · here&apos;s what needs you today
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-[var(--spacing-md)]">
          <DateRangeSwitch value={range} onChange={handleRangeChange} />
          <Button
            variant="secondary"
            size="small"
            onClick={() => {
              window.open(`/admin/api/export?range=${range}`, "_blank");
            }}
          >
            <ArrowUp size={16} color="currentColor" />
            Export
          </Button>
          <Button variant="primary" size="small" onClick={() => router.push("/admin/products")}>
            <Add size={16} color="currentColor" />
            Add product
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-[var(--spacing-xl)] sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Orders"
          icon={ReceiptText}
          state={fetching ? "loading" : data.kpis.status === "error" ? "error" : "success"}
          value={kpis ? String(kpis.orderCount) : "0"}
          deltaPct={kpis?.orderCountDeltaPct}
          deltaLabel={deltaLabelFor(range)}
        />
        <KpiCard
          label="Total sales"
          icon={Chart}
          state={fetching ? "loading" : data.kpis.status === "error" ? "error" : "success"}
          value={kpis ? formatBDT(kpis.totalSales) : formatBDT(0)}
          deltaPct={kpis?.totalSalesDeltaPct}
          deltaLabel={deltaLabelFor(range)}
        />
        <KpiCard
          label="Revenue"
          icon={Money}
          state={fetching ? "loading" : data.kpis.status === "error" ? "error" : "success"}
          value={kpis ? formatBDT(kpis.revenue) : formatBDT(0)}
          deltaPct={kpis?.revenueDeltaPct}
          deltaLabel={deltaLabelFor(range)}
        />
        <KpiCard
          label="Avg. order value"
          icon={ReceiptEdit}
          state={fetching ? "loading" : data.kpis.status === "error" ? "error" : "success"}
          value={kpis ? formatBDT(kpis.avgOrderValue) : formatBDT(0)}
          deltaPct={kpis?.avgOrderValueDeltaPct}
          deltaLabel={deltaLabelFor(range)}
        />
      </div>

      <div className="grid grid-cols-1 gap-[var(--spacing-xl)] lg:grid-cols-[1.4fr_1fr]">
        <SalesTrendChart state={toPanelState(data.salesTrend, fetching)} onRetry={handleRetry} />
        <OrderOverviewPanel state={toPanelState(data.orderOverview, fetching)} onRetry={handleRetry} />
      </div>

      <RecentOrdersPanel
        state={toPanelState(data.recentOrders, fetching)}
        page={page}
        onPageChange={handlePageChange}
        onRetry={handleRetry}
        onShowLast7Days={() => handleRangeChange("7d")}
      />
    </div>
  );
}
