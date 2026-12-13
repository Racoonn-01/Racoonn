"use client";

import { useEffect, useState } from "react";
import { client, appwriteConfig } from "@/lib/appwrite/client";
import { Databases, Query } from "appwrite";

const databases = new Databases(client);
import { Mail, Search, CheckCircle2, XCircle, Loader2 } from "lucide-react";

interface Subscriber {
  $id: string;
  email: string;
  status: string;
  subscribedAt: string;
}

export default function SubscribersPage() {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "subscribed" | "unsubscribed">("all");

  useEffect(() => {
    async function loadSubscribers() {
      try {
        const res = await databases.listDocuments(
          appwriteConfig.databaseId,
          "newsletter_subscribers",
          [Query.orderDesc("$createdAt"), Query.limit(5000)]
        );
        setSubscribers(res.documents as unknown as Subscriber[]);
      } catch (err) {
        console.error("Failed to load newsletter subscribers:", err);
      } finally {
        setLoading(false);
      }
    }
    loadSubscribers();
  }, []);

  const filtered = subscribers.filter((sub) => {
    const matchesSearch = sub.email?.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === "all" || sub.status === filter;
    return matchesSearch && matchesFilter;
  });

  const subscribedCount = subscribers.filter((s) => s.status === "subscribed").length;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Mail className="w-6 h-6 text-[#F07B75]" />
            Newsletter Subscribers
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {subscribedCount} active subscriber{subscribedCount === 1 ? "" : "s"} out of {subscribers.length} total
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search email..."
              className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:border-[#F07B75]"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as "all" | "subscribed" | "unsubscribed")}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none bg-white"
          >
            <option value="all">All Status</option>
            <option value="subscribed">Subscribed</option>
            <option value="unsubscribed">Unsubscribed</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-500 gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            Loading subscribers...
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-slate-500 text-sm">
            No subscribers found.
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                <th className="py-3.5 px-5">Email</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5">Subscribed Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((sub) => (
                <tr key={sub.$id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-5 font-medium text-slate-800">{sub.email}</td>
                  <td className="py-3.5 px-5">
                    {sub.status === "subscribed" ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Subscribed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                        <XCircle className="w-3.5 h-3.5" />
                        Unsubscribed
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-5 text-slate-500">
                    {sub.subscribedAt ? new Date(sub.subscribedAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    }) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
