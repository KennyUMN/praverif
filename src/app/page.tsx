import { connection } from "next/server";
import { Suspense } from "react";
import { getQueue, type QueueItem } from "@/lib/claims";
import { getDb } from "@/lib/db";
import { getEnv } from "@/lib/env";

const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const tanggal = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" });

function QueueTable({ title, items }: { title: string; items: QueueItem[] }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">{title} ({items.length})</h2>
      <table className="mt-3 w-full border-collapse text-left text-sm">
        <thead className="border-b border-zinc-300 text-zinc-600">
          <tr>{["Klaim", "Pasien", "Sisa hari", "Nilai", "Masalah"].map((h) => <th key={h} scope="col" className="py-2 pr-4 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody>
          {items.map((c) => (
            <tr key={c.id} className="border-b border-zinc-200 align-top">
              <td className="py-2 pr-4 font-mono">{c.id}</td>
              <td className="py-2 pr-4">{c.patientName}<br /><span className="text-zinc-500">{c.branchName}</span></td>
              <td className="py-2 pr-4 tabular-nums">{c.daysLeft}</td>
              <td className="py-2 pr-4 tabular-nums">{rupiah.format(c.amount)}</td>
              <td className="py-2">
                {c.findings.length === 0 && <span className="text-zinc-500">Tidak ada temuan aturan. Catatan: {c.verifierNote}</span>}
                <ul>{c.findings.map((f, i) => (
                  <li key={i}><span className="font-medium">{f.severity === "BLOCK" ? "Wajib" : "Peringatan"} {f.rule}</span> {f.message}</li>
                ))}</ul>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

async function Queue() {
  await connection();
  const today = getEnv().DEMO_TODAY;
  const queue = await getQueue(getDb(), today);
  return (
    <>
      <p className="mt-1 text-sm text-zinc-600">Tanggal simulasi: {tanggal.format(new Date(today))}</p>
      <QueueTable title="Perlu dikerjakan" items={queue.filter((c) => c.daysLeft >= 0)} />
      <QueueTable title="Lewat batas" items={queue.filter((c) => c.daysLeft < 0)} />
    </>
  );
}

export default function QueuePage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-8">
      <h1 className="text-2xl font-semibold">Antrean klaim pending</h1>
      <Suspense fallback={<p className="mt-8 text-sm text-zinc-600">Memuat antrean...</p>}>
        <Queue />
      </Suspense>
    </main>
  );
}
