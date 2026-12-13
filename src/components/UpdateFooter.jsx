import { formatLocal } from "../lib/localTime.js";

// Last updated time and refresh button, pinned to the bottom of the window
export function UpdateFooter({ loading, refreshing, lastUpdated, onRefresh }) {
  return (
    <footer className="update-footer">
      {!loading && lastUpdated && <span>Last updated {formatLocal(lastUpdated)}</span>}
      <button type="button" onClick={onRefresh} disabled={loading || refreshing}>
        {refreshing ? "Refreshing…" : "Refresh"}
      </button>
    </footer>
  );
}