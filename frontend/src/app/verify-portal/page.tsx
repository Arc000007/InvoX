"use client";

import { useState, useEffect, useCallback } from "react";
import axios from "axios";

interface DocumentCheck {
  document_type: string;
  status: "verified" | "not_verified" | "format_error";
  details: Record<string, unknown>;
}

interface VerificationResult {
  overall_status: "verified" | "not_verified";
  verification_id: string;
  timestamp: string;
  checks: DocumentCheck[];
  entity_name?: string;
  business_type?: string;
  state?: string;
  gst_status?: string;
}

export default function VerifyPortalPage() {
  const [stage, setStage] = useState<"loading" | "verifying" | "result" | "start">("loading");
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pan, setPan] = useState("");
  const [aadhaar, setAadhaar] = useState("");
  const [gstin, setGstin] = useState("");

  const runVerification = useCallback(async (panNum: string, aadhaarNum: string, gstinNum: string) => {
    setStage("verifying");
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";
      const res = await axios.post(`${API_URL}/auth/verify-documents`, {
        pan_number: panNum,
        aadhaar_number: aadhaarNum,
        gstin: gstinNum,
      });

      setResult(res.data);
      setStage("result");

      // Notify the parent window (registration page) about the result
      if (window.opener) {
        window.opener.postMessage(
          { type: "INVOX_VERIFICATION_RESULT", data: res.data },
          window.location.origin
        );
      }
    } catch (err: unknown) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.detail || "Verification service unavailable"
          : "The verification service is unavailable."
      );
      setStage("result");
    }
  }, []);

  useEffect(() => {
    // Read verification data from URL query params
    const params = new URLSearchParams(window.location.search);
    const panParam = params.get("pan");
    const aadhaarParam = params.get("aadhaar");
    const gstinParam = params.get("gstin");

    if (panParam && aadhaarParam && gstinParam) {
      setPan(panParam);
      setAadhaar(aadhaarParam);
      setGstin(gstinParam);
      runVerification(panParam, aadhaarParam, gstinParam);
    } else {
      setStage("start");
    }
  }, [runVerification]);

  const maskedAadhaar = aadhaar ? `XXXX XXXX ${aadhaar.slice(-4)}` : "";

  return (
    <main className="max-w-4xl mx-auto px-5 py-12 space-y-6">
      <div>
        <p className="eyebrow text-blue-600 mb-2">Business registration</p>
        <h1>Document review</h1>
        <p className="text-gray-500 mt-2">InvoX checks your registration details. This demo does not issue an official certificate.</p>
      </div>
        {/* Document Details Card */}
        {(pan || aadhaar || gstin) && (
          <div className="bg-white rounded-lg border border-gray-200 shadow-sm mb-6">
            <div className="bg-blue-600 text-white px-5 py-3 rounded-t-lg flex items-center gap-2">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
              </svg>
              <span className="font-semibold text-sm">Documents Under Verification</span>
            </div>
            <div className="p-5 grid grid-cols-3 gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold">PAN Number</p>
                <p className="text-sm font-mono font-bold text-gray-800 mt-1">{pan}</p>
                <p className="text-[10px] text-gray-400 mt-0.5">Income Tax Dept.</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold">Aadhaar Number</p>
                <p className="text-sm font-mono font-bold text-gray-800 mt-1">{maskedAadhaar}</p>
                <p className="text-[10px] text-gray-400 mt-0.5">UIDAI</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold">GSTIN</p>
                <p className="text-sm font-mono font-bold text-gray-800 mt-1">{gstin}</p>
                <p className="text-[10px] text-gray-400 mt-0.5">CBIC / GST Network</p>
              </div>
            </div>
          </div>
        )}

        {stage === "start" && (
          <section className="bg-white rounded-2xl p-8 space-y-4">
            <h2 className="text-xl font-semibold">Start with your business details</h2>
            <p className="text-gray-500">Choose Vendor during registration, then select Verify All Details to open your review here. Use sample information only.</p>
            <a className="primary" href="/register">Open registration</a>
          </section>
        )}
        {(stage === "loading" || stage === "verifying") && <p role="status" className="bg-white rounded-2xl p-6">Checking your documents…</p>}
        {/* ── Error state ── */}
        {error && (
          <div className="bg-white rounded-lg border border-red-200 shadow-sm overflow-hidden">
            <div className="bg-red-600 text-white px-5 py-3 flex items-center gap-2">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <span className="font-semibold text-sm">Document check unavailable</span>
            </div>
            <div className="p-6">
              <p className="text-red-700 text-sm">{error}</p>
              <button
                onClick={() => window.opener ? window.close() : window.location.assign("/register")}
                className="mt-4 px-6 py-2 bg-gray-100 border border-gray-300 rounded text-sm text-gray-700 hover:bg-gray-200 transition-colors"
              >
                Return to registration
              </button>
            </div>
          </div>
        )}

        {/* ── Verification Result ── */}
        {stage === "result" && result && (
          <div className="space-y-6">
            {/* Overall Status Banner */}
            <div
              className={`rounded-lg border-2 overflow-hidden shadow-sm ${
                result.overall_status === "verified"
                  ? "border-green-500"
                  : "border-red-500"
              }`}
            >
              <div
                className={`px-6 py-5 flex items-center gap-4 ${
                  result.overall_status === "verified"
                    ? "bg-gradient-to-r from-green-600 to-green-700"
                    : "bg-gradient-to-r from-red-600 to-red-700"
                }`}
              >
                <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                  {result.overall_status === "verified" ? (
                    <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  ) : (
                    <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">
                    {result.overall_status === "verified"
                      ? "ALL DOCUMENTS VERIFIED"
                      : "VERIFICATION FAILED"}
                  </h3>
                  <p className="text-white/80 text-sm mt-1">
                    {result.overall_status === "verified"
                      ? "The submitted details passed the InvoX checks."
                      : "One or more documents could not be verified. Please check the details below."}
                  </p>
                </div>
              </div>

              {/* Verification metadata */}
              <div className="bg-white p-5">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold">Verification ID</p>
                    <p className="font-mono font-bold text-gray-800 mt-0.5">{result.verification_id}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold">Timestamp</p>
                    <p className="font-medium text-gray-800 mt-0.5">
                      {new Date(result.timestamp).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                  </div>
                  {result.entity_name && (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold">Entity Name</p>
                      <p className="font-medium text-gray-800 mt-0.5">{result.entity_name}</p>
                    </div>
                  )}
                  {result.state && (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold">Registered State</p>
                      <p className="font-medium text-gray-800 mt-0.5">{result.state}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Individual Document Checks */}
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
              <div className="bg-blue-600 text-white px-5 py-3 flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1zm-5 8.274l-.818 2.552c.25.112.526.174.818.174.292 0 .569-.062.818-.174L5 10.274zm10 0l-.818 2.552c.25.112.526.174.818.174.292 0 .569-.062.818-.174L15 10.274z" clipRule="evenodd" />
                </svg>
                <span className="font-semibold text-sm">Detailed Verification Report</span>
              </div>
              <div className="divide-y divide-gray-100">
                {result.checks.map((check, i) => (
                  <div key={i} className="p-5 flex items-start gap-4">
                    {/* Status icon */}
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                        check.status === "verified"
                          ? "bg-green-100"
                          : check.status === "format_error"
                          ? "bg-yellow-100"
                          : "bg-red-100"
                      }`}
                    >
                      {check.status === "verified" ? (
                        <svg className="w-6 h-6 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      ) : check.status === "format_error" ? (
                        <svg className="w-6 h-6 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                      ) : (
                        <svg className="w-6 h-6 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                        </svg>
                      )}
                    </div>

                    {/* Details */}
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <h4 className="text-sm font-bold text-gray-800">{check.document_type}</h4>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            check.status === "verified"
                              ? "bg-green-100 text-green-700"
                              : check.status === "format_error"
                              ? "bg-yellow-100 text-yellow-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {check.status === "verified" ? "VERIFIED" : check.status === "format_error" ? "FORMAT ERROR" : "NOT VERIFIED"}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">{String(check.details.message || "")}</p>
                      {Boolean(check.details.source) && (
                        <p className="text-[11px] text-gray-400 mt-1.5 flex items-center gap-1">
                          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                          </svg>
                          Source: {String(check.details.source)}
                        </p>
                      )}
                      {/* Extra details for GSTIN */}
                      {check.document_type === "GSTIN" && check.status === "verified" && Boolean(check.details.legal_name) && (
                        <div className="mt-2 grid grid-cols-2 gap-2 bg-gray-50 rounded p-2 text-[11px] text-gray-600">
                          <span><strong>Legal Name:</strong> {String(check.details.legal_name)}</span>
                          <span><strong>Status:</strong> {String(check.details.compliance_rating) || "Active"}</span>
                          <span><strong>Reg. Date:</strong> {String(check.details.registration_date)}</span>
                          <span><strong>State:</strong> {String(check.details.state)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-between bg-white rounded-lg border border-gray-200 shadow-sm p-5">
              <div className="text-xs text-gray-400">
                InvoX report ID {result.verification_id}
              </div>
              <button
                onClick={() => window.opener ? window.close() : window.location.assign("/register")}
                className="px-6 py-2.5 bg-blue-600 text-white font-semibold rounded text-sm hover:bg-blue-700 transition-colors"
              >
                Close & Return to Registration
              </button>
            </div>
          </div>
        )}
    </main>
  );
}
