"use client";

import { useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const API_BASE = "http://localhost:8000";
const COLORS = ["#6366f1", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981", "#3b82f6"];

type ColumnInfo = {
  name: string;
  dtype: string;
  type: string;
  missing_count: number;
  missing_pct: number;
  stats: Record<string, unknown>;
};

type Profile = {
  rows: number;
  columns: number;
  column_info: ColumnInfo[];
};

type Anomaly = {
  column: string;
  row_index: number;
  value: number;
  z_score: number;
};

export default function Dashboard() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [columns, setColumns] = useState<string[]>([]);
  const [selectedColumn, setSelectedColumn] = useState<string>("");
  const [chartData, setChartData] = useState<any[]>([]);
  const [chartType, setChartType] = useState<"numeric" | "categorical">("categorical");
  const [insights, setInsights] = useState<string>("");
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [chatQuestion, setChatQuestion] = useState("");
  const [chatAnswer, setChatAnswer] = useState("");
  const [loading, setLoading] = useState<string>("");

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading("upload");
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${API_BASE}/upload`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error("Upload failed");
      const data = await res.json();
      setProfile(data.profile);
      setColumns(data.columns);
      if (data.columns.length > 0) {
        setSelectedColumn(data.columns[0]);
        fetchChartData(data.columns[0]);
      }
    } catch (err) {
      alert("Upload failed. Check backend is running on port 8000.");
    } finally {
      setLoading("");
    }
  }

  async function fetchChartData(column: string) {
    setSelectedColumn(column);
    setLoading("chart");
    try {
      const res = await fetch(`${API_BASE}/chart-data/${column}`);
      const data = await res.json();
      setChartType(data.type);
      setChartData(data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading("");
    }
  }

  async function fetchInsights() {
    setLoading("insights");
    try {
      const res = await fetch(`${API_BASE}/insights`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      setInsights(data.insights);
    } catch (err) {
      setInsights("Failed to generate insights. Check GROQ_API_KEY is set on backend.");
    } finally {
      setLoading("");
    }
  }

  async function fetchAnomalies() {
    setLoading("anomalies");
    try {
      const res = await fetch(`${API_BASE}/anomalies`);
      const data = await res.json();
      setAnomalies(data.anomalies);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading("");
    }
  }

  async function handleChat() {
    if (!chatQuestion.trim()) return;
    setLoading("chat");
    try {
      const res = await fetch(`${API_BASE}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: chatQuestion }),
      });
      const data = await res.json();
      setChatAnswer(data.answer);
    } catch (err) {
      setChatAnswer("Failed to get answer. Check backend connection.");
    } finally {
      setLoading("");
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <header>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-400 to-pink-400 bg-clip-text text-transparent">
            AI Analytics Dashboard
          </h1>
          <p className="text-gray-400 mt-1">
            Upload any CSV/Excel file and get instant visualizations + AI-powered insights
          </p>
        </header>

        {/* Upload Section */}
        <section className="bg-gray-900 rounded-xl p-6 border border-gray-800">
          <label className="block">
            <span className="text-sm font-medium text-gray-300">Upload Dataset</span>
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleUpload}
              className="mt-2 block w-full text-sm text-gray-400
                file:mr-4 file:py-2 file:px-4
                file:rounded-lg file:border-0
                file:bg-indigo-600 file:text-white
                file:cursor-pointer hover:file:bg-indigo-700"
            />
          </label>
          {loading === "upload" && <p className="text-indigo-400 mt-2 text-sm">Uploading & profiling data...</p>}
        </section>

        {profile && (
          <>
            {/* Profile Summary */}
            <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard label="Rows" value={profile.rows.toLocaleString()} />
              <StatCard label="Columns" value={profile.columns.toString()} />
              <StatCard
                label="Numeric Cols"
                value={profile.column_info.filter((c) => c.type === "numeric").length.toString()}
              />
              <StatCard
                label="Missing Data"
                value={`${Math.round(
                  profile.column_info.reduce((a, c) => a + c.missing_pct, 0) / profile.column_info.length
                )}% avg`}
              />
            </section>

            {/* Chart Section */}
            <section className="bg-gray-900 rounded-xl p-6 border border-gray-800">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">Column Explorer</h2>
                <select
                  value={selectedColumn}
                  onChange={(e) => fetchChartData(e.target.value)}
                  className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-sm"
                >
                  {columns.map((col) => (
                    <option key={col} value={col}>
                      {col}
                    </option>
                  ))}
                </select>
              </div>

              {loading === "chart" ? (
                <p className="text-gray-400 text-sm">Loading chart...</p>
              ) : chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={320}>
                  {chartType === "categorical" ? (
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} />
                      <YAxis stroke="#9ca3af" fontSize={12} />
                      <Tooltip contentStyle={{ background: "#1f2937", border: "1px solid #374151" }} />
                      <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  ) : (
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="index" stroke="#9ca3af" fontSize={12} />
                      <YAxis stroke="#9ca3af" fontSize={12} />
                      <Tooltip contentStyle={{ background: "#1f2937", border: "1px solid #374151" }} />
                      <Line
                        type="monotone"
                        dataKey={selectedColumn}
                        stroke="#8b5cf6"
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  )}
                </ResponsiveContainer>
              ) : (
                <p className="text-gray-500 text-sm">No chart data available.</p>
              )}
            </section>

            {/* AI Insights */}
            <section className="bg-gray-900 rounded-xl p-6 border border-gray-800">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">AI-Generated Insights</h2>
                <button
                  onClick={fetchInsights}
                  disabled={loading === "insights"}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-4 py-1.5 rounded-lg text-sm font-medium"
                >
                  {loading === "insights" ? "Analyzing..." : "Generate Insights"}
                </button>
              </div>
              {insights && (
                <div className="bg-gray-800/50 rounded-lg p-4 text-sm whitespace-pre-wrap leading-relaxed">
                  {insights}
                </div>
              )}
            </section>

            {/* Anomaly Detection */}
            <section className="bg-gray-900 rounded-xl p-6 border border-gray-800">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">Anomaly Detection</h2>
                <button
                  onClick={fetchAnomalies}
                  disabled={loading === "anomalies"}
                  className="bg-pink-600 hover:bg-pink-700 disabled:opacity-50 px-4 py-1.5 rounded-lg text-sm font-medium"
                >
                  {loading === "anomalies" ? "Scanning..." : "Detect Anomalies"}
                </button>
              </div>
              {anomalies.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-gray-400 border-b border-gray-800">
                        <th className="pb-2">Column</th>
                        <th className="pb-2">Row</th>
                        <th className="pb-2">Value</th>
                        <th className="pb-2">Z-Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {anomalies.map((a, i) => (
                        <tr key={i} className="border-b border-gray-800/50">
                          <td className="py-2">{a.column}</td>
                          <td className="py-2">{a.row_index}</td>
                          <td className="py-2 font-mono">{a.value}</td>
                          <td className="py-2 text-pink-400 font-mono">{a.z_score}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-gray-500 text-sm">Click "Detect Anomalies" to scan for outliers.</p>
              )}
            </section>

            {/* Chat with Data */}
            <section className="bg-gray-900 rounded-xl p-6 border border-gray-800">
              <h2 className="text-lg font-semibold mb-4">Chat with Your Data</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={chatQuestion}
                  onChange={(e) => setChatQuestion(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleChat()}
                  placeholder="e.g. Which column has the most missing values?"
                  className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-indigo-500"
                />
                <button
                  onClick={handleChat}
                  disabled={loading === "chat"}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-5 py-2 rounded-lg text-sm font-medium"
                >
                  {loading === "chat" ? "..." : "Ask"}
                </button>
              </div>
              {chatAnswer && (
                <div className="mt-4 bg-gray-800/50 rounded-lg p-4 text-sm whitespace-pre-wrap leading-relaxed">
                  {chatAnswer}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gray-900 rounded-xl p-4 border border-gray-800">
      <p className="text-gray-400 text-xs">{label}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
    </div>
  );
}
