"use client";

import { VoiceSearch } from "@/components/ListingLanguage";
import { useAuth } from "@/lib/auth";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Store, Loader2, ShieldCheck, Filter, CheckCircle, UserPlus, Search, ArrowUpRight, ChevronDown, X,
} from "lucide-react";
import api, { getErrorMessage } from "@/lib/api";
import { MarketplaceBrowseItem, LenderResponse } from "@/lib/types";

/* ── helpers ── */
const statusConfig: Record<string, { bg: string; text: string; dot: string; label: string }> = {
  open: { bg: "bg-emerald-50", text: "text-emerald-700", dot: "bg-emerald-500", label: "Open for Funding" },
  partially_funded: { bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-500", label: "Funding In Progress" },
  funded: { bg: "bg-blue-50", text: "text-blue-700", dot: "bg-blue-500", label: "Fully Funded" },
  settled: { bg: "bg-gray-100", text: "text-gray-600", dot: "bg-gray-400", label: "Settled" },
  defaulted: { bg: "bg-red-50", text: "text-red-700", dot: "bg-red-500", label: "Defaulted" },
};



export default function MarketplacePage() {
  const { user } = useAuth();
  const [listings, setListings] = useState<MarketplaceBrowseItem[]>([]);
  const [lenders, setLenders] = useState<LenderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [chainValid, setChainValid] = useState<boolean | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [advFilters, setAdvFilters] = useState({
    amount_min: "", amount_max: "", interest_min: "", interest_max: "",
    business_type: "", sort_by: "created_at", sort_order: "desc",
  });

  // Lender registration modal
  const [showLenderModal, setShowLenderModal] = useState(false);
  const [lenderForm, setLenderForm] = useState({ name: "", email: "", phone: "", organization: "", lender_type: "individual" });
  const [registering, setRegistering] = useState(false);

  const buildUrl = () => {
    const params = new URLSearchParams();

    if (advFilters.amount_min) params.set("amount_min", advFilters.amount_min);
    if (advFilters.amount_max) params.set("amount_max", advFilters.amount_max);
    if (advFilters.interest_min) params.set("interest_min", advFilters.interest_min);
    if (advFilters.interest_max) params.set("interest_max", advFilters.interest_max);
    if (advFilters.business_type) params.set("business_type", advFilters.business_type);
    if (advFilters.sort_by) params.set("sort_by", advFilters.sort_by);
    if (advFilters.sort_order) params.set("sort_order", advFilters.sort_order);
    const qs = params.toString();
    return `/marketplace/listings${qs ? `?${qs}` : ""}`;
  };

  const fetchData = () => {
    setLoading(true);
    Promise.all([
      api.get(buildUrl()),
      api.get("/marketplace/lenders"),
    ]).then(([listRes, lenderRes]) => {
      setListings(listRes.data);
      setLenders(lenderRes.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  };
  useEffect(fetchData, [advFilters.sort_by, showFilters]);

  // Client-side search filtering
  const filtered = useMemo(() => {
    const matches = listings.filter(l => !filter || filter === l.listing_status);
    if (!searchQuery.trim()) return matches;
    const q = searchQuery.trim().toLowerCase();
    return matches.filter((l) =>
      l.business_name.toLowerCase().includes(q) ||
      l.vendor_name.toLowerCase().includes(q) ||
      (l.business_category || "").toLowerCase().includes(q) ||
      (l.business_type || "").toLowerCase().includes(q) ||
      (l.invoice_number || "").toLowerCase().includes(q) ||
      (l.business_city || "").toLowerCase().includes(q)
    );
  }, [listings, searchQuery, filter]);

  const registerLender = async () => {
    if (!lenderForm.name || !lenderForm.email) { toast.error("Name and email are required"); return; }
    setRegistering(true);
    try {
      await api.post("/marketplace/lender", lenderForm);
      toast.success("Lender registered successfully!");
      setShowLenderModal(false);
      setLenderForm({ name: "", email: "", phone: "", organization: "", lender_type: "individual" });
      fetchData();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Registration failed"));
    }
    setRegistering(false);
  };

  const validateChain = async () => {
    try {
      const r = await api.get("/marketplace/blockchain/validate");
      setChainValid(r.data.valid);
      toast.success(r.data.valid ? "Blockchain is valid ✓" : "Blockchain integrity compromised!");
    } catch {
      toast.error("Validation failed");
    }
  };

  const inputCls = "w-full px-3 py-2 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all bg-white";

  return (
    <ProtectedRoute>
    <div className="studio pb-12">
      {/* ─── Sticky Navigation ─── */}
      <header className="bg-white/80 backdrop-blur-xl border-b border-gray-100 contextBar">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center h-16">
          <strong className="text-sm">Marketplace</strong>
          <div className="flex items-center gap-2">
            <button onClick={validateChain}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-indigo-600 hover:bg-indigo-50 rounded-xl text-xs font-medium transition-all">
              <ShieldCheck className="w-3.5 h-3.5" />
              {chainValid === true ? "Chain Valid ✓" : chainValid === false ? "Chain Invalid!" : "Verify Chain"}
            </button>
            {user?.lender_id ?
              <Link className="outlineLink text-xs" href={`/lender/${user.lender_id}/dashboard`}>Dashboard <ArrowUpRight size={14}/></Link> :
              <button onClick={() => setShowLenderModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:shadow-lg  transition-all active:scale-[0.98]">
              <UserPlus className="w-3.5 h-3.5" /> Become a Lender
            </button>}
          </div>
        </div>
      </header>

      <section className="marketBanner">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="eyebrow text-white/80">Lender workspace</p>
          <h1 className="displayTitle">Invoice marketplace</h1>
          {/* Search bar */}
          <div className="mt-4 relative max-w-2xl">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search city, business or invoice"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-12 py-3.5 bg-white rounded-2xl text-sm text-gray-900 placeholder:text-gray-400 shadow-xl shadow-black/10 focus:ring-2 focus:ring-indigo-300 outline-none"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <VoiceSearch onQuery={query => {
            const cities = [...new Set(listings.map(item => item.business_city).filter(Boolean))];
            const words = query.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/);
            const city = cities.find(name => name && words.includes(name.toLowerCase()));
            setSearchQuery(city || query);
          }} />
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-4">
        {/* ─── Filter Bar ─── */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            {/* Status pills */}
            <div className="flex items-center gap-2 flex-wrap">
              {[
                { key: "", label: "All", count: listings.length },
                { key: "open", label: "Open", count: listings.filter(l => l.listing_status === "open").length },
                { key: "partially_funded", label: "In Progress", count: listings.filter(l => l.listing_status === "partially_funded").length },
                { key: "funded", label: "Funded", count: listings.filter(l => l.listing_status === "funded").length },
                { key: "settled", label: "Settled", count: listings.filter(l => l.listing_status === "settled").length },
              ].map((f) => (
                <button key={f.key} onClick={() => setFilter(f.key)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                    filter === f.key
                      ? "bg-indigo-600 text-white shadow-md "
                      : "bg-gray-50 text-gray-600 hover:bg-gray-100"
                  }`}>
                  {f.label}
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-md ${filter === f.key ? "bg-white/20" : "bg-gray-200/60"}`}>{f.count}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {/* Sort */}
              <select
                value={advFilters.sort_by}
                onChange={(e) => { setAdvFilters({ ...advFilters, sort_by: e.target.value });  }}
                className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 outline-none cursor-pointer hover:bg-gray-100 transition-colors"
              >
                <option value="created_at">Newest First</option>
                <option value="amount">Amount</option>
                <option value="interest">Interest Rate</option>
              </select>

              {/* Advanced filter toggle */}
              <button onClick={() => setShowFilters(!showFilters)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all border ${
                  showFilters ? "bg-indigo-50 border-indigo-200 text-indigo-700" : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100"
                }`}>
                <Filter className="w-3.5 h-3.5" /> Filters
                <ChevronDown className={`w-3 h-3 transition-transform ${showFilters ? "rotate-180" : ""}`} />
              </button>

              {/* View toggle */}
              <div className="hidden sm:flex bg-gray-100 rounded-xl p-0.5">
                <button onClick={() => setViewMode("grid")} className={`p-1.5 rounded-lg transition-all ${viewMode === "grid" ? "bg-white shadow-sm" : ""}`}>
                  <svg className="w-4 h-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
                </button>
                <button onClick={() => setViewMode("list")} className={`p-1.5 rounded-lg transition-all ${viewMode === "list" ? "bg-white shadow-sm" : ""}`}>
                  <svg className="w-4 h-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
                </button>
              </div>
            </div>
          </div>

          {/* Advanced filters panel */}
          {showFilters && (
            <div className="mt-4 pt-4 border-t border-gray-100 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[10px] font-semibold text-gray-500 mb-1.5 uppercase tracking-wider">Amount Range (₹)</label>
                <div className="flex gap-1.5">
                  <input type="number" placeholder="Min" value={advFilters.amount_min}
                    onChange={(e) => setAdvFilters({ ...advFilters, amount_min: e.target.value })}
                    className="w-1/2 px-2.5 py-2 border border-gray-200 rounded-xl text-xs text-gray-900 placeholder:text-gray-400 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all" />
                  <input type="number" placeholder="Max" value={advFilters.amount_max}
                    onChange={(e) => setAdvFilters({ ...advFilters, amount_max: e.target.value })}
                    className="w-1/2 px-2.5 py-2 border border-gray-200 rounded-xl text-xs text-gray-900 placeholder:text-gray-400 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all" />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-gray-500 mb-1.5 uppercase tracking-wider">Interest Rate (%)</label>
                <div className="flex gap-1.5">
                  <input type="number" placeholder="Min" value={advFilters.interest_min}
                    onChange={(e) => setAdvFilters({ ...advFilters, interest_min: e.target.value })}
                    className="w-1/2 px-2.5 py-2 border border-gray-200 rounded-xl text-xs text-gray-900 placeholder:text-gray-400 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all" />
                  <input type="number" placeholder="Max" value={advFilters.interest_max}
                    onChange={(e) => setAdvFilters({ ...advFilters, interest_max: e.target.value })}
                    className="w-1/2 px-2.5 py-2 border border-gray-200 rounded-xl text-xs text-gray-900 placeholder:text-gray-400 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all" />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-gray-500 mb-1.5 uppercase tracking-wider">Business Type</label>
                <select value={advFilters.business_type}
                  onChange={(e) => setAdvFilters({ ...advFilters, business_type: e.target.value })}
                  className="w-full px-2.5 py-2 border border-gray-200 rounded-xl text-xs text-gray-900 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all cursor-pointer">
                  <option value="">All Types</option>
                  {["Proprietorship", "Partnership", "LLP", "Pvt Ltd"].map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2 lg:col-span-4 flex items-center gap-2 pt-1">
                <button onClick={fetchData}
                  className="px-5 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700 transition-colors shadow-sm">
                  Apply Filters
                </button>
                <button onClick={() => {
                  setAdvFilters({ amount_min: "", amount_max: "", interest_min: "", interest_max: "", business_type: "", sort_by: "created_at", sort_order: "desc" });
                  setFilter("");
                  setSearchQuery("");
                  setShowFilters(false);
                }}
                  className="px-5 py-2 border border-gray-200 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors">
                  Reset All
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ─── Results Count ─── */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-gray-500">
            Showing <span className="font-semibold text-gray-900">{filtered.length}</span> listing{filtered.length !== 1 ? "s" : ""}
            {searchQuery && <span className="text-indigo-600"> for &quot;{searchQuery}&quot;</span>}
          </p>
          <p className="text-xs text-gray-400">{lenders.length} registered lender{lenders.length !== 1 ? "s" : ""}</p>
        </div>

        {/* ─── Listings Grid ─── */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-10">
            <div className="relative">
              <div className="w-16 h-16 border-4 border-indigo-100 rounded-full" />
              <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin absolute inset-0" />
            </div>
            <p className="text-sm text-gray-500 mt-4">Loading marketplace...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-10 bg-white rounded-2xl border border-gray-100">
            <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Store className="w-8 h-8 text-gray-300" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">No listings found</h3>
            <p className="text-sm text-gray-500 max-w-md mx-auto">
              {searchQuery ? "Try adjusting your search or filters" : "There are currently no listings matching your criteria"}
            </p>
          </div>
        ) : (
          <div className={viewMode === "grid" ? "grid sm:grid-cols-2 lg:grid-cols-3 gap-4" : "dealsList space-y-3"}>
            {filtered.map(l => {
              const status = statusConfig[l.listing_status] || statusConfig.open;
              return <Link className="deal" key={l.id} href={`/marketplace/${l.id}`}>
                <div className="flex items-center gap-2 text-xs text-gray-600">
                  <span className={`inline-flex items-center gap-2 rounded-full px-2 py-1 ${status.bg} ${status.text}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`}/>{status.label}
                  </span>
                  {l.business_city}
                </div>
                <div>
                  <h3>{l.business_name}</h3>
                  <p className="text-sm mt-1 text-gray-500">{l.business_category}</p>
                </div>
                <dl>
                  <div><dt>Requested</dt><dd>₹{l.requested_amount.toLocaleString("en-IN")}</dd></div>
                  <div><dt>Max. annual rate</dt><dd>{l.max_interest_rate}%</dd></div>
                  <div><dt>Term</dt><dd>{l.repayment_period_days} days</dd></div>
                </dl>
                <span className="flex items-center gap-2 text-sm font-medium text-indigo-600">Review terms <ArrowUpRight size={16}/></span>
              </Link>;
            })}
          </div>
        )}
      </div>

      {/* ─── Lender Registration Modal ─── */}
      {showLenderModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowLenderModal(false)}>
          <div className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl transform transition-all" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Become a Lender</h2>
                <p className="text-xs text-gray-500 mt-1">Start funding invoices and earn returns</p>
              </div>
              <button onClick={() => setShowLenderModal(false)} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">Full Name *</label>
                <input value={lenderForm.name} onChange={(e) => setLenderForm({ ...lenderForm, name: e.target.value })} className={inputCls} placeholder="Enter your full name" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">Email *</label>
                <input type="email" value={lenderForm.email} onChange={(e) => setLenderForm({ ...lenderForm, email: e.target.value })} className={inputCls} placeholder="email@example.com" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">Phone</label>
                  <input value={lenderForm.phone} onChange={(e) => setLenderForm({ ...lenderForm, phone: e.target.value })} className={inputCls} placeholder="+91..." />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">Type</label>
                  <select value={lenderForm.lender_type} onChange={(e) => setLenderForm({ ...lenderForm, lender_type: e.target.value })}
                    className={inputCls + " cursor-pointer"}>
                    <option value="individual">Individual</option>
                    <option value="nbfc">NBFC</option>
                    <option value="bank">Bank</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">Organization</label>
                <input value={lenderForm.organization} onChange={(e) => setLenderForm({ ...lenderForm, organization: e.target.value })} className={inputCls} placeholder="Company or NBFC name (optional)" />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowLenderModal(false)}
                className="flex-1 px-4 py-3 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors">
                Cancel
              </button>
              <button onClick={registerLender} disabled={registering}
                className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:shadow-lg disabled:opacity-60 inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98]">
                {registering ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                Register
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer spacing */}
      <div className="h-6" />
    </div>
    </ProtectedRoute>
  );
}
