export default function AlertBanner({ alert }) {
  return (
    <div className="alert-banner">
      <span className="icon">🚨</span>
      <div>
        <strong>CRITICAL ALERT — {alert.deviceId}</strong>
        <p>
          Fluid level is below 10%. Remaining: {alert.remainingPercentage}%. Please check the IV.
        </p>
      </div>
    </div>
  );
}
