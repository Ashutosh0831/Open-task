export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;

  return (
    <nav className="pagination" aria-label="Pages">
      <button
        type="button"
        className="secondary"
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
      >
        Newer
      </button>
      <span>
        Page {page} of {totalPages}
      </span>
      <button
        type="button"
        className="secondary"
        disabled={page === totalPages}
        onClick={() => onChange(page + 1)}
      >
        Older
      </button>
    </nav>
  );
}
