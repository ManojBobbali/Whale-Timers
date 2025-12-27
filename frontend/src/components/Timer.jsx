import React, { useState, useEffect } from "react";

const Timer = () => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div
      style={{
        backgroundColor: "rgba(31, 41, 55, 0.7)",
        padding: "15px",
        borderRadius: "10px",
        border: "1px solid rgba(55, 65, 81, 0.9)",
      }}
    >
      <div style={{ textAlign: "center" }}>
        <div
          style={{
            fontSize: "24px",
            fontWeight: "bold",
            color: "#06b6d4",
          }}
        >
          {time.toLocaleTimeString()}
        </div>
        <div
          style={{
            fontSize: "14px",
            color: "#94a3b8",
            marginTop: "5px",
          }}
        >
          {time.toLocaleDateString()}
        </div>
      </div>
    </div>
  );
};

export default Timer;
