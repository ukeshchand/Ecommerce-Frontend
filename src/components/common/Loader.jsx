export default function Loader({ message = 'Loading...' }) {
  return <div className="loader" role="status" aria-live="polite"><span className="spinner" /> {message}</div>;
}

