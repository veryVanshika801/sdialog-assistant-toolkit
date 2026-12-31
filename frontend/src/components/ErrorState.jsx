export default function ErrorState({ message, onRetry }) {
  return (
    <div
      className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-900"
      role="alert"
    >
      <div className="font-medium">Unable to complete request</div>
      <p className="mt-1 text-red-800">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-900 hover:bg-red-100"
        >
          Retry
        </button>
      ) : null}
    </div>
  );
}
