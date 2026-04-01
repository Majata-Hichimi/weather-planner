const API_KEY = "YOUR_API_KEY";

import { useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function processForecast(data) {
  const dailyTemps = {};
  const dailyPop = {};
  data.list.forEach((item) => {
    const date = item.dt_txt.split(" ")[0];
    if (!dailyTemps[date]) {
      dailyTemps[date] = [];
      dailyPop[date] = [];
    }
    dailyTemps[date].push(item.main.temp);
    dailyPop[date].push(item.pop || 0);
  });
  return Object.keys(dailyTemps).map((date) => {
    const temps = dailyTemps[date];
    const pops = dailyPop[date];
    const avgTemp = temps.reduce((a, b) => a + b) / temps.length;
    const maxPop = Math.max(...pops);
    const dayObj = new Date(date);
    const label = DAY_LABELS[dayObj.getDay()];
    return { date, label, temp: Math.round(avgTemp * 10) / 10, pop: maxPop };
  });
}

function generateInsight(daily) {
  if (!daily || daily.length === 0) return null;
  const rainyDay = daily.find((d) => d.pop > 0.6);
  if (rainyDay) return `Rain expected on ${rainyDay.label}`;
  const hotDay = daily.find((d) => d.temp > 35);
  if (hotDay) return `Very hot day expected on ${hotDay.label} (${hotDay.temp}°C)`;
  const coldDay = daily.find((d) => d.temp < 5);
  if (coldDay) return `Cold warning: ${coldDay.label} (${coldDay.temp}°C)`;
  const best = daily.reduce((a, b) => (a.temp < b.temp ? a : b));
  return `Best day to go out: ${best.label} (${best.temp}°C)`;
}

const CustomDot = (props) => {
  const { cx, cy } = props;
  return <circle cx={cx} cy={cy} r={5} fill="#1a1a1a" stroke="#fff" strokeWidth={2} />;
};

export default function WeatherTrendPlanner() {
  const [inputValue, setInputValue] = useState("London");
  const [weather, setWeather] = useState(null);
  const [daily, setDaily] = useState([]);
  const [insight, setInsight] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchWeather = async (cityName) => {
    setLoading(true);
    setError(null);
    setWeather(null);
    setDaily([]);
    setInsight(null);
    try {
      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(cityName)}&appid=${API_KEY}&units=metric`
      );
      if (!response.ok) throw new Error("City not found");
      const data = await response.json();
      const current = data.list[0];
      setWeather({
        city: data.city.name,
        temp: Math.round(current.main.temp * 10) / 10,
        condition: current.weather[0].main,
      });
      const processed = processForecast(data);
      setDaily(processed);
      setInsight(generateInsight(processed));
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    fetchWeather(trimmed);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSearch();
  };

  const s = styles;

  return (
    <div style={s.page}>
      <div style={s.browser}>
        <div style={s.browserBar}>
          <span style={s.dot} />
          <span style={s.dot} />
          <span style={s.dot} />
          <div style={s.addressBar} />
        </div>

        <div style={s.body}>
          <div style={s.searchRow}>
            <span style={s.searchLabel}>Enter city:</span>
            <input
              style={s.searchInput}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="e.g. London"
            />
            <button style={s.searchBtn} onClick={handleSearch}>
              Search
            </button>
          </div>

          {loading && <div style={s.status}>Loading…</div>}
          {error && <div style={s.errorText}>{error}. Please try again.</div>}

          {weather && (
            <div style={s.card}>
              <div style={s.cityName}>{weather.city}</div>
              <div style={s.weatherInfo}>
                Current Temperature: {weather.temp}°C
                <br />
                Condition: {weather.condition}
              </div>
            </div>
          )}

          {daily.length > 0 && (
            <>
              <div style={s.sectionTitle}>Temperature Trend</div>
              <hr style={s.divider} />
              <div style={s.chartWrapper}>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={daily} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="" stroke="#e0e0e0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontFamily: "'Georgia', serif", fontSize: 12, fill: "#444" }}
                      axisLine={{ stroke: "#bbb" }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={["auto", "auto"]}
                      tick={{ fontFamily: "'Georgia', serif", fontSize: 11, fill: "#555" }}
                      axisLine={false}
                      tickLine={false}
                      label={{
                        value: "Temperature (°C)",
                        angle: -90,
                        position: "insideLeft",
                        offset: 12,
                        style: { fontFamily: "'Georgia', serif", fontSize: 11, fill: "#777" },
                      }}
                    />
                    <Tooltip
                      contentStyle={{
                        fontFamily: "'Georgia', serif",
                        fontSize: 13,
                        border: "1px solid #ccc",
                        borderRadius: 2,
                      }}
                      formatter={(val) => [`${val}°C`, "Temp"]}
                    />
                    <Line
                      type="monotone"
                      dataKey="temp"
                      stroke="#1a1a1a"
                      strokeWidth={2}
                      dot={<CustomDot />}
                      activeDot={{ r: 6, fill: "#333" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </>
          )}

          {insight && (
            <div style={s.insightCard}>
              <div style={s.insightLabel}>Insight:</div>
              <hr style={s.insightDivider} />
              <div style={s.insightText}>{insight}</div>
            </div>
          )}

          {!loading && !error && !weather && (
            <div style={s.status}>
              Enter a city name above and click Search to view the weather forecast.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#e8e8e8",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "'Georgia', 'Times New Roman', serif",
    padding: "24px",
  },
  browser: {
    width: "100%",
    maxWidth: "780px",
    background: "#f0f0f0",
    border: "1.5px solid #b0b0b0",
    borderRadius: "8px",
    boxShadow: "0 4px 24px rgba(0,0,0,0.13)",
    overflow: "hidden",
  },
  browserBar: {
    background: "#d8d8d8",
    borderBottom: "1.5px solid #b0b0b0",
    padding: "10px 14px",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  dot: {
    width: 11,
    height: 11,
    borderRadius: "50%",
    background: "#aaa",
    border: "1px solid #999",
    display: "inline-block",
  },
  addressBar: {
    flex: 1,
    background: "#fff",
    border: "1px solid #bbb",
    borderRadius: "3px",
    height: 20,
    marginLeft: 8,
  },
  body: {
    background: "#f7f7f7",
    padding: "28px 36px 36px",
  },
  searchRow: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    marginBottom: 24,
  },
  searchLabel: {
    fontFamily: "'Georgia', serif",
    fontSize: 15,
    color: "#222",
    whiteSpace: "nowrap",
  },
  searchInput: {
    flex: 1,
    border: "1.5px solid #aaa",
    borderRadius: "2px",
    padding: "7px 11px",
    fontSize: 15,
    fontFamily: "'Georgia', serif",
    background: "#fff",
    outline: "none",
  },
  searchBtn: {
    background: "#e0e0e0",
    border: "1.5px solid #999",
    borderRadius: "2px",
    padding: "7px 18px",
    fontSize: 14,
    fontFamily: "'Georgia', serif",
    cursor: "pointer",
    color: "#222",
    fontWeight: "600",
  },
  card: {
    background: "#fff",
    border: "1.5px solid #c0c0c0",
    borderRadius: "3px",
    padding: "16px 20px",
    marginBottom: 26,
  },
  cityName: {
    fontFamily: "'Georgia', serif",
    fontWeight: "bold",
    fontSize: 20,
    color: "#111",
    marginBottom: 10,
    borderBottom: "1px solid #ddd",
    paddingBottom: 8,
  },
  weatherInfo: {
    fontFamily: "'Georgia', serif",
    fontSize: 14,
    color: "#333",
    lineHeight: 1.9,
  },
  sectionTitle: {
    fontFamily: "'Georgia', serif",
    fontWeight: "bold",
    fontSize: 18,
    color: "#111",
    marginBottom: 4,
  },
  divider: {
    border: "none",
    borderTop: "1.5px solid #bbb",
    margin: "6px 0 18px",
  },
  chartWrapper: {
    background: "#fff",
    border: "1.5px solid #c0c0c0",
    borderRadius: "3px",
    padding: "18px 12px 10px 4px",
    marginBottom: 26,
  },
  insightCard: {
    background: "#fff",
    border: "1.5px solid #c0c0c0",
    borderRadius: "3px",
    padding: "14px 20px 16px",
  },
  insightLabel: {
    fontFamily: "'Georgia', serif",
    fontWeight: "bold",
    fontSize: 14,
    color: "#111",
    marginBottom: 8,
  },
  insightDivider: {
    border: "none",
    borderTop: "1px solid #ddd",
    margin: "4px 0 10px",
  },
  insightText: {
    fontFamily: "'Georgia', serif",
    fontSize: 14,
    color: "#333",
  },
  status: {
    fontFamily: "'Georgia', serif",
    fontSize: 14,
    color: "#555",
    padding: "12px 0",
    textAlign: "center",
  },
  errorText: {
    fontFamily: "'Georgia', serif",
    fontSize: 14,
    color: "#b00",
    padding: "12px 0",
    textAlign: "center",
  },
};
