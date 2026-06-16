import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine } from "recharts";
import { BloodSugarReading } from "../types";

interface GlucoseTrendChartProps {
  readings: BloodSugarReading[];
  highThreshold: number;
}

export default function GlucoseTrendChart({ readings, highThreshold }: GlucoseTrendChartProps) {
  // Sort readings chronologically for charting
  const sortedData = [...readings].sort((a, b) => {
    return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
  });

  const formattedData = sortedData.map((r) => {
    const dateObj = new Date(r.timestamp);
    const label = isNaN(dateObj.getTime())
      ? "Unknown"
      : dateObj.toLocaleDateString("en-US", { month: "short", day: "numeric" }) +
        " " +
        dateObj.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });

    return {
      name: label,
      "Sugar Level (mg/dL)": r.value,
      type: r.type,
      notes: r.notes || "",
    };
  });

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const isHigh = data["Sugar Level (mg/dL)"] >= highThreshold;
      return (
        <div className="bg-white/95 backdrop-blur-md p-3 rounded-lg border border-slate-200 shadow-xl text-xs font-sans">
          <p className="text-slate-500 font-medium mb-1">{data.name}</p>
          <p className={`text-sm font-bold ${isHigh ? "text-rose-600" : "text-emerald-600"}`}>
            Value: {data["Sugar Level (mg/dL)"]} mg/dL
          </p>
          <p className="text-slate-700 capitalize mt-1">
            Type: <span className="font-medium text-slate-900">{data.type.replace("_", " ")}</span>
          </p>
          {data.notes && (
            <p className="text-slate-600 italic mt-1 border-t border-slate-100 pt-1">
              " {data.notes} "
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full bg-slate-50/80 rounded-2xl p-4 md:p-6 border border-slate-100 shadow-sm" id="glucose-trend-card">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-slate-800">
          Glucose Trend Over Time <span className="text-slate-400 font-normal">| Sugar Ki Lakeer (Graph)</span>
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Shows how your sugar level moves. Safe limit set to <span className="font-semibold text-rose-500">{highThreshold} mg/dL</span>.
        </p>
      </div>

      <div className="w-full h-[280px] md:h-[340px]">
        {formattedData.length === 0 ? (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 font-sans border-2 border-dashed border-slate-200 rounded-xl bg-white p-6">
            <svg
              className="w-12 h-12 stroke-current mb-2 text-slate-300"
              viewBox="0 0 24 24"
              fill="none"
              strokeWidth="1.5"
            >
              <path d="M3 12h3l3-9 4 18 3-12h5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <p className="text-sm font-medium">Koi sugar readings majood nahi hain.</p>
            <p className="text-xs mt-1">Add a sugar reading to see your historical trend graphs.</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={formattedData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 10, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={["dataMin - 20", "dataMax + 20"]}
                tick={{ fontSize: 10, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend verticalAlign="top" height={36} iconType="circle" />
              
              {/* Highlight Safety Limit */}
              <ReferenceLine
                y={highThreshold}
                stroke="#f43f5e"
                strokeDasharray="4 4"
                strokeWidth={1.5}
                label={{
                  value: `Limit: ${highThreshold} mg/dL`,
                  position: "top",
                  fill: "#f43f5e",
                  fontSize: 10,
                  fontWeight: "bold",
                }}
              />
              
              <Line
                name="Sugar Level (mg/dL)"
                type="monotone"
                dataKey="Sugar Level (mg/dL)"
                stroke="#0ea5e9"
                strokeWidth={3}
                dot={{ r: 5, strokeWidth: 1 }}
                activeDot={{ r: 7, strokeWidth: 1 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
