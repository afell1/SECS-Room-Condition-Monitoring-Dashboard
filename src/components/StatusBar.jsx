export function StatusBar({ error }) {
    if (!error) return null;
  
    return (
      <div className="status-bar">
        <span role="alert" className="status-error">
          Could not load readings: {error}
        </span>
      </div>
    );
  }