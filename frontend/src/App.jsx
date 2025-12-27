import React, { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

function App() {
  const [socket, setSocket] = useState(null);
  const [trades, setTrades] = useState([]);
  const [whaleAlerts, setWhaleAlerts] = useState([]);
  const [bitcoinData, setBitcoinData] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [whaleCount, setWhaleCount] = useState(0);
  const [showAlert, setShowAlert] = useState(false);
  const [chartData, setChartData] = useState({
    labels: [],
    datasets: [
      {
        label: "Price (USDT)",
        data: [],
        borderColor: "rgb(59, 130, 246)",
        backgroundColor: "rgba(59, 130, 246, 0.1)",
        fill: true,
        tension: 0.4,
      },
    ],
  });

  useEffect(() => {
    // Fetch Bitcoin data
    fetch("/api/coin-info")
      .then((res) => res.json())
      .then((data) => {
        setBitcoinData(data);
      })
      .catch((err) => console.error("API Error:", err));

    // Connect to Socket.io
    const socket = io();
    setSocket(socket);

    socket.on("connect", () => {
      setIsConnected(true);
      console.log("Connected to server");
    });

    socket.on("trade", (trade) => {
      setTrades((prev) => {
        const newTrades = [...prev, trade].slice(-100); // Last 100 trades

        // Update chart
        updateChartData(newTrades);

        return newTrades;
      });
    });

    socket.on("whaleAlert", (alert) => {
      setWhaleAlerts((prev) => [alert, ...prev.slice(0, 9)]); // Last 10 alerts
      setWhaleCount((prev) => prev + 1);
      setShowAlert(true);
      setTimeout(() => setShowAlert(false), 3000);
    });

    socket.on("connect_error", () => {
      setIsConnected(false);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const updateChartData = (tradesData) => {
    const labels = tradesData.map((t) => new Date(t.T).toLocaleTimeString());
    const prices = tradesData.map((t) => parseFloat(t.p));

    setChartData({
      labels: labels.slice(-60), // Last 60 minutes
      datasets: [
        {
          ...chartData.datasets[0],
          data: prices.slice(-60),
        },
      ],
    });
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: "top",
      },
      title: {
        display: true,
        text: "BTC/USDT Price (Last 60 Trades)",
      },
    },
    scales: {
      y: {
        beginAtZero: false,
        title: {
          display: true,
          text: "Price (USDT)",
        },
      },
    },
  };

  const totalVolume = trades.reduce(
    (sum, trade) => sum + parseFloat(trade.q || 0),
    0
  );

  return (
    <div style={styles.container}>
      {/* Whale Alert Popup */}
      {showAlert && (
        <div style={styles.alertPopup}>
          <div style={styles.alertContent}>
            <span style={{ fontSize: "30px" }}>🐋</span>
            <div>
              <h3>WHALE ALERT! 🚨</h3>
              <p>Trade &gt; $500,000 detected!</p>
            </div>
          </div>
        </div>
      )}

      <header style={styles.header}>
        <div style={styles.headerTop}>
          <div style={styles.titleSection}>
            {bitcoinData?.image && (
              <img src={bitcoinData.image} alt="Bitcoin" style={styles.logo} />
            )}
            <div>
              <h1 style={styles.title}>🐋 Whale Watcher</h1>
              <p style={styles.subtitle}>
                Real-time Institutional Trade Detection
              </p>
            </div>
          </div>

          <div style={styles.connectionStatus}>
            <div
              style={{
                ...styles.statusDot,
                backgroundColor: isConnected ? "#10b981" : "#ef4444",
              }}
            />
            <span>{isConnected ? "Connected" : "Disconnected"}</span>
          </div>
        </div>

        {/* Stats Cards */}
        <div style={styles.statsGrid}>
          <div style={styles.statCard}>
            <div style={styles.statLabel}>Current Price</div>
            <div style={styles.statValue}>
              ${bitcoinData?.current_price?.toLocaleString() || "Loading..."}
            </div>
            {bitcoinData?.price_change_24h && (
              <div
                style={{
                  ...styles.statChange,
                  color:
                    bitcoinData.price_change_24h >= 0 ? "#10b981" : "#ef4444",
                }}
              >
                {bitcoinData.price_change_24h >= 0 ? "↗" : "↘"}$
                {Math.abs(bitcoinData.price_change_24h).toFixed(2)}
              </div>
            )}
          </div>

          <div style={styles.statCard}>
            <div style={styles.statLabel}>Total Volume</div>
            <div style={styles.statValue}>{totalVolume.toFixed(2)} BTC</div>
            <div style={styles.statSub}>Last {trades.length} trades</div>
          </div>

          <div style={styles.statCard}>
            <div style={styles.statLabel}>Whale Alerts</div>
            <div style={{ ...styles.statValue, color: "#ef4444" }}>
              {whaleCount}
            </div>
            <div style={styles.statSub}>&gt; $500K trades</div>
          </div>

          <div style={styles.statCard}>
            <div style={styles.statLabel}>Market Cap</div>
            <div style={styles.statValue}>
              $
              {bitcoinData?.market_cap
                ? (bitcoinData.market_cap / 1e9).toFixed(1) + "B"
                : "Loading..."}
            </div>
            <div style={styles.statSub}>Bitcoin</div>
          </div>
        </div>
      </header>

      <main style={styles.main}>
        {/* Left Column - Chart */}
        <div style={styles.chartSection}>
          <div style={styles.card}>
            <div style={{ height: "400px" }}>
              <Line data={chartData} options={chartOptions} />
            </div>
          </div>

          {/* Recent Trades Table */}
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Recent Trades</h2>
            <div style={styles.tableContainer}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.tableHeader}>Time</th>
                    <th style={styles.tableHeader}>Price</th>
                    <th style={styles.tableHeader}>Amount</th>
                    <th style={styles.tableHeader}>Value</th>
                    <th style={styles.tableHeader}>Side</th>
                  </tr>
                </thead>
                <tbody>
                  {trades
                    .slice()
                    .reverse()
                    .slice(0, 10)
                    .map((trade, index) => (
                      <tr
                        key={index}
                        style={{
                          backgroundColor: trade.isWhale
                            ? "rgba(239, 68, 68, 0.1)"
                            : "transparent",
                        }}
                      >
                        <td style={styles.tableCell}>
                          {new Date(trade.T).toLocaleTimeString()}
                        </td>
                        <td style={styles.tableCell}>
                          ${parseFloat(trade.p).toFixed(2)}
                        </td>
                        <td style={styles.tableCell}>
                          {parseFloat(trade.q).toFixed(4)} BTC
                        </td>
                        <td
                          style={{
                            ...styles.tableCell,
                            color: trade.isWhale ? "#ef4444" : "inherit",
                            fontWeight: trade.isWhale ? "bold" : "normal",
                          }}
                        >
                          $
                          {(
                            parseFloat(trade.p) * parseFloat(trade.q)
                          ).toLocaleString()}
                        </td>
                        <td style={styles.tableCell}>
                          <span
                            style={{
                              padding: "4px 8px",
                              borderRadius: "4px",
                              fontSize: "12px",
                              backgroundColor: trade.m
                                ? "rgba(239, 68, 68, 0.2)"
                                : "rgba(34, 197, 94, 0.2)",
                              color: trade.m ? "#fca5a5" : "#86efac",
                            }}
                          >
                            {trade.m ? "SELL" : "BUY"}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column - Alerts & Info */}
        <div style={styles.sidebar}>
          {/* Whale Alerts */}
          <div style={{ ...styles.card, borderColor: "#ef4444" }}>
            <div style={styles.cardHeader}>
              <h2 style={styles.cardTitle}>🐋 Whale Alerts</h2>
              <span style={styles.realtimeBadge}>LIVE</span>
            </div>
            <div style={styles.alertsContainer}>
              {whaleAlerts.length > 0 ? (
                whaleAlerts.map((alert, index) => (
                  <div key={index} style={styles.alertCard}>
                    <div style={styles.alertHeader}>
                      <div style={styles.alertValue}>
                        ${alert.value.toLocaleString()}
                      </div>
                      <span
                        style={{
                          ...styles.sideBadge,
                          backgroundColor:
                            alert.side === "SELL"
                              ? "rgba(239, 68, 68, 0.3)"
                              : "rgba(34, 197, 94, 0.3)",
                        }}
                      >
                        {alert.side}
                      </span>
                    </div>
                    <div style={styles.alertDetails}>
                      {alert.quantity.toFixed(4)} BTC @ $
                      {alert.price.toFixed(2)}
                    </div>
                    <div style={styles.alertTime}>{alert.timestamp}</div>
                  </div>
                ))
              ) : (
                <div style={styles.noAlerts}>
                  <div style={{ fontSize: "40px", marginBottom: "10px" }}>
                    🐳
                  </div>
                  <p>Waiting for whale activity...</p>
                  <p style={{ fontSize: "14px", color: "#94a3b8" }}>
                    Alerts trigger for trades &gt; $500,000
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* System Status */}
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>System Status</h2>
            <div style={styles.statusList}>
              <div style={styles.statusItem}>
                <span>Binance WebSocket</span>
                <span
                  style={{
                    ...styles.statusBadge,
                    backgroundColor: isConnected
                      ? "rgba(34, 197, 94, 0.2)"
                      : "rgba(239, 68, 68, 0.2)",
                  }}
                >
                  {isConnected ? "Connected" : "Disconnected"}
                </span>
              </div>
              <div style={styles.statusItem}>
                <span>CoinGecko API</span>
                <span
                  style={{
                    ...styles.statusBadge,
                    backgroundColor: bitcoinData
                      ? "rgba(34, 197, 94, 0.2)"
                      : "rgba(234, 179, 8, 0.2)",
                  }}
                >
                  {bitcoinData ? "Connected" : "Connecting..."}
                </span>
              </div>
              <div style={styles.statusItem}>
                <span>Data Pipeline</span>
                <span
                  style={{
                    ...styles.statusBadge,
                    backgroundColor: "rgba(59, 130, 246, 0.2)",
                  }}
                >
                  Active
                </span>
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>How It Works</h2>
            <ul style={styles.instructionsList}>
              <li style={styles.instructionItem}>
                <span style={{ color: "#60a5fa" }}>•</span>
                Real-time BTC/USDT trades via Binance
              </li>
              <li style={styles.instructionItem}>
                <span style={{ color: "#ef4444" }}>•</span>
                Alerts for trades exceeding $500,000
              </li>
              <li style={styles.instructionItem}>
                <span style={{ color: "#10b981" }}>•</span>
                60-minute rolling price chart
              </li>
              <li style={styles.instructionItem}>
                <span style={{ color: "#eab308" }}>•</span>
                Metadata from CoinGecko API
              </li>
            </ul>
          </div>
        </div>
      </main>

      <footer style={styles.footer}>
        <p>🚀 Whale Watcher v1.0 • Real-time Institutional Trade Detection</p>
        <p style={{ fontSize: "14px", color: "#94a3b8", marginTop: "5px" }}>
          Data: Binance WebSocket & CoinGecko API • Stack: Node.js, Socket.io,
          Chart.js
        </p>
      </footer>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
    color: "white",
    padding: "20px",
    fontFamily: "Arial, sans-serif",
  },
  alertPopup: {
    position: "fixed",
    top: "20px",
    right: "20px",
    backgroundColor: "rgba(239, 68, 68, 0.9)",
    border: "2px solid #ef4444",
    borderRadius: "10px",
    padding: "15px",
    zIndex: 1000,
    animation: "flash 1s infinite",
  },
  alertContent: {
    display: "flex",
    alignItems: "center",
    gap: "15px",
  },
  header: {
    marginBottom: "30px",
  },
  headerTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "30px",
    flexWrap: "wrap",
    gap: "20px",
  },
  titleSection: {
    display: "flex",
    alignItems: "center",
    gap: "15px",
  },
  logo: {
    width: "50px",
    height: "50px",
    borderRadius: "50%",
  },
  title: {
    fontSize: "32px",
    background: "linear-gradient(to right, #60a5fa, #06b6d4)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
    margin: 0,
  },
  subtitle: {
    color: "#94a3b8",
    margin: "5px 0 0 0",
  },
  connectionStatus: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "10px 20px",
    backgroundColor: "rgba(31, 41, 55, 0.7)",
    borderRadius: "8px",
    border: "1px solid rgba(55, 65, 81, 0.9)",
  },
  statusDot: {
    width: "10px",
    height: "10px",
    borderRadius: "50%",
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "20px",
  },
  statCard: {
    backgroundColor: "rgba(31, 41, 55, 0.7)",
    padding: "20px",
    borderRadius: "10px",
    border: "1px solid rgba(55, 65, 81, 0.9)",
  },
  statLabel: {
    color: "#94a3b8",
    fontSize: "14px",
    marginBottom: "5px",
  },
  statValue: {
    fontSize: "24px",
    fontWeight: "bold",
    marginBottom: "5px",
  },
  statChange: {
    fontSize: "14px",
  },
  statSub: {
    fontSize: "12px",
    color: "#94a3b8",
  },
  main: {
    display: "grid",
    gridTemplateColumns: "2fr 1fr",
    gap: "30px",
    marginBottom: "30px",
  },
  chartSection: {
    display: "flex",
    flexDirection: "column",
    gap: "30px",
  },
  sidebar: {
    display: "flex",
    flexDirection: "column",
    gap: "30px",
  },
  card: {
    backgroundColor: "rgba(31, 41, 55, 0.7)",
    padding: "25px",
    borderRadius: "12px",
    border: "1px solid rgba(55, 65, 81, 0.9)",
  },
  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "20px",
  },
  cardTitle: {
    margin: 0,
    fontSize: "20px",
    color: "#e2e8f0",
  },
  realtimeBadge: {
    backgroundColor: "rgba(239, 68, 68, 0.2)",
    color: "#fca5a5",
    padding: "4px 12px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "bold",
  },
  tableContainer: {
    overflowX: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
  },
  tableHeader: {
    textAlign: "left",
    padding: "12px",
    borderBottom: "1px solid rgba(55, 65, 81, 0.7)",
    color: "#94a3b8",
    fontWeight: "normal",
  },
  tableCell: {
    padding: "12px",
    borderBottom: "1px solid rgba(31, 41, 55, 0.7)",
  },
  alertsContainer: {
    display: "flex",
    flexDirection: "column",
    gap: "15px",
  },
  alertCard: {
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    border: "1px solid rgba(239, 68, 68, 0.3)",
    borderRadius: "8px",
    padding: "15px",
  },
  alertHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "8px",
  },
  alertValue: {
    fontSize: "18px",
    fontWeight: "bold",
  },
  sideBadge: {
    padding: "4px 8px",
    borderRadius: "4px",
    fontSize: "12px",
    color: "white",
  },
  alertDetails: {
    fontSize: "14px",
    color: "#d1d5db",
    marginBottom: "5px",
  },
  alertTime: {
    fontSize: "12px",
    color: "#94a3b8",
  },
  noAlerts: {
    textAlign: "center",
    padding: "40px 20px",
    color: "#6b7280",
  },
  statusList: {
    display: "flex",
    flexDirection: "column",
    gap: "15px",
  },
  statusItem: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: "15px",
    borderBottom: "1px solid rgba(55, 65, 81, 0.5)",
  },
  statusBadge: {
    padding: "6px 12px",
    borderRadius: "20px",
    fontSize: "12px",
    color: "white",
  },
  instructionsList: {
    listStyle: "none",
    padding: 0,
    margin: 0,
  },
  instructionItem: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginBottom: "12px",
    color: "#d1d5db",
    fontSize: "14px",
  },
  footer: {
    textAlign: "center",
    padding: "20px",
    borderTop: "1px solid rgba(55, 65, 81, 0.7)",
    color: "#94a3b8",
    fontSize: "16px",
  },
};

// Add flash animation
const styleSheet = document.createElement("style");
styleSheet.textContent = `
  @keyframes flash {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.5; }
  }
  
  @media (max-width: 1024px) {
    .main-grid {
      grid-template-columns: 1fr !important;
    }
  }
  
  @media (max-width: 768px) {
    .stats-grid {
      grid-template-columns: repeat(2, 1fr) !important;
    }
    
    .header-top {
      flex-direction: column !important;
      align-items: flex-start !important;
    }
  }
`;
document.head.appendChild(styleSheet);

export default App;
